package com.linkedin.linkedinclone.model;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.FetchType;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.Table;
import jakarta.validation.constraints.Size;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.sql.Timestamp;

/** A job someone recruits for. */
@Entity
@Table(name = "job")
@Getter
@Setter
@NoArgsConstructor
public class Job {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column
    private String title;

    @Column
    @Size(max = 1500)
    private String description;

    @Column
    private Timestamp timestamp;

    @Column
    private String companyName;

    @Column
    private String location;

    @Column
    private String jobType;

    @Column
    private String experienceRequired;

    @Column
    private String salary;

    @Column(length = 1000)
    private String skillsRequired;

    @Column
    private String workMode;

    @Column
    private Integer numberOfOpenings;

    @Column
    private String applicationDeadline;

    @Column
    private String status = "ACTIVE";

    @ManyToOne(fetch = FetchType.LAZY)
    private User userMadeBy;

    /** Whether people can apply. Jobs from before there was a status count as open. */
    public boolean isOpen() {
        return status == null || status.isEmpty() || status.equalsIgnoreCase("ACTIVE");
    }
}
