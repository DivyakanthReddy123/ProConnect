package com.linkedin.linkedinclone.model;

import com.linkedin.linkedinclone.enumerations.RoleType;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import javax.persistence.CascadeType;
import javax.persistence.Column;
import javax.persistence.Entity;
import javax.persistence.FetchType;
import javax.persistence.GeneratedValue;
import javax.persistence.GenerationType;
import javax.persistence.Id;
import javax.persistence.JoinColumn;
import javax.persistence.JoinTable;
import javax.persistence.ManyToMany;
import javax.persistence.OneToOne;
import javax.persistence.Table;
import javax.validation.constraints.Email;
import javax.validation.constraints.NotBlank;
import java.util.HashSet;
import java.util.Set;

/** A member. What belongs to them, such as posts and connections, is looked up when it is needed and never comes along by itself. */
@Entity
@Table(name = "user")
@Getter
@Setter
@NoArgsConstructor
public class User {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    /** The email someone signs in with. */
    @Column(name = "email", nullable = false)
    @Email
    private String username;

    @Column(name = "password")
    @NotBlank
    private String password;

    @Column(name = "name", nullable = false)
    private String name;

    @Column(name = "surname", nullable = false)
    private String surname;

    @Column(name = "phoneNumber")
    private String phoneNumber;

    @Column(name = "city")
    private String city;

    @Column(name = "currentJob")
    private String currentJob;

    @Column(name = "currentCompany")
    private String currentCompany;

    /** For recruiters this is their industry. */
    @Column(name = "github")
    private String github;

    @Column(name = "website")
    private String website;

    /** For recruiters this is the page of their company. */
    @Column(name = "twitter")
    private String twitter;

    @OneToOne(fetch = FetchType.LAZY, cascade = CascadeType.ALL, orphanRemoval = true)
    private Picture profilePicture;

    @ManyToMany(fetch = FetchType.LAZY)
    @JoinTable(name = "user_roles", joinColumns = @JoinColumn(name = "users_id"), inverseJoinColumns = @JoinColumn(name = "roles_id"))
    private Set<Role> roles = new HashSet<>();

    public User(String username, String password, String name, String surname) {
        this.username = username;
        this.password = password;
        this.name = name;
        this.surname = surname;
    }

    public boolean is(RoleType role) {
        return roles.stream().anyMatch((mine) -> mine.getName() == role);
    }
}
