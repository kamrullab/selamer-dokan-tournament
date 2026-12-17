"use strict";

if (window.location.hash.includes("access_token=") || window.location.hash.includes("refresh_token=")) {
  const recovery = window.location.hash.includes("type=recovery");
  const destination = recovery ? "/admin?reset=1" : "/admin?invited=1";
  window.location.replace(destination + window.location.hash);
}

const sdtPublicClientPromise = (async () => {
  try {
    const [configResponse, supabaseModule] = await Promise.all([
      fetch("/api/config", {headers:{Accept:"application/json"}}),
      import("https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm")
    ]);
    if (!configResponse.ok) throw new Error("Website data configuration is unavailable.");
    const config = await configResponse.json();
    return supabaseModule.createClient(config.supabaseUrl,config.supabasePublishableKey,{auth:{persistSession:false,autoRefreshToken:false,detectSessionInUrl:false}});
  } catch (error) {
    console.error("Supabase public client:",error);
    return null;
  }
})();

const navButton = document.querySelector(".navbtn");
const navigation = document.querySelector("#nav");
const header = document.querySelector(".header");
const backTop = document.querySelector("#backTop");
const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

function closeNavigation() {
  navigation.classList.remove("open");
  navButton.classList.remove("open");
  document.body.classList.remove("nav-open");
  navButton.setAttribute("aria-expanded", "false");
  navButton.setAttribute("aria-label", "Open navigation");
}

navButton.addEventListener("click", () => {
  const open = navigation.classList.toggle("open");
  navButton.classList.toggle("open", open);
  document.body.classList.toggle("nav-open", open);
  navButton.setAttribute("aria-expanded", String(open));
  navButton.setAttribute("aria-label", open ? "Close navigation" : "Open navigation");
});

navigation.querySelectorAll("a").forEach(link => link.addEventListener("click", closeNavigation));
document.addEventListener("keydown", event => {
  if (event.key === "Escape") closeNavigation();
});
window.addEventListener("resize", () => { if (window.innerWidth > 900) closeNavigation(); });

const sections = [...document.querySelectorAll("main section[id]")];
const menuLinks = [...navigation.querySelectorAll('a[href^="#"]')];
const homeLink = navigation.querySelector('a[href="index.html"]');

function updateScrollUI() {
  header.classList.toggle("scrolled", window.scrollY > 20);
  backTop.classList.toggle("show", window.scrollY > 650);
  const current = [...sections].reverse().find(section => section.getBoundingClientRect().top <= 130);
  menuLinks.forEach(link => link.classList.toggle("active", current && link.hash === "#" + current.id));
  if (homeLink && menuLinks.length) homeLink.classList.toggle("active", !current || current.id === "top");
}

window.addEventListener("scroll", updateScrollUI, { passive: true });
updateScrollUI();
backTop.addEventListener("click", () => window.scrollTo({ top: 0, behavior: reduceMotion ? "auto" : "smooth" }));

const siteFooter = document.querySelector("footer");
if (siteFooter && "IntersectionObserver" in window) {
  const footerObserver = new IntersectionObserver(entries => {
    backTop.classList.toggle("footer-hidden", entries[0].isIntersecting);
  }, { threshold: 0.08 });
  footerObserver.observe(siteFooter);
}

const reveals = document.querySelectorAll(".reveal");
if (reduceMotion || !("IntersectionObserver" in window)) {
  reveals.forEach(item => item.classList.add("visible"));
} else {
  const revealObserver = new IntersectionObserver(entries => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        entry.target.classList.add("visible");
        revealObserver.unobserve(entry.target);
      }
    });
  }, { threshold: 0.12 });
  reveals.forEach(item => revealObserver.observe(item));
}

const avatarColors = ["#f53f8c","#3264e8","#ffb800","#7c4de2","#18a873","#ef5939","#00a6a6"];
function playerNameFrom(info) {
  const copy = info.cloneNode(true);
  copy.querySelector("small")?.remove();
  return copy.textContent.trim();
}
function colorFor(name) {
  const total = [...name].reduce((sum,char) => sum + char.codePointAt(0), 0);
  return avatarColors[total % avatarColors.length];
}
function generatedAvatarSource(name) {
  const background = colorFor(name).slice(1);
  return "https://api.dicebear.com/11.x/avataaars/svg?seed=" + encodeURIComponent(name) + "&topVariant=shortCurly,shortFlat,shortRound,shortWaved,sides,theCaesar,theCaesarAndSidePart&facialHairVariant=beardLight&facialHairProbability=65&clothesVariant=hoodie,shirtCrewNeck,graphicShirt&backgroundColor=" + background + "&size=96";
}
function makeGeneratedAvatar(name) {
  const avatar = document.createElement("div");
  avatar.className = "player-avatar generated-avatar";
  const image = document.createElement("img");
  image.src = generatedAvatarSource(name);
  image.alt = name + " generated young male profile avatar";
  image.loading = "lazy";
  image.addEventListener("error", () => {
    avatar.classList.add("generic-avatar");
    avatar.innerHTML = '<svg viewBox="0 0 64 64" aria-hidden="true"><circle cx="32" cy="23" r="13" fill="currentColor"/><path d="M10 58c2-14 11-21 22-21s20 7 22 21" fill="currentColor"/></svg>';
  }, { once:true });
  avatar.appendChild(image);
  return avatar;
}
document.querySelectorAll(".award li").forEach(row => {
  const info = row.querySelector("span");
  if (!info) return;
  const name = playerNameFrom(info);
  const existingAvatar = row.querySelector(".generated-avatar img");
  if (existingAvatar) return;
  if (row.querySelector(".player-avatar")) return;
  const photo = info.dataset.photo?.trim();
  if (!photo) {
    row.insertBefore(makeGeneratedAvatar(name), info);
    return;
  }
  const avatar = document.createElement("div");
  avatar.className = "player-avatar has-photo";
  const image = document.createElement("img");
  image.src = photo;
  image.alt = name;
  image.loading = "lazy";
  image.addEventListener("error", () => avatar.replaceWith(makeGeneratedAvatar(name)), { once:true });
  avatar.appendChild(image);
  row.insertBefore(avatar, info);
});

const form = document.querySelector("#registrationForm");
const result = document.querySelector("#formResult");
const output = document.querySelector("#messageOutput");

function setError(input, message) {
  const field = input.closest(".field");
  field.classList.toggle("invalid", Boolean(message));
  field.querySelector("small").textContent = message;
  input.setAttribute("aria-invalid", String(Boolean(message)));
}

if (form) form.addEventListener("submit", async event => {
  event.preventDefault();
  const team = form.teamName.value.trim();
  const captain = form.captainName.value.trim();
  const phone = form.phone.value.trim();
  const email = form.email.value.trim().toLowerCase();
  const players = form.players.value.trim();
  const phoneDigits = phone.replace(/\D/g, "").replace(/^00880/, "880");
  const validPhone = /^(?:01|8801)[3-9]\d{8}$/.test(phoneDigits);
  const normalizedPhone = phoneDigits.replace(/^880/, "0");
  const validPlayers = !players || (/^\d+$/.test(players) && +players >= 5 && +players <= 30);
  const validEmail = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);

  setError(form.teamName, team.length < 2 ? "Team name must contain at least 2 characters." : "");
  setError(form.captainName, captain.length < 2 ? "Captain name must contain at least 2 characters." : "");
  setError(form.phone, !phone ? "Please enter a phone number." : !validPhone ? "Enter a valid Bangladesh mobile number." : "");
  setError(form.email, !email ? "Please enter an email address." : !validEmail ? "Enter a valid email address." : "");
  setError(form.players, !validPlayers ? "Enter a whole number between 5 and 30." : "");

  const firstInvalid = form.querySelector(".invalid input");
  if (firstInvalid) {
    result.hidden = true;
    firstInvalid.focus();
    return;
  }

  const submitButton = form.querySelector('button[type="submit"]');
  submitButton.disabled = true;
  submitButton.textContent = "Submitting registration...";
  const client = await sdtPublicClientPromise;
  if (!client) {
    submitButton.disabled = false;
    submitButton.textContent = "Prepare registration →";
    setError(form.teamName,"Online registration is temporarily unavailable. Please try again.");
    return;
  }
  const {data:season} = await client.from("seasons").select("id").eq("slug","season-4").maybeSingle();
  const {error:registrationError} = await client.from("registrations").insert({
    season_id:season?.id || null,
    team_name:team,
    captain_name:captain,
    phone:normalizedPhone,
    email,
    player_count:players ? Number(players) : 11,
    status:"pending"
  });
  submitButton.disabled = false;
  submitButton.textContent = "Prepare registration →";
  if (registrationError) {
    const duplicate = registrationError.code === "23505";
    setError(form.teamName,duplicate ? "This team already has a pending registration." : registrationError.message);
    return;
  }

  const message = [
    "Selamer Dokan Tournament: Season 4 registration",
    "",
    "Team: " + team,
    "Captain: " + captain,
    "Phone: " + phone,
    "Email: " + email,
    ...(players ? ["Players: " + players] : [])
  ].join("\n");

  output.value = message;
  result.querySelector("p").textContent = "Registration submitted successfully and message copied.";
  result.hidden = false;
  try { await navigator.clipboard.writeText(message); } catch (_) {}
  result.scrollIntoView({ behavior: reduceMotion ? "auto" : "smooth", block: "nearest" });
});

if (form) form.querySelectorAll("input").forEach(input => input.addEventListener("input", () => setError(input, "")));
const year = document.querySelector("#year");
if (year) year.textContent = new Date().getFullYear();

async function applyPublicSettings() {
  const client = await sdtPublicClientPromise;
  if (!client) return;
  const {data:settings} = await client.from("site_settings").select("*").eq("id",true).maybeSingle();
  if (settings) {
    const latitude = Number(settings.map_latitude);
    const longitude = Number(settings.map_longitude);
    if (Number.isFinite(latitude) && Number.isFinite(longitude)) {
      const mapUrl = /^https?:\/\//i.test(settings.map_url || "") ? settings.map_url : "https://www.google.com/maps/search/?api=1&query=" + encodeURIComponent(latitude + "," + longitude);
      document.querySelectorAll(".map-link").forEach(link => link.href = mapUrl);
      document.querySelectorAll("[data-map-title]").forEach(element => element.textContent = settings.map_label || "Location");
      const latitudeText = Math.abs(latitude) + "° " + (latitude >= 0 ? "N" : "S");
      const longitudeText = Math.abs(longitude) + "° " + (longitude >= 0 ? "E" : "W");
      document.querySelectorAll("[data-map-coordinates]").forEach(element => element.textContent = latitudeText + " · " + longitudeText);
    }
    if (settings.public_address) {
      document.querySelectorAll("[data-public-address]").forEach(element => element.textContent = settings.public_address);
    }
  }
}
applyPublicSettings();

const publicEsc = value => String(value ?? "").replace(/[&<>"']/g,character => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"})[character]);
const groupRows = (rows,keyFor) => rows.reduce((groups,row) => { const key=keyFor(row); (groups[key] ||= []).push(row); return groups; },{});
async function loadHomeLiveContent() {
  const client = await sdtPublicClientPromise;
  if (!client || !document.body.classList.contains("home-page")) return;
  const [teamResult,sponsorResult,awardResult] = await Promise.all([
    client.from("teams").select("name,season:seasons(name)").eq("status","active").order("name"),
    client.from("sponsors").select("name,website_url").eq("is_active",true).order("sort_order"),
    client.from("awards").select("recipient_name,award_type,photo_url,sort_order,season:seasons(name)").order("sort_order")
  ]);
  const teamGrid = document.querySelector('[data-content="teams"]');
  if (teamGrid && !teamResult.error && teamResult.data.length) {
    const groups = groupRows(teamResult.data,row => row.season?.name || "Other teams");
    teamGrid.innerHTML = Object.entries(groups).map(([season,rows],index) => `<article class="reveal visible"><b class="display">${String(index+1).padStart(2,"0")}</b><h3>${publicEsc(season)}</h3>${rows.map(row => `<p>${publicEsc(row.name)}</p>`).join("")}</article>`).join("");
  }
  const sponsorGrid = document.querySelector('[data-content="sponsors"]');
  if (sponsorGrid && !sponsorResult.error && sponsorResult.data.length) sponsorGrid.innerHTML = sponsorResult.data.map(row => row.website_url ? `<a href="${publicEsc(row.website_url)}" target="_blank" rel="noopener">${publicEsc(row.name)} ↗</a>` : `<span>${publicEsc(row.name)}</span>`).join("");
  const awardGrid = document.querySelector('[data-content="awards"]');
  if (awardGrid && !awardResult.error && awardResult.data.length) {
    const groups = groupRows(awardResult.data,row => row.season?.name || "Awards");
    awardGrid.innerHTML = Object.entries(groups).map(([season,rows]) => `<article class="award reveal visible"><h3 class="display">${publicEsc(season)}</h3><ul>${rows.map(row => { const avatar=row.photo_url || generatedAvatarSource(row.recipient_name); return `<li><div class="player-avatar generated-avatar"><img src="${publicEsc(avatar)}" alt="Profile avatar for ${publicEsc(row.recipient_name)}" loading="lazy"></div><span><small>${publicEsc(row.award_type)}</small>${publicEsc(row.recipient_name)}</span></li>`; }).join("")}</ul></article>`).join("");
  }
}
loadHomeLiveContent();
sdtPublicClientPromise.then(client => {
  if (!client || !document.body.classList.contains("home-page")) return;
  client.channel("sdt-public-live").on("postgres_changes",{event:"*",schema:"public"},() => { applyPublicSettings(); loadHomeLiveContent(); }).subscribe();
});

const footerBottom = document.querySelector(".footer-bottom");
if (footerBottom && !footerBottom.querySelector(".developer-credit")) {
  const developerCredit = document.createElement("span");
  developerCredit.className = "developer-credit";
  developerCredit.innerHTML = '<img src="https://github.com/kamrullab.png?size=96" alt="Kamrul Hossain" loading="lazy"><span>Designed &amp; developed by <a href="developer.html">Kamrul Hossain →</a></span>';
  footerBottom.appendChild(developerCredit);
}

const seasonPopup = document.querySelector("#seasonPopup");
const popupClose = document.querySelector("#popupClose");
const popupRegister = document.querySelector("#popupRegister");

if (seasonPopup && sessionStorage.getItem("sdtPopupClosed") !== "yes") {
  window.setTimeout(() => seasonPopup.classList.add("show"), 1200);
}

function closePopup() {
  seasonPopup.classList.remove("show");
  sessionStorage.setItem("sdtPopupClosed", "yes");
}

if (popupClose) popupClose.addEventListener("click", closePopup);
if (popupRegister) popupRegister.addEventListener("click", closePopup);
