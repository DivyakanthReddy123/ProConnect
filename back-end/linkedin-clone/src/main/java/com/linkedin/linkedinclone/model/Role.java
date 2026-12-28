package com.linkedin.linkedinclone.model;

import com.linkedin.linkedinclone.enumerations.RoleType;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.SequenceGenerator;
import jakarta.persistence.Table;
import lombok.Getter;
import lombok.NoArgsConstructor;
import org.hibernate.annotations.JdbcTypeCode;
import org.hibernate.type.SqlTypes;

/** What someone may do. */
@Entity
@Table(name = "role")
@Getter
@NoArgsConstructor
public class Role {

    /** The name is the one that earlier versions used, so that the numbers go on from where they stopped. */
    @Id
    @GeneratedValue(strategy = GenerationType.SEQUENCE, generator = "hibernate_sequence")
    @SequenceGenerator(name = "hibernate_sequence", sequenceName = "hibernate_sequence", allocationSize = 1)
    private Long id;

    /** Kept as text, because a database that only knows the names of today cannot take another one later. */
    @Enumerated(EnumType.STRING)
    @JdbcTypeCode(SqlTypes.VARCHAR)
    private RoleType name;

    public Role(RoleType name) {
        this.name = name;
    }
}
