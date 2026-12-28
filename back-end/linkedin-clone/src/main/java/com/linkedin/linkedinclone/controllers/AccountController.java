package com.linkedin.linkedinclone.controllers;

import com.linkedin.linkedinclone.dto.AccountView;
import com.linkedin.linkedinclone.dto.ForgottenPassword;
import com.linkedin.linkedinclone.dto.NewEmail;
import com.linkedin.linkedinclone.dto.NewPassword;
import com.linkedin.linkedinclone.dto.ResetPassword;
import com.linkedin.linkedinclone.dto.SignIn;
import com.linkedin.linkedinclone.dto.SignUp;
import com.linkedin.linkedinclone.model.User;
import com.linkedin.linkedinclone.security.TokenFilter;
import com.linkedin.linkedinclone.security.TokenService;
import com.linkedin.linkedinclone.services.AccountService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestPart;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.multipart.MultipartFile;

/** Signing up, signing in and the settings. Whoever is signed in afterwards gets their token in the Authorization header. */
@RestController
@RequiredArgsConstructor
public class AccountController {

    private final AccountService accountService;
    private final TokenService tokens;

    @PostMapping("/login")
    public ResponseEntity<AccountView> signIn(@Valid @RequestBody SignIn details) {
        return welcome(accountService.signIn(details));
    }

    @PostMapping(value = "/signup", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public ResponseEntity<AccountView> signUp(@Valid @RequestPart("object") SignUp details,
                                              @RequestPart(value = "imageFile", required = false) MultipartFile photo) {
        return welcome(accountService.signUp(details, photo));
    }

    @PostMapping("/forgot-password")
    public void forgotPassword(@Valid @RequestBody ForgottenPassword details) {
        accountService.forgotPassword(details);
    }

    /** Signs nobody in. That takes the new password. */
    @PostMapping("/reset-password")
    public void resetPassword(@Valid @RequestBody ResetPassword details) {
        accountService.resetPassword(details);
    }

    /** Every token from before stops working, so whoever changes the password here gets a new one. */
    @PutMapping("/in/{id}/settings/change-password")
    public ResponseEntity<String> changePassword(@PathVariable Long id, @Valid @RequestBody NewPassword details) {
        return signedIn(accountService.changePassword(id, details)).body("\"Password Changed!\"");
    }

    @PutMapping("/in/{id}/settings/change-username")
    public ResponseEntity<String> changeEmail(@PathVariable Long id, @Valid @RequestBody NewEmail details) {
        accountService.changeEmail(id, details);
        return ResponseEntity.ok("\"Successful edit!\"");
    }

    private ResponseEntity<AccountView> welcome(User user) {
        return signedIn(user).body(new AccountView(user));
    }

    private ResponseEntity.BodyBuilder signedIn(User user) {
        return ResponseEntity.ok().header(HttpHeaders.AUTHORIZATION, TokenFilter.PREFIX + tokens.signIn(user));
    }
}
