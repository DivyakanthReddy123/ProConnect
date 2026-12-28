package com.linkedin.linkedinclone.dto;

import jakarta.validation.constraints.NotNull;
import lombok.Data;

/** Everything up to and including this message or notification has been on screen. */
@Data
public class Seen {

    @NotNull(message = "Please say what was seen")
    private Long upTo;
}
