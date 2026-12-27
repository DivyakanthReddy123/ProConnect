package com.linkedin.linkedinclone.controllers;

import com.auth0.jwt.JWT;
import com.auth0.jwt.algorithms.Algorithm;
import com.linkedin.linkedinclone.dto.AccountView;
import com.linkedin.linkedinclone.dto.EntryView;
import com.linkedin.linkedinclone.dto.MeView;
import com.linkedin.linkedinclone.dto.NewEntry;
import com.linkedin.linkedinclone.dto.NewUserInfo;
import com.linkedin.linkedinclone.dto.ProfileChanges;
import com.linkedin.linkedinclone.dto.ProfileView;
import com.linkedin.linkedinclone.enumerations.RoleType;
import com.linkedin.linkedinclone.exceptions.UserNotFoundException;
import com.linkedin.linkedinclone.model.Role;
import com.linkedin.linkedinclone.model.User;
import com.linkedin.linkedinclone.repositories.RoleRepository;
import com.linkedin.linkedinclone.repositories.UserRepository;
import com.linkedin.linkedinclone.security.SecurityConstants;
import com.linkedin.linkedinclone.services.PeopleService;
import com.linkedin.linkedinclone.services.PictureService;
import com.linkedin.linkedinclone.services.ProfileService;
import lombok.AllArgsConstructor;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import javax.validation.Valid;
import java.io.IOException;
import java.util.*;


@RestController
@AllArgsConstructor
public class UserController {

    private final UserRepository userRepository;
    private final RoleRepository roleRepository;
    private final PictureService pictureService;
    private final PeopleService peopleService;
    private final ProfileService profileService;

    @Autowired
    private final BCryptPasswordEncoder encoder;

    @CrossOrigin(origins = "*")
    @PostMapping(value = "/signup", consumes = {MediaType.MULTIPART_FORM_DATA_VALUE})
    public ResponseEntity<?> signup(@RequestPart("object") User user, @RequestPart(value = "imageFile", required = false) MultipartFile file) throws IOException {
        if(!userRepository.findByUsername(user.getUsername()).isPresent()) {
            if (user.getPassword().equals(user.getPasswordConfirm())) {
                user.setPassword(encoder.encode(user.getPassword()));
                Set<Role> roles = new HashSet<>();
                RoleType selectedRole = RoleType.PROFESSIONAL;
                if (user.getSignupRole() != null && user.getSignupRole().equalsIgnoreCase("RECRUITER")) {
                    selectedRole = RoleType.RECRUITER;
                }
                roles.add(roleRepository.findByName(selectedRole));
                user.setRoles(roles);
                if(file!=null){
                    user.setProfilePicture(pictureService.from(file));
                }
                userRepository.save(user);
                System.out.println("> New user signed up");
            } else
                return ResponseEntity
                        .badRequest()
                        .body("{\"timestamp\": " + "\"" + new Date().toString() + "\","
                                + "\"status\": 400, "
                                + "\"error\": \"Bad Request\", "
                                + "\"message\": \"Passwords do not match!\"}"
                        );
        } else
            return ResponseEntity
                    .badRequest()
                    .body("{\"timestamp\": " + "\"" + new Date().toString() + "\","
                            + "\"status\": 400, "
                            + "\"error\": \"Bad Request\", "
                            + "\"message\": \"Email exists already!\"}"
                    );

        String token = JWT.create()
                .withSubject(user.getUsername())
                .withExpiresAt(new Date(System.currentTimeMillis() + SecurityConstants.EXPIRATION_TIME))
                .sign(Algorithm.HMAC512(SecurityConstants.SECRET.getBytes()));
        HttpHeaders responseHeaders = new HttpHeaders();
        responseHeaders.set(SecurityConstants.HEADER_STRING, SecurityConstants.TOKEN_PREFIX + token);
        responseHeaders.set("Content-Type","application/json");

        return ResponseEntity.ok().headers(responseHeaders).body(new AccountView(user));
    }

    @CrossOrigin(origins = "*")
    @GetMapping("/in/{id}")
    public MeView getProfile(@PathVariable Long id) {
        return peopleService.me(id);
    }

    @CrossOrigin(origins = "*")
    @GetMapping({"/in/{id}/user-profile/{otherId}", "/in/{id}/profile/{otherId}"})
    public ProfileView getPersonalProfile(@PathVariable Long id, @PathVariable Long otherId) {
        return peopleService.profile(id, otherId);
    }

    @CrossOrigin(origins = "*")
    @PutMapping("/in/{id}/profile/new-info")
    public EntryView informPersonalProfile(@PathVariable Long id, @Valid @RequestBody NewEntry entry) {
        return profileService.add(id, entry);
    }

    @CrossOrigin(origins = "*")
    @PutMapping("/in/{id}/editJob")
    public ResponseEntity<String> editUserJob(@PathVariable Long id, @Valid @RequestBody ProfileChanges changes) {
        profileService.change(id, changes);
        return ResponseEntity.ok("\"All changes made with success!\"");
    }

    @CrossOrigin(origins = "*")
    @PutMapping("/in/{id}/settings/change-password")
    public ResponseEntity changePassword(@PathVariable Long id , @RequestBody NewUserInfo pwdDetails) {
        if (!pwdDetails.getNewPassword().equals(pwdDetails.getPasswordConfirm())) {
            System.out.println("\"Passwords do not match!\"");
            return ResponseEntity
                    .badRequest()
                    .body("{\"timestamp\": " + "\"" + new Date().toString()+ "\","
                            + "\"status\": 400, "
                            + "\"error\": \"Bad Request\", "
                            + "\"message\": \"Passwords do not match!\", "
                            + "\"path\": \"/users/"+ id.toString() +"/passwordchange\"}"
                    );
        }
        User user = userRepository.findById(id).orElseThrow(() -> new UserNotFoundException("User with id "+id+"doesn't exist"));
        if(!encoder.matches(pwdDetails.getCurrentPassword(),user.getPassword())){
            System.out.println("\"Wrong password\"");
            return ResponseEntity
                    .badRequest()
                    .body("{\"timestamp\": " + "\"" + new Date().toString()+ "\","
                            + "\"status\": 400, "
                            + "\"error\": \"Bad Request\", "
                            + "\"message\": \"Wrong password!\", "
                            + "\"path\": \"/users/"+ id.toString() +"/passwordchange\"}"
                    );
        }

        user.setPassword(encoder.encode(pwdDetails.getNewPassword()));
        userRepository.save(user);
        System.out.println("\"Password Changed!\"");
        return ResponseEntity.ok("\"Password Changed!\"");
    }

    @CrossOrigin(origins = "*")
    @PutMapping("/in/{id}/settings/change-username")
    public ResponseEntity changeUserName(@PathVariable Long id , @RequestBody NewUserInfo details) {
        String token = null;
        User existingUser = userRepository.findById(id).orElseThrow(() -> new UserNotFoundException("User with id "+id+"doesn't exist"));

        if(!encoder.matches(details.getCurrentPassword(),existingUser.getPassword())){
            System.out.println("\"Wrong password\"");
            return ResponseEntity
                    .badRequest()
                    .body("{\"timestamp\": " + "\"" + new Date().toString()+ "\","
                            + "\"status\": 400, "
                            + "\"error\": \"Bad Request\", "
                            + "\"message\": \"Wrong password!\", "
                            + "\"path\": \"/users/"+ id.toString() +"/passwordchange\"}"
                    );
        }
        token = JWT.create()
                .withSubject(details.getNewUsername())
                .withExpiresAt(new Date(System.currentTimeMillis() + SecurityConstants.EXPIRATION_TIME))
                .sign(Algorithm.HMAC512(SecurityConstants.SECRET.getBytes()));
        token = SecurityConstants.TOKEN_PREFIX + token;
        existingUser.setUsername(details.getNewUsername());
        userRepository.save(existingUser);
        HttpHeaders responseHeaders = new HttpHeaders();
        responseHeaders.set(SecurityConstants.HEADER_STRING, token);
        return ResponseEntity.ok().headers(responseHeaders).body("\"Successful edit!\"");
    }

}
