package com.linkedin.linkedinclone.config;

import org.hibernate.cfg.AvailableSettings;
import org.springframework.boot.autoconfigure.orm.jpa.HibernatePropertiesCustomizer;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

@Configuration
public class DatabaseConfig {

    /** Fetches what a list refers to in groups, such as everyone in a list of notifications, instead of one by one. */
    @Bean
    public HibernatePropertiesCustomizer inGroups() {
        return (settings) -> {
            settings.put(AvailableSettings.DEFAULT_BATCH_FETCH_SIZE, 50);
            settings.put(AvailableSettings.BATCH_FETCH_STYLE, "PADDED");
        };
    }
}
