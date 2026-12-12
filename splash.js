// Show the NEUROX name for a few seconds, then open the login page
const SPLASH_MS = 3500; // change this to make the splash shorter/longer
setTimeout(function () {
  window.location.href = "login.html";
}, SPLASH_MS);
