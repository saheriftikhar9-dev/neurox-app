// Report: group session results by category using a 75% accuracy benchmark
const THRESHOLD = 75; // change this number to make the benchmark easier/harder
const CATEGORIES = ["Memory", "Focus & Speed", "Logical Reasoning", "Language"];
const TIPS = {
  "Memory": "Practice Memory Matrix and Simon Pattern - picture the pattern in your head.",
  "Focus & Speed": "Practice Color Confusion and Falling Count - stay calm and watch carefully.",
  "Logical Reasoning": "Practice Number Detective, Sliding Puzzle and Math Blitz - look for the rule.",
  "Language": "Practice Word Builder - look for common endings like ING, ED and ER."
};

fetch("/api/me")
  .then(function (res) { if (!res.ok) throw new Error(); return res.json(); })
  .then(function (d) { document.getElementById("playerName").textContent = d.name; })
  .catch(function () { window.location.href = "login.html"; });

// all-time numbers come from the database
fetch("/api/report")
  .then(function (res) { return res.json(); })
  .then(function (d) {
    document.getElementById("allGames").textContent = d.games_played;
    document.getElementById("bestScore").textContent = d.best_score;
  })
  .catch(function () {});

const scores = JSON.parse(sessionStorage.getItem("neurox_session_scores") || "[]");
document.getElementById("totalScore").textContent = scores.reduce((s, r) => s + r.score, 0);
document.getElementById("gamesPlayed").textContent = scores.length;

const weakBox = document.getElementById("weakList");
const strongBox = document.getElementById("strongList");

function addItem(box, cls, text) {
  const div = document.createElement("div");
  div.className = "report-item " + cls;
  div.textContent = text;
  box.appendChild(div);
}

CATEGORIES.forEach(function (cat) {
  const played = scores.filter(function (r) { return r.category === cat; });

  if (played.length === 0) {
    addItem(weakBox, "weak", cat + ": not played yet. " + TIPS[cat]);
    return;
  }

  const avg = Math.round(played.reduce((s, r) => s + r.accuracy, 0) / played.length);
  if (avg >= THRESHOLD) {
    addItem(strongBox, "strong", cat + ": " + avg + "% average accuracy. Great job!");
  } else {
    addItem(weakBox, "weak", cat + ": " + avg + "% average accuracy. " + TIPS[cat]);
  }
});

if (!weakBox.children.length) addItem(weakBox, "strong", "No weak points - excellent session!");
if (!strongBox.children.length) addItem(strongBox, "weak", "No strong points yet - keep playing!");
