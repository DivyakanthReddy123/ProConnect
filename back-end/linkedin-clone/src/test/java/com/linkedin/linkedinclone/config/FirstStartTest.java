package com.linkedin.linkedinclone.config;

import com.linkedin.linkedinclone.ApiTest;
import com.linkedin.linkedinclone.enumerations.RoleType;
import com.linkedin.linkedinclone.repositories.UserRepository;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.test.context.TestPropertySource;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertTrue;

/** Starts with a database of its own that has nobody in it. */
@TestPropertySource(properties = {
        "spring.datasource.url=jdbc:h2:mem:first-start;MODE=MySQL;DB_CLOSE_DELAY=-1;DB_CLOSE_ON_EXIT=FALSE",
        "app.admin.email=boss@example.com", "app.admin.password=chosen for this test"
})
class FirstStartTest extends ApiTest {

    @Autowired
    private FirstStart firstStart;
    @Autowired
    private UserRepository userRepository;

    @Test
    void theSettingsNameTheFirstAdministrator() throws Exception {
        Reply reply = signIn("boss@example.com", "chosen for this test");

        assertTrue(all(reply.body().get("roles"), "name").contains(RoleType.ADMIN.name()));
        firstStart.run(null);
        assertEquals(1, userRepository.count(), "Starting again adds nobody");
        recruiter("Daniel");
    }
}
