package com.linkedin.linkedinclone.dto;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import lombok.Data;

@Data
public class NewEmail {

    @NotNull(message = "Please enter your current password")
    private String currentPassword;

    @NotBlank(message = "Please enter your new email")
    @Email(message = "Please enter an email like name@example.com")
    @Size(max = 255, message = "Use 255 characters or fewer")
    private String newUsername;
}
