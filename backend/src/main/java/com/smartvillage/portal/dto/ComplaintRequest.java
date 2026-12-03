package com.smartvillage.portal.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;

public record ComplaintRequest(
    @NotBlank String name,
    @NotBlank
    @Pattern(regexp = "[0-9]{10}", message = "Mobile number must contain exactly 10 digits") String mobile,
    @NotBlank String village,
    @NotBlank String category,
    @NotBlank String description,
    String department,
    String photo,
    Double lat,
    Double lng
) {}
