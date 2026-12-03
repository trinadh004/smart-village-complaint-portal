/* SMS-style notifications: simulated SMS log + toast alert.
   In production these become real SMS/WhatsApp gateway calls. */
const NOTIF_KEY = "svc_notifications";

function getNotifications() { return JSON.parse(localStorage.getItem(NOTIF_KEY) || "[]"); }

function sendSms(toMobile, message) {
  const list = getNotifications();
  const sms = {
    id: "SMS-" + Date.now(),
    to: "+91 " + toMobile,
    message,
    at: new Date().toISOString()
  };
  list.unshift(sms);
  localStorage.setItem(NOTIF_KEY, JSON.stringify(list));
  toast("📱 " + t("sms.simulated") + "\n→ " + sms.to + ": " + message);
  return sms;
}

function toast(msg) {
  const el = document.createElement("div");
  el.className = "toast";
  el.textContent = msg;
  document.body.appendChild(el);
  setTimeout(() => el.classList.add("show"));
  setTimeout(() => { el.classList.remove("show"); setTimeout(() => el.remove(), 400); }, 4500);
}

/* Render notification bell + panel for an admin/citizen page */
function renderNotificationPanel(mount) {
  const list = getNotifications();
  mount.innerHTML = `
    <details class="notif-panel">
      <summary>🔔 ${t("sms.log")} (${list.length})</summary>
      <div class="notif-list">
        ${list.length ? list.map(n => `
          <div class="notif-item">
            <div><b>${n.to}</b> <span class="admin-note">${new Date(n.at).toLocaleString()}</span></div>
            <div>${n.message}</div>
          </div>`).join("") : `<p class="admin-note">${t("sms.empty")}</p>`}
      </div>
    </details>`;
}
