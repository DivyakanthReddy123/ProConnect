package com.linkedin.linkedinclone.dto;

import lombok.Data;

import javax.validation.constraints.Email;
import javax.validation.constraints.NotBlank;
import javax.validation.constraints.NotNull;
import javax.validation.constraints.Size;

@Data
public class NewEmail {

    @NotNull(message = "Please enter your current password")
    private String currentPassword;

    @NotBlank(message = "Please enter your new email")
    @Email(message = "Please enter an email like name@example.com")
    @Size(max = 255, message = "Use 255 characters or fewer")
    private String newUsername;
}
