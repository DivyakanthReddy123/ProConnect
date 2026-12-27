package com.linkedin.linkedinclone.model;

import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import javax.persistence.Entity;
import javax.persistence.FetchType;
import javax.persistence.GeneratedValue;
import javax.persistence.GenerationType;
import javax.persistence.Id;
import javax.persistence.ManyToOne;
import javax.persistence.Table;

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
