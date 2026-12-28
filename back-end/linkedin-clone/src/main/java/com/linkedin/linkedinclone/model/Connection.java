package com.linkedin.linkedinclone.model;

import jakarta.persistence.Entity;
import jakarta.persistence.FetchType;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.Table;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

/** Someone asked someone else to connect, and maybe got a yes. */
@Entity
@Table(name = "connection")
@Getter
@Setter
@NoArgsConstructor
public class Connection {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    private Boolean isAccepted = false;

    /** The one who asked. */
    @ManyToOne(fetch = FetchType.LAZY)
    private User userFollowing;

    /** The one who was asked. */
    @ManyToOne(fetch = FetchType.LAZY)
    private User userFollowed;

    public Connection(User userFollowing, User userFollowed) {
        this.userFollowing = userFollowing;
        this.userFollowed = userFollowed;
    }
}
