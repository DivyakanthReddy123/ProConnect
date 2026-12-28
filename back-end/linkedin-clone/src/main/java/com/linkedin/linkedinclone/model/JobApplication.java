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
import java.sql.Timestamp;

/** Someone applied for a job. */
@Entity
@Table(name = "job_users_applied")
@IdClass(JobApplication.Key.class)
@Getter
@NoArgsConstructor
@AllArgsConstructor
public class JobApplication {

    @Id
    @Column(name = "job_id")
    private Long jobId;

    @Id
    @Column(name = "users_applied_id")
    private Long userId;

    /** Empty for applications from before this was kept. */
    @Column(name = "applied_at")
    private Timestamp appliedAt;

    @Data
    @NoArgsConstructor
    @AllArgsConstructor
    public static class Key implements Serializable {
        private Long jobId;
        private Long userId;
    }
}
