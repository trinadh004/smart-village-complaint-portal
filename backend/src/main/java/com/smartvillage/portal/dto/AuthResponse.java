package com.smartvillage.portal.dto;

public record AuthResponse(String token, String officialId, String name, String department, String verificationStatus) {}
