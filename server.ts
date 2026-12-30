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

app.get('/api/vaastu/health', (_req, res) => {
  res.json({
    configured: Boolean(process.env.GEMINI_API_KEY?.trim()),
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
    if (!ai) {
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

    const interaction = await ai.interactions.create({
      model: 'gemini-helium',
      system_instruction: `${VAASTU_SYSTEM_INSTRUCTION}\n\nBe concise, crisp, and authoritative so every field is thorough yet scannable.`,
      input: imageBlock
        ? [imageBlock, { type: 'text', text: promptText }]
        : promptText,
      store: false,
      generation_config: {
        thinking_level: 'low',
      },
      response_format: {
        type: 'text',
        mime_type: 'application/json',
        schema,
      },
    });

    const rawText = interaction.output_text?.trim();
    if (!rawText) {
      return res.status(502).json({ error: 'The model returned an empty response. Please try again.' });
    }

    const parsed = JSON.parse(rawText);
    return res.json({ data: parsed, adminBypass, creditsRemaining: null });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Unexpected server error.';
    if (/API_KEY_INVALID|PERMISSION_DENIED|401|403/i.test(message)) {
      return res.status(401).json({
        error: 'Unable to authenticate with the Gemini API. Please verify GEMINI_API_KEY in Settings > Secrets.',
        code: 'KEY_INVALID',
      });
    }
    if (/RESOURCE_EXHAUSTED|429/i.test(message)) {
      return res.status(429).json({
        error: 'Rate limit or quota reached. Please wait a moment and try again.',
        code: 'QUOTA_EXCEEDED',
      });
    }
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
