/**
 * Cloudflare Pages Function — POST /api/vaastu
 *
 * Uses the Google Gemini Interactions REST API (`v1beta/interactions`) with
 * `gemini-helium`, matching the local Express backend (`server.ts`).
 *
 * Security:
 * - Reads `env.GEMINI_API_KEY` exclusively from Cloudflare Pages Environment Variables.
 * - Never exposes or echoes the API key in responses or logs.
 * - Validates input length, MIME type, and payload size before forwarding.
 */

const ALLOWED_MIME_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp']);
const MAX_BASE64_LENGTH = 8 * 1024 * 1024; // ~6 MB decoded
const ADMIN_EMAIL = 'samarjeetjamwal@gmail.com';
const RAZORPAY_PAYMENT_URL = 'https://rzp.io/rzp/yI4WTkN';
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

function extractErrorDetail(errText) {
  try {
    const parsed = JSON.parse(errText);
    const msg = parsed?.error?.message || parsed?.message || '';
    if (typeof msg === 'string' && msg.trim()) {
      return msg.trim().slice(0, 240);
    }
  } catch {
    // Non-JSON upstream error body
  }
  return errText.replace(/\s+/g, ' ').trim().slice(0, 200);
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
    const apiKey = cleanApiKey(context.env?.GEMINI_API_KEY);
    if (!apiKey) {
      return new Response(
        JSON.stringify({
          error: 'GEMINI_API_KEY is not configured in Cloudflare Pages Environment Variables.',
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

    const upstream = await fetch(
      'https://generativelanguage.googleapis.com/v1beta/interactions',
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-goog-api-key': apiKey,
        },
        body: JSON.stringify({
          model: 'gemini-helium',
          system_instruction: SYSTEM_INSTRUCTION,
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
        }),
      }
    );

    if (!upstream.ok) {
      const errBody = await upstream.text();
      const detail = extractErrorDetail(errBody);
      // Redact any accidental key fragment just in case
      const safeDetail = detail.replace(/AIza[0-9A-Za-z_-]{10,}/g, '[REDACTED]');
      console.error('Gemini API error:', upstream.status, safeDetail);

      let userMessage;
      let status = 502;
      let code = 'UPSTREAM_ERROR';

      if (upstream.status === 401 || upstream.status === 403) {
        status = upstream.status;
        code = 'KEY_INVALID';
        userMessage = `Gemini API authentication failed (HTTP ${upstream.status}). Check that GEMINI_API_KEY is valid and has no HTTP-referrer restrictions blocking Cloudflare server requests.`;
      } else if (upstream.status === 404) {
        status = 502;
        code = 'MODEL_NOT_FOUND';
        userMessage = `Gemini endpoint or model not found (HTTP 404): ${safeDetail || 'Verify the model name and API version.'}`;
      } else if (upstream.status === 429) {
        status = 429;
        code = 'QUOTA_EXCEEDED';
        userMessage = `Gemini API rate limit or quota reached (HTTP 429): ${safeDetail || 'Please wait a minute or check billing/quota limits in Google AI Studio.'}`;
      } else if (upstream.status === 400) {
        status = 400;
        code = 'BAD_REQUEST';
        userMessage = `Gemini API rejected the request (HTTP 400): ${safeDetail || 'Please check the API key format and request payload.'}`;
      } else {
        userMessage = `Gemini API returned HTTP ${upstream.status}: ${safeDetail || 'Temporary upstream issue. Please retry.'}`;
      }

      return new Response(
        JSON.stringify({
          error: userMessage,
          code,
          upstreamStatus: upstream.status,
        }),
        { status, headers }
      );
    }

    const payload = await upstream.json();
    const rawJson = extractOutputText(payload);
    if (!rawJson) {
      return new Response(JSON.stringify({ error: 'Empty response received from Gemini model.' }), {
        status: 502,
        headers,
      });
    }

    const parsed = JSON.parse(rawJson);
    let creditsRemaining = null;

    // Deduct 1 credit strictly after a successful Gemini response (skipped for admin bypass)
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
        adminBypass: Boolean(creditCheck.adminBypass),
        creditsRemaining,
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
