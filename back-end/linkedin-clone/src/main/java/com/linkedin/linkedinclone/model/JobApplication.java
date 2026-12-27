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
