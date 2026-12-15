"use strict";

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
  const players = form.players.value.trim();
  const phoneDigits = phone.replace(/[\s()+-]/g, "");
  const validPhone = /^(?:880)?01[3-9]\d{8}$/.test(phoneDigits);
  const validPlayers = !players || (/^\d+$/.test(players) && +players >= 1 && +players <= 30);

  setError(form.teamName, team.length < 2 ? "Team name must contain at least 2 characters." : "");
  setError(form.captainName, captain.length < 2 ? "Captain name must contain at least 2 characters." : "");
  setError(form.phone, !phone ? "Please enter a phone number." : !validPhone ? "Enter a valid Bangladesh mobile number." : "");
  setError(form.players, !validPlayers ? "Enter a whole number between 1 and 30." : "");

  const firstInvalid = form.querySelector(".invalid input");
  if (firstInvalid) {
    result.hidden = true;
    firstInvalid.focus();
    return;
  }

  const message = [
    "Selamer Dokan Tournament: Season 4 registration",
    "",
    "Team: " + team,
    "Captain: " + captain,
    "Phone: " + phone,
    ...(players ? ["Players: " + players] : [])
  ].join("\n");

  output.value = message;
  result.hidden = false;
  try { await navigator.clipboard.writeText(message); } catch (_) {}
  result.scrollIntoView({ behavior: reduceMotion ? "auto" : "smooth", block: "nearest" });
});

if (form) form.querySelectorAll("input").forEach(input => input.addEventListener("input", () => setError(input, "")));
const year = document.querySelector("#year");
if (year) year.textContent = new Date().getFullYear();

try {
  const adminPreview = JSON.parse(localStorage.getItem("sdt_admin_preview_v1"));
  const publicSettings = adminPreview?.settings;
  if (publicSettings) {
    const latitude = Number(publicSettings.mapLatitude);
    const longitude = Number(publicSettings.mapLongitude);
    if (Number.isFinite(latitude) && Number.isFinite(longitude)) {
      const mapUrl = "https://www.google.com/maps/search/?api=1&query=" + encodeURIComponent(latitude + "," + longitude);
      document.querySelectorAll(".map-link").forEach(link => link.href = mapUrl);
      document.querySelectorAll("[data-map-title]").forEach(element => element.textContent = publicSettings.mapLabel || "Location");
      const latitudeText = Math.abs(latitude) + "° " + (latitude >= 0 ? "N" : "S");
      const longitudeText = Math.abs(longitude) + "° " + (longitude >= 0 ? "E" : "W");
      document.querySelectorAll("[data-map-coordinates]").forEach(element => element.textContent = latitudeText + " · " + longitudeText);
    }
    if (publicSettings.location) {
      document.querySelectorAll("[data-public-address]").forEach(element => element.textContent = publicSettings.location);
    }
  }
} catch (_) {}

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
