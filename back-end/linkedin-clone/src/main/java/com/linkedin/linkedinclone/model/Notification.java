package com.linkedin.linkedinclone.model;

import com.linkedin.linkedinclone.enumerations.NotificationType;
import jakarta.persistence.Column;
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

/** Something that happened and concerns someone. It is about one of the four things below. */
@Entity
@Table(name = "notification")
@Getter
@Setter
@NoArgsConstructor
public class Notification {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "isShown")
    private Boolean isShown = false;

    @Column(name = "type", nullable = false)
    private NotificationType type;

    @ManyToOne(fetch = FetchType.LAZY)
    private User user;

    // The names of these four are also the names of their columns

    @ManyToOne(fetch = FetchType.LAZY)
    private Connection connection_request;

    @ManyToOne(fetch = FetchType.LAZY)
    private Comment new_comment;

    @ManyToOne(fetch = FetchType.LAZY)
    private InterestReaction new_interest;

    @ManyToOne(fetch = FetchType.LAZY)
    private Job new_job;

    private Notification(NotificationType type, User user) {
        this.type = type;
        this.user = user;
    }

    public Notification(User user, Connection request) {
        this(NotificationType.CONNECTION_REQUEST, user);
        this.connection_request = request;
    }

    public Notification(User user, Comment comment) {
        this(NotificationType.COMMENT, user);
        this.new_comment = comment;
    }

    public Notification(User user, InterestReaction like) {
        this(NotificationType.INTEREST, user);
        this.new_interest = like;
    }
}
