package com.linkedin.linkedinclone.model;

import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.Getter;
import lombok.NoArgsConstructor;

import javax.persistence.Column;
import javax.persistence.Entity;
import javax.persistence.Id;
import javax.persistence.IdClass;
import javax.persistence.Table;
import java.io.Serializable;

/** Someone put a job aside for later. */
@Entity
@Table(name = "user_saved_jobs")
@IdClass(SavedJob.class)
@Data
@NoArgsConstructor
@AllArgsConstructor
public class SavedJob implements Serializable {

    @Id
    @Column(name = "user_id")
    private Long userId;

    @Id
    @Column(name = "job_id")
    private Long jobId;
}
