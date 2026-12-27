/**
 * Cloudflare Pages Function — GET /api/vaastu/health
 *
 * Returns whether GEMINI_API_KEY is configured in Cloudflare Pages
 * Environment Variables without ever exposing the key value.
 */
function cleanApiKey(raw) {
  if (typeof raw !== 'string') return '';
  return raw.trim().replace(/^['"]|['"]$/g, '').trim();
}

export async function onRequestGet(context) {
  const configured = Boolean(cleanApiKey(context.env?.GEMINI_API_KEY));
  return new Response(
    JSON.stringify({
      configured,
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
