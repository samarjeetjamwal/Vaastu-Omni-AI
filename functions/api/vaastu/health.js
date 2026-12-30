/**
 * Cloudflare Pages Function — GET /api/vaastu/health
 *
 * Returns whether GEMINI_API_KEY and CREDITS_KV are configured in Cloudflare
 * Pages without ever exposing secret values.
 */
function cleanApiKey(raw) {
  if (typeof raw !== 'string') return '';
  return raw.trim().replace(/^['"]|['"]$/g, '').trim();
}

export async function onRequestGet(context) {
  const configured = Boolean(cleanApiKey(context.env?.GEMINI_API_KEY));
  const creditsRequired = Boolean(context.env?.CREDITS_KV);
  return new Response(
    JSON.stringify({
      configured,
      creditsRequired,
      runtime: 'cloudflare-pages',
    }),
    {
      status: 200,
      headers: {
        'Content-Type': 'application/json',
        'Cache-Control': 'no-store',
      },
    }
  );
}
