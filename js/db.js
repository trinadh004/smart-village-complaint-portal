/* Smart Village shared data layer.
   Uses Spring Boot REST APIs backed by PostgreSQL.
   localStorage remains as an offline fallback. */

const CATEGORIES = {
  "Electricity": "Electricity Board",
  "Sanitation": "Panchayat Sanitation Cell",
  "Education": "Education Department",
  "Water": "Water & Sanitation Department",
  "Roads": "Rural Development Department",
  "Health": "Primary Health Centre",
  "Other": "Village Panchayat Office"
};

const STATUS_FLOW = ["Submitted", "Assigned", "In Progress", "Resolved"];
const API_BASE = (window.SVC_API_BASE || "http://localhost:8080") + "/api/complaints";

const DB = {
  key: "svc_complaints_v1",
  apiAvailable: false,

  all() {
    try { return JSON.parse(localStorage.getItem(this.key) || "[]"); }
    catch { return []; }
  },

  save(list) { localStorage.setItem(this.key, JSON.stringify(list)); },

  async refresh() {
    try {
      const response = await fetch(API_BASE);
      if (!response.ok) throw new Error("API unavailable");
      const list = await response.json();
      this.save(list);
      this.apiAvailable = true;
      return list;
    } catch (error) {
      this.apiAvailable = false;
      return this.all();
    }
  },

  nextId(list) {
    const max = list.reduce((m, c) => {
      const n = parseInt((c.id || "").split("-")[1], 10);
      return isNaN(n) ? m : Math.max(m, n);
    }, 0);
    return "SVC-" + String(max + 1).padStart(4, "0");
  },

  async add(complaint) {
    try {
      const response = await fetch(API_BASE, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(complaint)
      });
      if (!response.ok) throw new Error("Could not create complaint");
      const saved = await response.json();
      const list = this.all().filter(c => c.id !== saved.id);
      list.push(saved);
      this.save(list);
      this.apiAvailable = true;
      return saved;
    } catch (error) {
      this.apiAvailable = false;
      const list = this.all();
      complaint.id = this.nextId(list);
      complaint.status = "Submitted";
      complaint.assignee = "";
      complaint.createdAt = new Date().toISOString();
      complaint.history = [{ status: "Submitted", at: complaint.createdAt, note: "Complaint registered" }];
      list.push(complaint);
      this.save(list);
      return complaint;
    }
  },

  async get(id) {
    const normalized = id.toUpperCase().trim();
    try {
      const response = await fetch(`${API_BASE}/${encodeURIComponent(normalized)}`);
      if (!response.ok) throw new Error("Complaint not found");
      this.apiAvailable = true;
      return await response.json();
    } catch {
      this.apiAvailable = false;
      return this.all().find(c => c.id === normalized) || null;
    }
  },

  async update(id, patch) {
    try {
      const response = await fetch(`${API_BASE}/${encodeURIComponent(id)}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(patch)
      });
      if (!response.ok) throw new Error("Could not update complaint");
      const updated = await response.json();
      const list = this.all().map(c => c.id === id ? updated : c);
      this.save(list);
      this.apiAvailable = true;
      return updated;
    } catch {
      this.apiAvailable = false;
      const list = this.all();
      const complaint = list.find(c => c.id === id);
      if (!complaint) return null;
      const previousStatus = complaint.status;
      Object.assign(complaint, patch);
      if (!Array.isArray(complaint.history)) complaint.history = [];
      if (patch.status && patch.status !== previousStatus) {
        complaint.history.push({ status: patch.status, at: new Date().toISOString(), note: patch.note || "" });
      }
      this.save(list);
      return complaint;
    }
  },

  seed() {
    if (this.all().length) return;
    const seedRows = [
      ["Rama Devi", "Kothapeta", "Electricity", "Street light not working near the market road for the past week.", "Assigned", "S. Ravi", 17.385, 78.486],
      ["Venkatesh", "Ramapuram", "Roads", "Large potholes on the main road causing two-wheeler accidents.", "In Progress", "M. Rao", 17.392, 78.501],
      ["Lakshmi", "Kothapeta", "Water", "No drinking water supply since three days in our street.", "Submitted", "", 17.380, 78.480]
    ];
    const now = Date.now();
    this.save(seedRows.map((r, i) => {
      const [name, village, category, description, status, assignee, lat, lng] = r;
      const createdAt = new Date(now - i * 86400000).toISOString();
      return { id: "SVC-" + String(i + 1).padStart(4, "0"), name, village, category, description,
        department: CATEGORIES[category], status, assignee, lat, lng, mobile: "987654321" + i,
        createdAt, history: [{ status: "Submitted", at: createdAt, note: "Complaint registered" }] };
    }));
  }
};

DB.seed();
DB.refresh();
