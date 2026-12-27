package com.linkedin.linkedinclone.dto;

import lombok.Value;
import org.springframework.http.HttpStatus;

import java.util.Date;

/** What the server answers when it says no. */
@Value
public class Problem {
    Date timestamp = new Date();
    int status;
    String error;
    String message;

    public Problem(HttpStatus status, String message) {
        this.status = status.value();
        this.error = status.getReasonPhrase();
        this.message = message;
    }
}
