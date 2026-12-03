package com.smartvillage.portal.service;

import com.smartvillage.portal.dto.ComplaintRequest;
import com.smartvillage.portal.dto.ComplaintUpdateRequest;
import com.smartvillage.portal.entity.Complaint;
import com.smartvillage.portal.entity.ComplaintHistory;
import com.smartvillage.portal.repository.ComplaintRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.util.List;
import java.util.Map;

@Service
public class ComplaintService {
    private static final List<String> STATUSES = List.of("Submitted", "Assigned", "In Progress", "Resolved");
    private static final Map<String, String> DEPARTMENTS = Map.ofEntries(
        Map.entry("Electricity", "Electricity Board"),
        Map.entry("Sanitation", "Panchayat Sanitation Cell"),
        Map.entry("Education", "Education Department"),
        Map.entry("Water", "Water & Sanitation Department"),
        Map.entry("Roads", "Rural Development Department"),
        Map.entry("Health", "Primary Health Centre"),
        Map.entry("Other", "Village Panchayat Office")
    );

    private final ComplaintRepository repository;

    public ComplaintService(ComplaintRepository repository) { this.repository = repository; }

    @Transactional(readOnly = true)
    public List<Complaint> getAll() { return repository.findAll(); }

    @Transactional(readOnly = true)
    public Complaint get(String id) { return repository.findById(id.toUpperCase()).orElseThrow(() -> new ComplaintNotFoundException(id)); }

    @Transactional
    public Complaint create(ComplaintRequest request) {
        Instant now = Instant.now();
        Complaint complaint = new Complaint();
        complaint.setId(generateId());
        complaint.setName(request.name().trim());
        complaint.setMobile(request.mobile());
        complaint.setVillage(request.village().trim());
        complaint.setCategory(request.category());
        complaint.setDepartment(request.department() != null && !request.department().isBlank()
            ? request.department() : DEPARTMENTS.getOrDefault(request.category(), "Village Panchayat Office"));
        complaint.setDescription(request.description().trim());
        complaint.setPhoto(request.photo());
        complaint.setLat(request.lat());
        complaint.setLng(request.lng());
        complaint.setStatus("Submitted");
        complaint.setAssignee("");
        complaint.setCreatedAt(now);
        complaint.setUpdatedAt(now);
        addHistory(complaint, "Submitted", now, "Complaint registered");
        return repository.save(complaint);
    }

    @Transactional
    public Complaint update(String id, ComplaintUpdateRequest request) {
        Complaint complaint = get(id);
        Instant now = Instant.now();
        String previousStatus = complaint.getStatus();

        if (request.assignee() != null) {
            complaint.setAssignee(request.assignee().trim());
            if (!request.assignee().isBlank() && "Submitted".equals(complaint.getStatus())) {
                complaint.setStatus("Assigned");
                addHistory(complaint, "Assigned", now, "Assigned to " + request.assignee().trim());
            }
        }
        if (request.status() != null && STATUSES.contains(request.status()) && !request.status().equals(complaint.getStatus())) {
            complaint.setStatus(request.status());
            addHistory(complaint, request.status(), now, request.note() == null ? "Status updated" : request.note());
        }
        complaint.setUpdatedAt(now);
        return repository.save(complaint);
    }

    private void addHistory(Complaint complaint, String status, Instant at, String note) {
        ComplaintHistory history = new ComplaintHistory();
        history.setComplaint(complaint);
        history.setStatus(status);
        history.setAt(at);
        history.setNote(note);
        complaint.getHistory().add(history);
    }

    private String generateId() {
        long count = repository.count();
        while (true) {
            String id = "SVC-" + String.format("%04d", count + 1);
            if (!repository.existsById(id)) return id;
            count++;
        }
    }

    public static class ComplaintNotFoundException extends RuntimeException {
        public ComplaintNotFoundException(String id) { super("Complaint not found: " + id); }
    }
}
