package com.linkedin.linkedinclone.config;

import com.linkedin.linkedinclone.ApiTest;
import com.linkedin.linkedinclone.enumerations.RoleType;
import com.linkedin.linkedinclone.repositories.RoleRepository;
import org.junit.jupiter.api.BeforeAll;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.jdbc.datasource.DriverManagerDataSource;
import org.springframework.test.context.TestPropertySource;

import static org.junit.jupiter.api.Assertions.assertEquals;

/** Starts on a database from an earlier version that has not heard of recruiters yet. */
@TestPropertySource(properties = {"spring.datasource.url=" + NewRoleTest.ADDRESS, "spring.jpa.hibernate.ddl-auto=update"})
class NewRoleTest extends ApiTest {

    static final String ADDRESS = "jdbc:h2:mem:new-role;MODE=MySQL;DB_CLOSE_DELAY=-1;DB_CLOSE_ON_EXIT=FALSE";

    @Autowired
    private RoleRepository roleRepository;

    @BeforeAll
    static void anEarlierVersionWasHere() {
        JdbcTemplate database = new JdbcTemplate(new DriverManagerDataSource(ADDRESS, "sa", ""));
        database.execute("create table \"role\" (\"id\" bigint not null primary key, \"name\" varchar(255))");
        database.execute("create sequence \"hibernate_sequence\" start with 3");
        database.update("insert into \"role\" values (1, 'ADMIN'), (2, 'PROFESSIONAL')");
    }

    @Test
    void theNumbersGoOnFromWhereTheyStopped() {
        assertEquals(1, roleRepository.findByName(RoleType.ADMIN).getId());
        assertEquals(2, roleRepository.findByName(RoleType.PROFESSIONAL).getId());
        assertEquals(3, roleRepository.findByName(RoleType.RECRUITER).getId());
    }
}
