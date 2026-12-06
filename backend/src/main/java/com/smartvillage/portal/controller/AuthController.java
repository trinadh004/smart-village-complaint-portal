package com.smartvillage.portal.controller;

import com.smartvillage.portal.config.JwtService;
import com.smartvillage.portal.dto.AdminLoginRequest;
import com.smartvillage.portal.dto.AdminRegisterRequest;
import com.smartvillage.portal.dto.AuthResponse;
import com.smartvillage.portal.entity.Official;
import com.smartvillage.portal.service.OfficialService;
import com.smartvillage.portal.service.OfficialDocumentStorageService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import java.util.Map;

@RestController
@RequestMapping("/api/auth/admin")
public class AuthController {
    private final OfficialService officialService;
    private final JwtService jwtService;
    private final OfficialDocumentStorageService documentStorageService;

    public AuthController(OfficialService officialService, JwtService jwtService, OfficialDocumentStorageService documentStorageService) {
        this.officialService = officialService;
        this.jwtService = jwtService;
        this.documentStorageService = documentStorageService;
    }

    @PostMapping(value = "/register", consumes = "multipart/form-data")
    public ResponseEntity<Map<String, Object>> register(
            @RequestParam String name,
            @RequestParam String mobile,
            @RequestParam String password,
            @RequestParam String department,
            @RequestParam("governmentId") MultipartFile governmentId) throws Exception {
        var document = documentStorageService.store(governmentId);
        AdminRegisterRequest request = new AdminRegisterRequest(name, mobile, password, department, document.originalFileName(), document.sha256());
        Official official = officialService.register(request, document.storagePath());
        return ResponseEntity.status(HttpStatus.CREATED).body(Map.of(
            "officialId", official.getOfficialId(),
            "verificationStatus", official.getVerificationStatus()
        ));
    }

    @PostMapping("/login")
    public ResponseEntity<AuthResponse> login(@Valid @RequestBody AdminLoginRequest request) {
        Official official = officialService.authenticate(request);
        return ResponseEntity.ok(new AuthResponse(jwtService.generateToken(official), official.getOfficialId(), official.getName(), official.getDepartment(), official.getVerificationStatus()));
    }

    @ExceptionHandler(IllegalArgumentException.class)
    public ResponseEntity<Map<String, String>> badRequest(IllegalArgumentException exception) {
        return ResponseEntity.badRequest().body(Map.of("message", exception.getMessage()));
    }
}
