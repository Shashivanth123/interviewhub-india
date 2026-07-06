// ===== Main feed: load, filter, group, render =====

let allInterviews = [];
let favoriteIds = new Set();
let showFavoritesOnly = false;

const feedEl = document.getElementById("feed");
const loadingState = document.getElementById("loadingState");
const emptyState = document.getElementById("emptyState");

const searchInput = document.getElementById("searchInput");
const filterDomain = document.getElementById("filterDomain");
const filterLocation = document.getElementById("filterLocation");
const filterType = document.getElementById("filterType");
const filterExperience = document.getElementById("filterExperience");
const filterEmployment = document.getElementById("filterEmployment");
const filterRemote = document.getElementById("filterRemote");
const filterDate = document.getElementById("filterDate");
const clearFiltersBtn = document.getElementById("clearFilters");
const favToggleView = document.getElementById("favToggleView");
const themeToggle = document.getElementById("themeToggle");

const DOMAINS = ["Software Development","Python","AI/ML","Gen AI","Agentic AI","Data Science","Testing","DevOps","Cloud","Cybersecurity","UI/UX","Digital Marketing","HR","Finance","Mechanical","Civil","Electrical","Healthcare","BPO","Sales","Other"];
const LOCATIONS = ["Hyderabad","Bengaluru","Chennai","Pune","Mumbai","Delhi","Noida","Gurugram","Kolkata","Ahmedabad","Kochi","Visakhapatnam","Vijayawada","Remote","Work From Home","Other"];

DOMAINS.forEach(d => filterDomain.add(new Option(d, d)));
LOCATIONS.forEach(l => filterLocation.add(new Option(l, l)));

// ===== Theme =====
const savedTheme = localStorage.getItem("theme") || "dark";
document.body.setAttribute("data-theme", savedTheme);
themeToggle.textContent = savedTheme === "dark" ? "🌙" : "☀️";
themeToggle.addEventListener("click", () => {
  const next = document.body.getAttribute("data-theme") === "dark" ? "light" : "dark";
  document.body.setAttribute("data-theme", next);
  localStorage.setItem("theme", next);
  themeToggle.textContent = next === "dark" ? "🌙" : "☀️";
});

// ===== Favorites view toggle =====
favToggleView.addEventListener("click", () => {
  if (!currentUser) return showToast("Sign in to use favorites.");
  showFavoritesOnly = !showFavoritesOnly;
  favToggleView.style.filter = showFavoritesOnly ? "drop-shadow(0 0 4px gold)" : "none";
  renderFeed();
});

// ===== Firestore live subscription =====
db.collection("interviews").orderBy("interviewDate", "asc").onSnapshot((snap) => {
  allInterviews = snap.docs.map(d => ({ id: d.id, ...d.data() }));
  loadingState.classList.add("hidden");
  renderFeed();
  updateStats();
  document.getElementById("seedDataBtn").classList.toggle("hidden", !(currentUser && allInterviews.length === 0));
}, (err) => {
  loadingState.textContent = "Failed to load interviews: " + err.message;
});

function onAuthReady(user) {
  if (user) {
    db.collection("users").doc(user.uid).collection("favorites").onSnapshot((snap) => {
      favoriteIds = new Set(snap.docs.map(d => d.id));
      renderFeed();
    });
  } else {
    favoriteIds = new Set();
    showFavoritesOnly = false;
    renderFeed();
  }
  document.getElementById("seedDataBtn").classList.toggle("hidden", !(user && allInterviews.length === 0));
}

// ===== Filtering =====
[searchInput, filterDomain, filterLocation, filterType, filterExperience, filterEmployment, filterRemote, filterDate]
  .forEach(el => el.addEventListener("input", renderFeed));

clearFiltersBtn.addEventListener("click", () => {
  searchInput.value = "";
  filterDomain.value = "";
  filterLocation.value = "";
  filterType.value = "";
  filterExperience.value = "";
  filterEmployment.value = "";
  filterRemote.checked = false;
  filterDate.value = "";
  renderFeed();
});

function matchesExperience(exp, bucket) {
  if (!bucket) return true;
  if (bucket === "Fresher") return /fresher/i.test(exp);
  const nums = (exp.match(/\d+(\.\d+)?/g) || []).map(Number);
  const max = nums.length ? Math.max(...nums) : 0;
  if (bucket === "0-2") return max <= 2;
  if (bucket === "2-5") return max > 2 && max <= 5;
  if (bucket === "5+") return max > 5;
  return true;
}

function getFilteredInterviews() {
  const q = searchInput.value.trim().toLowerCase();
  return allInterviews.filter((it) => {
    if (showFavoritesOnly && !favoriteIds.has(it.id)) return false;
    if (filterDomain.value && it.domain !== filterDomain.value) return false;
    if (filterLocation.value && it.location !== filterLocation.value) return false;
    if (filterType.value && it.type !== filterType.value) return false;
    if (filterEmployment.value && it.employment !== filterEmployment.value) return false;
    if (filterRemote.checked && !it.remote) return false;
    if (filterDate.value && it.interviewDate !== filterDate.value) return false;
    if (!matchesExperience(it.experience || "", filterExperience.value)) return false;
    if (q) {
      const haystack = [it.company, it.role, it.domain, ...(it.skills || [])].join(" ").toLowerCase();
      if (!haystack.includes(q)) return false;
    }
    return true;
  });
}

// ===== Rendering =====
function dayLabel(dateStr) {
  const today = new Date(); today.setHours(0,0,0,0);
  const target = new Date(dateStr + "T00:00:00");
  const diffDays = Math.round((target - today) / 86400000);
  if (diffDays === 0) return "Today";
  if (diffDays === 1) return "Tomorrow";
  if (diffDays < 0) return "Past — " + target.toLocaleDateString("en-IN", { day: "numeric", month: "short" });
  if (diffDays <= 6) return target.toLocaleDateString("en-IN", { weekday: "long" });
  return target.toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" });
}

function initials(name) {
  return (name || "?").split(" ").map(w => w[0]).join("").slice(0, 2).toUpperCase();
}

function renderFeed() {
  const list = getFilteredInterviews();
  feedEl.innerHTML = "";
  emptyState.classList.toggle("hidden", list.length > 0);
  if (list.length === 0) return;

  const groups = new Map();
  list.forEach((it) => {
    const key = it.interviewDate || "unscheduled";
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key).push(it);
  });

  [...groups.keys()].sort().forEach((dateKey) => {
    const items = groups.get(dateKey);
    const groupEl = document.createElement("div");
    groupEl.className = "day-group";
    groupEl.innerHTML = `<div class="day-heading">${dateKey === "unscheduled" ? "Date TBD" : dayLabel(dateKey)} <span class="badge">${items.length}</span></div>`;
    const grid = document.createElement("div");
    grid.className = "cards-grid";
    items.forEach(it => grid.appendChild(renderCard(it)));
    groupEl.appendChild(grid);
    feedEl.appendChild(groupEl);
  });
}

function renderCard(it) {
  const card = document.createElement("div");
  card.className = `card ${it.type === "Online" ? "type-online" : "type-walkin"}`;

  const isFav = favoriteIds.has(it.id);
  const canEdit = currentUser && (currentUser.uid === it.postedBy || isAdmin(currentUser));
  const skillsHtml = (it.skills || []).slice(0, 6).map(s => `<span class="skill-chip">${escapeHtml(s)}</span>`).join("");

  card.innerHTML = `
    <div class="card-top">
      <div class="company-logo">${escapeHtml(initials(it.company))}</div>
      <div class="card-title">
        <h3>${escapeHtml(it.role || "")}</h3>
        <p>${escapeHtml(it.company || "")}</p>
      </div>
      <button class="fav-btn ${isFav ? "active" : ""}" title="Save favorite">★</button>
    </div>
    <div class="tag-row">
      ${it.domain ? `<span class="tag tag-domain">${escapeHtml(it.domain)}</span>` : ""}
      <span class="tag ${it.type === "Online" ? "tag-type-online" : "tag-type-walkin"}">${escapeHtml(it.type || "")}</span>
      ${it.remote ? `<span class="tag tag-remote">Remote</span>` : ""}
      ${it.fresher ? `<span class="tag tag-fresher">Fresher</span>` : ""}
    </div>
    <div class="card-meta">
      <div>📍 <b>${escapeHtml(it.location || "-")}</b> &nbsp; 💰 ${escapeHtml(it.salary || "Not disclosed")}</div>
      <div>🗓️ ${it.interviewDate || "TBD"} ${it.interviewTime ? "at " + it.interviewTime : ""}</div>
      ${it.venueOrLink ? `<div>📌 ${safeUrl(it.venueOrLink) ? `<a href="${escapeAttr(safeUrl(it.venueOrLink))}" target="_blank" rel="noopener noreferrer">${escapeHtml(it.venueOrLink)}</a>` : escapeHtml(it.venueOrLink)}</div>` : ""}
      <div>⏳ Apply by: ${it.lastDateToApply || "Not specified"}</div>
      ${it.hrContact ? `<div>👤 HR: ${escapeHtml(it.hrContact)}</div>` : ""}
      ${it.sourceWebsite ? `<div>🔗 Source: ${escapeHtml(it.sourceWebsite)}</div>` : ""}
    </div>
    ${skillsHtml ? `<div class="card-skills">${skillsHtml}</div>` : ""}
    <div class="card-actions">
      ${safeUrl(it.applyLink) ? `<a class="link-btn" href="${escapeAttr(safeUrl(it.applyLink))}" target="_blank" rel="noopener noreferrer">Apply</a>` : ""}
      ${canEdit ? `<button class="edit-btn">Edit</button>` : ""}
    </div>
  `;

  card.querySelector(".fav-btn").addEventListener("click", () => toggleFavorite(it));
  const editBtn = card.querySelector(".edit-btn");
  if (editBtn) editBtn.addEventListener("click", () => openInterviewForm(it));

  return card;
}

async function toggleFavorite(it) {
  if (!currentUser) return showToast("Sign in to save favorites.");
  const ref = db.collection("users").doc(currentUser.uid).collection("favorites").doc(it.id);
  if (favoriteIds.has(it.id)) {
    await ref.delete();
  } else {
    await ref.set({ interviewId: it.id, savedAt: firebase.firestore.FieldValue.serverTimestamp() });
    scheduleLocalReminder(it);
  }
}

function updateStats() {
  const todayStr = new Date().toISOString().split("T")[0];
  document.getElementById("statToday").textContent = allInterviews.filter(i => i.interviewDate === todayStr).length;
  document.getElementById("statWalkin").textContent = allInterviews.filter(i => i.type === "Walk-in").length;
  document.getElementById("statOnline").textContent = allInterviews.filter(i => i.type === "Online").length;
  document.getElementById("statTotal").textContent = allInterviews.length;
}

function escapeHtml(str) {
  return String(str).replace(/[&<>"']/g, (c) => ({ "&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;" }[c]));
}
function escapeAttr(str) {
  return String(str).replace(/"/g, "&quot;");
}
function safeUrl(url) {
  if (!url) return "";
  try {
    const parsed = new URL(url, window.location.origin);
    return ["http:", "https:"].includes(parsed.protocol) ? url : "";
  } catch {
    return "";
  }
}
