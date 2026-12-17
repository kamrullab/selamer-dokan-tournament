export async function onRequestPost(context) {
  const {SUPABASE_URL,SUPABASE_PUBLISHABLE_KEY,RESEND_API_KEY,MAIL_FROM} = context.env;
  if (!SUPABASE_URL || !SUPABASE_PUBLISHABLE_KEY || !RESEND_API_KEY) return Response.json({error:"Email service is not configured."},{status:503});
  const authorization = context.request.headers.get("Authorization") || "";
  if (!authorization.startsWith("Bearer ")) return Response.json({error:"Authentication required."},{status:401});

  const userResponse = await fetch(`${SUPABASE_URL}/auth/v1/user`,{headers:{apikey:SUPABASE_PUBLISHABLE_KEY,Authorization:authorization}});
  if (!userResponse.ok) return Response.json({error:"Invalid admin session."},{status:401});
  const user = await userResponse.json();
  const profileResponse = await fetch(`${SUPABASE_URL}/rest/v1/profiles?id=eq.${encodeURIComponent(user.id)}&select=role`,{headers:{apikey:SUPABASE_PUBLISHABLE_KEY,Authorization:authorization,Accept:"application/json"}});
  const profiles = profileResponse.ok ? await profileResponse.json() : [];
  if (!profiles[0] || !["superadmin","admin","editor"].includes(profiles[0].role)) return Response.json({error:"Administrator access required."},{status:403});

  const body = await context.request.json().catch(() => ({}));
  const email = String(body.email || "").trim().toLowerCase();
  const team = String(body.team || "Registered team").trim();
  const captain = String(body.captain || "Captain").trim();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return Response.json({error:"A valid registration email is required."},{status:400});

  const sendResponse = await fetch("https://api.resend.com/emails",{
    method:"POST",
    headers:{Authorization:`Bearer ${RESEND_API_KEY}`,"Content-Type":"application/json"},
    body:JSON.stringify({
      from:MAIL_FROM || "Selamer Dokan Tournament <no-reply@selamerdokantournament.xyz>",
      to:[email],
      subject:`Registration accepted: ${team}`,
      html:`<div style="font-family:Arial,sans-serif;max-width:600px;margin:auto"><h1 style="color:#3264e8">Registration accepted</h1><p>Hello ${escapeHtml(captain)},</p><p>Your team <strong>${escapeHtml(team)}</strong> has been accepted for the Selamer Dokan Tournament.</p><p>The organisers will contact you with the next steps, fixture details and tournament instructions.</p><p style="margin-top:28px"><strong>Selamer Dokan Tournament</strong><br>Football · Community · Legacy</p></div>`
    })
  });
  if (!sendResponse.ok) return Response.json({error:"Resend rejected the confirmation email."},{status:502});
  return Response.json({sent:true});
}

function escapeHtml(value) {
  return String(value).replace(/[&<>"']/g,character => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"})[character]);
}
