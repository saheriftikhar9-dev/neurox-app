// Core helpers + the first 3 games: Memory Matrix, Color Confusion, Number Detective
const arena = document.getElementById("arena");
const menu = document.getElementById("menu");

let currentGame = 0;   // changes every time a game opens/closes (cancels old timers)
let keyHandler = null; // keyboard listener of the running game (if any)

function setKeyHandler(fn) {
  if (keyHandler) document.removeEventListener("keydown", keyHandler);
  keyHandler = fn;
  if (fn) document.addEventListener("keydown", fn);
}

function openArena() {
  currentGame++;
  setKeyHandler(null);
  menu.classList.add("hidden");
  arena.classList.remove("hidden");
  return currentGame; // each game keeps this number to know if it is still active
}

function closeArena() {
  currentGame++;
  setKeyHandler(null);
  arena.classList.add("hidden");
  arena.innerHTML = "";
  menu.classList.remove("hidden");
  updateCounters();
}

// small helpers used by many games
function rand(min, max) { return Math.floor(Math.random() * (max - min + 1)) + min; }
function wait(ms) { return new Promise(function (resolve) { setTimeout(resolve, ms); }); }

// fills a timer bar from 0% to 100% in `ms` milliseconds
function runTimerBar(fill, ms) {
  fill.style.transition = "none";
  fill.style.width = "0%";
  void fill.offsetWidth; // restart the animation
  fill.style.transition = "width " + ms + "ms linear";
  fill.style.width = "100%";
}

// Save one finished game (browser session + database)
function recordResult(game, category, correct, total, score) {
  const result = {
    game: game,
    category: category,
    score: score,
    accuracy: Math.round((correct / total) * 100)
  };

  const list = JSON.parse(sessionStorage.getItem("neurox_session_scores") || "[]");
  list.push(result);
  sessionStorage.setItem("neurox_session_scores", JSON.stringify(list));

  fetch("/api/result", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(result)
  }).catch(function () { console.log("Server not reachable."); });

  updateCounters();
  return result;
}

function showFinish(title, result, replayFn) {
  arena.innerHTML =
    "<h2>" + title + " - Finished</h2>" +
    "<p class='stage'>Score: <strong>" + result.score + "</strong> | Accuracy: <strong>" + result.accuracy + "%</strong></p>" +
    "<button class='btn' id='again'>Play Again</button>" +
    "<button class='btn ghost' onclick='closeArena()'>Back to Games</button>";
  document.getElementById("again").addEventListener("click", replayFn);
}

/* ---------------- 1. MEMORY MATRIX ---------------- */
function startMemory() {
  const mine = openArena();
  arena.innerHTML =
    "<h2>Memory Matrix</h2>" +
    "<p id='msg' class='muted'>Memorize the glowing tiles...</p>" +
    "<div class='matrix' id='matrix'></div>" +
    "<button class='btn ghost' onclick='closeArena()'>Back</button>";

  const grid = document.getElementById("matrix");
  const msg = document.getElementById("msg");

  // pick 4 random tiles out of 16
  const targets = new Set();
  while (targets.size < 4) {
    targets.add(rand(0, 15));
  }

  const picked = new Set();
  const cells = [];
  let canPick = false;

  for (let i = 0; i < 16; i++) {
    const cell = document.createElement("div");
    cell.className = "cell" + (targets.has(i) ? " lit" : "");
    cell.addEventListener("click", function () {
      if (!canPick) return;
      if (picked.has(i)) {
        picked.delete(i);
        cell.classList.remove("picked");
      } else if (picked.size < 4) {
        picked.add(i);
        cell.classList.add("picked");
      }
      if (picked.size === 4) finish();
    });
    grid.appendChild(cell);
    cells.push(cell);
  }

  // hide highlight after 1.8 seconds
  setTimeout(function () {
    if (mine !== currentGame) return;
    cells.forEach(function (c) { c.classList.remove("lit"); });
    canPick = true;
    msg.textContent = "Now select the 4 tiles you saw.";
  }, 1800);

  function finish() {
    canPick = false;
    let correct = 0;
    cells.forEach(function (c, i) {
      c.classList.remove("picked");
      if (picked.has(i) && targets.has(i)) { c.classList.add("right"); correct++; }
      else if (picked.has(i)) { c.classList.add("wrong"); }
      else if (targets.has(i)) { c.classList.add("missed"); }
    });
    const result = recordResult("Memory Matrix", "Memory", correct, 4, correct * 25);
    setTimeout(function () {
      if (mine !== currentGame) return;
      showFinish("Memory Matrix", result, startMemory);
    }, 1500);
  }
}

/* ---------------- 2. COLOR CONFUSION ---------------- */
function startColor() {
  openArena();
  const COLORS = [
    { name: "RED", hex: "#ff4d4d" },
    { name: "BLUE", hex: "#4d8dff" },
    { name: "GREEN", hex: "#2ecc71" },
    { name: "YELLOW", hex: "#ffd93d" }
  ];
  const ROUNDS = 5;
  let round = 0;
  let correct = 0;

  function nextRound() {
    if (round >= ROUNDS) {
      const result = recordResult("Color Confusion", "Focus & Speed", correct, ROUNDS, correct * 20);
      showFinish("Color Confusion", result, startColor);
      return;
    }
    round++;

    const word = COLORS[rand(0, COLORS.length - 1)];
    let ink = word;
    while (ink === word) {
      ink = COLORS[rand(0, COLORS.length - 1)];
    }

    arena.innerHTML =
      "<h2>Color Confusion</h2>" +
      "<p class='muted'>Round " + round + " of " + ROUNDS + " - pick the INK color!</p>" +
      "<div class='color-word' style='color:" + ink.hex + "'>" + word.name + "</div>" +
      "<div class='options' id='opts'></div>" +
      "<br><button class='btn ghost' onclick='closeArena()'>Quit</button>";

    const opts = document.getElementById("opts");
    COLORS.forEach(function (c) {
      const b = document.createElement("button");
      b.className = "btn";
      b.textContent = c.name;
      b.addEventListener("click", function () {
        if (c === ink) correct++;
        nextRound();
      });
      opts.appendChild(b);
    });
  }
  nextRound();
}

/* ---------------- 3. NUMBER DETECTIVE ---------------- */
function startNumber() {
  openArena();
  const puzzles = [
    { seq: "2, 4, 8, 16, ?",    answer: 32, options: [24, 30, 32, 36] },
    { seq: "5, 10, 20, 40, ?",  answer: 80, options: [50, 60, 80, 100] },
    { seq: "3, 6, 12, 24, ?",   answer: 48, options: [30, 36, 48, 60] },
    { seq: "10, 13, 17, 22, ?", answer: 28, options: [26, 27, 28, 30] }
  ];
  let index = 0;
  let correct = 0;

  function nextPuzzle() {
    if (index >= puzzles.length) {
      const result = recordResult("Number Detective", "Logical Reasoning", correct, puzzles.length, correct * 25);
      showFinish("Number Detective", result, startNumber);
      return;
    }
    const p = puzzles[index];
    index++;

    arena.innerHTML =
      "<h2>Number Detective</h2>" +
      "<p class='muted'>Puzzle " + index + " of " + puzzles.length + "</p>" +
      "<div class='sequence'>" + p.seq + "</div>" +
      "<div class='options' id='opts'></div>" +
      "<br><button class='btn ghost' onclick='closeArena()'>Quit</button>";

    const opts = document.getElementById("opts");
    p.options.forEach(function (n) {
      const b = document.createElement("button");
      b.className = "btn";
      b.textContent = n;
      b.addEventListener("click", function () {
        if (n === p.answer) correct++;
        nextPuzzle();
      });
      opts.appendChild(b);
    });
  }
  nextPuzzle();
}
