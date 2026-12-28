package com.linkedin.linkedinclone.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import lombok.Data;

@Data
public class SignIn {

    /** The email someone signed up with. */
    @NotBlank(message = "Please enter your email")
    private String username;

    @NotNull(message = "Please enter your password")
    private String password;
}
