package com.linkedin.linkedinclone.dto;

import com.fasterxml.jackson.annotation.JsonIgnoreProperties;
import com.fasterxml.jackson.annotation.JsonInclude;
import com.linkedin.linkedinclone.model.Comment;
import com.linkedin.linkedinclone.model.InterestReaction;
import com.linkedin.linkedinclone.model.Job;
import com.linkedin.linkedinclone.model.Post;
import com.linkedin.linkedinclone.model.SkillsAndExperience;
import com.linkedin.linkedinclone.model.User;
import lombok.Getter;
import lombok.Value;

import java.util.Date;
import java.util.List;
import java.util.stream.Collectors;

/** What someone put on the site, for an administrator to hand over. The password and what they wrote in private stay out of it. */
@Getter
@JsonInclude(JsonInclude.Include.NON_NULL)
@JsonIgnoreProperties({"profilePicture", "connections", "shared"})
public class RecordView extends ProfileView {
    private final String phoneNumber;
    @JsonIgnoreProperties("profilePicture")
    private final List<PersonView> network;
    private final List<Said> posts;
    private final List<Said> comments;
    private final List<Said> likes;
    private final List<JobSummary> jobsCreated;
    private final List<JobSummary> jobsApplied;

    /** A post, or a comment or like with the post it is about. */
    @Value
    @JsonInclude(JsonInclude.Include.NON_NULL)
    public static class Said {
        Date timestamp;
        String content;
        String post;
    }

    public RecordView(User user, List<SkillsAndExperience> entries, List<User> network, List<Post> posts, List<Comment> comments,
                      List<InterestReaction> likes, List<Job> jobsCreated, List<Job> jobsApplied) {
        super(user, entries, network.size(), 0);
        this.phoneNumber = user.getPhoneNumber();
        this.network = network.stream().map(PersonView::of).collect(Collectors.toList());
        this.posts = posts.stream().map((post) -> new Said(post.getTimestamp(), post.getContent(), null)).collect(Collectors.toList());
        this.comments = comments.stream().map((comment) -> new Said(comment.getTimestamp(), comment.getContent(), comment.getPost().getContent())).collect(Collectors.toList());
        this.likes = likes.stream().map((like) -> new Said(like.getTimestamp(), null, like.getPost().getContent())).collect(Collectors.toList());
        this.jobsCreated = jobsCreated.stream().map(JobSummary::of).collect(Collectors.toList());
        this.jobsApplied = jobsApplied.stream().map(JobSummary::of).collect(Collectors.toList());
    }
}
