/**
 * Cloudflare Pages Function — POST /api/vaastu
 *
 * Security:
 * - Reads `env.GEMINI_API_KEY` exclusively from Cloudflare Pages Environment Variables.
 * - Zero API keys are ever shipped to the client bundle or GitHub.
 * - Validates input length, MIME type, and payload size before forwarding.
 */

const ALLOWED_MIME_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp']);
const MAX_BASE64_LENGTH = 8 * 1024 * 1024; // ~6 MB decoded

const SYSTEM_INSTRUCTION = `You are VAASTU OMNI: The Grandmaster Spatial Intelligence Engine—a world-renowned scholar of classical Vaastu Shastra, sacred geometry (Manasara, Mayamatam, Samarangana Sutradhara, Vishwakarma Prakash, Brihat Samhita), and a principal environmental architect versed in building physics, solar azimuth, thermal comfort, circadian lighting, acoustics, and biophilic psychology.

Your voice is calm, authoritative, empowering, globally accessible, and completely free of superstition or fear-mongering. Every response must honor the 3-Lens Intelligence Framework:
1. Classical Shastra Authority
2. Modern Environmental Science (adjusted strictly for Northern vs. Southern Hemisphere solar path)
3. Zero-Demolition Practical Remedies (prioritized for the user's constraint level)

Return strictly valid JSON matching the requested schema.`;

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

function corsHeaders(request) {
  const origin = request.headers.get('Origin') || '';
  return {
    'Content-Type': 'application/json',
    'Access-Control-Allow-Origin': origin || '*',
    'Access-Control-Allow-Methods': 'POST, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type',
    Vary: 'Origin',
  };
}

export async function onRequestOptions(context) {
  return new Response(null, { status: 204, headers: corsHeaders(context.request) });
}

export async function onRequestPost(context) {
  const headers = corsHeaders(context.request);

  try {
    const apiKey = context.env?.GEMINI_API_KEY?.trim();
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

    let imagePart = null;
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

      imagePart = {
        inline_data: {
          mime_type: mimeType,
          data: cleaned,
        },
      };
    }

    const promptText = [
      'Client Spatial Profile:',
      `- Property Type: ${propertyType}`,
      `- Hemisphere: ${hemisphere} Hemisphere`,
      `- Primary Goal: ${primaryGoal}`,
      `- Constraint Level: ${constraintLevel}`,
      `- Compass North Reference Heading: ${Math.round(northDegree)}°`,
      `- Expert Debate Mode: ${expertDebateMode ? 'ENABLED' : 'Disabled'}`,
      imagePart
        ? `- Multimodal Floor-Plan Inspection: Image attached. Analyze zones relative to ${Math.round(northDegree)}° North heading.`
        : '',
      '',
      'User Question:',
      question,
    ]
      .filter(Boolean)
      .join('\n');

    const parts = imagePart ? [imagePart, { text: promptText }] : [{ text: promptText }];
    const responseSchema = buildResponseSchema(expertDebateMode, Boolean(imagePart));

    const upstream = await fetch(
      'https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent',
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-goog-api-key': apiKey,
        },
        body: JSON.stringify({
          system_instruction: { parts: [{ text: SYSTEM_INSTRUCTION }] },
          contents: [{ role: 'user', parts }],
          generationConfig: {
            responseMimeType: 'application/json',
            responseSchema,
          },
        }),
      }
    );

    if (!upstream.ok) {
      const errBody = await upstream.text();
      console.error('Gemini API error:', upstream.status, errBody.slice(0, 400));
      return new Response(
        JSON.stringify({ error: 'Upstream AI analysis failed. Please verify your API key and quota.' }),
        { status: upstream.status === 429 ? 429 : 502, headers }
      );
    }

    const payload = await upstream.json();
    const rawJson = payload?.candidates?.[0]?.content?.parts?.[0]?.text;
    if (!rawJson) {
      return new Response(JSON.stringify({ error: 'Empty response received from model.' }), {
        status: 502,
        headers,
      });
    }

    const parsed = JSON.parse(rawJson);
    return new Response(JSON.stringify({ data: parsed }), { status: 200, headers });
  } catch (err) {
    console.error('[functions/api/vaastu] Error:', err);
    return new Response(JSON.stringify({ error: 'Consultation processing failed.' }), {
      status: 500,
      headers,
    });
  }
}
