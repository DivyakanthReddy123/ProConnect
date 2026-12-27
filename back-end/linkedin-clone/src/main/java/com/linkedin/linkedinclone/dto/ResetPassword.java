package com.linkedin.linkedinclone.dto;

import lombok.Data;

import javax.validation.constraints.NotNull;

@Data
public class ResetPassword {

    /** From the link in the email. */
    @NotNull(message = "Please open the link in the email again")
    private String token;

    @NotNull(message = "Please choose a new password")
    private String newPassword;

    private String passwordConfirm;
}
