"use strict";

const STORAGE_KEY = "sdt_admin_preview_v1";
const seedData = {
  seasons: [
    {id:"se1",name:"Season 1",startDate:"2024-01-10",endDate:"2024-02-10",status:"Completed",registration:"Closed"},
    {id:"se2",name:"Season 2",startDate:"2025-01-10",endDate:"2025-02-12",status:"Completed",registration:"Closed"},
    {id:"se3",name:"Season 3",startDate:"2026-01-10",endDate:"2026-02-12",status:"Completed",registration:"Closed"},
    {id:"se4",name:"Season 4",startDate:"",endDate:"",status:"Upcoming",registration:"Open"}
  ],
  teams: [
    {id:"t1",name:"Team Dominators",captain:"Rifat Rahman Roki",season:"Season 3",status:"Active"},
    {id:"t2",name:"Fire OSB",captain:"Md Shanto",season:"Season 3",status:"Active"},
    {id:"t3",name:"Bangla Tiger",captain:"Reshan Rupom",season:"Season 2",status:"Inactive"},
    {id:"t4",name:"Fighter Boys",captain:"Md Sojib",season:"Season 3",status:"Active"}
  ],
  players: [
    {id:"p1",name:"Rifat Rahman Roki",team:"Team Dominators",position:"Forward",season:"Season 3",shirt:"10"},
    {id:"p2",name:"Md Shanto",team:"Fire OSB",position:"Midfielder",season:"Season 3",shirt:"8"},
    {id:"p3",name:"Mostakim Mahmud Rauf",team:"Fire OSB",position:"Goalkeeper",season:"Season 3",shirt:"1"},
    {id:"p4",name:"Md Sojib",team:"Bangla Tiger",position:"Forward",season:"Season 2",shirt:"9"}
  ],
  fixtures: [
    {id:"f1",home:"Team Dominators",away:"Fire OSB",date:"2027-01-10",time:"15:30",venue:"Selamer Dokan Field",season:"Season 4",status:"Upcoming"},
    {id:"f2",home:"Fighter Boys",away:"Bangla Tiger",date:"2027-01-11",time:"16:30",venue:"Selamer Dokan Field",season:"Season 4",status:"Upcoming"}
  ],
  results: [
    {id:"r1",home:"Team Dominators",away:"Fire OSB",homeScore:"3",awayScore:"1",season:"Season 3",date:"2026-02-12"},
    {id:"r2",home:"Fighter Boys",away:"Power Of DJB",homeScore:"2",awayScore:"2",season:"Season 3",date:"2026-02-11"}
  ],
  awards: [
    {id:"a1",recipient:"Rifat Rahman Roki",award:"Man of the match",team:"Team Dominators",season:"Season 3"},
    {id:"a2",recipient:"Md Shanto",award:"Player of the tournament",team:"Fire OSB",season:"Season 3"},
    {id:"a3",recipient:"Mostakim Mahmud Rauf",award:"Best goalkeeper",team:"Fire OSB",season:"Season 3"}
  ],
  news: [
    {id:"n1",title:"Team registration is open",category:"Season 4",body:"Get your squad ready and submit the registration form on our website.",status:"Published",date:"2026-12-15"},
    {id:"n2",title:"Fixtures coming soon",category:"Tournament update",body:"The official match schedule will be published after teams are confirmed.",status:"Draft",date:"2026-12-14"},
    {id:"n3",title:"Thank you to our sponsors",category:"Community",body:"SDT is made possible by the supporters and partners of Selamer Dokan.",status:"Published",date:"2026-12-10"}
  ],
  gallery: [
    {id:"g1",title:"The first kick-off",season:"Season 1"},
    {id:"g2",title:"Rivalries grow",season:"Season 2"},
    {id:"g3",title:"Champions again",season:"Season 3"},
    {id:"g4",title:"Faces in the crowd",season:"Community"}
  ],
  sponsors: [
    {id:"s1",name:"Shaiful Islam Nipu",type:"Official sponsor"},
    {id:"s2",name:"Al Shiblu Noman",type:"Official sponsor"},
    {id:"s3",name:"Nayem Islam",type:"Official sponsor"},
    {id:"s4",name:"Ahsan Ahmmed",type:"Official sponsor"},
    {id:"s5",name:"Md Rasel",type:"Official sponsor"},
    {id:"s6",name:"Md Riaz",type:"Official sponsor"},
    {id:"s7",name:"Yeasin Arafat Rakib",type:"Official sponsor"}
  ],
  registrations: [
    {id:"q1",team:"Noakhali Strikers",captain:"Sakib Hasan",phone:"01700000001",players:"12",status:"Pending"},
    {id:"q2",team:"Mirwarishpur XI",captain:"Arif Hossain",phone:"01700000002",players:"11",status:"Pending"},
    {id:"q3",team:"Young Warriors",captain:"Tanvir Ahmed",phone:"01700000003",players:"14",status:"Pending"}
  ],
  settings:{tournamentName:"Selamer Dokan Tournament",currentSeason:"Season 4",registrationOpen:"true",facebook:"https://facebook.com/selamerdokantournament",location:"Selamer Dokan, Mirwarishpur, Begumganj, Noakhali, Bangladesh",mapLabel:"Noakhali",mapUrl:"",mapLatitude:"22.8696",mapLongitude:"91.0995",contactPhone:""}
};

let state = {
  seasons:[], teams:[], players:[], fixtures:[], results:[], awards:[], news:[], gallery:[], sponsors:[], registrations:[], healthChecks:[],
  settings:structuredClone(seedData.settings)
};
const save = () => {};
const esc = value => String(value ?? "").replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const uid = prefix => prefix + Date.now().toString(36);
const titleCase = value => String(value || "").replace(/\b\w/g, letter => letter.toUpperCase());
const slugify = value => String(value || "item").toLowerCase().trim().replace(/[^a-z0-9]+/g,"-").replace(/^-|-$/g,"") || "item";
const seasonId = name => state.seasons.find(item => item.name === name)?.id || null;
const teamId = (name, season = "") => state.teams.find(item => item.name === name && (!season || item.season === season))?.id || state.teams.find(item => item.name === name)?.id || null;
let remoteLoading = false;

const schemas = {
  seasons:{title:"season",fields:[["name","Season name","text",true],["startDate","Start date","date",false],["endDate","End date","date",false],["status","Status","select",true,["Upcoming","Active","Completed"]],["registration","Registration","select",true,["Open","Closed"]]]},
  teams:{title:"team",fields:[["name","Team name","text",true],["captain","Captain name","text",true],["season","Season","select",true,["Season 1","Season 2","Season 3","Season 4"]],["status","Status","select",true,["Active","Inactive"]]]},
  players:{title:"player",fields:[["name","Player name","text",true],["team","Team","text",true],["position","Position","select",true,["Goalkeeper","Defender","Midfielder","Forward"]],["season","Season","select",true,["Season 1","Season 2","Season 3","Season 4"]],["shirt","Shirt number","number",false]]},
  fixtures:{title:"fixture",fields:[["home","Home team","text",true],["away","Away team","text",true],["date","Match date","date",true],["time","Kick-off time","time",true],["venue","Venue","text",true],["season","Season","select",true,["Season 4"]],["status","Status","select",true,["Upcoming","Postponed"]]]},
  results:{title:"result",fields:[["home","Home team","text",true],["away","Away team","text",true],["homeScore","Home score","number",true],["awayScore","Away score","number",true],["season","Season","select",true,["Season 1","Season 2","Season 3","Season 4"]],["date","Match date","date",true]]},
  awards:{title:"award",fields:[["recipient","Recipient","text",true],["award","Award","select",true,["Champion","Runner-up","Man of the match","Player of the tournament","Best goalkeeper","Top scorer"]],["team","Team","text",true],["season","Season","select",true,["Season 1","Season 2","Season 3","Season 4"]],["photo","Profile photo URL","url",false]]},
  news:{title:"news post",fields:[["title","Post title","text",true],["category","Category","text",true],["date","Publish date","date",true],["status","Status","select",true,["Draft","Published"]],["body","Summary","textarea",true]]},
  gallery:{title:"gallery item",fields:[["title","Photo title","text",true],["season","Album / season","select",true,["Season 1","Season 2","Season 3","Season 4","Community","Awards"]],["image","Image URL","url",true],["alt","Image description","text",true]]},
  sponsors:{title:"sponsor",fields:[["name","Sponsor name","text",true],["type","Sponsor type","select",true,["Official sponsor","Title sponsor","Community partner"]],["logo","Logo URL","url",false],["website","Website URL","url",false]]}
};

function formatKickoff(value) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return {date:"",time:""};
  const parts = new Intl.DateTimeFormat("en-CA", {timeZone:"Asia/Dhaka",year:"numeric",month:"2-digit",day:"2-digit",hour:"2-digit",minute:"2-digit",hourCycle:"h23"}).formatToParts(date);
  const get = type => parts.find(part => part.type === type)?.value || "";
  return {date:`${get("year")}-${get("month")}-${get("day")}`,time:`${get("hour")}:${get("minute")}`};
}

async function loadRemoteData() {
  if (!window.sdtSupabase || remoteLoading) return;
  remoteLoading = true;
  try {
    const requests = await Promise.all([
      window.sdtSupabase.from("seasons").select("*").order("start_date"),
      window.sdtSupabase.from("teams").select("id,name,captain_name,status,season:seasons(name)").order("name"),
      window.sdtSupabase.from("players").select("id,name,position,shirt_number,photo_url,is_active,team:teams(name),season:seasons(name)").order("name"),
      window.sdtSupabase.from("fixtures").select("id,kickoff_at,venue,status,home_score,away_score,home_team:teams!fixtures_home_team_id_fkey(name),away_team:teams!fixtures_away_team_id_fkey(name),season:seasons(name)").order("kickoff_at",{ascending:false}),
      window.sdtSupabase.from("awards").select("id,recipient_name,team_name,award_type,photo_url,sort_order,season:seasons(name)").order("sort_order"),
      window.sdtSupabase.from("news").select("*").order("created_at",{ascending:false}),
      window.sdtSupabase.from("gallery").select("id,title,image_url,alt_text,status,sort_order,season:seasons(name)").order("sort_order"),
      window.sdtSupabase.from("sponsors").select("*").order("sort_order"),
      window.sdtSupabase.from("registrations").select("*").order("created_at",{ascending:false}),
      window.sdtSupabase.from("site_settings").select("*").eq("id",true).maybeSingle(),
      window.sdtSupabase.from("health_checks").select("*").order("checked_at",{ascending:false}).limit(10)
    ]);
    const failed = requests.find(result => result.error);
    if (failed) throw failed.error;
    const [seasons,teams,players,fixtureRows,awards,news,gallery,sponsors,registrations,settings,healthChecks] = requests.map(result => result.data);
    state.seasons = seasons.map(row => ({id:row.id,name:row.name,startDate:row.start_date || "",endDate:row.end_date || "",status:titleCase(row.status),registration:row.registration_open ? "Open" : "Closed"}));
    state.teams = teams.map(row => ({id:row.id,name:row.name,captain:row.captain_name || "",season:row.season?.name || "",status:titleCase(row.status)}));
    state.players = players.map(row => ({id:row.id,name:row.name,team:row.team?.name || "",position:titleCase(row.position),season:row.season?.name || "",shirt:row.shirt_number ?? "",photo:row.photo_url || ""}));
    const mappedFixtures = fixtureRows.map(row => ({...formatKickoff(row.kickoff_at),id:row.id,home:row.home_team?.name || "",away:row.away_team?.name || "",venue:row.venue,season:row.season?.name || "",status:titleCase(row.status),homeScore:row.home_score ?? "",awayScore:row.away_score ?? ""}));
    state.fixtures = mappedFixtures.filter(row => row.status !== "Completed");
    state.results = mappedFixtures.filter(row => row.status === "Completed");
    state.awards = awards.map(row => ({id:row.id,recipient:row.recipient_name,award:row.award_type,team:row.team_name || "",season:row.season?.name || "",photo:row.photo_url || ""}));
    state.news = news.map(row => ({id:row.id,title:row.title,category:row.category || "",date:(row.published_at || row.created_at).slice(0,10),status:titleCase(row.status),body:row.body_html}));
    state.gallery = gallery.map(row => ({id:row.id,title:row.title,season:row.season?.name || "Community",image:row.image_url,alt:row.alt_text,status:titleCase(row.status)}));
    state.sponsors = sponsors.map(row => ({id:row.id,name:row.name,type:titleCase(row.sponsor_type),logo:row.logo_url || "",website:row.website_url || ""}));
    state.registrations = registrations.map(row => ({id:row.id,team:row.team_name,captain:row.captain_name,phone:row.phone,email:row.email || "",players:String(row.player_count),message:row.message || "",status:row.status === "accepted" ? "Accepted" : titleCase(row.status)}));
    state.healthChecks = healthChecks || [];
    if (settings) state.settings = {tournamentName:settings.tournament_name,currentSeason:settings.current_season,registrationOpen:String(settings.registration_open),facebook:settings.facebook_url || "",location:settings.public_address || "",mapLabel:settings.map_label,mapUrl:settings.map_url || "",mapLatitude:String(settings.map_latitude),mapLongitude:String(settings.map_longitude),contactPhone:settings.contact_phone || ""};
    populateSettingsForm();
    renderAll();
  } catch (error) {
    console.error(error);
    toast("Supabase sync failed: " + error.message);
  } finally {
    remoteLoading = false;
  }
}

function remotePayload(entity, item) {
  if (entity === "seasons") return {name:item.name,slug:slugify(item.name),start_date:item.startDate || null,end_date:item.endDate || null,status:item.status.toLowerCase(),registration_open:item.registration === "Open"};
  if (entity === "teams") return {name:item.name,slug:slugify(item.name),captain_name:item.captain,season_id:seasonId(item.season),status:item.status.toLowerCase()};
  if (entity === "players") return {name:item.name,team_id:teamId(item.team,item.season),season_id:seasonId(item.season),position:item.position.toLowerCase(),shirt_number:item.shirt ? Number(item.shirt) : null,photo_url:item.photo || null,is_active:true};
  if (entity === "fixtures" || entity === "results") return {season_id:seasonId(item.season),home_team_id:teamId(item.home,item.season),away_team_id:teamId(item.away,item.season),kickoff_at:new Date(`${item.date}T${item.time || "12:00"}:00+06:00`).toISOString(),venue:item.venue || "Selamer Dokan Field",status:entity === "results" ? "completed" : (item.status === "Upcoming" ? "scheduled" : item.status.toLowerCase()),home_score:entity === "results" ? Number(item.homeScore) : null,away_score:entity === "results" ? Number(item.awayScore) : null};
  if (entity === "awards") return {season_id:seasonId(item.season),recipient_name:item.recipient,team_name:item.team,award_type:item.award,photo_url:item.photo || null};
  if (entity === "news") return {title:item.title,slug:`${slugify(item.title)}-${String(item.id || Date.now()).slice(0,8)}`,category:item.category,summary:new DOMParser().parseFromString(item.body,"text/html").body.textContent.slice(0,240),body_html:sanitizeRichText(item.body),status:item.status.toLowerCase(),published_at:item.status === "Published" ? `${item.date}T00:00:00+06:00` : null,created_by:window.sdtAdminProfile?.id || null};
  if (entity === "gallery") return {season_id:seasonId(item.season),title:item.title,image_url:item.image,alt_text:item.alt,status:"published"};
  if (entity === "sponsors") return {name:item.name,sponsor_type:item.type.toLowerCase(),logo_url:item.logo || null,website_url:item.website || null,is_active:true};
  return null;
}

async function persistRemote(entity, item, recordId) {
  const table = entity === "results" ? "fixtures" : entity;
  const payload = remotePayload(entity,item);
  if (!payload) throw new Error("This section is not configured for online saving.");
  const query = recordId ? window.sdtSupabase.from(table).update(payload).eq("id",recordId) : window.sdtSupabase.from(table).insert(payload);
  const {error} = await query;
  if (error) throw error;
  await loadRemoteData();
}

async function deleteRemote(entity, id) {
  const table = entity === "results" ? "fixtures" : entity;
  const {error} = await window.sdtSupabase.from(table).delete().eq("id",id);
  if (error) throw error;
  await loadRemoteData();
}

function subscribeRealtime() {
  if (!window.sdtSupabase || window.sdtRealtimeChannel) return;
  window.sdtRealtimeChannel = window.sdtSupabase.channel("sdt-admin-live").on("postgres_changes",{event:"*",schema:"public"},() => loadRemoteData()).subscribe(status => {
    const label = document.querySelector("#databaseStatus");
    if (label && status === "SUBSCRIBED") label.textContent = "Live";
    else if (label && ["CHANNEL_ERROR","TIMED_OUT","CLOSED"].includes(status)) label.textContent = "Reconnecting...";
  });
}

const sidebar = document.querySelector("#adminSidebar");
const pageTitle = document.querySelector("#pageTitle");
const modal = document.querySelector("#dataModal");
const dataForm = document.querySelector("#dataForm");
const modalFields = document.querySelector("#modalFields");
const registrationModal = document.querySelector("#registrationModal");
let selectedRegistrationId = "";
let activeView = "overview";

const adminViews = new Set([...document.querySelectorAll(".admin-view")].map(section => section.id.replace("view-","")));
function showView(view, updateUrl = true) {
  if (!adminViews.has(view)) view = "overview";
  activeView = view;
  document.querySelectorAll(".admin-view").forEach(el => el.classList.toggle("active", el.id === "view-" + view));
  document.querySelectorAll(".side-link").forEach(el => el.classList.toggle("active", el.dataset.view === view));
  const section = document.querySelector("#view-" + view);
  pageTitle.textContent = section?.dataset.title || "Dashboard";
  sidebar.classList.remove("open");
  renderAll();
  window.scrollTo({top:0,behavior:"smooth"});
  if (updateUrl) history.pushState({adminView:view},"",view === "overview" ? "/admin" : `/admin/${view}`);
}

document.querySelectorAll("[data-view]").forEach(button => button.addEventListener("click", () => showView(button.dataset.view)));
document.querySelectorAll("[data-go]").forEach(button => button.addEventListener("click", () => showView(button.dataset.go)));
const initialAdminView = location.pathname.replace(/^\/admin\/?/,"").split("/")[0] || "overview";
showView(initialAdminView,false);
window.addEventListener("popstate", () => {
  const view = location.pathname.replace(/^\/admin\/?/,"").split("/")[0] || "overview";
  showView(view,false);
});
document.querySelector("#menuToggle").addEventListener("click", () => {
  const open = sidebar.classList.toggle("open");
  document.body.style.overflow = open && window.innerWidth <= 800 ? "hidden" : "";
});
window.addEventListener("resize", () => {
  if (window.innerWidth > 800) {
    sidebar.classList.remove("open");
    document.body.style.overflow = "";
  }
});
document.querySelector("#themeButton").addEventListener("click", () => {
  document.body.classList.toggle("dark");
  localStorage.setItem("sdt_admin_theme", document.body.classList.contains("dark") ? "dark" : "light");
});
if (localStorage.getItem("sdt_admin_theme") === "dark") document.body.classList.add("dark");

function openModal(entity, recordId = "") {
  const schema = schemas[entity];
  if (!schema) return;
  const record = recordId ? state[entity].find(item => item.id === recordId) : {};
  dataForm.entity.value = entity;
  dataForm.recordId.value = recordId;
  document.querySelector("#modalEyebrow").textContent = recordId ? "Edit content" : "Add content";
  document.querySelector("#modalTitle").textContent = (recordId ? "Edit " : "Add ") + schema.title;
  modalFields.innerHTML = schema.fields.map(([name,label,type,required,options]) => {
    const value = esc(record?.[name] || (type === "date" ? new Date().toISOString().slice(0,10) : ""));
    const full = type === "textarea" ? "full" : "";
    if (type === "select") return `<label class="${full}">${label}<select name="${name}" ${required?"required":""}>${options.map(option => `<option ${option===record?.[name]?"selected":""}>${esc(option)}</option>`).join("")}</select></label>`;
    if (type === "textarea" && entity === "news" && name === "body") return `<label class="full">${label}<div class="rich-editor-wrap"><div class="rich-toolbar" role="toolbar" aria-label="Text formatting"><button type="button" data-command="bold" title="Bold"><b>B</b></button><button type="button" data-command="italic" title="Italic"><i>I</i></button><button type="button" data-command="underline" title="Underline"><u>U</u></button><span class="toolbar-divider"></span><button type="button" data-command="insertUnorderedList" title="Bullet list">• List</button><button type="button" data-command="insertOrderedList" title="Numbered list">1.</button><button type="button" data-command="createLink" title="Add link">🔗</button><button type="button" data-command="removeFormat" title="Clear formatting">Tx</button></div><div class="rich-editor" contenteditable="true" role="textbox" aria-multiline="true" data-placeholder="Write in English or বাংলা...">${sanitizeRichText(record?.[name] || "")}</div><textarea class="rich-editor-hidden" name="${name}">${value}</textarea></div></label>`;
    if (type === "textarea") return `<label class="full">${label}<textarea name="${name}" ${required?"required":""}>${value}</textarea></label>`;
    return `<label class="${full}">${label}<input name="${name}" type="${type}" value="${value}" ${required?"required":""}></label>`;
  }).join("");
  bindRichEditor();
  modal.hidden = false;
  document.body.style.overflow = "hidden";
  modalFields.querySelector("input,select,textarea")?.focus();
}

function closeModal() {
  modal.hidden = true;
  document.body.style.overflow = "";
  dataForm.reset();
}

function bindRichEditor() {
  const editor = modalFields.querySelector(".rich-editor");
  if (!editor) return;
  modalFields.querySelectorAll("[data-command]").forEach(button => {
    button.addEventListener("mousedown", event => event.preventDefault());
    button.addEventListener("click", () => {
      const command = button.dataset.command;
      if (command === "createLink") {
        const url = prompt("Enter the link URL:", "https://");
        if (!url) return;
        if (!/^https?:\/\//i.test(url)) {
          showModalError("Link must begin with http:// or https://");
          return;
        }
        document.execCommand("createLink", false, url);
      } else {
        document.execCommand(command, false, null);
      }
      editor.focus();
    });
  });
}

function sanitizeRichText(html) {
  const template = document.createElement("template");
  template.innerHTML = String(html || "");
  const allowed = new Set(["P","BR","STRONG","B","EM","I","U","UL","OL","LI","A","DIV"]);
  [...template.content.querySelectorAll("*")].forEach(node => {
    if (!allowed.has(node.tagName)) {
      node.replaceWith(...node.childNodes);
      return;
    }
    [...node.attributes].forEach(attribute => {
      if (node.tagName !== "A" || attribute.name !== "href") node.removeAttribute(attribute.name);
    });
    if (node.tagName === "A") {
      const href = node.getAttribute("href") || "";
      if (!/^https?:\/\//i.test(href)) node.removeAttribute("href");
      else {
        node.setAttribute("target","_blank");
        node.setAttribute("rel","noopener");
      }
    }
  });
  return template.innerHTML;
}

function openRegistrationDetails(id) {
  const record = state.registrations.find(item => item.id === id);
  if (!record) return;
  selectedRegistrationId = id;
  document.querySelector("#registrationDetails").innerHTML = `<div class="registration-summary"><span>${esc(initials(record.team))}</span><div><h3>${esc(record.team)}</h3><p>Season 4 team registration</p></div></div><div class="detail-grid"><div><small>Captain name</small><strong>${esc(record.captain)}</strong></div><div><small>Phone number</small><strong><a href="tel:${esc(record.phone)}">${esc(record.phone)}</a></strong></div><div><small>Email address</small><strong><a href="mailto:${esc(record.email)}">${esc(record.email || "Not provided")}</a></strong></div><div><small>Number of players</small><strong>${esc(record.players || "Not provided")}</strong></div><div><small>Current status</small><strong>${status(record.status)}</strong></div></div>`;
  const pending = record.status === "Pending";
  document.querySelector("#registrationApprove").hidden = !pending;
  document.querySelector("#registrationReject").hidden = !pending;
  registrationModal.hidden = false;
  document.body.style.overflow = "hidden";
}

function closeRegistrationModal() {
  registrationModal.hidden = true;
  selectedRegistrationId = "";
  document.body.style.overflow = "";
}
document.querySelectorAll("[data-add],[data-quick-add]").forEach(button => button.addEventListener("click", () => openModal(button.dataset.add || button.dataset.quickAdd)));
document.querySelector("#modalClose").addEventListener("click", closeModal);
document.querySelector("#modalCancel").addEventListener("click", closeModal);
modal.addEventListener("click", event => { if (event.target === modal) closeModal(); });
document.querySelector("#registrationModalClose").addEventListener("click", closeRegistrationModal);
registrationModal.addEventListener("click", event => { if (event.target === registrationModal) closeRegistrationModal(); });
document.addEventListener("keydown", event => {
  if (event.key !== "Escape") return;
  if (!modal.hidden) closeModal();
  if (!registrationModal.hidden) closeRegistrationModal();
});
document.querySelector("#registrationApprove").addEventListener("click", () => updateRegistrationStatus("Accepted"));
document.querySelector("#registrationReject").addEventListener("click", () => updateRegistrationStatus("Rejected"));

async function updateRegistrationStatus(newStatus) {
  const record = state.registrations.find(item => item.id === selectedRegistrationId);
  if (!record) return;
  const {error} = await window.sdtSupabase.from("registrations").update({status:newStatus.toLowerCase(),reviewed_by:window.sdtAdminProfile?.id || null,reviewed_at:new Date().toISOString()}).eq("id",record.id);
  if (error) return toast(error.message);
  if (newStatus === "Accepted" && record.email) {
    const {data:{session}} = await window.sdtSupabase.auth.getSession();
    const mailResponse = await fetch("/api/registration-email",{method:"POST",headers:{"Content-Type":"application/json",Authorization:`Bearer ${session?.access_token || ""}`},body:JSON.stringify({email:record.email,team:record.team,captain:record.captain,status:"accepted"})});
    if (!mailResponse.ok) {
      const mailError = await mailResponse.json().catch(() => ({}));
      toast("Accepted, but email failed: " + (mailError.error || "Email service unavailable"));
    }
  }
  closeRegistrationModal(); await loadRemoteData(); toast("Registration " + newStatus.toLowerCase());
}

dataForm.addEventListener("submit", async event => {
  event.preventDefault();
  const richEditor = modalFields.querySelector(".rich-editor");
  const richInput = modalFields.querySelector(".rich-editor-hidden");
  if (richEditor && richInput) richInput.value = sanitizeRichText(richEditor.innerHTML);
  const formData = new FormData(dataForm);
  const entity = formData.get("entity");
  const recordId = formData.get("recordId");
  const item = {id:recordId || ""};
  schemas[entity].fields.forEach(([name]) => item[name] = String(formData.get(name) || "").trim());
  const validationMessage = validateRecord(entity, item, recordId);
  if (validationMessage) {
    showModalError(validationMessage);
    return;
  }
  const submitButton = dataForm.querySelector('button[type="submit"]');
  submitButton.disabled = true;
  try {
    await persistRemote(entity,item,recordId);
    closeModal(); toast(recordId ? "Item updated online" : "New item added online");
  } catch (error) { showModalError(error.message); }
  finally { submitButton.disabled = false; }
});

function showModalError(message) {
  modalFields.querySelector(".form-error")?.remove();
  const error = document.createElement("div");
  error.className = "form-error";
  error.setAttribute("role", "alert");
  error.textContent = message;
  modalFields.prepend(error);
}

function validateRecord(entity, item, recordId) {
  modalFields.querySelector(".form-error")?.remove();
  modalFields.querySelectorAll(".invalid").forEach(input => input.classList.remove("invalid"));
  const required = schemas[entity].fields.filter(field => field[3]).map(field => field[0]);
  const missing = required.find(name => !item[name]);
  if (missing) {
    dataForm.elements[missing]?.classList.add("invalid");
    dataForm.elements[missing]?.focus();
    return "Please complete every required field.";
  }
  const same = (a,b) => String(a).trim().toLowerCase() === String(b).trim().toLowerCase();
  if ((entity === "fixtures" || entity === "results") && same(item.home,item.away)) {
    dataForm.elements.away?.classList.add("invalid");
    return "Home team and away team must be different.";
  }
  if (entity === "results" && ([item.homeScore,item.awayScore].some(score => !/^\d+$/.test(score) || +score < 0 || +score > 99))) {
    return "Scores must be whole numbers between 0 and 99.";
  }
  if (entity === "players" && item.shirt && (!/^\d+$/.test(item.shirt) || +item.shirt < 0 || +item.shirt > 99)) {
    dataForm.elements.shirt?.classList.add("invalid");
    return "Shirt number must be between 0 and 99.";
  }
  if (entity === "seasons" && item.startDate && item.endDate && item.endDate < item.startDate) {
    dataForm.elements.endDate?.classList.add("invalid");
    return "Season end date cannot be earlier than its start date.";
  }
  if (entity === "teams" && state.teams.some(record => record.id !== recordId && same(record.name,item.name) && record.season === item.season)) {
    dataForm.elements.name?.classList.add("invalid");
    return "This team already exists in the selected season.";
  }
  if (entity === "seasons" && state.seasons.some(record => record.id !== recordId && same(record.name,item.name))) {
    dataForm.elements.name?.classList.add("invalid");
    return "A season with this name already exists.";
  }
  if (entity === "news" && item.title.length < 4) return "News title must contain at least 4 characters.";
  if (entity === "news") {
    const plainBody = new DOMParser().parseFromString(item.body, "text/html").body.textContent.trim();
    if (plainBody.length < 5) return "News content must contain at least 5 characters.";
  }
  return "";
}

function status(value) { return `<span class="tag ${esc(String(value).toLowerCase())}">${esc(value)}</span>`; }
function initials(name) { return String(name).split(/\s+/).slice(0,2).map(part => part[0]).join("").toUpperCase(); }
function actions(entity,id) { return `<div class="row-actions"><button data-edit="${entity}:${id}" title="Edit">✎</button><button data-delete="${entity}:${id}" title="Delete">×</button></div>`; }

function filtered(entity) {
  const search = document.querySelector(`[data-search="${entity}"]`)?.value.toLowerCase() || "";
  const filter = document.querySelector(`[data-filter="${entity}"]`)?.value || "";
  return state[entity].filter(item => {
    const matchesSearch = Object.values(item).join(" ").toLowerCase().includes(search);
    const matchesFilter = !filter || item.season === filter;
    return matchesSearch && matchesFilter;
  });
}

function renderTables() {
  document.querySelector("#table-teams").innerHTML = filtered("teams").map(x => `<tr><td><div class="table-avatar"><span>${esc(initials(x.name))}</span><strong>${esc(x.name)}</strong></div></td><td>${esc(x.captain)}</td><td>${esc(x.season)}</td><td>${status(x.status)}</td><td>${actions("teams",x.id)}</td></tr>`).join("") || emptyRow(5);
  document.querySelector("#table-players").innerHTML = filtered("players").map(x => `<tr><td><div class="table-avatar"><span>${esc(initials(x.name))}</span><strong>${esc(x.name)}</strong></div></td><td>${esc(x.team)}</td><td>${esc(x.position)}</td><td>${esc(x.season)}</td><td><strong>#${esc(x.shirt || "N/A")}</strong></td><td>${actions("players",x.id)}</td></tr>`).join("") || emptyRow(6);
  document.querySelector("#table-fixtures").innerHTML = filtered("fixtures").map(x => `<tr><td><strong>${esc(x.home)} vs ${esc(x.away)}</strong><small>${esc(x.season)}</small></td><td>${esc(x.date)} · ${esc(x.time)}</td><td>${esc(x.venue)}</td><td>${status(x.status)}</td><td>${actions("fixtures",x.id)}</td></tr>`).join("") || emptyRow(5);
  document.querySelector("#table-results").innerHTML = filtered("results").map(x => `<tr><td><strong>${esc(x.home)} vs ${esc(x.away)}</strong></td><td><strong>${esc(x.homeScore)} - ${esc(x.awayScore)}</strong></td><td>${esc(x.season)}</td><td>${esc(x.date)}</td><td>${actions("results",x.id)}</td></tr>`).join("") || emptyRow(5);
  document.querySelector("#table-awards").innerHTML = filtered("awards").map(x => `<tr><td><div class="table-avatar"><span>★</span><strong>${esc(x.recipient)}</strong></div></td><td>${esc(x.award)}</td><td>${esc(x.team)}</td><td>${esc(x.season)}</td><td>${actions("awards",x.id)}</td></tr>`).join("") || emptyRow(5);
  const registrationFilter = document.querySelector("#registrationStatus").value;
  const registrations = filtered("registrations").filter(x => !registrationFilter || x.status === registrationFilter);
  document.querySelector("#table-registrations").innerHTML = registrations.map(x => `<tr><td><strong>${esc(x.team)}</strong></td><td>${esc(x.captain)}</td><td>${esc(x.phone)}</td><td>${esc(x.players)}</td><td>${status(x.status)}</td><td><div class="row-actions"><button class="view-details-button" data-view-registration="${x.id}" title="View full details">View</button><button data-delete="registrations:${x.id}" title="Delete">⌫</button></div></td></tr>`).join("") || emptyRow(6);
}
function emptyRow(columns) { return `<tr><td colspan="${columns}" style="text-align:center;color:var(--muted);padding:35px">No items found.</td></tr>`; }

function renderCards() {
  document.querySelector("#cards-seasons").innerHTML = state.seasons.map((x,index) => `<article class="season-admin-card" data-number="${String(index+1).padStart(2,"0")}"><header><div><small>Tournament edition</small><h2>${esc(x.name)}</h2></div>${status(x.status)}</header><p>${x.startDate ? esc(x.startDate) : "Dates not announced"}${x.endDate ? " → " + esc(x.endDate) : ""}</p><div class="season-progress"><i style="width:${x.status==="Completed"?"100":x.status==="Active"?"55":"10"}%"></i></div><div class="season-card-actions">${status(x.registration)}<span><button data-edit="seasons:${x.id}">Edit</button> · <button data-delete="seasons:${x.id}">Delete</button></span></div></article>`).join("");
  document.querySelector("#cards-news").innerHTML = state.news.map(x => `<article class="content-card"><time>${esc(x.category)} · ${esc(x.date)}</time><h2>${esc(x.title)}</h2><div class="news-body">${sanitizeRichText(x.body)}</div><div class="card-foot">${status(x.status)}<span><button data-edit="news:${x.id}">Edit</button> · <button data-delete="news:${x.id}">Delete</button></span></div></article>`).join("");
  document.querySelector("#cards-gallery").innerHTML = state.gallery.map(x => `<article class="gallery-admin-card"><button data-delete="gallery:${x.id}" title="Delete">×</button><b><small>${esc(x.season)}</small><br>${esc(x.title)}</b></article>`).join("");
  document.querySelector("#cards-sponsors").innerHTML = state.sponsors.map(x => `<article><span>${esc(initials(x.name))}</span><div><b>${esc(x.name)}</b><small>${esc(x.type)}</small></div><button data-edit="sponsors:${x.id}" title="Edit">✎</button><button data-delete="sponsors:${x.id}" title="Delete">×</button></article>`).join("");
}

function renderOverview() {
  document.querySelector("#metricTeams").textContent = state.teams.length;
  document.querySelector("#metricPlayers").textContent = state.players.length;
  document.querySelector("#metricFixtures").textContent = state.fixtures.filter(x => ["Upcoming","Scheduled"].includes(x.status)).length;
  const pending = state.registrations.filter(x => x.status === "Pending").length;
  document.querySelector("#metricRegistrations").textContent = pending;
  document.querySelector("#registrationBadge").textContent = pending;
  document.querySelector("#registrationBadge").hidden = pending === 0;
  document.querySelector("#metricNews").textContent = state.news.filter(x => x.status === "Published").length;
  const activities = [
    ...state.registrations.slice(0,2).map(x => ({icon:"✉",title:x.team + " registered",meta:"Registration · " + x.status})),
    ...state.news.slice(0,2).map(x => ({icon:"≡",title:x.title,meta:"News · " + x.status}))
  ].slice(0,4);
  document.querySelector("#activityList").innerHTML = activities.map(x => `<div class="activity-item"><span>${x.icon}</span><div><b>${esc(x.title)}</b><small>${esc(x.meta)}</small></div></div>`).join("");
  document.querySelector("#dashboardFixtures").innerHTML = state.fixtures.slice(0,3).map(x => `<div class="mini-fixture"><b>${esc(x.home)}</b><span>VS</span><b>${esc(x.away)}</b><small>${esc(x.date)} · ${esc(x.time)} · ${esc(x.venue)}</small></div>`).join("") || "<p>No upcoming fixtures.</p>";
  const healthHistory = document.querySelector("#healthHistory");
  if (healthHistory) healthHistory.innerHTML = state.healthChecks.map(check => `<div class="health-item"><i></i><div><b>${esc(titleCase(check.status))}</b><small>${esc(check.message)}</small></div><time>${new Date(check.checked_at).toLocaleString()}</time></div>`).join("") || "<p>No health checks recorded yet.</p>";
}

function bindDynamicActions() {
  document.querySelectorAll("[data-view-registration]").forEach(button => button.onclick = () => openRegistrationDetails(button.dataset.viewRegistration));
  document.querySelectorAll("[data-edit]").forEach(button => button.onclick = () => { const [entity,id] = button.dataset.edit.split(":"); openModal(entity,id); });
  document.querySelectorAll("[data-delete]").forEach(button => button.onclick = async () => {
    const [entity,id] = button.dataset.delete.split(":");
    if (!confirm("Delete this item?")) return;
    try { await deleteRemote(entity,id); toast("Item deleted online"); }
    catch (error) { toast(error.message); }
  });
  document.querySelectorAll("[data-registration]").forEach(button => button.onclick = () => {
    const [newStatus,id] = button.dataset.registration.split(":");
    const record = state.registrations.find(item => item.id === id);
    if (record) record.status = newStatus;
    save(); renderAll(); toast("Registration " + newStatus.toLowerCase());
  });
}

function renderAll() { renderOverview(); renderTables(); renderCards(); bindDynamicActions(); }
document.querySelectorAll(".table-search,.season-filter").forEach(input => input.addEventListener("input", renderAll));
document.querySelector("#registrationStatus").addEventListener("change", renderAll);

const settingsForm = document.querySelector("#settingsForm");
const tournamentSettingsForm = document.querySelector("#tournamentSettingsForm");
function populateSettingsForm() {
  Object.entries(state.settings || {}).forEach(([key,value]) => {
    if (settingsForm.elements[key]) settingsForm.elements[key].value = value;
    if (tournamentSettingsForm.elements[key]) tournamentSettingsForm.elements[key].value = value;
  });
  updateMapPreview();
}
populateSettingsForm();
function updateMapPreview() {
  const latitude = settingsForm.elements.mapLatitude.value.trim();
  const longitude = settingsForm.elements.mapLongitude.value.trim();
  const customUrl = settingsForm.elements.mapUrl.value.trim();
  const preview = document.querySelector("#settingsMapPreview");
  preview.href = /^https?:\/\//i.test(customUrl) ? customUrl : `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(latitude + "," + longitude)}`;
}
settingsForm.elements.mapLatitude.addEventListener("input", updateMapPreview);
settingsForm.elements.mapLongitude.addEventListener("input", updateMapPreview);
settingsForm.elements.mapUrl.addEventListener("input", updateMapPreview);
updateMapPreview();
tournamentSettingsForm.addEventListener("submit", async event => {
  event.preventDefault();
  const values = Object.fromEntries(new FormData(tournamentSettingsForm));
  if (!String(values.tournamentName).trim()) {
    toast("Tournament name is required");
    tournamentSettingsForm.elements.tournamentName.focus();
    return;
  }
  const {error} = await window.sdtSupabase.from("site_settings").update({tournament_name:values.tournamentName.trim(),current_season:values.currentSeason,registration_open:values.registrationOpen === "true"}).eq("id",true);
  if (error) return toast(error.message);
  Object.assign(state.settings,values);
  const message = document.querySelector("#tournamentSettingsMessage");
  message.textContent = "Tournament details saved online.";
  setTimeout(() => message.textContent = "", 2500);
});
settingsForm.addEventListener("submit", async event => {
  event.preventDefault();
  const values = Object.fromEntries(new FormData(settingsForm));
  const facebookValid = !values.facebook || /^https?:\/\//i.test(values.facebook);
  const mapUrlValid = !values.mapUrl || /^https?:\/\/(?:www\.)?(?:google\.[^/]+\/maps|maps\.google\.[^/]+|maps\.app\.goo\.gl)\//i.test(values.mapUrl);
  const phoneValid = !values.contactPhone || /^[+\d][\d\s()-]{6,17}$/.test(values.contactPhone);
  const latitude = Number(values.mapLatitude);
  const longitude = Number(values.mapLongitude);
  if (!facebookValid) {
    toast("Enter a complete Facebook URL");
    settingsForm.elements.facebook.focus();
    return;
  }
  if (!mapUrlValid) {
    toast("Enter a valid Google Maps URL");
    settingsForm.elements.mapUrl.focus();
    return;
  }
  if (!phoneValid) {
    toast("Enter a valid contact phone number");
    settingsForm.elements.contactPhone.focus();
    return;
  }
  if (!Number.isFinite(latitude) || latitude < -90 || latitude > 90) {
    toast("Latitude must be between -90 and 90");
    settingsForm.elements.mapLatitude.focus();
    return;
  }
  if (!Number.isFinite(longitude) || longitude < -180 || longitude > 180) {
    toast("Longitude must be between -180 and 180");
    settingsForm.elements.mapLongitude.focus();
    return;
  }
  const {error} = await window.sdtSupabase.from("site_settings").update({facebook_url:values.facebook || null,public_address:values.location || null,map_label:values.mapLabel,map_url:values.mapUrl || null,map_latitude:latitude,map_longitude:longitude,contact_phone:values.contactPhone || null}).eq("id",true);
  if (error) return toast(error.message);
  Object.assign(state.settings,values);
  const message = document.querySelector("#settingsMessage");
  message.textContent = "Settings saved online.";
  setTimeout(() => message.textContent = "", 2500);
});

document.querySelector("#exportButton").addEventListener("click", () => {
  const rows = [["Team","Captain","Phone","Players","Status"],...state.registrations.map(x => [x.team,x.captain,x.phone,x.players,x.status])];
  const csv = rows.map(row => row.map(cell => `"${String(cell).replaceAll('"','""')}"`).join(",")).join("\n");
  const link = document.createElement("a");
  link.href = URL.createObjectURL(new Blob([csv],{type:"text/csv"}));
  link.download = "sdt-registrations.csv";
  link.click();
  URL.revokeObjectURL(link.href);
});

let toastTimer;
function toast(message) {
  const el = document.querySelector("#adminToast");
  el.textContent = message; el.classList.add("show");
  clearTimeout(toastTimer); toastTimer = setTimeout(() => el.classList.remove("show"), 2200);
}

renderAll();
window.addEventListener("sdt-auth-ready", async () => { await loadRemoteData(); subscribeRealtime(); }, {once:true});
if (window.sdtSupabase && window.sdtAdminProfile) { loadRemoteData().then(subscribeRealtime); }
