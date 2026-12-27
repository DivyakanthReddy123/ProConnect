package com.linkedin.linkedinclone.dto;

import lombok.Data;

import javax.validation.constraints.NotBlank;

@Data
public class ForgottenPassword {

    /** The email someone signed up with. */
    @NotBlank(message = "Please enter your email")
    private String username;
}
