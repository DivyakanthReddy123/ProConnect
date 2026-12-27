package com.linkedin.linkedinclone.dto;

import com.linkedin.linkedinclone.model.Picture;
import lombok.Value;

/** Points at something by its id, for when the reader has it already or can ask for it. */
@Value
public class Ref {
    Long id;

    public static Ref to(Picture picture) {
        return picture == null ? null : new Ref(picture.getId());
    }
}
