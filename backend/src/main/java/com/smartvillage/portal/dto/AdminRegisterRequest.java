package com.smartvillage.portal.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

public record AdminRegisterRequest(
    @NotBlank @Size(max = 100) String name,
    @NotBlank @Pattern(regexp = "[0-9]{10}") String mobile,
    @NotBlank @Size(min = 8, max = 72) String password,
    @NotBlank @Size(max = 100) String department,
    @NotBlank @Size(max = 255) String governmentIdFileName,
    @NotBlank @Size(max = 128) String governmentIdHash
) {}
