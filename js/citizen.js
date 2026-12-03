/* Citizen side: register + track */
(function () {
  document.getElementById("c-name").value = session.name || "";
  renderNotificationPanel(document.getElementById("notif-mount"));

  const catSel = document.getElementById("c-category");
  function populateCategories() {
    catSel.querySelectorAll("option:not([value=''])").forEach(o => o.remove());
    Object.keys(CATEGORIES).forEach(cat => {
      const o = document.createElement("option"); o.value = cat;
      o.textContent = `${localizeCategory(cat)}  →  ${localizeDepartment(CATEGORIES[cat])}`;
      catSel.appendChild(o);
    });
  }
  populateCategories();

  const gpsButton = document.getElementById("btn-gps");
  gpsButton.addEventListener("click", () => {
    if (!navigator.geolocation) { alert(t("citizen.gpsUnsupported")); return; }
    gpsButton.innerHTML = "⌖ " + t("citizen.locating"); gpsButton.disabled = true;
    navigator.geolocation.getCurrentPosition(pos => {
      document.getElementById("c-lat").value = pos.coords.latitude.toFixed(6);
      document.getElementById("c-lng").value = pos.coords.longitude.toFixed(6);
      gpsButton.innerHTML = "📍 " + t("citizen.capture"); gpsButton.disabled = false;
    }, () => {
      alert(t("citizen.gpsDenied")); gpsButton.innerHTML = "📍 " + t("citizen.capture"); gpsButton.disabled = false;
    }, { enableHighAccuracy:true, timeout:10000, maximumAge:60000 });
  });

  document.getElementById("c-photo").addEventListener("change", e => {
    const file = e.target.files[0], img = document.getElementById("photo-preview");
    if (!file) { img.classList.add("hidden"); return; }
    const reader = new FileReader(); reader.onload = ev => { img.src = ev.target.result; img.classList.remove("hidden"); }; reader.readAsDataURL(file);
  });

  document.getElementById("complaint-form").addEventListener("submit", async e => {
    e.preventDefault();
    const complaint = {
      name:document.getElementById("c-name").value.trim(), mobile:session.mobile,
      village:document.getElementById("c-village").value.trim(), category:catSel.value,
      description:document.getElementById("c-desc").value.trim(), department:CATEGORIES[catSel.value],
      photo:document.getElementById("photo-preview").src.startsWith("data:") ? document.getElementById("photo-preview").src : "",
      lat:parseFloat(document.getElementById("c-lat").value)||null, lng:parseFloat(document.getElementById("c-lng").value)||null
    };
    const saved = await DB.add(complaint);
    sendSms(session.mobile, `Namaste ${saved.name}, complaint ${saved.id} registered & routed to ${saved.department}. Track it anytime.`);
    document.getElementById("ticket-id").textContent = saved.id;
    document.getElementById("routed-to").innerHTML = `${t("citizen.routed")}: <b>${localizeDepartment(saved.department)}</b>. ${t("citizen.currentStatus")}: <b>${t("status.submitted")}</b>.`;
    document.getElementById("register-card").classList.add("hidden"); document.getElementById("success-card").classList.remove("hidden");
  });

  document.getElementById("btn-track-new").addEventListener("click", () => {
    document.getElementById("track-id").value = document.getElementById("ticket-id").textContent;
    document.getElementById("track-card").scrollIntoView({behavior:"smooth"}); document.getElementById("btn-track").click();
  });

  function renderTracking(c) {
    const res = document.getElementById("track-result");
    if (!c) { res.innerHTML = `<p class="admin-note" style="color:var(--red)">${t("citizen.noGps")}</p>`; return; }
    const doneIdx = STATUS_FLOW.indexOf(c.status);
    const timeline = STATUS_FLOW.map((s,i) => `<div class="step ${i<=doneIdx?"done":""}"><span class="dot"></span>${localizeStatus(s)}</div>`).join("");
    res.innerHTML = `<div class="card" style="box-shadow:none;border:1px solid #e2e8e4">
      <h2>${c.id} <span class="badge ${c.status.replace(/\s/g,'.')}">${localizeStatus(c.status)}</span></h2>
      <div class="detail-row"><b>${t("citizen.categoryLabel")}:</b> ${localizeCategory(c.category)}</div>
      <div class="detail-row"><b>${t("citizen.department")}:</b> ${localizeDepartment(c.department)}</div>
      <div class="detail-row"><b>${t("citizen.assigned")}:</b> ${c.assignee || t("citizen.notAssigned")}</div>
      <div class="detail-row"><b>${t("citizen.description")}:</b> ${c.description}</div>
      <div class="detail-row"><b>${t("citizen.locationLabel")}:</b> ${c.lat != null ? c.lat + ", " + c.lng + ` (<a target="_blank" href="https://maps.google.com/?q=${c.lat},${c.lng}">${t("citizen.viewMap")}</a>)` : t("citizen.notCaptured")}</div>
      ${c.photo ? `<img class="evidence-img" src="${c.photo}" alt="evidence">` : ""}
      <h3 style="margin-top:12px">${t("citizen.timeline")}</h3><div class="timeline">${timeline}</div></div>`;
  }
  document.getElementById("btn-track").addEventListener("click", async () => renderTracking(await DB.get(document.getElementById("track-id").value)));

  document.addEventListener("svc-language-change", () => {
    populateCategories(); renderNotificationPanel(document.getElementById("notif-mount"));
    if (document.getElementById("track-id").value) document.getElementById("btn-track").click();
  });
})();
