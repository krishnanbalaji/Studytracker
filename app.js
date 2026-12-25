const subjects = {
  "Sociology": [
    "The Demographic Structure of Indian Society",
    "Social Institutions: Continuity and Change",
    "Patterns of Social Inequality and Exclusion",
    "The Challenges of Cultural Diversity",
    "Structural Change",
    "Cultural Change",
    "Change and Development in Rural Society",
    "Change and Development in Industrial Society",
    "Social Movements"
  ],
  "Psychology": [
    "Variations in Psychological Attributes",
    "Self and Personality",
    "Meeting Life Challenges",
    "Psychological Disorders",
    "Therapeutic Approaches",
    "Attitude and Social Cognition",
    "Social Influence and Group Processes"
  ],
  "Political Science": [
    "The End of Bipolarity",
    "Contemporary Centres of Power",
    "Contemporary South Asia",
    "International Organisations",
    "Security in the Contemporary World",
    "Environment and Natural Resources",
    "Globalisation",
    "Challenges of Nation-Building",
    "Era of One-Party Dominance",
    "Politics of Planned Development",
    "India's External Relations",
    "Challenges to and Restoration of the Congress System",
    "The Crisis of Democratic Order",
    "Regional Aspirations",
    "Recent Developments in Indian Politics"
  ],
  "Economics": [
    "National Income and Related Aggregates",
    "Money and Banking",
    "Determination of Income and Employment",
    "Government Budget and the Economy",
    "Balance of Payments",
    "Development Experience (1947–90) and Economic Reforms since 1991",
    "Current Challenges Facing Indian Economy",
    "Development Experience of India – A Comparison with Neighbours"
  ]
};

const STORAGE_KEY = "cbse12-study-tracker-v1";
let ratings = loadRatings();
let currentSubject = "Psychology";

function loadRatings() {
  try {
    const parsed = JSON.parse(localStorage.getItem(STORAGE_KEY) || "{}");
    return parsed && typeof parsed === "object" && !Array.isArray(parsed) ? parsed : {};
  } catch { return {}; }
}
function saveRatings() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(ratings));
  const status = document.getElementById("saveStatus");
  status.textContent = "✓ Saved on this device";
}
function key(subject, chapter) { return `${subject}::${chapter}`; }
function countRated() {
  return Object.entries(subjects).reduce(
    (sum, [s, chapters]) =>
      sum + chapters.filter(c =>
        Number.isInteger(ratings[key(s, c)]) &&
        ratings[key(s, c)] >= 1 &&
        ratings[key(s, c)] <= 5
      ).length,
    0
  );
}
function renderSummary() {
  const total = Object.values(subjects).reduce((n, arr) => n + arr.length, 0);
  const rated = countRated();
  const pct = Math.round(rated / total * 100);
  document.getElementById("ratedCount").textContent = `${rated}/${total}`;
  document.getElementById("coverage").textContent = `${pct}%`;
  document.getElementById("progressText").textContent = `${pct}%`;
  document.getElementById("overallBar").style.width = `${pct}%`;
}
function renderTabs() {
  const tabs = document.getElementById("subjectTabs");
  tabs.innerHTML = "";
  Object.keys(subjects).forEach(subject => {
    const button = document.createElement("button");
    button.className = `tab ${subject === currentSubject ? "active" : ""}`;
    button.textContent = subject;
    button.addEventListener("click", () => {
      currentSubject = subject;
      render();
    });
    tabs.append(button);
  });
}
function renderChapters() {
  const list = document.getElementById("chapterList");
  list.innerHTML = "";
  const filter = document.getElementById("filter").value;
  const chapters = subjects[currentSubject];
  const ratedHere = chapters.filter(c => ratings[key(currentSubject,c)]).length;
  document.getElementById("subjectTitle").textContent = currentSubject;
  document.getElementById("subjectMeta").textContent = `${ratedHere} of ${chapters.length} chapters rated`;
  chapters.forEach((chapter, index) => {
    const rating = ratings[key(currentSubject, chapter)] || 0;
    if (filter === "rated" && !rating) return;
    if (filter === "pending" && rating) return;
    const card = document.createElement("article");
    card.className = "chapter";
    const top = document.createElement("div");
    top.className = "chapter-top";
    const name = document.createElement("div");
    name.className = "chapter-name";
    name.innerHTML = `<span class="number">${index + 1}</span>`;
    const title = document.createElement("span");
    title.textContent = chapter;
    name.append(title);
    const value = document.createElement("span");
    value.className = "rating-label";
    value.textContent = rating ? `${rating}/5` : "Not rated";
    top.append(name, value);
    const stars = document.createElement("div");
    stars.className = "stars";
    stars.setAttribute("role", "group");
    stars.setAttribute("aria-label", `Rate ${chapter}`);
    for (let n = 1; n <= 5; n++) {
      const star = document.createElement("button");
      star.className = `star ${n <= rating ? "selected" : ""}`;
      star.type = "button";
      star.textContent = "★";
      star.setAttribute("aria-label", `${n} star${n > 1 ? "s" : ""}`);
      star.setAttribute("aria-pressed", String(n === rating));
      star.addEventListener("click", () => {
        const k = key(currentSubject, chapter);
        ratings[k] = ratings[k] === n ? 0 : n;
        if (!ratings[k]) delete ratings[k];
        saveRatings();
        render();
      });
      stars.append(star);
    }
    card.append(top, stars);
    list.append(card);
  });
  if (!list.children.length) {
    const empty = document.createElement("p");
    empty.className = "empty";
    empty.textContent = filter === "rated" ? "No chapters rated yet." : "All chapters have a rating.";
    list.append(empty);
  }
}
function render() {
  renderTabs();
  renderSummary();
  renderChapters();
}
document.getElementById("filter").addEventListener("change", renderChapters);
document.getElementById("exportBtn").addEventListener("click", () => {
  const data = { app: "CBSE Class XII Study Tracker", version: 1, exportedAt: new Date().toISOString(), ratings };
  const blob = new Blob([JSON.stringify(data, null, 2)], {type:"application/json"});
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url; a.download = "cbse12-study-tracker-backup.json"; a.click();
  URL.revokeObjectURL(url);
});
document.getElementById("importFile").addEventListener("change", async event => {
  const file = event.target.files[0];
  if (!file) return;
  try {
    const data = JSON.parse(await file.text());
    const incoming = data.ratings;
    if (!incoming || typeof incoming !== "object" || Array.isArray(incoming)) throw new Error("Invalid backup");
    const allowed = new Set(Object.entries(subjects).flatMap(([s, cs]) => cs.map(c => key(s,c))));
    const cleaned = {};
    for (const [k,v] of Object.entries(incoming)) if (allowed.has(k) && Number.isInteger(v) && v >= 1 && v <= 5) cleaned[k] = v;
    if (!confirm(`Import ${Object.keys(cleaned).length} chapter ratings? This replaces the ratings currently on this device.`)) return;
    ratings = cleaned; saveRatings(); render();
    alert("Backup imported successfully.");
  } catch { alert("That file does not look like a valid tracker backup."); }
  finally { event.target.value = ""; }
});
document.getElementById("resetBtn").addEventListener("click", () => {
  if (!confirm("Reset every rating for all four subjects? Export a backup first if you may need these ratings.")) return;
  ratings = {}; saveRatings(); render();
});
let deferredPrompt;
window.addEventListener("beforeinstallprompt", event => {
  event.preventDefault(); deferredPrompt = event;
  document.getElementById("installBtn").classList.remove("hidden");
});
document.getElementById("installBtn").addEventListener("click", async () => {
  if (!deferredPrompt) return;
  deferredPrompt.prompt();
  await deferredPrompt.userChoice;
  deferredPrompt = null;
  document.getElementById("installBtn").classList.add("hidden");
});
if ("serviceWorker" in navigator) {
  window.addEventListener("load", () => navigator.serviceWorker.register("./sw.js").catch(() => {}));
}
render();
