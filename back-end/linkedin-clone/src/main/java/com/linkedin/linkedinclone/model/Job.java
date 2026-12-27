package com.linkedin.linkedinclone.model;

import lombok.*;

import javax.persistence.*;
import javax.validation.constraints.Size;
import java.sql.Timestamp;

@Entity
@Data
@AllArgsConstructor
@NoArgsConstructor
@RequiredArgsConstructor
@Table(name = "job")
public class Job {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column @NonNull
    private String title;

    @Column @NonNull @Size(max = 1500)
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

    @ManyToOne
    @EqualsAndHashCode.Exclude
    @ToString.Exclude
    private User userMadeBy;

    /** Whether people can apply. Jobs from before there was a status count as open. */
    public boolean isOpen() {
        return status == null || status.isEmpty() || status.equalsIgnoreCase("ACTIVE");
    }
}
