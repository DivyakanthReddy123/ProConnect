package com.linkedin.linkedinclone.model;

import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import javax.persistence.Column;
import javax.persistence.Entity;
import javax.persistence.FetchType;
import javax.persistence.GeneratedValue;
import javax.persistence.GenerationType;
import javax.persistence.Id;
import javax.persistence.ManyToOne;
import javax.persistence.Table;
import javax.validation.constraints.Size;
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
