import express from 'express';
import dotenv from 'dotenv';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';
import { GoogleGenAI } from '@google/genai';
import {
  VAASTU_SYSTEM_INSTRUCTION,
  buildVaastuResponseSchema,
} from './src/lib/vaastuPrompt.js';
import { ADMIN_EMAIL, timingSafeEqualStr } from './src/lib/credits.js';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT || 3000);
const MAX_IMAGE_BASE64_LENGTH = 8 * 1024 * 1024; // ~6 MB decoded binary
const ALLOWED_MIME_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp']);

const app = express();
app.use(express.json({ limit: '10mb' }));

function getGeminiClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey) return null;
  return new GoogleGenAI({
    apiKey,
    httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
  });
}

const PRIMARY_OR_MODEL = 'google/gemma-4-31b-it:free';
const FALLBACK_OR_MODEL = 'openrouter/free';
const GEMINI_TIMEOUT_MS = 18000;
const OPENROUTER_TIMEOUT_MS = 25000;

function redactSecrets(text: string): string {
  return String(text || '')
    .replace(/AIza[0-9A-Za-z_-]{10,}/g, '[REDACTED]')
    .replace(/sk-or-(?:v1-)?[0-9A-Za-z_-]{10,}/gi, '[REDACTED]');
}

function stripMarkdownFences(text: string): string {
  let cleaned = String(text || '').trim();
  if (cleaned.startsWith('```')) {
    cleaned = cleaned.replace(/^```(?:json)?\s*/i, '').replace(/\s*```$/i, '').trim();
  }
  return cleaned;
}

function parseAiJson(rawText: string): Record<string, unknown> {
  const cleaned = stripMarkdownFences(rawText);
  if (!cleaned) throw new Error('Empty JSON content');
  try {
    const parsed = JSON.parse(cleaned) as unknown;
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
      throw new Error('AI response JSON must be an object');
    }
    return parsed as Record<string, unknown>;
  } catch {
    const start = cleaned.indexOf('{');
    const end = cleaned.lastIndexOf('}');
    if (start !== -1 && end > start) {
      const sliced = JSON.parse(cleaned.slice(start, end + 1)) as unknown;
      if (sliced && typeof sliced === 'object' && !Array.isArray(sliced)) {
        return sliced as Record<string, unknown>;
      }
    }
    throw new Error('Invalid JSON returned by AI provider');
  }
}

async function withTimeout<T>(promise: Promise<T>, ms: number, label: string): Promise<T> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  try {
    return await Promise.race([
      promise,
      new Promise<never>((_, reject) => {
        timer = setTimeout(() => {
          const err = new Error(`${label} timed out after ${Math.round(ms / 1000)}s.`);
          err.name = 'AbortError';
          reject(err);
        }, ms);
      }),
    ]);
  } finally {
    if (timer) clearTimeout(timer);
  }
}

function buildOpenRouterSchemaPrompt(includeDebate: boolean, includeFloorPlan: boolean): string {
  const baseShape: Record<string, unknown> = {
    executive_verdict: 'string',
    vaastu_alignment_score: 75,
    score_label: 'string',
    severity_tier: 'Optimal | Minor Imbalance | Moderate Conflict | High Priority',
    shastra_basis: 'string',
    classical_texts: ['string'],
    modern_science_lens: 'string',
    elemental_balance: { earth: 70, water: 65, fire: 60, air: 75, space: 80 },
    action_plan: [
      {
        priority: 'Immediate (Today) | Short-Term (Decor/Layout) | Architectural (If Renovating)',
        action: 'string',
        why_it_works: 'string',
        estimated_effort: 'string',
      },
    ],
    myths_vs_reality: { myth: 'string', reality: 'string' },
    follow_up_questions: ['string'],
  };
  if (includeDebate) {
    baseShape.expert_debate = {
      traditional_stance: 'string',
      modern_adaptation: 'string',
      grandmaster_synthesis: 'string',
    };
  }
  if (includeFloorPlan) {
    baseShape.floor_plan_observations = {
      brahmasthan_status: 'string',
      light_and_airflow: 'string',
      zone_highlights: [{ zone: 'string', status: 'Aligned | Attention | Conflict', note: 'string' }],
    };
  }
  return `${VAASTU_SYSTEM_INSTRUCTION}\n\nReturn ONLY a raw JSON object matching this exact structure (no markdown fences):\n${JSON.stringify(baseShape)}`;
}

app.get('/api/vaastu/health', (_req, res) => {
  const hasGemini = Boolean(process.env.GEMINI_API_KEY?.trim());
  const hasOpenRouter = Boolean(process.env.OPENROUTER_API_KEY?.trim());
  res.json({
    configured: hasGemini || hasOpenRouter,
    providers: { gemini: hasGemini, openrouter: hasOpenRouter },
    creditsRequired: false,
    runtime: 'express',
  });
});

app.post('/api/vaastu', async (req, res) => {
  try {
    const body = req.body as {
      question?: unknown;
      context?: {
        propertyType?: string;
        hemisphere?: string;
        primaryGoal?: string;
        constraintLevel?: string;
      };
      northDegree?: unknown;
      expertDebateMode?: unknown;
      imageBase64?: unknown;
      imageMimeType?: unknown;
      email?: unknown;
      accessCode?: unknown;
    };

    const email =
      typeof body?.email === 'string'
        ? body.email.trim().toLowerCase()
        : String(req.headers['x-user-email'] || '').trim().toLowerCase();
    const accessCode =
      typeof body?.accessCode === 'string'
        ? body.accessCode.trim()
        : String(req.headers['x-access-code'] || '').trim();
    const masterCode = process.env.ADMIN_MASTER_CODE?.trim() || '';
    const adminBypass =
      email === ADMIN_EMAIL &&
      masterCode.length > 0 &&
      timingSafeEqualStr(accessCode, masterCode);

    const question = typeof body?.question === 'string' ? body.question.trim() : '';
    if (!question || question.length < 4) {
      return res.status(400).json({ error: 'Please provide a spatial question (at least 4 characters).' });
    }
    if (question.length > 3000) {
      return res.status(400).json({ error: 'Question is too long. Please keep it under 3,000 characters.' });
    }

    const ai = getGeminiClient();
    const openRouterKey = process.env.OPENROUTER_API_KEY?.trim() || '';
    if (!ai && !openRouterKey) {
      return res.status(503).json({
        error: 'GEMINI_API_KEY is not configured on the server.',
        code: 'KEY_MISSING',
      });
    }

    const propertyType = String(body.context?.propertyType || 'Apartment').slice(0, 60);
    const hemisphere = body.context?.hemisphere === 'Southern' ? 'Southern' : 'Northern';
    const primaryGoal = String(body.context?.primaryGoal || 'Harmony & Sleep').slice(0, 60);
    const constraintLevel = String(body.context?.constraintLevel || 'Rental (Zero Changes)').slice(0, 80);
    const rawDegree = Number(body.northDegree);
    const northDegree = Number.isFinite(rawDegree) ? ((rawDegree % 360) + 360) % 360 : 0;
    const expertDebateMode = Boolean(body.expertDebateMode);

    let imageBlock: { type: 'image'; mime_type: string; data: string } | null = null;
    if (typeof body.imageBase64 === 'string' && body.imageBase64.trim().length > 0) {
      const cleaned = body.imageBase64.includes(',')
        ? body.imageBase64.split(',')[1] || ''
        : body.imageBase64.trim();

      if (cleaned.length > MAX_IMAGE_BASE64_LENGTH) {
        return res.status(413).json({ error: 'Uploaded image exceeds the 6 MB limit.' });
      }

      const mimeType =
        typeof body.imageMimeType === 'string' && ALLOWED_MIME_TYPES.has(body.imageMimeType)
          ? body.imageMimeType
          : 'image/jpeg';

      imageBlock = {
        type: 'image',
        mime_type: mimeType,
        data: cleaned,
      };
    }

    const includeFloorPlan = Boolean(imageBlock);
    const promptText = [
      `Client Spatial Profile:`,
      `- Property Type: ${propertyType}`,
      `- Hemisphere: ${hemisphere} Hemisphere (${
        hemisphere === 'Southern'
          ? 'peak solar path is to the NORTH; South receives cool indirect light'
          : 'peak solar path is to the SOUTH; North receives cool indirect light'
      })`,
      `- Primary Goal: ${primaryGoal}`,
      `- Constraint Level: ${constraintLevel}`,
      `- Compass North Reference / Facing Heading: ${Math.round(northDegree)}°`,
      `- Expert Debate Mode: ${expertDebateMode ? 'ENABLED (include strict traditional vs. modern urban adaptation comparison)' : 'Disabled'}`,
      includeFloorPlan
        ? `- Multimodal Floor-Plan Inspection: AN IMAGE IS ATTACHED. Visually analyze room placements, probable 16-zone layout relative to ${Math.round(northDegree)}° North heading, Brahmasthan (center) openness, daylight/airflow bottlenecks, and populate floor_plan_observations.`
        : '',
      ``,
      `User Question:`,
      question,
    ]
      .filter(Boolean)
      .join('\n');

    const schema = buildVaastuResponseSchema(expertDebateMode, includeFloorPlan);
    const systemInstruction = `${VAASTU_SYSTEM_INSTRUCTION}\n\nBe concise, crisp, and authoritative so every field is thorough yet scannable.`;
    const input = imageBlock
      ? [imageBlock, { type: 'text' as const, text: promptText }]
      : promptText;

    let parsed: Record<string, unknown> | null = null;
    let provider: 'gemini' | 'openrouter' = 'gemini';
    let lastErrorMessage = '';

    // 1. Primary Attempt — Google Gemini fast model (gemini-3.5-flash-lite, minimal thinking)
    if (ai) {
      try {
        const interaction = await withTimeout(
          ai.interactions.create({
            model: 'gemini-3.5-flash-lite',
            system_instruction: systemInstruction,
            input,
            store: false,
            generation_config: {
              thinking_level: 'minimal',
            },
            response_format: {
              type: 'text',
              mime_type: 'application/json',
              schema,
            },
          }),
          GEMINI_TIMEOUT_MS,
          'Gemini primary request'
        );
        const rawText = interaction.output_text?.trim() || '';
        if (rawText) {
          parsed = parseAiJson(rawText);
          provider = 'gemini';
        } else {
          lastErrorMessage = 'Empty response received from Gemini.';
        }
      } catch (err: unknown) {
        lastErrorMessage = redactSecrets(err instanceof Error ? err.message : String(err));
        console.warn('[/api/vaastu] Gemini primary failed:', lastErrorMessage);
      }

      // 1b. Quick secondary Gemini attempt only for transient/timeout failures (skip auth/quota)
      if (!parsed && !/API_KEY_INVALID|PERMISSION_DENIED|401|403|RESOURCE_EXHAUSTED|429/i.test(lastErrorMessage)) {
        try {
          const retryInteraction = await withTimeout(
            ai.interactions.create({
              model: 'gemini-helium',
              system_instruction: systemInstruction,
              input,
              store: false,
              generation_config: {
                thinking_level: 'minimal',
              },
              response_format: {
                type: 'text',
                mime_type: 'application/json',
                schema,
              },
            }),
            15000,
            'Gemini fallback request'
          );
          const rawRetry = retryInteraction.output_text?.trim() || '';
          if (rawRetry) {
            parsed = parseAiJson(rawRetry);
            provider = 'gemini';
          }
        } catch (err: unknown) {
          const retryMsg = redactSecrets(err instanceof Error ? err.message : String(err));
          console.warn('[/api/vaastu] Gemini secondary failed:', retryMsg);
          lastErrorMessage = retryMsg || lastErrorMessage;
        }
      }
    }

    // 2. Automatic Fallback — OpenRouter (when configured)
    if (!parsed && openRouterKey) {
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), OPENROUTER_TIMEOUT_MS);
      try {
        const userContent = imageBlock
          ? [
              { type: 'text', text: promptText },
              {
                type: 'image_url',
                image_url: { url: `data:${imageBlock.mime_type};base64,${imageBlock.data}` },
              },
            ]
          : promptText;
        const upstream = await fetch('https://openrouter.ai/api/v1/chat/completions', {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${openRouterKey}`,
            'Content-Type': 'application/json',
            'HTTP-Referer': 'https://www.tsiarchitects.com',
            'X-Title': 'Vaastu Omni AI',
          },
          signal: controller.signal,
          body: JSON.stringify({
            models: [PRIMARY_OR_MODEL, FALLBACK_OR_MODEL],
            messages: [
              {
                role: 'system',
                content: buildOpenRouterSchemaPrompt(expertDebateMode, includeFloorPlan),
              },
              { role: 'user', content: userContent },
            ],
            response_format: { type: 'json_object' },
          }),
        });
        if (upstream.ok) {
          const payload = (await upstream.json()) as {
            choices?: Array<{ message?: { content?: unknown } }>;
          };
          const content = payload?.choices?.[0]?.message?.content;
          const rawOr =
            typeof content === 'string'
              ? content
              : Array.isArray(content)
                ? content
                    .map((p: { text?: string } | string) =>
                      typeof p === 'string' ? p : typeof p?.text === 'string' ? p.text : ''
                    )
                    .join('')
                : '';
          if (rawOr.trim()) {
            parsed = parseAiJson(rawOr);
            provider = 'openrouter';
          }
        } else {
          lastErrorMessage = `OpenRouter HTTP ${upstream.status}`;
        }
      } catch (err: unknown) {
        lastErrorMessage = redactSecrets(err instanceof Error ? err.message : String(err));
        console.error('[/api/vaastu] OpenRouter fallback failed:', lastErrorMessage);
      } finally {
        clearTimeout(timeoutId);
      }
    }

    if (!parsed) {
      if (/API_KEY_INVALID|PERMISSION_DENIED|401|403/i.test(lastErrorMessage)) {
        return res.status(401).json({
          error: 'Unable to authenticate with the Gemini API. Please verify GEMINI_API_KEY in Settings > Secrets.',
          code: 'KEY_INVALID',
        });
      }
      if (/RESOURCE_EXHAUSTED|429/i.test(lastErrorMessage)) {
        return res.status(429).json({
          error: 'Rate limit or quota reached. Please wait a moment and try again.',
          code: 'QUOTA_EXCEEDED',
        });
      }
      if (/timed out|AbortError/i.test(lastErrorMessage)) {
        return res.status(504).json({
          error: 'Upstream AI analysis timed out. Please retry in a moment.',
          code: 'UPSTREAM_TIMEOUT',
        });
      }
      return res.status(502).json({
        error: 'Consultation analysis failed. Please try again.',
      });
    }

    return res.json({
      data: parsed,
      provider,
      adminBypass,
      isAdmin: adminBypass,
      creditsRemaining: null,
      remainingCredits: null,
    });
  } catch (err: unknown) {
    const message = redactSecrets(err instanceof Error ? err.message : 'Unexpected server error.');
    console.error('[/api/vaastu] Error:', message);
    return res.status(500).json({ error: 'Consultation analysis failed. Please try again.' });
  }
});

async function startServer() {
  const isProduction = process.env.NODE_ENV === 'production';

  if (!isProduction) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const candidateDist = path.join(__dirname, 'dist');
    const distDir = fs.existsSync(path.join(candidateDist, 'index.html'))
      ? candidateDist
      : __dirname;
    app.use(express.static(distDir));
    app.get(/^(?!\/api).*/, (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`VAASTU OMNI server running on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
