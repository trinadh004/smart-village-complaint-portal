package com.smartvillage.portal.entity;

import jakarta.persistence.*;
import java.time.Instant;

@Entity
@Table(name = "officials", indexes = {
    @Index(name = "idx_official_official_id", columnList = "officialId", unique = true),
    @Index(name = "idx_official_mobile", columnList = "mobile", unique = true)
})
public class Official {
    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private String id;

    @Column(nullable = false, unique = true)
    private String officialId;

    @Column(nullable = false)
    private String name;

    @Column(nullable = false)
    private String mobile;

    @Column(nullable = false)
    private String passwordHash;

    @Column(nullable = false)
    private String department;

    @Column(nullable = false)
    private String governmentIdHash;

    @Column(nullable = false)
    private String governmentIdFileName;

    @Column(nullable = false)
    private String verificationStatus = "PENDING";

    @Column(length = 1024)
    private String governmentIdStoragePath;

    @Column(length = 500)
    private String verificationNote;

    @Column(nullable = false)
    private Instant createdAt;

    private Instant verifiedAt;

    public String getId() { return id; }
    public String getOfficialId() { return officialId; }
    public void setOfficialId(String officialId) { this.officialId = officialId; }
    public String getName() { return name; }
    public void setName(String name) { this.name = name; }
    public String getMobile() { return mobile; }
    public void setMobile(String mobile) { this.mobile = mobile; }
    public String getPasswordHash() { return passwordHash; }
    public void setPasswordHash(String passwordHash) { this.passwordHash = passwordHash; }
    public String getDepartment() { return department; }
    public void setDepartment(String department) { this.department = department; }
    public String getGovernmentIdHash() { return governmentIdHash; }
    public void setGovernmentIdHash(String governmentIdHash) { this.governmentIdHash = governmentIdHash; }
    public String getGovernmentIdFileName() { return governmentIdFileName; }
    public void setGovernmentIdFileName(String governmentIdFileName) { this.governmentIdFileName = governmentIdFileName; }
    public String getVerificationStatus() { return verificationStatus; }
    public void setVerificationStatus(String verificationStatus) { this.verificationStatus = verificationStatus; }
    public String getGovernmentIdStoragePath() { return governmentIdStoragePath; }
    public void setGovernmentIdStoragePath(String governmentIdStoragePath) { this.governmentIdStoragePath = governmentIdStoragePath; }
    public String getVerificationNote() { return verificationNote; }
    public void setVerificationNote(String verificationNote) { this.verificationNote = verificationNote; }
    public Instant getCreatedAt() { return createdAt; }
    public void setCreatedAt(Instant createdAt) { this.createdAt = createdAt; }
    public Instant getVerifiedAt() { return verifiedAt; }
    public void setVerifiedAt(Instant verifiedAt) { this.verifiedAt = verifiedAt; }
}
