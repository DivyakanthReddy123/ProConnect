package com.linkedin.linkedinclone;

import com.linkedin.linkedinclone.enumerations.RoleType;
import com.linkedin.linkedinclone.model.User;
import com.linkedin.linkedinclone.repositories.RoleRepository;
import com.linkedin.linkedinclone.repositories.UserRepository;
import com.linkedin.linkedinclone.security.TokenFilter;
import com.linkedin.linkedinclone.security.TokenService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpMethod;
import org.springframework.http.MediaType;
import org.springframework.mock.web.MockHttpServletResponse;
import org.springframework.mock.web.MockMultipartFile;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.request.AbstractMockHttpServletRequestBuilder;
import org.springframework.test.web.servlet.request.MockHttpServletRequestBuilder;
import org.springframework.test.web.servlet.request.MockMultipartHttpServletRequestBuilder;
import tools.jackson.databind.JsonNode;
import tools.jackson.databind.json.JsonMapper;

import java.nio.charset.StandardCharsets;
import java.util.ArrayList;
import java.util.Arrays;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import java.util.concurrent.Callable;
import java.util.concurrent.CyclicBarrier;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.concurrent.Future;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.multipart;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.request;

/**
 * Lets a test use the API the way the site does: sign up, sign in and send requests as someone.
 * The tests share one database in memory, so each of them brings its own people.
 */
@SpringBootTest
@AutoConfigureMockMvc
public abstract class ApiTest {

    /** For made-up people in a database that only lives as long as the tests. */
    protected static final String PASSWORD = UUID.randomUUID().toString();

    @Autowired
    private MockMvc server;
    @Autowired
    private JsonMapper json;
    @Autowired
    private RoleRepository roleRepository;
    @Autowired
    private TokenService tokenService;
    @Autowired
    private UserRepository userRepository;

    protected Member professional(String name) throws Exception {
        return signUp(name, "PROFESSIONAL");
    }

    protected Member recruiter(String name) throws Exception {
        return signUp(name, "RECRUITER");
    }

    /** Nobody can sign up as an administrator, so this puts it in the database. */
    protected Member admin(String name) throws Exception {
        Member member = professional(name);
        User user = userRepository.findWithRolesById(member.id).orElseThrow(AssertionError::new);
        user.getRoles().add(roleRepository.findByName(RoleType.ADMIN));
        userRepository.save(user);
        return member;
    }

    /** Someone who was in the database already, signed in without their password. */
    protected Member known(long id) {
        return new Member(userRepository.findWithRolesById(id).orElseThrow(AssertionError::new));
    }

    private Member signUp(String name, String role) throws Exception {
        Reply reply = signUp(details(name, role));
        assertEquals(200, reply.status, reply.text);
        return new Member(reply, name);
    }

    /** What someone fills in to become a member. */
    protected Map<String, Object> details(String name, String role) {
        Map<String, Object> details = new HashMap<>();
        details.put("name", name);
        details.put("surname", "Tester");
        details.put("username", name.toLowerCase() + "." + UUID.randomUUID() + "@example.com");
        details.put("password", PASSWORD);
        details.put("passwordConfirm", PASSWORD);
        details.put("phoneNumber", "555-0100");
        details.put("signupRole", role);
        return details;
    }

    protected Reply signUp(Map<String, Object> details, MockMultipartFile... photo) throws Exception {
        return send(form("/signup", details, photo), null);
    }

    protected Reply signIn(String email, String password) throws Exception {
        Map<String, String> login = new HashMap<>();
        login.put("username", email);
        login.put("password", password);
        return visitor(HttpMethod.POST, "/login", login);
    }

    /** A request from someone who is not signed in. */
    protected Reply visitor(HttpMethod method, String path, Object body) throws Exception {
        return send(withBody(request(method, path), body), null);
    }

    /** What a browser asks first when a page from this address wants to change something here. */
    protected Reply preflight(String origin, String path) throws Exception {
        return send(request(HttpMethod.OPTIONS, path).header(HttpHeaders.ORIGIN, origin)
                .header(HttpHeaders.ACCESS_CONTROL_REQUEST_METHOD, HttpMethod.PUT.name()), null);
    }

    protected static Map<String, Object> body(Object... namesAndValues) {
        Map<String, Object> body = new HashMap<>();
        for (int i = 0; i < namesAndValues.length; i += 2) {
            body.put((String) namesAndValues[i], namesAndValues[i + 1]);
        }
        return body;
    }

    private MockMultipartHttpServletRequestBuilder form(String path, Object object, MockMultipartFile... files) throws Exception {
        MockMultipartHttpServletRequestBuilder form = multipart(path);
        if (object != null) {
            form.file(new MockMultipartFile("object", "", MediaType.APPLICATION_JSON_VALUE, json.writeValueAsBytes(object)));
        }
        for (MockMultipartFile file : files) {
            form.file(file);
        }
        return form;
    }

    private MockHttpServletRequestBuilder withBody(MockHttpServletRequestBuilder request, Object body) throws Exception {
        return body == null ? request : request.contentType(MediaType.APPLICATION_JSON).content(json.writeValueAsBytes(body));
    }

    private Reply send(AbstractMockHttpServletRequestBuilder<?> request, String token) throws Exception {
        if (token != null) {
            request.header(HttpHeaders.AUTHORIZATION, token);
        }
        return new Reply(server.perform(request).andReturn().getResponse());
    }

    protected class Reply {
        public final int status;
        public final String text;
        public final byte[] bytes;
        private final MockHttpServletResponse response;

        private Reply(MockHttpServletResponse response) {
            this.response = response;
            this.status = response.getStatus();
            this.bytes = response.getContentAsByteArray();
            this.text = new String(bytes, StandardCharsets.UTF_8);
        }

        public JsonNode body() throws Exception {
            assertEquals(200, status, text);
            return json.readTree(text);
        }

        /** Why the server said no. */
        public String message() throws Exception {
            return json.readTree(text).path("message").asString();
        }

        public String header(String name) {
            return response.getHeader(name);
        }
    }

    /** Someone who is signed in. */
    protected class Member {
        public final long id;
        public final String name;
        public final String email;
        public String token;

        private Member(Reply reply, String name) throws Exception {
            this.id = reply.body().get("id").asLong();
            this.name = name;
            this.email = reply.body().path("username").asString();
            this.token = reply.header(HttpHeaders.AUTHORIZATION);
        }

        private Member(User user) {
            this.id = user.getId();
            this.name = user.getName();
            this.email = user.getUsername();
            this.token = TokenFilter.PREFIX + tokenService.signIn(user);
        }

        /** "{me}" in a path stands for the id of this member. */
        public Reply get(String path) throws Exception {
            return send(request(HttpMethod.GET, mine(path)), token);
        }

        public Reply post(String path, Object body) throws Exception {
            return send(withBody(request(HttpMethod.POST, mine(path)), body), token);
        }

        public Reply put(String path, Object body) throws Exception {
            return send(withBody(request(HttpMethod.PUT, mine(path)), body), token);
        }

        public Reply delete(String path) throws Exception {
            return send(request(HttpMethod.DELETE, mine(path)), token);
        }

        public Reply upload(String path, Object object, MockMultipartFile... files) throws Exception {
            return send(form(mine(path), object, files), token);
        }

        /** Shares a post and returns its id. */
        public long share(String content, MockMultipartFile... photos) throws Exception {
            upload("/in/{me}/feed/new-post", body("content", content), photos).body();
            return find(get("/in/{me}/feed-posts").body(), "content", content).get("id").asLong();
        }

        /** Posts a job and returns its id. */
        public long offer(String title) throws Exception {
            post("/in/{me}/new-job", body("title", title, "description", "What you will do")).body();
            return find(get("/in/{me}/recruiter/jobs").body(), "title", title).get("id").asLong();
        }

        /** Both agree to be connected. */
        public void connectWith(Member other) throws Exception {
            put("/in/{me}/new-connection/" + other.id, body()).body();
            other.put("/in/{me}/notifications/" + other.requestFrom(this) + "/accept-connection", body()).body();
        }

        /** The id of the request this person sent me. */
        public long requestFrom(Member person) throws Exception {
            for (JsonNode link : get("/in/{me}").body().get("userFollowedBy")) {
                if (link.path("userFollowing").path("id").asLong() == person.id) {
                    return link.get("id").asLong();
                }
            }
            throw new AssertionError("There is no request from " + person.name);
        }

        /** My conversation with this person. */
        public JsonNode chatWith(Member person) throws Exception {
            for (JsonNode chat : get("/in/{me}/chats").body()) {
                for (JsonNode user : chat.get("users")) {
                    if (user.get("id").asLong() == person.id) {
                        return chat;
                    }
                }
            }
            throw new AssertionError("There is no conversation with " + person.name);
        }

        private String mine(String path) {
            return path.replace("{me}", String.valueOf(id));
        }
    }

    /** Both at the same moment, the way two quick clicks arrive. */
    protected static List<Reply> atOnce(Callable<Reply> one, Callable<Reply> other) throws Exception {
        ExecutorService clicks = Executors.newFixedThreadPool(2);
        try {
            CyclicBarrier start = new CyclicBarrier(2);
            List<Future<Reply>> replies = new ArrayList<>();
            for (Callable<Reply> request : Arrays.asList(one, other)) {
                replies.add(clicks.submit(() -> {
                    start.await();
                    return request.call();
                }));
            }
            return Arrays.asList(replies.get(0).get(), replies.get(1).get());
        } finally {
            clicks.shutdown();
        }
    }

    protected static JsonNode find(JsonNode list, String field, String value) {
        for (JsonNode item : list) {
            if (value.equals(item.path(field).asString())) {
                return item;
            }
        }
        throw new AssertionError("Nothing in the list has “" + value + "” as its " + field);
    }

    protected static List<String> all(JsonNode list, String field) {
        List<String> values = new ArrayList<>();
        list.forEach((item) -> values.add(item.path(field).asString()));
        return values;
    }
}
