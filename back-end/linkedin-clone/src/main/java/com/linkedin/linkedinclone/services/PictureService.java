package com.linkedin.linkedinclone.services;

import com.linkedin.linkedinclone.exceptions.ApiException;
import com.linkedin.linkedinclone.model.Picture;
import com.linkedin.linkedinclone.repositories.PictureRepository;
import lombok.RequiredArgsConstructor;
import lombok.Value;
import org.springframework.http.MediaType;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.util.StreamUtils;
import org.springframework.web.multipart.MultipartFile;

import java.io.ByteArrayInputStream;
import java.io.IOException;
import java.io.InputStream;
import java.util.zip.InflaterInputStream;

/** Photos: which ones are kept, and who gets to see them. */
@Service
@RequiredArgsConstructor
public class PictureService {

    /** What the database has room for. */
    private static final int LARGEST = 200 * 1000;

    private final PictureRepository pictureRepository;
    private final Audience audience;

    @Value
    public static class Photo {
        MediaType type;
        byte[] bytes;
    }

    /** Checks a photo someone sent and makes it ready to save. */
    public Picture from(MultipartFile file) {
        byte[] bytes;
        try {
            bytes = file.getBytes();
        } catch (IOException unreadable) {
            throw ApiException.badRequest("The photo could not be read. Please try again.");
        }
        MediaType type = typeOf(bytes);
        if (type == null) {
            throw ApiException.badRequest("Photos need to be JPEG or PNG");
        }
        if (bytes.length > LARGEST) {
            throw ApiException.badRequest("This photo is too large. Please choose one under 200 kB.");
        }
        return new Picture("photo", type.toString(), bytes);
    }

    /** Everyone who is signed in sees profile photos; a photo in a post is for those who may read the post. */
    @Transactional(readOnly = true)
    public Photo show(Long userId, Long pictureId) {
        Picture picture = pictureRepository.findById(pictureId)
                .filter((found) -> found.getPost() == null || audience.mayRead(userId, found.getPost()))
                .orElseThrow(() -> ApiException.notFound("This photo"));
        byte[] bytes = unpack(picture.getBytes());
        MediaType type = typeOf(bytes);
        if (type == null) {
            throw ApiException.notFound("This photo");
        }
        return new Photo(type, bytes);
    }

    /** Goes by how the file starts, because the name and type that come with it can say anything. */
    private static MediaType typeOf(byte[] bytes) {
        if (startsWith(bytes, 0x89, 'P', 'N', 'G')) {
            return MediaType.IMAGE_PNG;
        }
        return startsWith(bytes, 0xFF, 0xD8, 0xFF) ? MediaType.IMAGE_JPEG : null;
    }

    private static boolean startsWith(byte[] bytes, int... start) {
        if (bytes.length < start.length) {
            return false;
        }
        for (int i = 0; i < start.length; i++) {
            if (bytes[i] != (byte) start[i]) {
                return false;
            }
        }
        return true;
    }

    /** Photos used to be packed before they were saved, which made them no smaller. Older ones still are. */
    private static byte[] unpack(byte[] bytes) {
        if (typeOf(bytes) != null) {
            return bytes;
        }
        try (InputStream packed = new InflaterInputStream(new ByteArrayInputStream(bytes))) {
            return StreamUtils.copyToByteArray(packed);
        } catch (IOException broken) {
            return new byte[0];
        }
    }
}
