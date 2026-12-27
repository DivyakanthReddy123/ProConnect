package com.linkedin.linkedinclone.dto;

import lombok.Data;

import javax.validation.constraints.NotBlank;
import javax.validation.constraints.NotNull;

@Data
public class SignIn {

    /** The email someone signed up with. */
    @NotBlank(message = "Please enter your email")
    private String username;

    @NotNull(message = "Please enter your password")
    private String password;
}
