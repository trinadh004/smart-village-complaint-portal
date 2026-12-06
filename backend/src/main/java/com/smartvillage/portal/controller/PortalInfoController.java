package com.smartvillage.portal.controller;

import com.smartvillage.portal.entity.Complaint;
import com.smartvillage.portal.repository.ComplaintRepository;
import com.smartvillage.portal.repository.OfficialRepository;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;
import java.util.Map;

@RestController
public class PortalInfoController {
    private final ComplaintRepository complaintRepository;
    private final OfficialRepository officialRepository;

    public PortalInfoController(ComplaintRepository complaintRepository, OfficialRepository officialRepository) {
        this.complaintRepository = complaintRepository;
        this.officialRepository = officialRepository;
    }

    @GetMapping(value = "/", produces = MediaType.TEXT_HTML_VALUE)
    public String home() {
        return """
            <!doctype html><html><head><meta charset="utf-8">
            <meta name="viewport" content="width=device-width,initial-scale=1">
            <title>Smart Village API</title>
            <style>body{font-family:system-ui;background:#f4f7f4;color:#22302a;margin:0;padding:40px}
            main{max-width:760px;margin:auto;background:white;border-radius:14px;padding:28px;box-shadow:0 4px 14px #0001}
            a{display:inline-block;margin:8px 8px 8px 0;padding:10px 16px;border-radius:8px;background:#2e7d32;color:white;text-decoration:none}
            code{background:#eef4ef;padding:3px 6px;border-radius:5px}</style></head><body><main>
            <h1>Smart Village Complaint Portal API</h1><p>Backend is running successfully.</p>
            <a href="http://localhost:5173">Open Frontend</a>
            <a href="/database">Database Viewer</a>
            <a href="/verifications">Government ID Reviews</a>
            <a href="/api/complaints">Complaints API</a>
            <a href="/actuator/health">Health</a>
            </main></body></html>
            """;
    }

    @GetMapping("/api/database/status")
    public Map<String, Object> databaseStatus() {
        return Map.of(
            "database", "smart_village",
            "complaints", complaintRepository.count(),
            "officials", officialRepository.count()
        );
    }

    @GetMapping(value = {"/database", "/db"}, produces = MediaType.TEXT_HTML_VALUE)
    public String databaseViewer() {
        List<Complaint> complaints = complaintRepository.findAll();
        StringBuilder rows = new StringBuilder();
        for (Complaint complaint : complaints) {
            rows.append("<tr>")
                .append("<td>").append(escape(complaint.getId())).append("</td>")
                .append("<td>").append(escape(complaint.getName())).append("</td>")
                .append("<td>").append(escape(complaint.getVillage())).append("</td>")
                .append("<td>").append(escape(complaint.getStatus())).append("</td>")
                .append("<td>").append(escape(complaint.getDepartment())).append("</td>")
                .append("</tr>");
        }
        if (rows.isEmpty()) rows.append("<tr><td colspan='5' style='text-align:center'>No complaints found</td></tr>");

        return "<!doctype html><html><head><meta charset='utf-8'>"
            + "<meta name='viewport' content='width=device-width,initial-scale=1'>"
            + "<title>Smart Village Database</title><style>"
            + "body{font-family:system-ui;background:#f4f7f4;color:#22302a;margin:0;padding:24px}"
            + "main{max-width:1100px;margin:auto;background:white;border-radius:14px;padding:24px;box-shadow:0 4px 14px #0001}"
            + "stats{display:flex}"
            + ".stats{display:flex;gap:12px;margin:16px 0}.stat{padding:14px 18px;border-radius:10px;background:#e8f5e9}"
            + "table{width:100%;border-collapse:collapse}th,td{padding:10px;border-bottom:1px solid #dfe7e1;text-align:left}"
            + "th{background:#eff5f0}a{color:#1b5e20;font-weight:600}</style></head><body><main>"
            + "<a href='http://localhost:8080'>← Backend Home</a><h1>Database Viewer</h1>"
            + "<p>Connected database: <b>smart_village</b></p>"
            + "<div class='stats'><div class='stat'>Complaints: <b>" + complaintRepository.count() + "</b></div>"
            + "<div class='stat'>Officials: <b>" + officialRepository.count() + "</b></div></div>"
            + "<table><thead><tr><th>ID</th><th>Complainant</th><th>Village</th><th>Status</th><th>Department</th></tr></thead>"
            + "<tbody>" + rows + "</tbody></table></main></body></html>";
    }

    @GetMapping(value = "/verifications", produces = MediaType.TEXT_HTML_VALUE)
    public String verificationPage() {
        return """
            <!doctype html><html><head><meta charset="utf-8">
            <meta name="viewport" content="width=device-width,initial-scale=1">
            <title>Government ID Reviews</title>
            <style>body{font-family:system-ui;background:#f4f7f4;color:#22302a;margin:0;padding:24px}main{max-width:1100px;margin:auto;background:white;border-radius:14px;padding:24px}input{padding:9px;border:1px solid #cfd8d3;border-radius:8px}button{padding:8px 12px;border:0;border-radius:8px;cursor:pointer;font-weight:600}.verify{background:#2e7d32;color:white}.reject{background:#fdecea;color:#b91c1c}table{width:100%;border-collapse:collapse;margin-top:16px}th,td{padding:10px;border-bottom:1px solid #dfe7e1;text-align:left}th{background:#eff5f0}.actions{display:flex;gap:8px}</style>
            </head><body><main><a href="/">← Backend Home</a><h1>Government ID Reviews</h1>
            <label>Verifier key <input id="key" type="password"></label><button onclick="loadPending()">Load Pending Reviews</button><div id="status"></div>
            <table><thead><tr><th>Official ID</th><th>Name</th><th>Mobile</th><th>Department</th><th>Document</th><th>Actions</th></tr></thead><tbody id="rows"></tbody></table>
            <script>
            async function loadPending(){
              const key=document.getElementById('key').value;
              const r=await fetch('/api/admin/verifications',{headers:{'X-Admin-Verifier-Key':key}});
              if(!r.ok){document.getElementById('status').textContent='Unauthorized or verifier key is invalid';return}
              const rows=await r.json();document.getElementById('status').textContent=rows.length+' pending review(s)';
              const tbody=document.getElementById('rows');tbody.textContent='';
              for(const x of rows){const tr=document.createElement('tr');tr.innerHTML='<td><b>'+x.officialId+'</b></td><td>'+x.name+'</td><td>'+x.mobile+'</td><td>'+x.department+'</td>';const doc=document.createElement('td');const link=document.createElement('a');link.target='_blank';link.href='/api/admin/verifications/'+x.officialId+'/document';link.textContent=x.governmentIdFileName;doc.appendChild(link);tr.appendChild(doc);const actions=document.createElement('td');actions.className='actions';for(const status of ['verify','reject']){const button=document.createElement('button');button.className=status==='verify'?'verify':'reject';button.textContent=status==='verify'?'Verify':'Reject';button.onclick=()=>review(x.officialId,status);actions.appendChild(button)}tr.appendChild(actions);tbody.appendChild(tr)}
              if(!rows.length){const tr=document.createElement('tr');tr.innerHTML='<td colspan="6">No pending registrations</td>';tbody.appendChild(tr)}
            }
            async function review(id,status){const key=document.getElementById('key').value;const r=await fetch('/api/admin/verifications/'+id+'/'+status,{method:'PATCH',headers:{'X-Admin-Verifier-Key':key}});if(r.ok)loadPending();else alert(await r.text())}
            </script></main></body></html>
            """;
    }

    private String escape(String value) {
        if (value == null) return "—";
        return value.replace("&", "&amp;").replace("<", "&lt;").replace(">", "&gt;").replace("\"", "&quot;");
    }
}
