package com.linkedin.linkedinclone.config;

import com.linkedin.linkedinclone.repositories.ChatSeenRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.dao.DataAccessException;
import org.springframework.jdbc.BadSqlGrammarException;
import org.springframework.jdbc.core.ConnectionCallback;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Component;

import java.sql.ResultSet;
import java.util.Arrays;

/** Gets a database from an earlier version ready. Hibernate adds the tables and columns that are new, but leaves everything else as it was. */
@Slf4j
@Component
@RequiredArgsConstructor
public class OlderDatabase implements ApplicationRunner {

    private static final String ENTRIES = "skills_and_experience";

    private final ChatSeenRepository chatSeenRepository;
    private final JdbcTemplate database;

    @Override
    public void run(ApplicationArguments arguments) {
        emptyOldSuggestions();
        numberEntries();
        if (chatSeenRepository.count() == 0) {
            // Nobody kept track of what was read, and years of old messages are no news
            chatSeenRepository.markEverythingSeen();
        }
    }

    /**
     * There used to be a list of suggested jobs and posts for everyone. They are worked out when someone asks for them now,
     * and what is left in those tables would keep a job from being deleted.
     */
    private void emptyOldSuggestions() {
        for (String table : Arrays.asList("user_recommended_jobs", "user_recommended_posts")) {
            try {
                database.update("delete from " + table);
            } catch (BadSqlGrammarException noSuchTable) {
                // A database that started with this version never had it
            }
        }
    }

    /** The table that schema.sql used to make gives a new skill or job on a profile no number, so nobody could add one. */
    private void numberEntries() {
        try {
            if (Boolean.FALSE.equals(database.execute(numbersEntries()))) {
                database.execute("alter table " + ENTRIES + " modify id bigint not null auto_increment");
            }
        } catch (DataAccessException problem) {
            log.warn("Nobody can add skills or experience until the id of the table {} counts by itself: {}", ENTRIES, problem.getMessage());
        }
    }

    private static ConnectionCallback<Boolean> numbersEntries() {
        return (connection) -> {
            try (ResultSet id = connection.getMetaData().getColumns(connection.getCatalog(), null, ENTRIES, "id")) {
                return !id.next() || "YES".equals(id.getString("IS_AUTOINCREMENT"));
            }
        };
    }
}
