package com.linkedin.linkedinclone.config;

import com.linkedin.linkedinclone.enumerations.RoleType;
import com.linkedin.linkedinclone.exceptions.ApiException;
import com.linkedin.linkedinclone.model.Role;
import com.linkedin.linkedinclone.repositories.RoleRepository;
import com.linkedin.linkedinclone.repositories.UserRepository;
import com.linkedin.linkedinclone.services.AccountService;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.stereotype.Component;

import java.util.UUID;

/** Gives a database what it cannot do without: every role, and someone to look after the members. */
@Slf4j
@Component
public class FirstStart implements ApplicationRunner {

    private final UserRepository userRepository;
    private final RoleRepository roleRepository;
    private final AccountService accountService;
    private final String email;
    private final String password;

    public FirstStart(UserRepository userRepository, RoleRepository roleRepository, AccountService accountService,
                      @Value("${app.admin.email:}") String email, @Value("${app.admin.password:}") String password) {
        this.userRepository = userRepository;
        this.roleRepository = roleRepository;
        this.accountService = accountService;
        this.email = email.trim().isEmpty() ? "admin@proconnect.local" : email;
        this.password = password;
    }

    @Override
    public void run(ApplicationArguments arguments) {
        for (RoleType type : RoleType.values()) {
            if (roleRepository.findByName(type) == null) {
                roleRepository.save(new Role(type));
            }
        }
        if (!userRepository.existsByRolesName(RoleType.ADMIN)) {
            addAdministrator();
        }
    }

    private void addAdministrator() {
        String chosen = password.isEmpty() ? UUID.randomUUID().toString() : password;
        try {
            accountService.addAdministrator(email, chosen);
        } catch (ApiException problem) {
            throw new IllegalStateException("There is no administrator yet, and app.admin.email and app.admin.password do not make one: " + problem.getMessage());
        }
        if (password.isEmpty()) {
            log.warn("The first administrator is {} with the password {}. This is shown only once, so sign in and change it under Settings.", email, chosen);
        } else {
            log.info("The first administrator is {}", email);
        }
    }
}
