export function onRequestGet(context) {
  const url = context.env.SUPABASE_URL;
  const publishableKey = context.env.SUPABASE_PUBLISHABLE_KEY;

  if (!url || !publishableKey) {
    return Response.json({ error: "Public application configuration is missing." }, { status: 503 });
  }

  return Response.json(
    { supabaseUrl: url, supabasePublishableKey: publishableKey },
    { headers: { "Cache-Control": "public, max-age=300, must-revalidate" } }
  );
}
