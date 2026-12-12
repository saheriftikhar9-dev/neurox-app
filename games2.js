// 5 more games: Falling Count, Sliding Puzzle, Word Builder, Simon Pattern, Math Blitz
// Each game keeps `mine` (its own number) and checks alive() inside timers,
// so a game stops by itself if the player quits.

/* ---------------- 4. FALLING COUNT ---------------- */
function startCount() {
  const mine = openArena();
  const alive = function () { return mine === currentGame; };

  const SHAPES = [
    { name: "TRIANGLES", symbol: "▲" },
    { name: "CIRCLES",   symbol: "●" },
    { name: "SQUARES",   symbol: "■" },
    { name: "STARS",     symbol: "★" }
  ];
  const COLORS = ["#ff4d4d", "#4d8dff", "#2ecc71", "#ffd93d", "#c77dff", "#19d3c5"];
  const ROUNDS = 4;
  const ROUND_MS = 9000; // length of the timer bar
  let round = 0;
  let correct = 0;

  function nextRound() {
    if (!alive()) return;
    if (round >= ROUNDS) {
      const result = recordResult("Falling Count", "Focus & Speed", correct, ROUNDS, correct * 25);
      showFinish("Falling Count", result, startCount);
      return;
    }
    round++;

    // choose what to count, and how many will fall
    const target = SHAPES[rand(0, SHAPES.length - 1)];
    const answer = rand(3, 9);
    const others = SHAPES.filter(function (s) { return s !== target; });
    const falling = [];
    for (let i = 0; i < answer; i++) falling.push(target.symbol);
    const extra = rand(3, 6); // other shapes to confuse the player
    for (let i = 0; i < extra; i++) falling.push(others[rand(0, others.length - 1)].symbol);
    falling.sort(function () { return Math.random() - 0.5; });

    arena.innerHTML =
      "<h2>Falling Count</h2>" +
      "<p class='muted'>Round " + round + " of " + ROUNDS + "</p>" +
      "<p class='stage'>Count the <strong>" + target.name + "</strong> <span class='big-symbol'>" + target.symbol + "</span></p>" +
      "<div class='timerbar'><div class='timerfill' id='tfill'></div></div>" +
      "<div class='field' id='field'></div>" +
      "<button class='btn ghost' onclick='closeArena()'>Quit</button>";

    const field = document.getElementById("field");
    falling.forEach(function (symbol, i) {
      const el = document.createElement("span");
      el.className = "faller";
      el.textContent = symbol;
      el.style.left = rand(4, 88) + "%";
      el.style.color = COLORS[rand(0, COLORS.length - 1)];
      el.style.animationDuration = (rand(28, 36) / 10) + "s";
      el.style.animationDelay = Math.round(i * 4500 / falling.length + rand(0, 300)) + "ms";
      field.appendChild(el);
    });

    runTimerBar(document.getElementById("tfill"), ROUND_MS);
    setTimeout(askAnswer, ROUND_MS); // when the bar is full the field closes

    function askAnswer() {
      if (!alive()) return;
      field.innerHTML =
        "<div class='ask'>" +
        "<p class='stage'>Time's up! How many <strong>" + target.name + "</strong> did you count?</p>" +
        "<input id='ans' class='answer-input' type='number' min='0' max='30'>" +
        "<p id='fb' class='stage'></p>" +
        "<button class='btn' id='sendAns'>Submit</button></div>";
      const input = document.getElementById("ans");
      const fb = document.getElementById("fb");
      input.focus();
      let sent = false;

      function submit() {
        if (sent || input.value === "") return;
        sent = true;
        if (Number(input.value) === answer) {
          correct++;
          fb.textContent = "Correct! " + answer + " " + target.name.toLowerCase();
        } else {
          fb.textContent = "Not quite - there were " + answer;
        }
        setTimeout(nextRound, 1300);
      }
      document.getElementById("sendAns").addEventListener("click", submit);
      input.addEventListener("keydown", function (e) { if (e.key === "Enter") submit(); });
    }
  }
  nextRound();
}

/* ---------------- 5. SLIDING PUZZLE ---------------- */
function startPuzzle() {
  const mine = openArena();
  let board = [];
  let moves = 0;
  let done = false;

  // neighbours of a position on the 3x3 board
  function neighbors(pos) {
    const r = Math.floor(pos / 3), c = pos % 3, out = [];
    if (r > 0) out.push(pos - 3);
    if (r < 2) out.push(pos + 3);
    if (c > 0) out.push(pos - 1);
    if (c < 2) out.push(pos + 1);
    return out;
  }
  function isSolved() {
    for (let i = 0; i < 8; i++) if (board[i] !== i + 1) return false;
    return true;
  }
  // shuffle by making random legal moves, so the puzzle is always solvable
  function shuffle() {
    do {
      board = [1, 2, 3, 4, 5, 6, 7, 8, 0];
      let empty = 8, last = -1;
      for (let k = 0; k < 25; k++) {
        const options = neighbors(empty).filter(function (n) { return n !== last; });
        const n = options[rand(0, options.length - 1)];
        board[empty] = board[n];
        board[n] = 0;
        last = empty;
        empty = n;
      }
    } while (isSolved());
  }

  arena.innerHTML =
    "<h2>Sliding Puzzle</h2>" +
    "<p class='muted'>Slide tiles into order 1 to 8 (empty space last).</p>" +
    "<p class='stage'>Moves: <strong id='moves'>0</strong></p>" +
    "<div class='slide-grid' id='grid'></div>" +
    "<button class='btn ghost' id='giveUp'>Give Up</button>" +
    "<button class='btn ghost' onclick='closeArena()'>Back</button>";

  const grid = document.getElementById("grid");

  function draw() {
    grid.innerHTML = "";
    board.forEach(function (value, pos) {
      const t = document.createElement("div");
      t.className = "tile" + (value === 0 ? " empty" : "");
      t.textContent = value === 0 ? "" : value;
      t.addEventListener("click", function () { move(pos); });
      grid.appendChild(t);
    });
  }

  function move(pos) {
    if (done) return;
    const empty = board.indexOf(0);
    if (neighbors(empty).indexOf(pos) === -1) return;
    board[empty] = board[pos];
    board[pos] = 0;
    moves++;
    document.getElementById("moves").textContent = moves;
    draw();
    if (isSolved()) finish(true);
  }

  function finish(solved) {
    done = true;
    const score = solved ? Math.max(40, 100 - Math.max(0, moves - 25) * 2) : 0;
    const result = recordResult("Sliding Puzzle", "Logical Reasoning", solved ? 1 : 0, 1, score);
    if (solved) {
      document.querySelector(".muted").textContent = "Solved in " + moves + " moves!";
      setTimeout(function () {
        if (mine === currentGame) showFinish("Sliding Puzzle", result, startPuzzle);
      }, 1200);
    } else {
      showFinish("Sliding Puzzle", result, startPuzzle);
    }
  }

  document.getElementById("giveUp").addEventListener("click", function () { if (!done) finish(false); });
  shuffle();
  draw();
}

/* ---------------- 6. WORD BUILDER (Scrabble style) ---------------- */
function startWords() {
  const mine = openArena();
  const alive = function () { return mine === currentGame; };

  const TIME = 60;   // seconds
  const TARGET = 5;  // find 5 words for 100% accuracy

  const seed = SEEDS[rand(0, SEEDS.length - 1)];
  const rack = seed.split("").sort(function () { return Math.random() - 0.5; });
  let used = [];     // tile positions used for the current word, in order
  let found = [];
  let points = 0;
  let finished = false;
  let left = TIME;

  arena.innerHTML =
    "<h2>Word Builder</h2>" +
    "<p class='muted'>Make words (3+ letters) from the tiles. Click tiles or use your keyboard.</p>" +
    "<div class='timerbar'><div class='timerfill' id='tfill'></div></div>" +
    "<p class='stage'>Time left: <strong id='left'>" + TIME + "</strong>s | Words: <strong id='count'>0</strong> | Points: <strong id='pts'>0</strong></p>" +
    "<div class='rack' id='rack'></div>" +
    "<div class='current' id='current'></div>" +
    "<p class='stage' id='msg'></p>" +
    "<button class='btn' id='submitWord'>Submit</button>" +
    "<button class='btn ghost' id='backBtn'>Delete</button>" +
    "<button class='btn ghost' id='clearBtn'>Clear</button>" +
    "<button class='btn ghost' id='shuffleBtn'>Shuffle</button>" +
    "<p class='muted' id='foundList'></p>" +
    "<button class='btn ghost' id='finishBtn'>Finish Now</button>" +
    "<button class='btn ghost' onclick='closeArena()'>Quit</button>";

  const rackEl = document.getElementById("rack");
  const currentEl = document.getElementById("current");
  const msgEl = document.getElementById("msg");

  function currentWord() {
    return used.map(function (i) { return rack[i]; }).join("");
  }

  function draw() {
    rackEl.innerHTML = "";
    rack.forEach(function (letter, i) {
      const b = document.createElement("button");
      b.className = "letter" + (used.indexOf(i) !== -1 ? " used" : "");
      b.textContent = letter;
      b.addEventListener("click", function () { addTile(i); });
      rackEl.appendChild(b);
    });
    currentEl.textContent = currentWord();
  }

  function addTile(i) {
    if (finished || used.indexOf(i) !== -1) return;
    used.push(i);
    msgEl.textContent = "";
    draw();
  }

  function addLetter(ch) {
    for (let i = 0; i < rack.length; i++) {
      if (rack[i] === ch && used.indexOf(i) === -1) { addTile(i); return; }
    }
  }

  function submit() {
    if (finished) return;
    const word = currentWord();
    if (word.length < 3) {
      msgEl.textContent = "Use at least 3 letters.";
      return;
    }
    if (found.indexOf(word) !== -1) {
      msgEl.textContent = "Already found!";
    } else if (WORD_SET.has(word)) {
      found.push(word);
      points += word.length * 3;
      msgEl.textContent = "Nice! +" + (word.length * 3) + " points";
      document.getElementById("count").textContent = found.length;
      document.getElementById("pts").textContent = points;
      document.getElementById("foundList").textContent = "Found: " + found.join(", ");
    } else {
      msgEl.textContent = "'" + word.toUpperCase() + "' is not in the dictionary.";
    }
    used = [];
    draw();
  }

  function endGame() {
    if (finished) return;
    finished = true;
    clearInterval(timer);
    setKeyHandler(null);
    const result = recordResult("Word Builder", "Language", Math.min(found.length, TARGET), TARGET, Math.min(100, points));
    arena.innerHTML =
      "<h2>Word Builder - Finished</h2>" +
      "<p class='stage'>Score: <strong>" + result.score + "</strong> | Accuracy: <strong>" + result.accuracy + "%</strong></p>" +
      "<p class='muted'>Words found: " + (found.length ? found.join(", ") : "none") + "</p>" +
      "<p class='muted'>The hidden 7-letter word was: <strong>" + seed.toUpperCase() + "</strong></p>" +
      "<button class='btn' id='again'>Play Again</button>" +
      "<button class='btn ghost' onclick='closeArena()'>Back to Games</button>";
    document.getElementById("again").addEventListener("click", startWords);
  }

  document.getElementById("submitWord").addEventListener("click", submit);
  document.getElementById("backBtn").addEventListener("click", function () { used.pop(); draw(); });
  document.getElementById("clearBtn").addEventListener("click", function () { used = []; draw(); });
  document.getElementById("shuffleBtn").addEventListener("click", function () {
    used = [];
    rack.sort(function () { return Math.random() - 0.5; });
    draw();
  });
  document.getElementById("finishBtn").addEventListener("click", endGame);

  // keyboard: letters, Backspace, Enter
  setKeyHandler(function (e) {
    if (e.key === "Enter") { e.preventDefault(); submit(); }
    else if (e.key === "Backspace") { used.pop(); draw(); }
    else if (/^[a-zA-Z]$/.test(e.key)) { addLetter(e.key.toLowerCase()); }
  });

  const timer = setInterval(function () {
    if (!alive()) { clearInterval(timer); return; }
    left--;
    document.getElementById("left").textContent = left;
    if (left <= 0) endGame();
  }, 1000);

  runTimerBar(document.getElementById("tfill"), TIME * 1000);
  draw();
}

/* ---------------- 7. SIMON PATTERN ---------------- */
function startSimon() {
  const mine = openArena();
  const alive = function () { return mine === currentGame; };

  const COLORS = ["#ff4d4d", "#4d8dff", "#2ecc71", "#ffd93d"];
  const MAX_LEVEL = 6;
  const seq = [];
  let pos = 0;
  let completed = 0;
  let accepting = false;

  arena.innerHTML =
    "<h2>Simon Pattern</h2>" +
    "<p class='stage' id='msg'></p>" +
    "<div class='pads' id='pads'></div>" +
    "<button class='btn ghost' onclick='closeArena()'>Quit</button>";

  const msg = document.getElementById("msg");
  const padsEl = document.getElementById("pads");
  const pads = COLORS.map(function (color, i) {
    const p = document.createElement("div");
    p.className = "pad";
    p.style.background = color;
    p.addEventListener("click", function () { onPad(i); });
    padsEl.appendChild(p);
    return p;
  });

  async function playRound() {
    seq.push(rand(0, 3));
    pos = 0;
    accepting = false;
    msg.textContent = "Level " + (completed + 1) + " of " + MAX_LEVEL + " - watch the pattern...";
    await wait(800);
    for (let k = 0; k < seq.length; k++) {
      if (!alive()) return;
      pads[seq[k]].classList.add("on");
      await wait(450);
      pads[seq[k]].classList.remove("on");
      await wait(250);
    }
    if (!alive()) return;
    accepting = true;
    msg.textContent = "Your turn! Repeat the pattern.";
  }

  async function onPad(i) {
    if (!accepting) return;
    pads[i].classList.add("on");
    setTimeout(function () { pads[i].classList.remove("on"); }, 200);

    if (i !== seq[pos]) {
      accepting = false;
      msg.textContent = "Wrong pad!";
      await wait(900);
      if (alive()) finish();
      return;
    }
    pos++;
    if (pos === seq.length) {
      accepting = false;
      completed++;
      msg.textContent = "Correct!";
      await wait(900);
      if (!alive()) return;
      if (completed >= MAX_LEVEL) finish(); else playRound();
    }
  }

  function finish() {
    const result = recordResult("Simon Pattern", "Memory", completed, MAX_LEVEL, Math.round(completed / MAX_LEVEL * 100));
    showFinish("Simon Pattern", result, startSimon);
  }

  playRound();
}

/* ---------------- 8. MATH BLITZ ---------------- */
function startMath() {
  const mine = openArena();
  const alive = function () { return mine === currentGame; };

  const TIME = 30;
  let left = TIME, correct = 0, asked = 0, answer = 0;

  arena.innerHTML =
    "<h2>Math Blitz</h2>" +
    "<p class='muted'>Solve as many as you can. Type the answer and press Enter.</p>" +
    "<div class='timerbar'><div class='timerfill' id='tfill'></div></div>" +
    "<p class='stage'>Time left: <strong id='left'>" + TIME + "</strong>s</p>" +
    "<div class='sequence' id='q'></div>" +
    "<input id='ans' class='answer-input' type='number'>" +
    "<p class='muted' id='scoreLine'>Correct: 0</p>" +
    "<button class='btn ghost' onclick='closeArena()'>Quit</button>";

  const qEl = document.getElementById("q");
  const input = document.getElementById("ans");

  function newQuestion() {
    const op = ["+", "-", "×"][rand(0, 2)];
    let a, b;
    if (op === "+") { a = rand(10, 60); b = rand(10, 60); answer = a + b; }
    else if (op === "-") { a = rand(20, 80); b = rand(5, a - 5); answer = a - b; }
    else { a = rand(2, 12); b = rand(2, 9); answer = a * b; }
    qEl.textContent = a + " " + op + " " + b + " = ?";
    input.value = "";
    input.focus();
  }

  input.addEventListener("keydown", function (e) {
    if (e.key !== "Enter" || input.value === "") return;
    asked++;
    if (Number(input.value) === answer) correct++;
    document.getElementById("scoreLine").textContent = "Correct: " + correct + " of " + asked;
    newQuestion();
  });

  const timer = setInterval(function () {
    if (!alive()) { clearInterval(timer); return; }
    left--;
    document.getElementById("left").textContent = left;
    if (left <= 0) {
      clearInterval(timer);
      const result = recordResult("Math Blitz", "Logical Reasoning", correct, Math.max(asked, 1), Math.min(100, correct * 10));
      showFinish("Math Blitz", result, startMath);
    }
  }, 1000);

  runTimerBar(document.getElementById("tfill"), TIME * 1000);
  newQuestion();
}
