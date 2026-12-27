package com.linkedin.linkedinclone.controllers;

import com.linkedin.linkedinclone.services.PictureService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.CacheControl;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RestController;

import java.util.concurrent.TimeUnit;

@RestController
@RequiredArgsConstructor
public class PictureController {

    private final PictureService pictureService;

    /** A picture never changes, a new photo gets a new id, so a browser needs to ask only once. */
    @GetMapping("/in/{id}/pictures/{pictureId}")
    public ResponseEntity<byte[]> show(@PathVariable Long id, @PathVariable Long pictureId) {
        PictureService.Photo photo = pictureService.show(id, pictureId);
        return ResponseEntity.ok()
                .contentType(photo.getType())
                .cacheControl(CacheControl.maxAge(365, TimeUnit.DAYS).cachePrivate())
                .body(photo.getBytes());
    }
}
