package com.linkedin.linkedinclone;

import com.linkedin.linkedinclone.model.Picture;
import com.linkedin.linkedinclone.repositories.PictureRepository;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.web.server.LocalServerPort;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpMethod;
import org.springframework.http.MediaType;
import org.springframework.mock.web.MockMultipartFile;
import org.springframework.test.web.servlet.client.RestTestClient;
import org.springframework.util.LinkedMultiValueMap;
import org.springframework.util.MultiValueMap;
import tools.jackson.databind.JsonNode;

import java.io.ByteArrayOutputStream;
import java.util.Arrays;
import java.util.zip.DeflaterOutputStream;

import static org.junit.jupiter.api.Assertions.assertArrayEquals;
import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertTrue;

/** Photos travel on their own, once, to the people who may see them. Runs a real server too, because it limits what comes in. */
@SpringBootTest(webEnvironment = SpringBootTest.WebEnvironment.RANDOM_PORT)
class PicturesTest extends ApiTest {

    private static final int[] PNG = {0x89, 'P', 'N', 'G'};
    private static final int[] JPEG = {0xFF, 0xD8, 0xFF};

    @Autowired
    private PictureRepository pictureRepository;
    @LocalServerPort
    private int port;

    @Test
    void aProfilePhotoIsShownToEveryoneWhoIsSignedIn() throws Exception {
        MockMultipartFile photo = photo(PNG, 500);
        long maya = signUp(details("Maya", "PROFESSIONAL"), photo).body().get("id").asLong();
        Member stranger = professional("Sam");

        JsonNode picture = stranger.get("/in/{me}/user-profile/" + maya).body().get("profilePicture");
        Reply shown = stranger.get("/in/{me}/pictures/" + picture.get("id").asLong());

        assertFalse(picture.has("bytes"));
        assertEquals(200, shown.status);
        assertEquals("image/png", shown.header(HttpHeaders.CONTENT_TYPE));
        assertEquals("max-age=31536000, private", shown.header(HttpHeaders.CACHE_CONTROL));
        assertArrayEquals(photo.getBytes(), shown.bytes);
        assertEquals(401, visitor(HttpMethod.GET, "/in/" + stranger.id + "/pictures/" + picture.get("id").asLong(), null).status);
    }

    @Test
    void aProfilePhotoCanBeChangedAndRemoved() throws Exception {
        Member maya = professional("Maya");
        long first = maya.upload("/in/{me}/profile/photo", null, photo(PNG, 500)).body().get("id").asLong();
        long second = maya.upload("/in/{me}/profile/photo", null, photo(JPEG, 500)).body().get("id").asLong();

        assertEquals(second, maya.get("/in/{me}").body().get("profilePicture").get("id").asLong());
        assertEquals("image/jpeg", maya.get("/in/{me}/pictures/" + second).header(HttpHeaders.CONTENT_TYPE));
        assertEquals(404, maya.get("/in/{me}/pictures/" + first).status);
        assertEquals(400, maya.upload("/in/{me}/profile/photo", null, photo(new int[]{'<'}, 100)).status);

        assertEquals(200, maya.delete("/in/{me}/profile/photo").status);
        assertTrue(maya.get("/in/{me}").body().get("profilePicture").isNull());
        assertEquals(404, maya.get("/in/{me}/pictures/" + second).status);
        assertEquals(200, maya.delete("/in/{me}/profile/photo").status, "There is nothing left to remove");
    }

    @Test
    void aPhotoInAPostIsForThoseWhoMayReadThePost() throws Exception {
        Member maya = professional("Maya");
        Member friend = professional("Priya");
        Member friendOfFriend = professional("Omar");
        Member stranger = professional("Sam");
        maya.connectWith(friend);
        friend.connectWith(friendOfFriend);
        long post = maya.share("Our new office", photo(JPEG, 500));
        long picture = find(maya.get("/in/{me}/feed-posts").body(), "content", "Our new office").get("pictures").get(0).get("id").asLong();
        String path = "/in/{me}/pictures/" + picture;

        assertEquals("image/jpeg", maya.get(path).header(HttpHeaders.CONTENT_TYPE));
        assertEquals(200, friend.get(path).status);
        assertEquals(404, stranger.get(path).status);
        assertEquals(404, friendOfFriend.get(path).status);

        friend.put("/in/{me}/feed/post-interested/" + post, body()).body();
        assertEquals(200, friendOfFriend.get(path).status);
    }

    @Test
    void onlyPhotosThatFitAreKept() throws Exception {
        Member maya = professional("Maya");
        Reply page = maya.upload("/in/{me}/feed/new-post", body("content", "Look"), photo(new int[]{'<', 's', 'v', 'g'}, 100));
        Reply large = maya.upload("/in/{me}/feed/new-post", body("content", "Look"), photo(JPEG, 200 * 1000 + 1));

        assertEquals(400, page.status);
        assertEquals("Photos need to be JPEG or PNG", page.message());
        assertEquals(400, large.status);
        assertEquals("This photo is too large. Please choose one under 200 kB.", large.message());
    }

    @Test
    void aPostCanHaveManyPhotos() throws Exception {
        Member maya = professional("Maya");
        MultiValueMap<String, Object> post = new LinkedMultiValueMap<>();
        post.add("object", body("content", "Our whole trip"));
        for (int i = 0; i < 60; i++) {
            post.add("imageFile", photo(JPEG, 500).getResource());
        }

        RestTestClient.bindToServer().baseUrl("http://localhost:" + port).build().post().uri("/in/" + maya.id + "/feed/new-post")
                .header(HttpHeaders.AUTHORIZATION, maya.token).contentType(MediaType.MULTIPART_FORM_DATA).body(post)
                .exchange().expectStatus().isOk();

        assertEquals(60, find(maya.get("/in/{me}/feed-posts").body(), "content", "Our whole trip").get("pictures").size());
    }

    @Test
    void olderPhotosThatWerePackedAreStillShown() throws Exception {
        byte[] photo = photo(PNG, 500).getBytes();
        ByteArrayOutputStream packed = new ByteArrayOutputStream();
        try (DeflaterOutputStream packer = new DeflaterOutputStream(packed)) {
            packer.write(photo);
        }
        long whole = pictureRepository.save(new Picture("photo", "image/png", packed.toByteArray())).getId();
        long broken = pictureRepository.save(new Picture("photo", "image/png", Arrays.copyOf(packed.toByteArray(), 9))).getId();
        Member maya = professional("Maya");

        assertArrayEquals(photo, maya.get("/in/{me}/pictures/" + whole).bytes);
        assertEquals(404, maya.get("/in/{me}/pictures/" + broken).status);
        assertEquals(404, maya.get("/in/{me}/pictures/987654321").status);
    }

    private static MockMultipartFile photo(int[] start, int size) {
        byte[] bytes = new byte[size];
        for (int i = 0; i < start.length; i++) {
            bytes[i] = (byte) start[i];
        }
        return new MockMultipartFile("imageFile", "holiday.png", "image/png", bytes);
    }
}
