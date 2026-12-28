package com.linkedin.linkedinclone.dto;

import jakarta.validation.constraints.NotBlank;
import lombok.Data;

@Data
public class ForgottenPassword {

    /** The email someone signed up with. */
    @NotBlank(message = "Please enter your email")
    private String username;
}
