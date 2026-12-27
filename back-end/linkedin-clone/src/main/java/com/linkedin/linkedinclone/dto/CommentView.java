package com.linkedin.linkedinclone.dto;

import com.linkedin.linkedinclone.model.Comment;
import lombok.Value;

import java.util.Date;

@Value
public class CommentView {
    Long id;
    String content;
    Date timestamp;
    PersonView userMadeBy;

    public static CommentView of(Comment comment) {
        return new CommentView(comment.getId(), comment.getContent(), comment.getTimestamp(), PersonView.of(comment.getUserMadeBy()));
    }
}
