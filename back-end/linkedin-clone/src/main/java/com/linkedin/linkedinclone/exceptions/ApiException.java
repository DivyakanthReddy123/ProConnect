package com.linkedin.linkedinclone.exceptions;

import lombok.Getter;
import org.springframework.http.HttpStatus;

/** Something went wrong that the person asking should hear about, in words they can read. */
@Getter
public class ApiException extends RuntimeException {

    private final HttpStatus status;

    private ApiException(HttpStatus status, String message) {
        super(message);
        this.status = status;
    }

    public static ApiException badRequest(String message) {
        return new ApiException(HttpStatus.BAD_REQUEST, message);
    }

    /** Whoever asks has to say who they are first. */
    public static ApiException notSignedIn(String message) {
        return new ApiException(HttpStatus.UNAUTHORIZED, message);
    }

    public static ApiException notAllowed(String message) {
        return new ApiException(HttpStatus.FORBIDDEN, message);
    }

    /** Also for things that exist but are none of this person's business. */
    public static ApiException notFound(String what) {
        return new ApiException(HttpStatus.NOT_FOUND, what + " was not found");
    }

    /** The settings lack something that this needs. */
    public static ApiException notReady(String message) {
        return new ApiException(HttpStatus.SERVICE_UNAVAILABLE, message);
    }
}
