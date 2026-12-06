package com.smartvillage.portal.dto;

import jakarta.validation.constraints.NotBlank;

public record AdminLoginRequest(
    @NotBlank String officialId,
    @NotBlank String password
) {}
