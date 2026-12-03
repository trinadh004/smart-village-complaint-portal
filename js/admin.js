/* Admin side: dashboard, filters, assign, status updates */
(function () {
  const mount = document.getElementById("notif-mount");
  const deptSel = document.getElementById("f-dept");
  const statSel = document.getElementById("f-status");
  const search = document.getElementById("f-search");
  const tbody = document.getElementById("tbody");

  function escapeHtml(value) {
    return String(value ?? "").replace(/[&<>'"]/g, char => ({
      "&": "&amp;", "<": "&lt;", ">": "&gt;", "'": "&#39;", '"': "&quot;"
    })[char]);
  }

  function populateDepartments() {
    deptSel.querySelectorAll("option:not([value=''])").forEach(option => option.remove());
    [...new Set(Object.values(CATEGORIES))].forEach(department => {
      const option = document.createElement("option"); option.value = department;
      option.textContent = localizeDepartment(department); deptSel.appendChild(option);
    });
  }
  function populateStatuses() {
    [...statSel.options].forEach(option => { if (option.value) option.textContent = localizeStatus(option.value); });
  }
  function renderStats(list) {
    const count = status => list.filter(complaint => complaint.status === status).length;
    document.getElementById("stats").innerHTML = `
      <div class="stat"><div class="num">${list.length}</div><div class="lbl">${t("admin.total")}</div></div>
      <div class="stat"><div class="num">${count("Submitted")}</div><div class="lbl">${t("admin.submitted")}</div></div>
      <div class="stat"><div class="num">${count("Assigned")}</div><div class="lbl">${t("admin.assigned")}</div></div>
      <div class="stat"><div class="num">${count("In Progress")}</div><div class="lbl">${t("admin.inProgress")}</div></div>
      <div class="stat"><div class="num">${count("Resolved")}</div><div class="lbl">${t("admin.resolved")}</div></div>`;
  }

  async function render() {
    let list = await DB.refresh();
    if (deptSel.value) list = list.filter(complaint => complaint.department === deptSel.value);
    if (statSel.value) list = list.filter(complaint => complaint.status === statSel.value);
    const query = search.value.trim().toLowerCase();
    if (query) list = list.filter(complaint => [complaint.id, complaint.name, complaint.village, complaint.category, complaint.assignee].join(" ").toLowerCase().includes(query));
    renderStats(await DB.refresh());
    document.getElementById("count").textContent = `(${list.length})`;
    if (!list.length) { tbody.innerHTML = `<tr><td colspan="9" class="admin-note empty-row">${t("admin.noMatch")}</td></tr>`; return; }

    const assignees = ["S. Ravi", "M. Rao", "K. Kumar", "T. Devi"];
    tbody.innerHTML = list.map(complaint => {
      const photo = complaint.photo ? `<a href="${escapeHtml(complaint.photo)}" target="_blank" rel="noopener"><img class="evidence-thumb" src="${escapeHtml(complaint.photo)}" alt="Evidence"></a>` : "—";
      const location = complaint.lat != null && complaint.lng != null ? `<a target="_blank" rel="noopener" href="https://maps.google.com/?q=${encodeURIComponent(complaint.lat)},${encodeURIComponent(complaint.lng)}">📍 ${Number(complaint.lat).toFixed(4)}, ${Number(complaint.lng).toFixed(4)}</a>` : t("admin.noGps");
      return `<tr>
        <td><b>${escapeHtml(complaint.id)}</b><div class="admin-note">${complaint.createdAt ? new Date(complaint.createdAt).toLocaleDateString() : "—"}</div></td>
        <td>${escapeHtml(complaint.name)}<div class="admin-note">${escapeHtml(complaint.mobile || "")}</div></td>
        <td>${escapeHtml(complaint.village)}</td><td>${escapeHtml(localizeCategory(complaint.category))}</td>
        <td>${escapeHtml(localizeDepartment(complaint.department))}</td>
        <td>${photo}<div class="admin-note">${location}</div></td>
        <td><span class="badge ${escapeHtml(complaint.status.replace(/\s/g,"."))}">${escapeHtml(localizeStatus(complaint.status))}</span></td>
        <td>${escapeHtml(complaint.assignee || "—")}</td>
        <td><select class="inline" data-id="${escapeHtml(complaint.id)}" data-field="assignee" aria-label="Assign complaint">
          <option value="">${escapeHtml(t("admin.assign"))}</option>
          ${assignees.map(name => `<option value="${escapeHtml(name)}" ${complaint.assignee === name ? "selected" : ""}>${escapeHtml(name)}</option>`).join("")}
        </select><select class="inline status-select" data-id="${escapeHtml(complaint.id)}" data-field="status" aria-label="Update complaint status">
          ${STATUS_FLOW.map(status => `<option value="${escapeHtml(status)}" ${complaint.status === status ? "selected" : ""}>${escapeHtml(localizeStatus(status))}</option>`).join("")}
        </select></td></tr>`;
    }).join("");
    tbody.querySelectorAll("select").forEach(select => select.addEventListener("change", () => updateComplaint(select)));
  }

  async function updateComplaint(select) {
    const id = select.dataset.id, field = select.dataset.field;
    const complaint = await DB.get(id);
    if (!complaint) return;
    if (field === "assignee") {
      const assignee = select.value;
      await DB.update(id, assignee ? { assignee } : { assignee: "" });
      if (assignee) sendSms(complaint.mobile, `Complaint ${id} assigned to ${assignee} (${complaint.department}). Current status: Assigned.`);
    } else {
      const status = select.value;
      if (complaint.status === status) return;
      await DB.update(id, { status });
      sendSms(complaint.mobile, `Update on complaint ${id}: status is now "${status}". ${status === "Resolved" ? "Thank you for your patience." : ""}`);
    }
    renderNotificationPanel(mount);
    await render();
  }

  [deptSel, statSel].forEach(element => element.addEventListener("change", render));
  search.addEventListener("input", render);
  document.getElementById("btn-reset").addEventListener("click", () => { deptSel.value = ""; statSel.value = ""; search.value = ""; render(); });
  document.addEventListener("svc-language-change", () => { populateDepartments(); populateStatuses(); applyI18n(); renderNotificationPanel(mount); render(); });

  renderNotificationPanel(mount); populateDepartments(); populateStatuses(); render();
})();
