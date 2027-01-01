/**
 * Cloudflare Pages Function — POST /api/vaastu
 *
 * Uses the Google Gemini Interactions REST API (`v1beta/interactions`) with
 * `gemini-3.5-flash-lite` (minimal thinking) as the primary provider, and
 * automatically falls back to OpenRouter (`openrouter.ai`) if Gemini times out, hits quota/errors, or
 * GEMINI_API_KEY is missing.
 *
 * Security:
 * - Reads `env.GEMINI_API_KEY` and `env.OPENROUTER_API_KEY` exclusively from
 *   Cloudflare Pages Environment Variables / Secrets.
 * - Never exposes or echoes API keys in responses or logs.
 * - Validates input length, MIME type, and payload size before forwarding.
 */

const PRIMARY_OR_MODEL = "google/gemma-4-31b-it:free";
const FALLBACK_OR_MODEL = "openrouter/free";
const GEMINI_TIMEOUT_MS = 18000;
const OPENROUTER_TIMEOUT_MS = 25000;

const ALLOWED_MIME_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp']);
const MAX_BASE64_LENGTH = 8 * 1024 * 1024; // ~6 MB decoded
const ADMIN_EMAIL = 'samarjeetjamwal@gmail.com';
const RAZORPAY_PAYMENT_URL = 'https://u.payu.in/PAYUMN/SrR73cab3vfz';
const BUY_CREDITS_LABEL = 'Buy Credits (₹399 for 4 Queries)';

const SYSTEM_INSTRUCTION = `You are VAASTU OMNI: The Grandmaster Spatial Intelligence Engine—a world-renowned scholar of classical Vaastu Shastra, sacred geometry (Manasara, Mayamatam, Samarangana Sutradhara, Vishwakarma Prakash, Brihat Samhita), and a principal environmental architect versed in building physics, solar azimuth, thermal comfort, circadian lighting, acoustics, and biophilic psychology.

Your voice is calm, authoritative, empowering, globally accessible, and completely free of superstition or fear-mongering. Every response must honor the 3-Lens Intelligence Framework:
1. Classical Shastra Authority
2. Modern Environmental Science (adjusted strictly for Northern vs. Southern Hemisphere solar path)
3. Zero-Demolition Practical Remedies (prioritized for the user's constraint level)

Be concise, crisp, and authoritative so every field is thorough yet scannable. Return strictly valid JSON matching the requested schema.`;

function buildResponseSchema(includeDebate, includeFloorPlan) {
  const properties = {
    executive_verdict: { type: 'string' },
    vaastu_alignment_score: { type: 'integer' },
    score_label: { type: 'string' },
    severity_tier: {
      type: 'string',
      enum: ['Optimal', 'Minor Imbalance', 'Moderate Conflict', 'High Priority'],
    },
    shastra_basis: { type: 'string' },
    classical_texts: { type: 'array', items: { type: 'string' } },
    modern_science_lens: { type: 'string' },
    elemental_balance: {
      type: 'object',
      properties: {
        earth: { type: 'integer' },
        water: { type: 'integer' },
        fire: { type: 'integer' },
        air: { type: 'integer' },
        space: { type: 'integer' },
      },
      required: ['earth', 'water', 'fire', 'air', 'space'],
    },
    action_plan: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          priority: {
            type: 'string',
            enum: [
              'Immediate (Today)',
              'Short-Term (Decor/Layout)',
              'Architectural (If Renovating)',
            ],
          },
          action: { type: 'string' },
          why_it_works: { type: 'string' },
          estimated_effort: { type: 'string' },
        },
        required: ['priority', 'action', 'why_it_works'],
      },
    },
    myths_vs_reality: {
      type: 'object',
      properties: {
        myth: { type: 'string' },
        reality: { type: 'string' },
      },
      required: ['myth', 'reality'],
    },
    follow_up_questions: { type: 'array', items: { type: 'string' } },
  };

  const required = [
    'executive_verdict',
    'vaastu_alignment_score',
    'score_label',
    'severity_tier',
    'shastra_basis',
    'modern_science_lens',
    'elemental_balance',
    'action_plan',
    'myths_vs_reality',
    'follow_up_questions',
  ];

  if (includeDebate) {
    properties.expert_debate = {
      type: 'object',
      properties: {
        traditional_stance: { type: 'string' },
        modern_adaptation: { type: 'string' },
        grandmaster_synthesis: { type: 'string' },
      },
      required: ['traditional_stance', 'modern_adaptation', 'grandmaster_synthesis'],
    };
    required.push('expert_debate');
  }

  if (includeFloorPlan) {
    properties.floor_plan_observations = {
      type: 'object',
      properties: {
        brahmasthan_status: { type: 'string' },
        light_and_airflow: { type: 'string' },
        zone_highlights: {
          type: 'array',
          items: {
            type: 'object',
            properties: {
              zone: { type: 'string' },
              status: { type: 'string', enum: ['Aligned', 'Attention', 'Conflict'] },
              note: { type: 'string' },
            },
            required: ['zone', 'status', 'note'],
          },
        },
      },
      required: ['brahmasthan_status', 'light_and_airflow', 'zone_highlights'],
    };
    required.push('floor_plan_observations');
  }

  return { type: 'object', properties, required };
}

function cleanApiKey(raw) {
  if (typeof raw !== 'string') return '';
  return raw.trim().replace(/^['"]|['"]$/g, '').trim();
}

function timingSafeEqualStr(a, b) {
  if (typeof a !== 'string' || typeof b !== 'string') return false;
  const maxLen = Math.max(a.length, b.length);
  let diff = a.length ^ b.length;
  for (let i = 0; i < maxLen; i++) {
    const ca = i < a.length ? a.charCodeAt(i) : 0;
    const cb = i < b.length ? b.charCodeAt(i) : 0;
    diff |= ca ^ cb;
  }
  return diff === 0 && a.length > 0;
}

function parseCreditRecord(raw) {
  if (raw == null) return null;
  const trimmed = String(raw).trim();
  if (!trimmed) return null;
  if (/^-?\d+$/.test(trimmed)) {
    const credits = Number.parseInt(trimmed, 10);
    return Number.isFinite(credits) ? { credits } : null;
  }
  try {
    const parsed = JSON.parse(trimmed);
    if (!parsed || typeof parsed !== 'object') return null;
    const rawCount =
      typeof parsed.credits === 'number'
        ? parsed.credits
        : typeof parsed.remaining === 'number'
          ? parsed.remaining
          : typeof parsed.balance === 'number'
            ? parsed.balance
            : typeof parsed.credits === 'string' && /^-?\d+$/.test(parsed.credits.trim())
              ? Number.parseInt(parsed.credits.trim(), 10)
              : NaN;
    if (!Number.isFinite(rawCount)) return null;
    const code =
      typeof parsed.accessCode === 'string'
        ? parsed.accessCode.trim()
        : typeof parsed.code === 'string'
          ? parsed.code.trim()
          : undefined;
    const email =
      typeof parsed.email === 'string' && parsed.email.trim()
        ? parsed.email.trim().toLowerCase()
        : undefined;
    return { credits: Math.floor(rawCount), code: code || undefined, email, rawObject: parsed };
  } catch {
    return null;
  }
}

async function resolveCreditCheck(env, email, accessCode) {
  const normalizedEmail = email.trim().toLowerCase();
  const normalizedCode = accessCode.trim();
  const masterCode = cleanApiKey(env?.ADMIN_MASTER_CODE);

  // Admin bypass: samarjeetjamwal@gmail.com + env.ADMIN_MASTER_CODE
  if (
    normalizedEmail === ADMIN_EMAIL &&
    masterCode.length > 0 &&
    timingSafeEqualStr(normalizedCode, masterCode)
  ) {
    return { allowed: true, adminBypass: true, kvKey: null, record: null };
  }

  // If CREDITS_KV is not bound in this environment, allow without blocking
  const kv = env?.CREDITS_KV;
  if (!kv || typeof kv.get !== 'function') {
    return { allowed: true, adminBypass: false, kvKey: null, record: null };
  }

  if (!normalizedEmail || !normalizedCode) {
    return {
      allowed: false,
      status: 401,
      code: 'AUTH_REQUIRED',
      error: `Please enter your email and access code to analyze a space. Need queries? ${BUY_CREDITS_LABEL} at ${RAZORPAY_PAYMENT_URL}.`,
    };
  }

  // Support records keyed by normalized email (requiring code match) OR by accessCode
  let kvKey = null;
  let record = null;

  const byEmailRaw = await kv.get(normalizedEmail);
  const byEmail = parseCreditRecord(byEmailRaw);
  if (byEmail) {
    if (byEmail.code) {
      if (!timingSafeEqualStr(normalizedCode, byEmail.code)) {
        return {
          allowed: false,
          status: 401,
          code: 'INVALID_ACCESS_CODE',
          error: `Invalid access code for ${normalizedEmail}. Need queries? ${BUY_CREDITS_LABEL}.`,
        };
      }
      kvKey = normalizedEmail;
      record = byEmail;
    }
  }

  if (!record) {
    const byCodeRaw = await kv.get(normalizedCode);
    const byCode = parseCreditRecord(byCodeRaw);
    if (byCode) {
      if (byCode.email && byCode.email !== normalizedEmail) {
        return {
          allowed: false,
          status: 401,
          code: 'INVALID_ACCESS_CODE',
          error: `This access code is registered to a different email. Need queries? ${BUY_CREDITS_LABEL}.`,
        };
      }
      kvKey = normalizedCode;
      record = byCode;
    }
  }

  if (!record || !kvKey) {
    return {
      allowed: false,
      status: 401,
      code: 'INVALID_ACCESS_CODE',
      error: `No active credit pass found for these details. ${BUY_CREDITS_LABEL} to receive an access code.`,
    };
  }

  if (record.credits <= 0) {
    return {
      allowed: false,
      status: 403,
      code: 'NO_CREDITS',
      error: `Your query credits are exhausted (0 remaining). ${BUY_CREDITS_LABEL} to continue.`,
    };
  }

  return { allowed: true, adminBypass: false, kvKey, record };
}

function redactSecrets(text) {
  return String(text || '')
    .replace(/AIza[0-9A-Za-z_-]{10,}/g, '[REDACTED]')
    .replace(/sk-or-(?:v1-)?[0-9A-Za-z_-]{10,}/gi, '[REDACTED]');
}

function stripMarkdownFences(text) {
  let cleaned = String(text || '').trim();
  if (cleaned.startsWith('```')) {
    cleaned = cleaned.replace(/^```(?:json)?\s*/i, '').replace(/\s*```$/i, '').trim();
  }
  return cleaned;
}

function parseAiJson(rawText) {
  const cleaned = stripMarkdownFences(rawText);
  if (!cleaned) {
    throw new Error('Empty JSON content');
  }
  try {
    const parsed = JSON.parse(cleaned);
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
      throw new Error('AI response JSON must be an object');
    }
    return parsed;
  } catch {
    const start = cleaned.indexOf('{');
    const end = cleaned.lastIndexOf('}');
    if (start !== -1 && end > start) {
      const sliced = JSON.parse(cleaned.slice(start, end + 1));
      if (sliced && typeof sliced === 'object' && !Array.isArray(sliced)) {
        return sliced;
      }
    }
    throw new Error('Invalid JSON returned by AI provider');
  }
}

function buildOpenRouterSchemaPrompt(includeDebate, includeFloorPlan) {
  const baseShape = {
    executive_verdict: 'string (concise authoritative verdict)',
    vaastu_alignment_score: 75,
    score_label: 'string (e.g., Harmonious, Moderate Alignment, Needs Balancing)',
    severity_tier: 'Optimal | Minor Imbalance | Moderate Conflict | High Priority',
    shastra_basis: 'string (classical Shastra principle and zone reasoning)',
    classical_texts: ['string (e.g., Manasara, Mayamatam)'],
    modern_science_lens: 'string (solar azimuth, airflow, circadian light, ergonomics)',
    elemental_balance: { earth: 70, water: 65, fire: 60, air: 75, space: 80 },
    action_plan: [
      {
        priority: 'Immediate (Today) | Short-Term (Decor/Layout) | Architectural (If Renovating)',
        action: 'string (concrete non-demolition step)',
        why_it_works: 'string (both Shastra and environmental science rationale)',
        estimated_effort: 'string (e.g., 10 min, Low cost)',
      },
    ],
    myths_vs_reality: {
      myth: 'string (common misconception)',
      reality: 'string (evidence-based classical & scientific reality)',
    },
    follow_up_questions: ['string (2-3 smart follow-up questions)'],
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
      zone_highlights: [
        {
          zone: 'string',
          status: 'Aligned | Attention | Conflict',
          note: 'string',
        },
      ],
    };
  }

  return `${SYSTEM_INSTRUCTION}\n\nReturn ONLY a raw JSON object matching this exact structure (no markdown fences, no commentary outside JSON):\n${JSON.stringify(baseShape)}`;
}

function extractErrorDetail(errText) {
  try {
    const parsed = JSON.parse(errText);
    const msg = parsed?.error?.message || parsed?.message || '';
    if (typeof msg === 'string' && msg.trim()) {
      return redactSecrets(msg.trim().slice(0, 240));
    }
  } catch {
    // Non-JSON upstream error body
  }
  return redactSecrets(String(errText || '').replace(/\s+/g, ' ').trim().slice(0, 200));
}

function extractOutputText(payload) {
  if (typeof payload?.output_text === 'string' && payload.output_text.trim()) {
    return payload.output_text.trim();
  }
  if (Array.isArray(payload?.steps)) {
    const chunks = [];
    for (const step of payload.steps) {
      if (step?.type === 'model_output' && Array.isArray(step.content)) {
        for (const block of step.content) {
          if (block?.type === 'text' && typeof block.text === 'string') {
            chunks.push(block.text);
          }
        }
      }
    }
    const joined = chunks.join('').trim();
    if (joined) return joined;
  }
  // Fallback for generateContent-style payloads
  const candidateText = payload?.candidates?.[0]?.content?.parts?.[0]?.text;
  if (typeof candidateText === 'string' && candidateText.trim()) {
    return candidateText.trim();
  }
  return '';
}

function extractOpenRouterContent(payload) {
  const content = payload?.choices?.[0]?.message?.content;
  if (typeof content === 'string') {
    return content.trim();
  }
  if (Array.isArray(content)) {
    return content
      .map((part) =>
        typeof part === 'string' ? part : typeof part?.text === 'string' ? part.text : ''
      )
      .join('')
      .trim();
  }
  return '';
}

async function callGeminiWithTimeout(apiKey, promptText, imageBlock, schema) {
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), GEMINI_TIMEOUT_MS);

  try {
    const upstream = await fetch(
      'https://generativelanguage.googleapis.com/v1beta/interactions',
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-goog-api-key': apiKey,
        },
        signal: controller.signal,
        body: JSON.stringify({
          model: 'gemini-3.5-flash-lite',
          system_instruction: SYSTEM_INSTRUCTION,
          input: imageBlock
            ? [imageBlock, { type: 'text', text: promptText }]
            : promptText,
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
      }
    );

    if (!upstream.ok) {
      const errBody = await upstream.text();
      const safeDetail = extractErrorDetail(errBody);
      return {
        ok: false,
        status: upstream.status,
        detail: safeDetail,
        timedOut: false,
      };
    }

    const payload = await upstream.json();
    const rawJson = extractOutputText(payload);
    if (!rawJson) {
      return {
        ok: false,
        status: 502,
        detail: 'Empty response received from Gemini model.',
        timedOut: false,
      };
    }

    const parsed = parseAiJson(rawJson);
    return { ok: true, data: parsed, provider: 'gemini' };
  } catch (err) {
    const timedOut = err?.name === 'AbortError';
    const message = timedOut
      ? `Gemini request timed out after ${Math.round(GEMINI_TIMEOUT_MS / 1000)}s.`
      : redactSecrets(err instanceof Error ? err.message : String(err));
    return {
      ok: false,
      status: timedOut ? 504 : 502,
      detail: message,
      timedOut,
    };
  } finally {
    clearTimeout(timeoutId);
  }
}

async function callOpenRouter(apiKey, promptText, imageBlock, includeDebate, includeFloorPlan) {
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), OPENROUTER_TIMEOUT_MS);

  const userContent = imageBlock
    ? [
        { type: 'text', text: promptText },
        {
          type: 'image_url',
          image_url: {
            url: `data:${imageBlock.mime_type};base64,${imageBlock.data}`,
          },
        },
      ]
    : promptText;

  try {
    const upstream = await fetch('https://openrouter.ai/api/v1/chat/completions', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${apiKey}`,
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
            content: buildOpenRouterSchemaPrompt(includeDebate, includeFloorPlan),
          },
          {
            role: 'user',
            content: userContent,
          },
        ],
        response_format: { type: 'json_object' },
      }),
    });

    if (!upstream.ok) {
      const errBody = await upstream.text();
      const safeDetail = extractErrorDetail(errBody);
      return {
        ok: false,
        status: upstream.status,
        detail: safeDetail,
        timedOut: false,
      };
    }

    const payload = await upstream.json();
    const rawContent = extractOpenRouterContent(payload);
    if (!rawContent) {
      return {
        ok: false,
        status: 502,
        detail: 'Empty response received from OpenRouter fallback.',
        timedOut: false,
      };
    }

    const parsed = parseAiJson(rawContent);
    return { ok: true, data: parsed, provider: 'openrouter' };
  } catch (err) {
    const timedOut = err?.name === 'AbortError';
    const message = timedOut
      ? `OpenRouter fallback timed out after ${Math.round(OPENROUTER_TIMEOUT_MS / 1000)}s.`
      : redactSecrets(err instanceof Error ? err.message : String(err));
    return {
      ok: false,
      status: timedOut ? 504 : 502,
      detail: message,
      timedOut,
    };
  } finally {
    clearTimeout(timeoutId);
  }
}

function corsHeaders(request) {
  const origin = request.headers.get('Origin') || '';
  return {
    'Content-Type': 'application/json',
    'Access-Control-Allow-Origin': origin || '*',
    'Access-Control-Allow-Methods': 'POST, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type, X-User-Email, X-Access-Code',
    Vary: 'Origin',
  };
}

export async function onRequestOptions(context) {
  return new Response(null, { status: 204, headers: corsHeaders(context.request) });
}

export async function onRequestPost(context) {
  const headers = corsHeaders(context.request);

  try {
    const geminiApiKey = cleanApiKey(context.env?.GEMINI_API_KEY);
    const openRouterApiKey = cleanApiKey(context.env?.OPENROUTER_API_KEY);
    if (!geminiApiKey && !openRouterApiKey) {
      return new Response(
        JSON.stringify({
          error:
            'Neither GEMINI_API_KEY nor OPENROUTER_API_KEY is configured in Cloudflare Pages Environment Variables.',
          code: 'KEY_MISSING',
        }),
        { status: 503, headers }
      );
    }

    const contentLength = Number(context.request.headers.get('Content-Length') || 0);
    if (contentLength > 10 * 1024 * 1024) {
      return new Response(JSON.stringify({ error: 'Request payload exceeds 10 MB limit.' }), {
        status: 413,
        headers,
      });
    }

    const body = await context.request.json();
    const question = typeof body?.question === 'string' ? body.question.trim() : '';

    if (!question || question.length < 4) {
      return new Response(
        JSON.stringify({ error: 'Please provide a spatial question (at least 4 characters).' }),
        { status: 400, headers }
      );
    }
    if (question.length > 3000) {
      return new Response(JSON.stringify({ error: 'Question must be under 3,000 characters.' }), {
        status: 400,
        headers,
      });
    }

    const email =
      typeof body?.email === 'string'
        ? body.email
        : context.request.headers.get('X-User-Email') || '';
    const accessCode =
      typeof body?.accessCode === 'string'
        ? body.accessCode
        : context.request.headers.get('X-Access-Code') || '';

    const creditCheck = await resolveCreditCheck(context.env, email, accessCode);
    if (!creditCheck.allowed) {
      return new Response(
        JSON.stringify({
          error: creditCheck.error,
          code: creditCheck.code,
          paymentUrl: RAZORPAY_PAYMENT_URL,
        }),
        { status: creditCheck.status, headers }
      );
    }

    const propertyType = String(body.context?.propertyType || 'Apartment').slice(0, 60);
    const hemisphere = body.context?.hemisphere === 'Southern' ? 'Southern' : 'Northern';
    const primaryGoal = String(body.context?.primaryGoal || 'Harmony & Sleep').slice(0, 60);
    const constraintLevel = String(body.context?.constraintLevel || 'Rental (Zero Changes)').slice(
      0,
      80
    );
    const rawDeg = Number(body.northDegree);
    const northDegree = Number.isFinite(rawDeg) ? ((rawDeg % 360) + 360) % 360 : 0;
    const expertDebateMode = Boolean(body.expertDebateMode);

    let imageBlock = null;
    if (typeof body.imageBase64 === 'string' && body.imageBase64.trim().length > 0) {
      const cleaned = body.imageBase64.includes(',')
        ? body.imageBase64.split(',')[1] || ''
        : body.imageBase64.trim();

      if (cleaned.length > MAX_BASE64_LENGTH) {
        return new Response(JSON.stringify({ error: 'Uploaded image exceeds 6 MB limit.' }), {
          status: 413,
          headers,
        });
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
      'Client Spatial Profile:',
      `- Property Type: ${propertyType}`,
      `- Hemisphere: ${hemisphere} Hemisphere (${
        hemisphere === 'Southern'
          ? 'peak solar path is to the NORTH; South receives cool indirect light'
          : 'peak solar path is to the SOUTH; North receives cool indirect light'
      })`,
      `- Primary Goal: ${primaryGoal}`,
      `- Constraint Level: ${constraintLevel}`,
      `- Compass North Reference Heading: ${Math.round(northDegree)}°`,
      `- Expert Debate Mode: ${expertDebateMode ? 'ENABLED' : 'Disabled'}`,
      includeFloorPlan
        ? `- Multimodal Floor-Plan Inspection: Image attached. Analyze zones relative to ${Math.round(northDegree)}° North heading.`
        : '',
      '',
      'User Question:',
      question,
    ]
      .filter(Boolean)
      .join('\n');

    const schema = buildResponseSchema(expertDebateMode, includeFloorPlan);
    let aiResult = null;
    let geminiError = null;
    let openRouterError = null;

    // 1. Primary Attempt — Google Gemini (env.GEMINI_API_KEY) with AbortController timeout
    if (geminiApiKey) {
      const geminiRes = await callGeminiWithTimeout(geminiApiKey, promptText, imageBlock, schema);
      if (geminiRes.ok) {
        aiResult = geminiRes;
      } else {
        geminiError = geminiRes;
        console.warn(
          'Gemini primary attempt failed; checking OpenRouter fallback:',
          geminiRes.status,
          geminiRes.detail
        );
      }
    }

    // 2. Automatic Fallback — OpenRouter (env.OPENROUTER_API_KEY)
    if (!aiResult && openRouterApiKey) {
      const orRes = await callOpenRouter(
        openRouterApiKey,
        promptText,
        imageBlock,
        expertDebateMode,
        includeFloorPlan
      );
      if (orRes.ok) {
        aiResult = orRes;
      } else {
        openRouterError = orRes;
        console.error('OpenRouter fallback failed:', orRes.status, orRes.detail);
      }
    }

    if (!aiResult) {
      const bothRateLimited =
        (!geminiApiKey || geminiError?.status === 429) &&
        (!openRouterApiKey || openRouterError?.status === 429);
      const authOnlyFailure =
        (geminiError?.status === 401 || geminiError?.status === 403) &&
        (!openRouterApiKey || openRouterError?.status === 401 || openRouterError?.status === 403);

      let status = 502;
      let code = 'UPSTREAM_ERROR';
      const parts = [];

      if (geminiError) {
        parts.push(`Gemini HTTP ${geminiError.status}${geminiError.detail ? `: ${geminiError.detail}` : ''}`);
      }
      if (openRouterError) {
        parts.push(
          `OpenRouter HTTP ${openRouterError.status}${openRouterError.detail ? `: ${openRouterError.detail}` : ''}`
        );
      }

      if (bothRateLimited) {
        status = 429;
        code = 'QUOTA_EXCEEDED';
      } else if (authOnlyFailure) {
        status = geminiError?.status || openRouterError?.status || 401;
        code = 'KEY_INVALID';
      } else if (geminiError?.timedOut && (!openRouterApiKey || openRouterError?.timedOut)) {
        status = 504;
        code = 'UPSTREAM_TIMEOUT';
      }

      const summary =
        parts.length > 0
          ? `All configured AI providers failed (${parts.join(' | ')}). Please retry shortly.`
          : 'Unable to complete spatial analysis right now. Please retry shortly.';

      return new Response(
        JSON.stringify({
          error: summary,
          code,
        }),
        { status, headers }
      );
    }

    const parsed = aiResult.data;
    let creditsRemaining = null;

    // Deduct 1 credit strictly once after a successful response from either provider (skipped for admin bypass)
    if (
      !creditCheck.adminBypass &&
      creditCheck.kvKey &&
      creditCheck.record &&
      context.env?.CREDITS_KV
    ) {
      const nextCredits = Math.max(0, creditCheck.record.credits - 1);
      creditsRemaining = nextCredits;
      const updatedValue = creditCheck.record.rawObject
        ? JSON.stringify({
            ...creditCheck.record.rawObject,
            credits: nextCredits,
            updatedAt: new Date().toISOString(),
          })
        : String(nextCredits);
      await context.env.CREDITS_KV.put(creditCheck.kvKey, updatedValue);
    }

    return new Response(
      JSON.stringify({
        data: parsed,
        provider: aiResult.provider,
        adminBypass: Boolean(creditCheck.adminBypass),
        isAdmin: Boolean(creditCheck.adminBypass),
        creditsRemaining,
        remainingCredits: creditsRemaining,
      }),
      { status: 200, headers }
    );
  } catch (err) {
    console.error('[functions/api/vaastu] Error:', err instanceof Error ? err.message : err);
    return new Response(
      JSON.stringify({
        error: 'Consultation processing failed on Cloudflare Pages Function.',
      }),
      { status: 500, headers }
    );
  }
}
