package com.linkedin.linkedinclone.config;

import lombok.RequiredArgsConstructor;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.jdbc.BadSqlGrammarException;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Component;

import java.util.Arrays;

/**
 * Earlier versions kept a list of suggested jobs and posts for everyone. They are worked out when someone asks for them now,
 * and what is left in those tables would keep a job from being deleted.
 */
@Component
@RequiredArgsConstructor
public class OldTables implements ApplicationRunner {

    private final JdbcTemplate database;

    @Override
    public void run(ApplicationArguments arguments) {
        for (String table : Arrays.asList("user_recommended_jobs", "user_recommended_posts")) {
            try {
                database.update("delete from " + table);
            } catch (BadSqlGrammarException noSuchTable) {
                // A database that started with this version never had it
            }
        }
    }
}
