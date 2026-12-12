// Login / Sign up. Passwords are sent to the server and stored there as a hash.
let mode = "login";

const form = document.getElementById("authForm");
const nameRow = document.getElementById("nameRow");
const nameInput = document.getElementById("name");
const passInput = document.getElementById("password");
const errorEl = document.getElementById("error");

function setMode(newMode) {
  mode = newMode;
  const signup = mode === "signup";
  nameRow.classList.toggle("hidden", !signup);
  nameInput.required = signup;
  document.getElementById("title").textContent = signup ? "Create Account" : "Player Login";
  document.getElementById("submitBtn").textContent = signup ? "Sign Up" : "Login";
  document.getElementById("switchText").textContent = signup ? "Already registered?" : "New player?";
  document.getElementById("switchBtn").textContent = signup ? "Back to login" : "Create an account";
  errorEl.textContent = "";
}

document.getElementById("switchBtn").addEventListener("click", function () {
  setMode(mode === "login" ? "signup" : "login");
});

document.getElementById("showPw").addEventListener("change", function (e) {
  passInput.type = e.target.checked ? "text" : "password";
});

form.addEventListener("submit", async function (e) {
  e.preventDefault();
  errorEl.textContent = "";

  const payload = {
    email: document.getElementById("email").value.trim(),
    password: passInput.value
  };
  if (mode === "signup") payload.name = nameInput.value.trim();

  try {
    const res = await fetch(mode === "signup" ? "/api/register" : "/api/login", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload)
    });
    const data = await res.json();
    if (res.ok && data.ok) {
      sessionStorage.setItem("neurox_session_scores", JSON.stringify([]));
      window.location.href = "intro.html";
    } else {
      errorEl.textContent = data.error || "Something went wrong";
    }
  } catch (err) {
    errorEl.textContent = "Cannot reach the server. Is NEUROX running?";
  }
});
