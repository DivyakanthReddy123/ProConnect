package com.linkedin.linkedinclone.controllers;

import com.linkedin.linkedinclone.dto.AccountView;
import com.linkedin.linkedinclone.dto.Picked;
import com.linkedin.linkedinclone.dto.RecordView;
import com.linkedin.linkedinclone.services.AdminService;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.CrossOrigin;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RestController;

import javax.validation.Valid;
import java.util.List;

/** For administrators only; see the rules in WebSecurity. */
@RestController
@RequiredArgsConstructor
@CrossOrigin(origins = "*")
public class AdminController {

    private final AdminService adminService;

    @GetMapping("/admin/users")
    public List<AccountView> getUsers() {
        return adminService.everyone();
    }

    /** The records of the people who were picked. */
    @PostMapping("/admin/users/export")
    public List<RecordView> exportUsers(@Valid @RequestBody Picked picked) {
        return adminService.records(picked.getIds());
    }
}
