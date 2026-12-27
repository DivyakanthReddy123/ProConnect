package com.linkedin.linkedinclone.dto;

import lombok.Data;

import javax.validation.constraints.NotEmpty;
import java.util.List;

/** The people someone picked from a list. */
@Data
public class Picked {

    @NotEmpty(message = "Select at least one person first")
    private List<Long> ids;
}
