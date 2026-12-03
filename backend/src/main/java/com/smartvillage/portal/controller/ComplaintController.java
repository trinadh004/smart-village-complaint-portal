package com.smartvillage.portal.controller;

import com.smartvillage.portal.dto.ComplaintRequest;
import com.smartvillage.portal.dto.ComplaintUpdateRequest;
import com.smartvillage.portal.entity.Complaint;
import com.smartvillage.portal.service.ComplaintService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/complaints")
public class ComplaintController {
    private final ComplaintService service;

    public ComplaintController(ComplaintService service) { this.service = service; }

    @GetMapping
    public List<Complaint> getAll() { return service.getAll(); }

    @GetMapping("/{id}")
    public Complaint get(@PathVariable String id) { return service.get(id); }

    @PostMapping
    public ResponseEntity<Complaint> create(@Valid @RequestBody ComplaintRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED).body(service.create(request));
    }

    @PatchMapping("/{id}")
    public Complaint update(@PathVariable String id, @RequestBody ComplaintUpdateRequest request) {
        return service.update(id, request);
    }

    @ExceptionHandler(ComplaintService.ComplaintNotFoundException.class)
    public ResponseEntity<String> notFound(ComplaintService.ComplaintNotFoundException exception) {
        return ResponseEntity.status(HttpStatus.NOT_FOUND).body(exception.getMessage());
    }
}
