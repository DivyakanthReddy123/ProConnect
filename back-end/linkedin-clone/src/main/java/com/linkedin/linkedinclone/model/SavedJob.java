package com.linkedin.linkedinclone.model;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.IdClass;
import jakarta.persistence.Table;
import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.Getter;
import lombok.NoArgsConstructor;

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
