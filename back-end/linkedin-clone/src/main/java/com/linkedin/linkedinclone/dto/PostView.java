package com.linkedin.linkedinclone.dto;

import com.linkedin.linkedinclone.model.Post;
import lombok.Value;

import java.util.Date;
import java.util.List;

/** A post the way one reader sees it. */
@Value
public class PostView {
    Long id;
    String content;
    Date timestamp;
    PersonView owner;
    List<Ref> pictures;
    /** The latest ones, the oldest of those first. */
    List<CommentView> comments;
    /** How many there are in all. */
    long commentCount;
    long likes;
    boolean liked;
    /** The connection who brought it here with a like, when the reader does not know who wrote it. */
    PersonView likedBy;

    public PostView(Post post, List<Ref> pictures, List<CommentView> comments, long commentCount, LikesView likes, PersonView likedBy) {
        this.id = post.getId();
        this.content = post.getContent();
        this.timestamp = post.getTimestamp();
        this.owner = PersonView.of(post.getOwner());
        this.pictures = pictures;
        this.comments = comments;
        this.commentCount = commentCount;
        this.likes = likes.getLikes();
        this.liked = likes.isLiked();
        this.likedBy = likedBy;
    }
}
