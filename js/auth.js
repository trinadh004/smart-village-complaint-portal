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
  if (role === "admin") {
    const accounts = JSON.parse(localStorage.getItem("svc_admin_accounts") || "[]");
    if (!accounts.some(account => account.officialId === s.officialId)) {
      localStorage.removeItem(AUTH_KEY);
      location.replace("login.html?role=admin");
      return null;
    }
  }
  return s;
}

function logout() {
  localStorage.removeItem(AUTH_KEY);
  location.replace("login.html");
}

const loginForm = document.getElementById("login-form");
if (loginForm) {
  const requestedRole = new URLSearchParams(location.search).get("role") || "citizen";
  const roleSelect = document.getElementById("l-role");
  const citizenFields = document.getElementById("citizen-login-fields");
  const adminFields = document.getElementById("admin-login-fields");
  const loginMode = document.getElementById("admin-login-mode");
  const registerMode = document.getElementById("admin-register-mode");
  const loginTab = document.getElementById("admin-login-tab");
  const registerTab = document.getElementById("admin-register-tab");
  const submitButton = document.getElementById("login-submit");
  let adminMode = "login";

  roleSelect.value = requestedRole;
  const switchRole = () => {
    const admin = roleSelect.value === "admin";
    citizenFields.classList.toggle("hidden", admin);
    adminFields.classList.toggle("hidden", !admin);
  };
  roleSelect.addEventListener("change", switchRole);
  switchRole();

  const switchAdminMode = mode => {
    adminMode = mode;
    loginMode.classList.toggle("hidden", mode !== "login");
    registerMode.classList.toggle("hidden", mode !== "register");
    loginTab.classList.toggle("active", mode === "login");
    registerTab.classList.toggle("active", mode === "register");
    submitButton.textContent = mode === "register" ? "Upload & Generate Official ID" : "Sign In";
  };
  loginTab.addEventListener("click", () => switchAdminMode("login"));
  registerTab.addEventListener("click", () => switchAdminMode("register"));

  loginForm.addEventListener("submit", e => {
    e.preventDefault();
    const role = roleSelect.value;
    if (role === "citizen") {
      const mobile = document.getElementById("l-mobile").value.trim();
      if (!/^\d{10}$/.test(mobile)) { alert(t("login.demo")); return; }
      localStorage.setItem(AUTH_KEY, JSON.stringify({ mobile, role, name: "Citizen " + mobile.slice(-4) }));
      location.replace("citizen.html");
      return;
    }

    const accounts = JSON.parse(localStorage.getItem("svc_admin_accounts") || "[]");
    if (adminMode === "register") {
      const name = document.getElementById("a-name").value.trim();
      const department = document.getElementById("a-department").value;
      const mobile = document.getElementById("a-mobile").value.trim();
      const file = document.getElementById("a-government-id").files[0];
      if (!name || !department || !file) { alert("Enter your name, department, and upload a government ID."); return; }
      if (!["image/jpeg", "image/png", "application/pdf"].includes(file.type)) { alert("Upload a JPG, PNG, or PDF government ID."); return; }
      if (file.size > 2 * 1024 * 1024) { alert("Government ID must be smaller than 2 MB."); return; }
      const reader = new FileReader();
      reader.onload = () => {
        const id = "SVA-" + String(Date.now()).slice(-6);
        accounts.push({ officialId: id, name, department, mobile, governmentId: reader.result });
        localStorage.setItem("svc_admin_accounts", JSON.stringify(accounts));
        const box = document.getElementById("generated-official-id");
        box.classList.remove("hidden");
        box.innerHTML = `<b>Official ID generated:</b><span>${id}</span><small>Save this ID. It is required for every admin login.</small>`;
        document.getElementById("l-official-id").value = id;
        switchAdminMode("login");
      };
      reader.readAsDataURL(file);
      return;
    }

    const officialId = document.getElementById("l-official-id").value.trim().toUpperCase();
    const account = accounts.find(item => item.officialId === officialId);
    if (!/^SVA-[A-Z0-9]{6}$/.test(officialId) || !account) {
      alert("Official ID not found. Register by uploading a government ID first.");
      return;
    }
    localStorage.setItem(AUTH_KEY, JSON.stringify({ mobile: account.mobile || "", role: "admin", name: account.name, officialId: account.officialId, department: account.department }));
    location.replace("admin.html");
  });
}
