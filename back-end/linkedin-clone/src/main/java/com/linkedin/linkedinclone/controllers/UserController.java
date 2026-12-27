package com.linkedin.linkedinclone.controllers;

import com.linkedin.linkedinclone.dto.EntryView;
import com.linkedin.linkedinclone.dto.MeView;
import com.linkedin.linkedinclone.dto.NewEntry;
import com.linkedin.linkedinclone.dto.ProfileChanges;
import com.linkedin.linkedinclone.dto.ProfileView;
import com.linkedin.linkedinclone.services.PeopleService;
import com.linkedin.linkedinclone.services.ProfileService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RestController;

import javax.validation.Valid;

@RestController
@RequiredArgsConstructor
public class UserController {

    private final PeopleService peopleService;
    private final ProfileService profileService;

    @GetMapping("/in/{id}")
    public MeView getProfile(@PathVariable Long id) {
        return peopleService.me(id);
    }

    @GetMapping({"/in/{id}/user-profile/{otherId}", "/in/{id}/profile/{otherId}"})
    public ProfileView getPersonalProfile(@PathVariable Long id, @PathVariable Long otherId) {
        return peopleService.profile(id, otherId);
    }

    @PutMapping("/in/{id}/profile/new-info")
    public EntryView informPersonalProfile(@PathVariable Long id, @Valid @RequestBody NewEntry entry) {
        return profileService.add(id, entry);
    }

    @PutMapping("/in/{id}/editJob")
    public ResponseEntity<String> editUserJob(@PathVariable Long id, @Valid @RequestBody ProfileChanges changes) {
        profileService.change(id, changes);
        return ResponseEntity.ok("\"All changes made with success!\"");
    }
}
