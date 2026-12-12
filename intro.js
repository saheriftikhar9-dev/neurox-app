// 30-second intro with 3 staged messages, then auto-redirect
// (this page is only served by the server when the player is logged in)
const INTRO_SECONDS = 30; // change this number to make the intro shorter/longer

const stages = [
  "New Rock 1: Memory & Visual Recall - remember the pattern, then repeat it.",
  "New Rock 2: Focus & Reaction Speed - trust your eyes, not the words.",
  "New Rock 3: Logic & Weak-Point Diagnostics - find the rule, see where to improve."
];

let left = INTRO_SECONDS;
const timerEl = document.getElementById("timer");
const stageEl = document.getElementById("stage");

function goDashboard() {
  clearInterval(clock);
  document.getElementById("introCard").classList.add("hidden");
  window.location.href = "dashboard.html";
}

function tick() {
  timerEl.textContent = left;
  const elapsed = INTRO_SECONDS - left;
  const index = Math.min(stages.length - 1, Math.floor(elapsed / (INTRO_SECONDS / stages.length)));
  stageEl.textContent = stages[index];
  if (left <= 0) {
    goDashboard();
    return;
  }
  left--;
}

const clock = setInterval(tick, 1000);
tick();
document.getElementById("skipBtn").addEventListener("click", goDashboard);
