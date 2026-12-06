package com.smartvillage.portal.controller;

import com.smartvillage.portal.entity.Official;
import com.smartvillage.portal.repository.OfficialRepository;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.core.io.ByteArrayResource;
import org.springframework.core.io.Resource;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;

import java.nio.file.Files;
import java.nio.file.Path;
import java.time.Instant;
import java.util.List;

@RestController
@RequestMapping("/api/admin/verifications")
public class AdminVerificationController {
    private final OfficialRepository officialRepository;

    @Value("${app.security.admin-verification-secret}")
    private String verificationSecret;

    public AdminVerificationController(OfficialRepository officialRepository) {
        this.officialRepository = officialRepository;
    }

    @GetMapping
    public ResponseEntity<?> pending(
        @RequestHeader("X-Admin-Verifier-Key") String verifierKey) {
        if (!verificationKeyMatches(verifierKey)) return ResponseEntity.status(HttpStatus.UNAUTHORIZED).build();
        return ResponseEntity.ok(officialRepository.findAll().stream()
            .filter(official -> "PENDING".equals(official.getVerificationStatus()))
            .map(this::summary)
            .toList());
    }

    @PatchMapping("/{officialId}/verify")
    @Transactional
    public ResponseEntity<?> verify(
        @RequestHeader("X-Admin-Verifier-Key") String verifierKey,
        @PathVariable String officialId) {
        if (!verificationKeyMatches(verifierKey)) return ResponseEntity.status(HttpStatus.UNAUTHORIZED).build();
        Official official = officialRepository.findByOfficialId(officialId.toUpperCase())
            .orElseThrow(() -> new IllegalArgumentException("Official not found"));
        official.setVerificationStatus("VERIFIED");
        official.setVerifiedAt(Instant.now());
        return ResponseEntity.ok(summary(officialRepository.save(official)));
    }

    @PatchMapping("/{officialId}/reject")
    @Transactional
    public ResponseEntity<?> reject(
        @RequestHeader("X-Admin-Verifier-Key") String verifierKey,
        @PathVariable String officialId) {
        if (!verificationKeyMatches(verifierKey)) return ResponseEntity.status(HttpStatus.UNAUTHORIZED).build();
        Official official = officialRepository.findByOfficialId(officialId.toUpperCase())
            .orElseThrow(() -> new IllegalArgumentException("Official not found"));
        official.setVerificationStatus("REJECTED");
        return ResponseEntity.ok(summary(officialRepository.save(official)));
    }

    @GetMapping("/{officialId}/document")
    public ResponseEntity<Resource> document(
        @RequestHeader("X-Admin-Verifier-Key") String verifierKey,
        @PathVariable String officialId) throws Exception {
        if (!verificationKeyMatches(verifierKey)) return ResponseEntity.status(HttpStatus.UNAUTHORIZED).build();
        Official official = officialRepository.findByOfficialId(officialId.toUpperCase())
            .orElseThrow(() -> new IllegalArgumentException("Official not found"));
        if (official.getGovernmentIdStoragePath() == null) return ResponseEntity.notFound().build();
        byte[] bytes = Files.readAllBytes(Path.of(official.getGovernmentIdStoragePath()));
        String fileName = official.getGovernmentIdFileName();
        MediaType mediaType = fileName.toLowerCase().endsWith(".pdf") ? MediaType.APPLICATION_PDF : MediaType.IMAGE_JPEG;
        return ResponseEntity.ok()
            .contentType(mediaType)
            .header(HttpHeaders.CONTENT_DISPOSITION, "inline; filename=\"" + fileName.replace("\"", "") + "\"")
            .body(new ByteArrayResource(bytes));
    }

    private boolean verificationKeyMatches(String supplied) {
        return supplied != null && verificationSecret != null
            && verificationSecret.length() > 0
            && java.security.MessageDigest.isEqual(
                verificationSecret.getBytes(java.nio.charset.StandardCharsets.UTF_8),
                supplied.getBytes(java.nio.charset.StandardCharsets.UTF_8));
    }

    private java.util.Map<String, Object> summary(Official official) {
        return java.util.Map.of(
            "officialId", official.getOfficialId(),
            "name", official.getName(),
            "mobile", official.getMobile(),
            "department", official.getDepartment(),
            "governmentIdFileName", official.getGovernmentIdFileName(),
            "governmentIdHash", official.getGovernmentIdHash(),
            "verificationStatus", official.getVerificationStatus()
        );
    }

    @ExceptionHandler(IllegalArgumentException.class)
    public ResponseEntity<java.util.Map<String, String>> notFound(IllegalArgumentException exception) {
        return ResponseEntity.badRequest().body(java.util.Map.of("message", exception.getMessage()));
    }
}
