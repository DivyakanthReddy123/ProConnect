package com.linkedin.linkedinclone.dto;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import lombok.Data;

/** What someone fills in to become a member. */
@Data
public class SignUp {

    private static final String TOO_LONG = "Use 255 characters or fewer";

    @NotBlank(message = "Please enter your first name")
    @Size(max = 255, message = TOO_LONG)
    private String name;

    @NotBlank(message = "Please enter your last name")
    @Size(max = 255, message = TOO_LONG)
    private String surname;

    /** The email to sign in with. */
    @NotBlank(message = "Please enter your email")
    @Email(message = "Please enter an email like name@example.com")
    @Size(max = 255, message = TOO_LONG)
    private String username;

    @NotNull(message = "Please choose a password")
    private String password;

    private String passwordConfirm;

    @Size(max = 255, message = TOO_LONG)
    private String phoneNumber;

    @Size(max = 255, message = TOO_LONG)
    private String currentJob;

    @Size(max = 255, message = TOO_LONG)
    private String currentCompany;

    @Size(max = 255, message = TOO_LONG)
    private String city;

    @Size(max = 255, message = TOO_LONG)
    private String website;

    /** RECRUITER for someone who posts jobs. Anything else makes a professional. */
    private String signupRole;
}
