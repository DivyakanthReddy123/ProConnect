package com.linkedin.linkedinclone.dto;

import lombok.Data;

import javax.validation.constraints.NotBlank;
import javax.validation.constraints.Size;

/** What someone wrote: a post, a comment or a message. Who wrote it and when is for the server to say. */
@Data
public class NewText {

    @NotBlank(message = "Please write something first")
    @Size(max = 255, message = "Please keep it to 255 characters")
    private String content;
}
