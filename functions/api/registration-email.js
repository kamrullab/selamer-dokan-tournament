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
      subject:`Your team is accepted | ${team}`,
      html:registrationAcceptedEmail({captain,team})
    })
  });
  if (!sendResponse.ok) return Response.json({error:"Resend rejected the confirmation email."},{status:502});
  return Response.json({sent:true});
}

function escapeHtml(value) {
  return String(value).replace(/[&<>"']/g,character => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"})[character]);
}

function registrationAcceptedEmail({captain,team}) {
  const safeCaptain = escapeHtml(captain);
  const safeTeam = escapeHtml(team);
  return `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Registration accepted</title>
<style>@media only screen and (max-width:620px){.email-shell{width:100%!important}.email-pad{padding:24px 20px!important}.email-title{font-size:30px!important;line-height:1.08!important}.email-button{display:block!important;text-align:center!important}.team-card{font-size:20px!important}.email-banner{width:100%!important;max-width:420px!important;height:auto!important}}</style></head>
<body style="margin:0;padding:0;background:#eef2ff;color:#111318;font-family:Arial,Helvetica,sans-serif;-webkit-text-size-adjust:100%;">
<div style="display:none;max-height:0;overflow:hidden;opacity:0;">${safeTeam} has been accepted for Selamer Dokan Tournament.</div>
<table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="background:#eef2ff;"><tr><td align="center" style="padding:24px 12px;">
<table role="presentation" class="email-shell" width="600" cellspacing="0" cellpadding="0" border="0" style="width:600px;max-width:600px;background:#fff;border:3px solid #111318;box-shadow:9px 9px 0 #f2388a;">
<tr><td style="background:#111318;padding:18px 22px;"><table role="presentation" width="100%"><tr><td style="font-size:25px;font-weight:900;color:#ffd43b;letter-spacing:-1px;">⚽ SDT</td><td align="right" style="font-size:12px;font-weight:700;color:#fff;letter-spacing:1.5px;text-transform:uppercase;">Season 4</td></tr></table></td></tr>
<tr><td align="center" style="background:#0834d9;padding:0;"><img class="email-banner" src="https://selamerdokantournament.xyz/assets/images/og-image.png" width="420" alt="Selamer Dokan Tournament" style="display:block;width:70%;max-width:420px;height:auto;margin:0 auto;border:0;"></td></tr>
<tr><td class="email-pad" style="padding:34px 38px 38px;">
<div style="color:#3264e8;font-size:12px;font-weight:800;letter-spacing:2px;text-transform:uppercase;margin-bottom:12px;">Registration update</div>
<h1 class="email-title" style="margin:0 0 18px;font-size:40px;line-height:1.05;letter-spacing:-1.5px;color:#111318;">You are in!</h1>
<p style="margin:0 0 16px;font-size:17px;line-height:1.65;color:#4d5566;">Hello ${safeCaptain},</p>
<p style="margin:0 0 22px;font-size:17px;line-height:1.65;color:#4d5566;">Your team registration has been reviewed and officially accepted.</p>
<div class="team-card" style="background:#ffd43b;border:2px solid #111318;padding:18px 20px;margin:0 0 24px;font-size:24px;font-weight:900;color:#111318;box-shadow:5px 5px 0 #111318;">${safeTeam}</div>
<p style="margin:0 0 26px;font-size:16px;line-height:1.65;color:#4d5566;">The organisers will contact you with fixture details, match instructions, and the next steps. Please keep this email for your records.</p>
<a class="email-button" href="https://selamerdokantournament.xyz/fixtures" style="display:inline-block;background:#f2388a;color:#fff;text-decoration:none;font-size:16px;font-weight:800;padding:15px 22px;border:2px solid #111318;box-shadow:4px 4px 0 #111318;">Visit tournament website →</a>
</td></tr>
<tr><td style="background:#111318;padding:22px;text-align:center;color:#aeb8ce;font-size:12px;line-height:1.7;"><strong style="color:#fff;">Selamer Dokan Tournament</strong><br>Noakhali, Bangladesh<br><span style="color:#ffd43b;">Football · Community · Legacy</span><br><br>This is an automated registration update. Please do not reply.</td></tr>
</table></td></tr></table></body></html>`;
}
