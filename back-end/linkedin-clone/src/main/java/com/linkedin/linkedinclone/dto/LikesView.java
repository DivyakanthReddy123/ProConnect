package com.linkedin.linkedinclone.dto;

import lombok.Value;

/** How many people like a post, and whether the reader is one of them. */
@Value
public class LikesView {
    long likes;
    boolean liked;
}
