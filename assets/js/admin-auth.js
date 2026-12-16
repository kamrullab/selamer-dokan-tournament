"use strict";

(async () => {
  const authPanel = document.querySelector("#adminAuth");
  const loginForm = document.querySelector("#adminLoginForm");
  const emailInput = document.querySelector("#adminLoginEmail");
  const message = document.querySelector("#adminAuthMessage");
  const signOutButton = document.querySelector("#adminSignOut");
  const usersTable = document.querySelector("#adminUsersTable");
  const refreshUsersButton = document.querySelector("#refreshUsers");
  const inviteForm = document.querySelector("#adminInviteForm");
  const inviteEmail = document.querySelector("#adminInviteEmail");
  const inviteRole = document.querySelector("#adminInviteRole");
  const inviteMessage = document.querySelector("#adminInviteMessage");

  const escapeHtml = value => String(value ?? "").replace(/[&<>"']/g, character => ({
    "&":"&amp;", "<":"&lt;", ">":"&gt;", '"':"&quot;", "'":"&#39;"
  })[character]);

  function setMessage(text, isError = false) {
    message.textContent = text;
    message.style.color = isError ? "#b42318" : "";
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
      if (!email) return;
      loginForm.querySelector("button").disabled = true;
      setMessage("Sending your secure sign-in link...");
      const redirectTo = `${window.location.origin}${window.location.pathname}`;
      const { error } = await client.auth.signInWithOtp({ email, options:{ emailRedirectTo:redirectTo, shouldCreateUser:true } });
      loginForm.querySelector("button").disabled = false;
      setMessage(error ? error.message : "Check your email and open the secure sign-in link.", Boolean(error));
    });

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
        const redirectTo = `${window.location.origin}${window.location.pathname}`;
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
  } catch (error) {
    showLogin(error.message || "Admin authentication could not be started.", true);
  }
})();
