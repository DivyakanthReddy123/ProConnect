package com.linkedin.linkedinclone;

import com.auth0.jwt.JWT;
import com.auth0.jwt.JWTCreator;
import com.auth0.jwt.algorithms.Algorithm;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.web.server.LocalServerPort;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpMethod;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.client.RestTestClient;
import tools.jackson.databind.JsonNode;

import java.time.Duration;
import java.time.Instant;
import java.util.Date;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertNull;
import static org.junit.jupiter.api.Assertions.assertTrue;

/** Who gets in and who does not. Runs a real server too, because some answers only take shape there. */
@SpringBootTest(webEnvironment = SpringBootTest.WebEnvironment.RANDOM_PORT)
class SecurityTest extends ApiTest {

    private static final String ANOTHER_SECRET = "this one was not used to sign anything";

    @Value("${app.jwt.secret}")
    private String secret;
    @LocalServerPort
    private int port;

    @Test
    void visitorsAreAskedToSignIn() throws Exception {
        Member maya = professional("Maya");

        for (String path : new String[]{"/in/" + maya.id, "/in/" + maya.id + "/jobs", "/in/anonymousUser", "/admin/users", "/nothing"}) {
            Reply reply = visitor(HttpMethod.GET, path, null);
            assertEquals(401, reply.status, path);
            assertEquals("Please sign in first", reply.message());
            assertNull(reply.header(HttpHeaders.SET_COOKIE));
        }
    }

    @Test
    void membersOnlyActAsThemselves() throws Exception {
        Member maya = professional("Maya");
        Member ben = professional("Ben");

        assertEquals(403, ben.get("/in/" + maya.id).status);
        assertEquals(403, ben.put("/in/" + maya.id + "/editJob", body("city", "Nowhere")).status);
        assertEquals(403, ben.get("/in/0" + ben.id).status);
        assertEquals("You don’t have access to this", ben.get("/admin/users").message());
    }

    @Test
    void onlyOurOwnTokensCount() throws Exception {
        Member maya = professional("Maya");
        String stamp = JWT.decode(maya.token.replace("Bearer ", "")).getClaim("stamp").asString();

        assertEquals(200, with(maya, token(maya.id, stamp, Duration.ofMinutes(1)), secret));
        assertEquals(401, with(maya, token(maya.id, stamp, Duration.ofMinutes(1)), ANOTHER_SECRET));
        assertEquals(401, with(maya, token(maya.id, stamp, Duration.ofMinutes(-1)), secret), "It has run out");
        assertEquals(401, with(maya, token(maya.id, "guess", Duration.ofMinutes(1)), secret), "It is from before the password changed");
        assertEquals(401, with(maya, token(maya.id, stamp, Duration.ofMinutes(1)).withAudience("something else"), secret));
        assertEquals(401, with(maya, token(0, stamp, Duration.ofMinutes(1)), secret), "That person is gone");
        assertEquals(401, with(maya, JWT.create().withSubject(maya.email), secret), "This is how tokens used to look");
        maya.token = "Bearer nonsense";
        assertEquals(401, maya.get("/in/{me}").status);
    }

    private static JWTCreator.Builder token(long id, String stamp, Duration validFor) {
        return JWT.create().withSubject(String.valueOf(id)).withAudience("site").withClaim("stamp", stamp).withExpiresAt(Date.from(Instant.now().plus(validFor)));
    }

    private int with(Member member, JWTCreator.Builder token, String secret) throws Exception {
        member.token = "Bearer " + token.sign(Algorithm.HMAC512(secret));
        return member.get("/in/{me}").status;
    }

    @Test
    void aMistakeDoesNotLookLikeBeingSignedOut() throws Exception {
        Member maya = professional("Maya");
        browser().get().uri("/in/" + maya.id + "/nothing").header(HttpHeaders.AUTHORIZATION, maya.token).exchange().expectStatus().isNotFound();
    }

    @Test
    void onlyJsonIsRead() {
        browser().post().uri("/login").contentType(MediaType.APPLICATION_YAML).body("username: maya@example.com").exchange()
                .expectStatus().isEqualTo(HttpStatus.UNSUPPORTED_MEDIA_TYPE);
    }

    @Test
    void theDocumentationOnlyDescribesTheAnswers() throws Exception {
        JsonNode described = visitor(HttpMethod.GET, "/v3/api-docs", null).body().at("/components/schemas");

        assertTrue(described.has("PersonView"));
        assertFalse(described.has("User"), "Everyone can read the documentation");
    }

    private RestTestClient browser() {
        return RestTestClient.bindToServer().baseUrl("http://localhost:" + port).build();
    }

    @Test
    void onlyTheSiteItselfMayAskFromABrowser() throws Exception {
        for (String site : new String[]{"http://localhost:4200", "https://localhost:4300", "http://127.0.0.1:4200"}) {
            Reply reply = preflight(site, "/in/1/jobs");
            assertEquals(200, reply.status, site);
            assertEquals(site, reply.header(HttpHeaders.ACCESS_CONTROL_ALLOW_ORIGIN));
        }
        for (String site : new String[]{"https://example.org", "https://localhost.example.org", "null"}) {
            assertEquals(403, preflight(site, "/in/1/jobs").status, site);
        }
    }
}
