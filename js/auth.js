/* Simple session: mobile + role stored in localStorage.
   Prototype stand-in for JWT auth in the Spring Boot backend. */
const AUTH_KEY = "svc_session";

function getSession() {
  try { return JSON.parse(localStorage.getItem(AUTH_KEY)); } catch { return null; }
}

function requireRole(role) {
  const s = getSession();
  if (!s) {
    location.replace(`login.html?role=${encodeURIComponent(role)}`);
    return null;
  }
  if (role && s.role !== role) {
    location.replace(`login.html?role=${encodeURIComponent(role)}`);
    return null;
  }
  return s;
}

function logout() {
  localStorage.removeItem(AUTH_KEY);
  location.replace("login.html");
}

const loginForm = document.getElementById("login-form");
if (loginForm) {
  const requestedRole = new URLSearchParams(location.search).get("role");
  const roleSelect = document.getElementById("l-role");
  if ((requestedRole === "admin" || requestedRole === "citizen") && roleSelect) {
    roleSelect.value = requestedRole;
  }

  loginForm.addEventListener("submit", e => {
    e.preventDefault();
    const mobile = document.getElementById("l-mobile").value.trim();
    if (!/^\d{10}$/.test(mobile)) { alert(t("login.demo")); return; }
    const role = roleSelect.value;
    localStorage.setItem(AUTH_KEY, JSON.stringify({ mobile, role, name: role === "admin" ? "Dept. Official" : "Citizen " + mobile.slice(-4) }));
    location.replace(role === "admin" ? "admin.html" : "citizen.html");
  });
}
