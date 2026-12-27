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

/** A profile photo, or one that belongs to a post. */
@Entity
@Table(name = "picture")
@Getter
@Setter
@NoArgsConstructor
public class Picture {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    /** Not used anymore, but older databases insist on a value. */
    @Column(name = "isCompressed")
    private boolean isCompressed = false;

    @Column(name = "type")
    private String type;

    @Column(name = "name")
    private String name;

    @Column(name = "bytes", length = 200000)
    private byte[] bytes;

    /** Empty for a profile photo. */
    @ManyToOne(fetch = FetchType.LAZY)
    private Post post;

    public Picture(String name, String type, byte[] bytes) {
        this.name = name;
        this.type = type;
        this.bytes = bytes;
    }
}
