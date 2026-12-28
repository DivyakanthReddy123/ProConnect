package com.linkedin.linkedinclone;

import org.junit.jupiter.api.BeforeAll;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.core.io.ClassPathResource;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.jdbc.datasource.DriverManagerDataSource;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.test.context.TestPropertySource;
import org.springframework.util.StreamUtils;
import tools.jackson.databind.JsonNode;

import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.util.List;
import java.util.Set;
import java.util.TreeSet;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;

/**
 * Starts on a database from an earlier version: what schema.sql and data.sql make, five people with posts, jobs and messages,
 * and the administrator who used to come with it.
 */
@TestPropertySource(properties = {"spring.datasource.url=" + OlderDatabaseTest.ADDRESS, "spring.jpa.hibernate.ddl-auto=update"})
class OlderDatabaseTest extends ApiTest {

    static final String ADDRESS = "jdbc:h2:mem:older;MODE=MySQL;NON_KEYWORDS=USER;DATABASE_TO_LOWER=TRUE;DB_CLOSE_DELAY=-1;DB_CLOSE_ON_EXIT=FALSE";

    private static Set<String> before;

    @Autowired
    private JdbcTemplate database;

    @BeforeAll
    static void anEarlierVersionWasHere() throws IOException {
        JdbcTemplate database = new JdbcTemplate(new DriverManagerDataSource(ADDRESS, "sa", ""));
        for (String file : new String[]{"schema.sql", "data.sql"}) {
            for (String statement : statements(file)) {
                database.execute(statement);
            }
        }
        database.update("insert into `user` (id, name, surname, email, password) values (1, 'admin', 'admin', 'admin@mail.com', ?)",
                new BCryptPasswordEncoder().encode(PASSWORD));
        database.update("insert into user_roles (users_id, roles_id) values (1, 1), (1, 2)");
        before = columns(database);
    }

    /** Something that got another name would start out empty. So what is on this list has to be new. */
    @Test
    void nothingGetsAnotherName() {
        Set<String> added = columns(database);
        added.removeAll(before);
        assertEquals("[chat_seen.chat_id, chat_seen.message_id, chat_seen.user_id, "
                + "job.application_deadline, job.company_name, job.experience_required, job.job_type, job.location, "
                + "job.number_of_openings, job.salary, job.skills_required, job.status, job.work_mode, "
                + "job_users_applied.applied_at, notification.new_job_id, user_saved_jobs.job_id, user_saved_jobs.user_id]", added.toString());
    }

    @Test
    void everyoneFindsTheirThings() throws Exception {
        List<Long> people = database.queryForList("select distinct users_id from chat_users", Long.class);
        assertFalse(people.isEmpty());
        for (Long id : people) {
            Member person = known(id);
            JsonNode me = person.get("/in/{me}").body();
            assertEquals(count("user_roles where users_id = ?", id), me.get("roles").size());
            assertEquals(count("connection where user_following_id = ?", id), me.get("usersFollowing").size());
            assertEquals(count("skills_and_experience where user_sk_id = ?", id), me.get("skills").size());
            assertEquals(count("chat_users where users_id = ?", id), person.get("/in/{me}/chats").body().size());
            assertEquals(0, person.get("/in/{me}/unread").body().get("messages").asInt(), "What was written before the update is not new");
            person.put("/in/{me}/profile/new-info", body("type", "SKILL", "description", "Something new", "isPublic", 1)).body();
        }
    }

    @Test
    void theAdministratorEveryoneKnewAboutGetsAnotherPassword() throws Exception {
        assertEquals(401, signIn("admin@mail.com", PASSWORD).status);

        String email = known(1).email;
        assertEquals("admin@proconnect.local", email);
        assertEquals(401, signIn(email, PASSWORD).status);
        assertEquals(1, count("user_roles r join role on role.id = r.roles_id where role.name = 'ADMIN' and r.users_id = ?", 1L));
        assertEquals(6, database.queryForObject("select count(*) from `user`", Integer.class));
    }

    private int count(String what, Long id) {
        return database.queryForObject("select count(*) from " + what, Integer.class, id);
    }

    private static Set<String> columns(JdbcTemplate database) {
        return new TreeSet<>(database.queryForList("select table_name || '.' || column_name from information_schema.columns where table_schema = 'public'", String.class));
    }

    /** What the file does, in the words of the database that the tests use. */
    private static String[] statements(String file) throws IOException {
        return StreamUtils.copyToString(new ClassPathResource(file).getInputStream(), StandardCharsets.UTF_8)
                .replaceAll("(?s)/\\*.*?\\*/;?", "")
                .replaceAll("(?m)^(--|CREATE DATABASE|USE |LOCK |UNLOCK ).*$", "")
                .replaceAll(" COLLATE=\\w+", "")
                // The numbers for new entries used to come from somewhere else
                .replaceAll("(CREATE TABLE `skills_and_experience` \\(\\s+`id` bigint NOT NULL) AUTO_INCREMENT", "$1")
                .replaceAll("_binary '\\\\0'", "FALSE").replaceAll("_binary '[^']*'", "TRUE")
                .replace("\\'", "''").replace("\\n", "\n").replace("\\r", "")
                .trim().split(";\\s*\\n");
    }
}
