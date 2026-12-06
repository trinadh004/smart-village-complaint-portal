package com.smartvillage.portal.service;

import com.smartvillage.portal.dto.AdminLoginRequest;
import com.smartvillage.portal.dto.AdminRegisterRequest;
import com.smartvillage.portal.entity.Official;
import com.smartvillage.portal.repository.OfficialRepository;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.security.SecureRandom;
import java.time.Instant;

@Service
public class OfficialService {
    private final OfficialRepository repository;
    private final PasswordEncoder passwordEncoder;
    private final SecureRandom random = new SecureRandom();

    public OfficialService(OfficialRepository repository, PasswordEncoder passwordEncoder) {
        this.repository = repository;
        this.passwordEncoder = passwordEncoder;
    }

    @Transactional
    public Official register(AdminRegisterRequest request) {
        return register(request, null);
    }

    @Transactional
    public Official register(AdminRegisterRequest request, String governmentIdStoragePath) {
        if (repository.existsByMobile(request.mobile())) throw new IllegalArgumentException("An official account already exists for this mobile number");

        Official official = new Official();
        official.setOfficialId(generateOfficialId());
        official.setName(request.name().trim());
        official.setMobile(request.mobile());
        official.setPasswordHash(passwordEncoder.encode(request.password()));
        official.setDepartment(request.department().trim());
        official.setGovernmentIdFileName(request.governmentIdFileName().trim());
        official.setGovernmentIdHash(request.governmentIdHash().trim());
        official.setGovernmentIdStoragePath(governmentIdStoragePath);
        official.setVerificationStatus("PENDING");
        official.setCreatedAt(Instant.now());
        return repository.save(official);
    }

    @Transactional(readOnly = true)
    public Official authenticate(AdminLoginRequest request) {
        Official official = repository.findByOfficialId(request.officialId().trim().toUpperCase())
            .orElseThrow(() -> new IllegalArgumentException("Invalid official credentials"));
        if (!passwordEncoder.matches(request.password(), official.getPasswordHash())) {
            throw new IllegalArgumentException("Invalid official credentials");
        }
        if (!"VERIFIED".equals(official.getVerificationStatus())) {
            throw new IllegalArgumentException("Official account is awaiting government verification");
        }
        return official;
    }

    private String generateOfficialId() {
        char[] alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789".toCharArray();
        while (true) {
            StringBuilder id = new StringBuilder("SVA-");
            for (int i = 0; i < 6; i++) id.append(alphabet[random.nextInt(alphabet.length)]);
            if (!repository.existsByOfficialId(id.toString())) return id.toString();
        }
    }
}
