// Theme switcher: remembers the chosen theme in the browser and applies it on every page.
// Each theme = [id, name, color 1, color 2]. The colors themselves are in style.css.
const THEMES = [
  ["cocoa-gold",  "Cocoa & Gold",  "#3b2318", "#f0b86e"],
  ["mocha-mint",  "Mocha & Mint",  "#32241b", "#7be8c8"],
  ["berry-cocoa", "Berry Cocoa",   "#3d1526", "#ff8fb3"],
  ["latte",       "Latte (light)", "#f3e6d6", "#9a5632"],
  ["midnight",    "Midnight Teal", "#14233f", "#19d3c5"]
];

function getSavedTheme() {
  try { return localStorage.getItem("neurox_theme") || "cocoa-gold"; } catch (e) { return "cocoa-gold"; }
}

// apply immediately (this script is loaded in <head>) so the page never flashes the wrong colors
document.documentElement.setAttribute("data-theme", getSavedTheme());

document.addEventListener("DOMContentLoaded", function () {
  const box = document.createElement("div");
  box.className = "theme-picker";
  const label = document.createElement("span");
  label.textContent = "Theme";
  box.appendChild(label);

  THEMES.forEach(function (t) {
    const dot = document.createElement("button");
    dot.className = "theme-dot";
    dot.title = t[1];
    dot.setAttribute("aria-label", t[1] + " theme");
    dot.style.background = "linear-gradient(135deg, " + t[2] + " 50%, " + t[3] + " 50%)";
    if (t[0] === getSavedTheme()) dot.classList.add("active");
    dot.addEventListener("click", function () {
      document.documentElement.setAttribute("data-theme", t[0]);
      try { localStorage.setItem("neurox_theme", t[0]); } catch (e) {}
      box.querySelectorAll(".theme-dot").forEach(function (d) { d.classList.remove("active"); });
      dot.classList.add("active");
    });
    box.appendChild(dot);
  });
  document.body.appendChild(box);
});
