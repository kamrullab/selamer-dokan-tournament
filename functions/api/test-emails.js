const TEST_RECIPIENT = "mr.kamrul61@gmail.com";

export async function onRequestPost(context) {
  const {SUPABASE_URL,SUPABASE_PUBLISHABLE_KEY,RESEND_API_KEY,MAIL_FROM} = context.env;
  if (!SUPABASE_URL || !SUPABASE_PUBLISHABLE_KEY || !RESEND_API_KEY) return Response.json({error:"Email service is not configured."},{status:503});
  const authorization = context.request.headers.get("Authorization") || "";
  if (!authorization.startsWith("Bearer ")) return Response.json({error:"Authentication required."},{status:401});

  const userResponse = await fetch(`${SUPABASE_URL}/auth/v1/user`,{headers:{apikey:SUPABASE_PUBLISHABLE_KEY,Authorization:authorization}});
  if (!userResponse.ok) return Response.json({error:"Invalid admin session."},{status:401});
  const user = await userResponse.json();
  const profileResponse = await fetch(`${SUPABASE_URL}/rest/v1/profiles?id=eq.${encodeURIComponent(user.id)}&select=role,email`,{headers:{apikey:SUPABASE_PUBLISHABLE_KEY,Authorization:authorization,Accept:"application/json"}});
  const profiles = profileResponse.ok ? await profileResponse.json() : [];
  if (profiles[0]?.role !== "superadmin" || String(user.email).toLowerCase() !== TEST_RECIPIENT) return Response.json({error:"Only the protected superadmin can send template tests."},{status:403});

  const previews = [
    ["Registration accepted","Your team is accepted","Team registration has been reviewed and officially accepted.","View tournament website","#f2388a"],
    ["Admin invitation","Join the SDT admin team","You have been invited to help manage Selamer Dokan Tournament.","Accept invitation","#f2388a"],
    ["Password recovery","Reset your password","A secure password reset was requested for your SDT admin account.","Create new password","#3264e8"],
    ["Secure sign-in","Open your admin account","Use a one-time secure link to continue to the SDT admin panel.","Continue securely","#3264e8"],
    ["Account confirmation","Confirm your email","Confirm your email address to activate your SDT account.","Confirm email","#f2388a"],
    ["Email change","Confirm your new email","Confirm the new email address for your SDT admin account.","Confirm new email","#3264e8"],
    ["Security notice","Password changed","The password for your SDT admin account was successfully changed.","Review account","#ffd43b"]
  ];
  const from = MAIL_FROM || "Selamer Dokan Tournament <no-reply@selamerdokantournament.xyz>";
  const batch = previews.map(([label,title,copy,action,color]) => ({
    from,to:[TEST_RECIPIENT],subject:`[TEST] ${label} | Selamer Dokan Tournament`,
    html:previewEmail({label,title,copy,action,color})
  }));
  const response = await fetch("https://api.resend.com/emails/batch",{method:"POST",headers:{Authorization:`Bearer ${RESEND_API_KEY}`,"Content-Type":"application/json"},body:JSON.stringify(batch)});
  if (!response.ok) {
    const detail = await response.json().catch(() => ({}));
    return Response.json({error:detail.message || "Resend rejected the test emails."},{status:502});
  }
  return Response.json({sent:batch.length,recipient:TEST_RECIPIENT});
}

function previewEmail({label,title,copy,action,color}) {
  const buttonText = color === "#ffd43b" ? "#111318" : "#ffffff";
  return `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${title}</title><style>@media(max-width:620px){.shell{width:100%!important}.pad{padding:24px 20px!important}.title{font-size:30px!important}.btn{display:block!important;text-align:center!important}.banner{width:100%!important;max-width:420px!important;height:auto!important}}</style></head><body style="margin:0;background:#eef2ff;font-family:Arial,Helvetica,sans-serif;color:#111318"><div style="display:none;max-height:0;overflow:hidden">SDT email design preview.</div><table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background:#eef2ff"><tr><td align="center" style="padding:24px 12px"><table role="presentation" class="shell" width="600" cellspacing="0" cellpadding="0" style="max-width:600px;background:#fff;border:3px solid #111318;box-shadow:9px 9px 0 ${color}"><tr><td style="background:#111318;padding:18px 22px;color:#ffd43b;font-size:25px;font-weight:900">⚽ SDT <span style="float:right;color:#fff;font-size:11px;letter-spacing:1.5px;padding-top:7px">EMAIL PREVIEW</span></td></tr><tr><td align="center" style="background:#0834d9;padding:0;"><img class="banner" src="https://selamerdokantournament.xyz/assets/images/og-image.png" width="420" alt="Selamer Dokan Tournament" style="display:block;width:70%;max-width:420px;height:auto;margin:0 auto;border:0"></td></tr><tr><td class="pad" style="padding:34px 38px 40px"><div style="color:#3264e8;font-size:12px;font-weight:800;letter-spacing:2px;text-transform:uppercase">${label}</div><h1 class="title" style="font-size:38px;line-height:1.08;margin:12px 0 18px">${title}</h1><p style="color:#4d5566;font-size:16px;line-height:1.65;margin:0 0 26px">${copy}</p><a class="btn" href="https://selamerdokantournament.xyz/admin" style="display:inline-block;background:${color};color:${buttonText};text-decoration:none;font-size:16px;font-weight:800;padding:15px 22px;border:2px solid #111318;box-shadow:4px 4px 0 #111318">${action} →</a><p style="color:#778196;font-size:12px;line-height:1.6;margin:26px 0 0">Preview only. No account or registration action was performed.</p></td></tr><tr><td style="background:#111318;color:#aeb8ce;text-align:center;padding:20px;font-size:12px;line-height:1.7"><strong style="color:#fff">Selamer Dokan Tournament</strong><br>Noakhali, Bangladesh · <span style="color:#ffd43b">Football · Community · Legacy</span></td></tr></table></td></tr></table></body></html>`;
}
