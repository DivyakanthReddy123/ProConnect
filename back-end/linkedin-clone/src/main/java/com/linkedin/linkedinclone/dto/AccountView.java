package com.linkedin.linkedinclone.dto;

import com.linkedin.linkedinclone.enumerations.RoleType;
import com.linkedin.linkedinclone.model.User;
import lombok.Getter;
import lombok.Value;

import java.util.List;
import java.util.stream.Collectors;

/** Someone with the email they sign in with and what they may do. */
@Getter
public class AccountView extends PersonView {
    private final String username;
    private final List<RoleView> roles;

    @Value
    public static class RoleView {
        RoleType name;
    }

    public AccountView(User user) {
        super(user);
        this.username = user.getUsername();
        this.roles = user.getRoles().stream().map((role) -> new RoleView(role.getName())).collect(Collectors.toList());
    }
}
