// Dashboard: header info, game cards, counters, navigation buttons

// To add a new game: write its start function, then add ONE line here.
const GAMES = [
  { title: "Memory Matrix",    category: "Memory",            text: "Remember 4 glowing tiles.",            start: startMemory },
  { title: "Simon Pattern",    category: "Memory",            text: "Repeat the growing color pattern.",    start: startSimon },
  { title: "Color Confusion",  category: "Focus & Speed",     text: "Pick the ink color, not the word.",    start: startColor },
  { title: "Falling Count",    category: "Focus & Speed",     text: "Count the shapes as they fall.",       start: startCount },
  { title: "Number Detective", category: "Logical Reasoning", text: "Find the next number.",                start: startNumber },
  { title: "Sliding Puzzle",   category: "Logical Reasoning", text: "Slide the tiles into order 1 to 8.",   start: startPuzzle },
  { title: "Math Blitz",       category: "Logical Reasoning", text: "Solve fast sums in 30 seconds.",       start: startMath },
  { title: "Word Builder",     category: "Language",          text: "Build words from 7 letter tiles.",     start: startWords }
];

const list = document.getElementById("gameList");
GAMES.forEach(function (g) {
  const card = document.createElement("div");
  card.className = "game-card";
  const h = document.createElement("h3");
  h.textContent = g.title;
  const p = document.createElement("p");
  p.className = "muted";
  p.textContent = g.category + " - " + g.text;
  const b = document.createElement("button");
  b.className = "btn";
  b.textContent = "Play";
  b.addEventListener("click", g.start);
  card.append(h, p, b);
  list.appendChild(card);
});

// who is logged in?
fetch("/api/me")
  .then(function (res) { if (!res.ok) throw new Error("not logged in"); return res.json(); })
  .then(function (data) { document.getElementById("playerName").textContent = data.name; })
  .catch(function () { window.location.href = "login.html"; });

function updateCounters() {
  const scores = JSON.parse(sessionStorage.getItem("neurox_session_scores") || "[]");
  document.getElementById("gameCount").textContent = scores.length;
  document.getElementById("totalScore").textContent = scores.reduce((sum, r) => sum + r.score, 0);
}
updateCounters();

document.getElementById("reportBtn").addEventListener("click", function () {
  window.location.href = "report.html";
});

document.getElementById("logoutBtn").addEventListener("click", async function () {
  try { await fetch("/api/logout", { method: "POST" }); } catch (e) {}
  sessionStorage.removeItem("neurox_session_scores");
  window.location.href = "login.html";
});
