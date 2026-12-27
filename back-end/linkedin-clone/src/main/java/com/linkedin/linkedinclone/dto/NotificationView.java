package com.linkedin.linkedinclone.dto;

import com.fasterxml.jackson.annotation.JsonInclude;
import com.fasterxml.jackson.annotation.JsonProperty;
import com.linkedin.linkedinclone.enumerations.NotificationType;
import com.linkedin.linkedinclone.model.Comment;
import com.linkedin.linkedinclone.model.InterestReaction;
import com.linkedin.linkedinclone.model.Job;
import com.linkedin.linkedinclone.model.Notification;
import com.linkedin.linkedinclone.model.Post;
import lombok.Value;

import java.util.Date;

/** Something that happened, with the names and words needed to say so in one line. */
@Value
@JsonInclude(JsonInclude.Include.NON_NULL)
public class NotificationView {
    Long id;
    @JsonProperty("isShown")
    boolean shown;
    NotificationType type;
    @JsonProperty("new_comment")
    Reaction comment;
    @JsonProperty("new_interest")
    Reaction like;
    @JsonProperty("new_job")
    Opening job;

    /** A comment on a post, or a like, which has no words of its own. */
    @Value
    @JsonInclude(JsonInclude.Include.NON_NULL)
    public static class Reaction {
        Long id;
        String content;
        Date timestamp;
        PersonView userMadeBy;
        About post;
    }

    @Value
    public static class About {
        Long id;
        String content;
    }

    @Value
    public static class Opening {
        Long id;
        String title;
        String companyName;
        String location;
        String status;
        String applicationDeadline;
        Date timestamp;
        PersonView userMadeBy;
    }

    public static NotificationView of(Notification note) {
        return new NotificationView(note.getId(), Boolean.TRUE.equals(note.getIsShown()), note.getType(),
                of(note.getNew_comment()), of(note.getNew_interest()), of(note.getNew_job()));
    }

    private static Reaction of(Comment comment) {
        return comment == null ? null : new Reaction(comment.getId(), comment.getContent(), comment.getTimestamp(),
                PersonView.of(comment.getUserMadeBy()), of(comment.getPost()));
    }

    private static Reaction of(InterestReaction like) {
        return like == null ? null : new Reaction(like.getId(), null, like.getTimestamp(), PersonView.of(like.getUserMadeBy()), of(like.getPost()));
    }

    private static About of(Post post) {
        return post == null ? null : new About(post.getId(), post.getContent());
    }

    private static Opening of(Job job) {
        return job == null ? null : new Opening(job.getId(), job.getTitle(), job.getCompanyName(), job.getLocation(), job.getStatus(),
                job.getApplicationDeadline(), job.getTimestamp(), PersonView.of(job.getUserMadeBy()));
    }
}
