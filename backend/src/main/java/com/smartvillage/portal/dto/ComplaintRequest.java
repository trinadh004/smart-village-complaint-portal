package com.smartvillage.portal.dto;

import jakarta.validation.constraints.NotBlank;

public record ComplaintRequest(
    @NotBlank String name,
    String mobile,
    @NotBlank String village,
    @NotBlank String category,
    @NotBlank String description,
    String department,
    String photo,
    Double lat,
    Double lng
) {}
