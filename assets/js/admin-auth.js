"use strict";

(async () => {
  const authPanel = document.querySelector("#adminAuth");
  const loginForm = document.querySelector("#adminLoginForm");
  const emailInput = document.querySelector("#adminLoginEmail");
  const passwordInput = document.querySelector("#adminLoginPassword");
  const message = document.querySelector("#adminAuthMessage");
  const forgotButton = document.querySelector("#forgotPasswordButton");
  const activateButton = document.querySelector("#activateAccountButton");
  const signOutButton = document.querySelector("#adminSignOut");
  const usersTable = document.querySelector("#adminUsersTable");
  const refreshUsersButton = document.querySelector("#refreshUsers");
  const inviteForm = document.querySelector("#adminInviteForm");
  const inviteEmail = document.querySelector("#adminInviteEmail");
  const inviteRole = document.querySelector("#adminInviteRole");
  const inviteMessage = document.querySelector("#adminInviteMessage");
  const flowModal = document.querySelector("#authFlowModal");
  const flowTitle = document.querySelector("#authFlowTitle");
  const flowText = document.querySelector("#authFlowText");
  const flowClose = document.querySelector("#authFlowClose");
  const flowContinue = document.querySelector("#authFlowContinue");
  const forgotForm = document.querySelector("#forgotPasswordForm");
  const forgotEmail = document.querySelector("#forgotPasswordEmail");
  const newPasswordForm = document.querySelector("#newPasswordForm");
  const newPassword = document.querySelector("#newPassword");
  const confirmNewPassword = document.querySelector("#confirmNewPassword");

  const escapeHtml = value => String(value ?? "").replace(/[&<>"']/g, character => ({
    "&":"&amp;", "<":"&lt;", ">":"&gt;", '"':"&quot;", "'":"&#39;"
  })[character]);

  function setMessage(text, isError = false) {
    message.textContent = text;
    message.style.color = isError ? "#b42318" : "";
  }

  function openAuthFlow(mode, title, text) {
    flowTitle.textContent = title;
    flowText.textContent = text;
    forgotForm.hidden = mode !== "forgot";
    newPasswordForm.hidden = mode !== "password";
    flowContinue.hidden = mode !== "status";
    flowClose.hidden = mode === "password";
    flowModal.hidden = false;
    if (mode === "forgot") setTimeout(() => forgotEmail.focus(), 50);
    if (mode === "password") setTimeout(() => newPassword.focus(), 50);
  }

  function closeAuthFlow() {
    flowModal.hidden = true;
    forgotForm.reset();
    newPasswordForm.reset();
  }

  function showLogin(text, isError = false) {
    document.body.classList.add("auth-pending");
    authPanel.hidden = false;
    signOutButton.hidden = true;
    if (text) setMessage(text, isError);
  }

  function showDashboard(profile) {
    authPanel.hidden = true;
    document.body.classList.remove("auth-pending");
    signOutButton.hidden = false;

    const userCard = document.querySelector(".admin-user");
    if (userCard) {
      const initials = (profile.full_name || profile.email || "Admin").split(/\s+/).map(part => part[0]).join("").slice(0,2).toUpperCase();
      userCard.querySelector("span").textContent = initials;
      userCard.querySelector("b").textContent = "Administrator";
      userCard.querySelector("small").textContent = profile.email || "Secure session";
    }

    if (profile.role === "superadmin") {
      document.querySelectorAll(".superadmin-only").forEach(element => { element.hidden = false; });
      loadUsers();
    }
  }

  async function loadUsers() {
    if (!usersTable || !window.sdtAdminProfile || window.sdtAdminProfile.role !== "superadmin") return;
    usersTable.innerHTML = '<tr><td colspan="5">Loading users...</td></tr>';
    const { data, error } = await window.sdtSupabase
      .from("profiles")
      .select("id,email,full_name,role,created_at")
      .neq("role", "superadmin")
      .order("created_at", { ascending:false });

    if (error) {
      usersTable.innerHTML = `<tr><td colspan="5">${escapeHtml(error.message)}</td></tr>`;
      return;
    }

    const { data:invitations, error:invitationError } = await window.sdtSupabase
      .from("admin_invitations")
      .select("id,email,role,status,created_at")
      .eq("status", "pending")
      .order("created_at", { ascending:false });

    if (invitationError) {
      usersTable.innerHTML = `<tr><td colspan="5">${escapeHtml(invitationError.message)}</td></tr>`;
      return;
    }

    if (!data.length && !invitations.length) {
      usersTable.innerHTML = '<tr><td colspan="5">No other users have signed in yet.</td></tr>';
      return;
    }

    const userRows = data.map(user => `
      <tr>
        <td><strong>${escapeHtml(user.full_name || "Unnamed user")}</strong></td>
        <td><span class="user-email">${escapeHtml(user.email || "No email")}</span></td>
        <td><span class="role-pill ${escapeHtml(user.role)}">${escapeHtml(user.role)}</span></td>
        <td>${new Date(user.created_at).toLocaleDateString()}</td>
        <td><select class="user-role-select" data-user-id="${escapeHtml(user.id)}" aria-label="Access for ${escapeHtml(user.email)}"><option value="viewer" ${user.role === "viewer" ? "selected" : ""}>Viewer</option><option value="editor" ${user.role === "editor" ? "selected" : ""}>Editor</option><option value="admin" ${user.role === "admin" ? "selected" : ""}>Admin</option></select></td>
      </tr>`).join("");
    const invitationRows = invitations.map(invitation => `
      <tr>
        <td><strong>Invitation pending</strong></td>
        <td><span class="user-email">${escapeHtml(invitation.email)}</span></td>
        <td><span class="role-pill ${escapeHtml(invitation.role)}">${escapeHtml(invitation.role)}</span></td>
        <td>${new Date(invitation.created_at).toLocaleDateString()}</td>
        <td><span class="invite-status">Waiting for sign-in</span></td>
      </tr>`).join("");
    usersTable.innerHTML = userRows + invitationRows;

    usersTable.querySelectorAll(".user-role-select").forEach(select => {
      select.addEventListener("change", async () => {
        select.disabled = true;
        const { error: roleError } = await window.sdtSupabase.rpc("set_user_role", {
          target_user_id: select.dataset.userId,
          new_role: select.value
        });
        if (roleError) alert(roleError.message);
        await loadUsers();
      });
    });
  }

  try {
    if (!window.supabase?.createClient) throw new Error("The secure login library could not be loaded.");
    const configResponse = await fetch("/api/config", { headers:{ "Accept":"application/json" } });
    if (!configResponse.ok) throw new Error("Cloudflare application variables are unavailable.");
    const config = await configResponse.json();
    const client = window.supabase.createClient(config.supabaseUrl, config.supabasePublishableKey, {
      auth:{ persistSession:true, autoRefreshToken:true, detectSessionInUrl:true }
    });
    window.sdtSupabase = client;

    loginForm.addEventListener("submit", async event => {
      event.preventDefault();
      const email = emailInput.value.trim().toLowerCase();
      const password = passwordInput.value;
      if (!email || !password) return;
      loginForm.querySelector("button").disabled = true;
      setMessage("Confirming your secure login...");
      const { error } = await client.auth.signInWithPassword({ email, password });
      loginForm.querySelector("button").disabled = false;
      if (error) {
        setMessage(error.message, true);
        return;
      }
      openAuthFlow("status", "Login confirmed", "Your identity has been verified. Continue to the protected dashboard.");
      flowContinue.onclick = () => window.location.reload();
    });

    forgotButton.addEventListener("click", () => {
      forgotEmail.value = emailInput.value.trim();
      openAuthFlow("forgot", "Reset your password", "Enter your account email. Supabase will send a secure password-reset link.");
    });

    activateButton.addEventListener("click", async () => {
      const email = emailInput.value.trim().toLowerCase();
      if (!email) {
        setMessage("Enter your authorised email first.", true);
        emailInput.focus();
        return;
      }
      activateButton.disabled = true;
      setMessage("Sending your account activation link...");
      const redirectTo = `${window.location.origin}${window.location.pathname}?invited=1`;
      const { error } = await client.auth.signInWithOtp({ email, options:{ emailRedirectTo:redirectTo, shouldCreateUser:true } });
      activateButton.disabled = false;
      openAuthFlow("status", error ? "Activation failed" : "Activation email sent", error ? error.message : "Open the secure link in your email, then create your password.");
      flowContinue.onclick = closeAuthFlow;
    });

    forgotForm.addEventListener("submit", async event => {
      event.preventDefault();
      const email = forgotEmail.value.trim().toLowerCase();
      const button = forgotForm.querySelector("button");
      button.disabled = true;
      flowText.textContent = "Sending the secure reset link...";
      const redirectTo = `${window.location.origin}${window.location.pathname}?reset=1`;
      const { error } = await client.auth.resetPasswordForEmail(email, { redirectTo });
      button.disabled = false;
      openAuthFlow("status", error ? "Reset request failed" : "Reset email sent", error ? error.message : "Check your email and open the password-reset link to continue.");
      flowContinue.onclick = closeAuthFlow;
    });

    newPasswordForm.addEventListener("submit", async event => {
      event.preventDefault();
      const password = newPassword.value;
      if (password !== confirmNewPassword.value) {
        flowText.textContent = "The two passwords do not match.";
        return;
      }
      if (password.length < 8 || !/[a-z]/.test(password) || !/[A-Z]/.test(password) || !/[0-9]/.test(password)) {
        flowText.textContent = "Use at least 8 characters with uppercase, lowercase and a number.";
        return;
      }
      const button = newPasswordForm.querySelector("button");
      button.disabled = true;
      flowText.textContent = "Saving your new password securely...";
      const { error } = await client.auth.updateUser({ password });
      button.disabled = false;
      if (error) {
        flowText.textContent = error.message;
        return;
      }
      history.replaceState({}, document.title, window.location.pathname);
      openAuthFlow("status", "Password saved", "Your password has been updated. You can now use email and password for future logins.");
      flowContinue.onclick = () => window.location.reload();
    });

    flowClose.addEventListener("click", closeAuthFlow);
    flowModal.addEventListener("click", event => { if (event.target === flowModal && !flowClose.hidden) closeAuthFlow(); });

    signOutButton.addEventListener("click", async () => {
      await client.auth.signOut();
      window.location.reload();
    });
    refreshUsersButton?.addEventListener("click", loadUsers);
    inviteForm?.addEventListener("submit", async event => {
      event.preventDefault();
      const targetEmail = inviteEmail.value.trim().toLowerCase();
      const targetRole = inviteRole.value;
      if (!targetEmail) return;
      const submitButton = inviteForm.querySelector('button[type="submit"]');
      submitButton.disabled = true;
      inviteMessage.textContent = "Creating secure invitation...";
      inviteMessage.style.color = "";

      const { error:inviteError } = await client.rpc("invite_admin", {
        target_email:targetEmail,
        target_role:targetRole
      });

      if (!inviteError) {
        const redirectTo = `${window.location.origin}${window.location.pathname}?invited=1`;
        const { error:emailError } = await client.auth.signInWithOtp({
          email:targetEmail,
          options:{ emailRedirectTo:redirectTo, shouldCreateUser:true }
        });
        if (emailError) {
          inviteMessage.textContent = `Access saved, but the email could not be sent: ${emailError.message}`;
          inviteMessage.style.color = "#b42318";
        } else {
          inviteMessage.textContent = `Invitation sent to ${targetEmail}.`;
          inviteForm.reset();
        }
      } else {
        inviteMessage.textContent = inviteError.message;
        inviteMessage.style.color = "#b42318";
      }
      submitButton.disabled = false;
      await loadUsers();
    });

    const { data:{ session } } = await client.auth.getSession();
    if (!session) {
      showLogin();
      return;
    }

    const { data:profile, error:profileError } = await client
      .from("profiles")
      .select("id,email,full_name,role")
      .eq("id", session.user.id)
      .single();

    if (profileError || !profile || !["superadmin","admin","editor"].includes(profile.role)) {
      await client.auth.signOut();
      showLogin("This account does not have dashboard access. Ask the superadmin to approve it.", true);
      return;
    }

    window.sdtAdminProfile = profile;
    showDashboard(profile);
    const flow = new URLSearchParams(window.location.search);
    if (flow.has("reset")) {
      openAuthFlow("password", "Create a new password", "Your reset link is confirmed. Choose a new password to finish recovery.");
    } else if (flow.has("invited")) {
      openAuthFlow("password", "Finish account setup", "Your email is confirmed. Create a password for future dashboard logins.");
    }
  } catch (error) {
    showLogin(error.message || "Admin authentication could not be started.", true);
  }
})();
