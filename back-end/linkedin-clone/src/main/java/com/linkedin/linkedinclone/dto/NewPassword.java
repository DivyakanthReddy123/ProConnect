package com.linkedin.linkedinclone.dto;

import jakarta.validation.constraints.NotNull;
import lombok.Data;

@Data
public class NewPassword {

    @NotNull(message = "Please enter your current password")
    private String currentPassword;

    @NotNull(message = "Please choose a new password")
    private String newPassword;

    private String passwordConfirm;
}
