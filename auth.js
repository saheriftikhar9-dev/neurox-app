// Login / Sign up. Passwords are sent to the server and stored there as a hash.
let mode = "login";

const form = document.getElementById("authForm");
const nameRow = document.getElementById("nameRow");
const nameInput = document.getElementById("name");
const passInput = document.getElementById("password");
const errorEl = document.getElementById("error");
const submitBtn = document.getElementById("submitBtn");

function setMode(newMode) {
  mode = newMode;
  const signup = mode === "signup";
  nameRow.classList.toggle("hidden", !signup);
  nameInput.required = signup;
  document.getElementById("title").textContent = signup ? "Create Account" : "Player Login";
  submitBtn.textContent = signup ? "Sign Up" : "Login";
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

  const email = document.getElementById("email").value.trim();
  const password = passInput.value;
  const name = nameInput.value.trim();

  if (!email || !password || (mode === "signup" && !name)) {
    errorEl.textContent = "Please fill in all required fields.";
    return;
  }

  const payload = { email, password };
  if (mode === "signup") payload.name = name;

  const originalBtnText = submitBtn.textContent;
  submitBtn.disabled = true;
  submitBtn.textContent = mode === "signup" ? "Signing up..." : "Logging in...";

  try {
    const endpoint = mode === "signup" ? "/api/register" : "/api/login";
    const res = await fetch(endpoint, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Accept": "application/json"
      },
      body: JSON.stringify(payload)
    });

    const rawText = await res.text();
    let data = {};
    try {
      data = rawText ? JSON.parse(rawText) : {};
    } catch (parseErr) {
      errorEl.textContent = res.ok
        ? "Unexpected server response format."
        : `Server error (${res.status}). Check Flask /api routes and Vercel logs.`;
      return;
    }

    if (res.ok && data.ok) {
      sessionStorage.setItem("neurox_session_scores", JSON.stringify([]));
      if (data.user) {
        sessionStorage.setItem("neurox_user", JSON.stringify(data.user));
      }
      window.location.href = "intro.html";
    } else {
      errorEl.textContent = data.error || `Request failed (${res.status}).`;
    }
  } catch (err) {
    errorEl.textContent = "Cannot reach the server. Is NEUROX running?";
  } finally {
    submitBtn.disabled = false;
    submitBtn.textContent = originalBtnText;
  }
});
