package com.linkedin.linkedinclone.config;

import com.linkedin.linkedinclone.enumerations.RoleType;
import com.linkedin.linkedinclone.model.Role;
import com.linkedin.linkedinclone.model.User;
import com.linkedin.linkedinclone.repositories.RoleRepository;
import com.linkedin.linkedinclone.repositories.UserRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.stereotype.Component;

import java.util.Arrays;
import java.util.HashSet;

/** Gives a database what it cannot do without: every role, and someone to look after the users. */
@Component
@RequiredArgsConstructor
public class FirstStart implements ApplicationRunner {

    private final UserRepository userRepository;
    private final RoleRepository roleRepository;
    private final BCryptPasswordEncoder encoder;

    @Override
    public void run(ApplicationArguments arguments) {
        for (RoleType type : RoleType.values()) {
            if (roleRepository.findByName(type) == null) {
                roleRepository.save(new Role(type));
            }
        }
        if (userRepository.findByRole(RoleType.ADMIN).isEmpty()) {
            User admin = new User("admin@mail.com", encoder.encode("012345"), "admin", "admin");
            admin.setRoles(new HashSet<>(Arrays.asList(roleRepository.findByName(RoleType.ADMIN), roleRepository.findByName(RoleType.PROFESSIONAL))));
            userRepository.save(admin);
        }
    }
}
