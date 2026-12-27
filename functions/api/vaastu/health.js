/**
 * Cloudflare Pages Function — GET /api/vaastu/health
 *
 * Returns whether GEMINI_API_KEY is configured in Cloudflare Pages
 * Environment Variables without ever exposing the key value.
 */
export async function onRequestGet(context) {
  const configured = Boolean(context.env?.GEMINI_API_KEY?.trim());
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
