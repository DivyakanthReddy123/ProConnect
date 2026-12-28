package com.linkedin.linkedinclone.config;

import org.springframework.boot.jackson.autoconfigure.JsonMapperBuilderCustomizer;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import tools.jackson.databind.MapperFeature;
import tools.jackson.databind.cfg.DateTimeFeature;

@Configuration
public class JsonConfig {

    /**
     * Fields come in the order of their class and times end in +00:00. Jackson would sort the fields by name or by constructor
     * and write Z, and administrators read some of these answers as files.
     */
    @Bean
    public JsonMapperBuilderCustomizer ownOrderAndOffsets() {
        return (mapper) -> mapper
                .disable(MapperFeature.SORT_PROPERTIES_ALPHABETICALLY, MapperFeature.SORT_CREATOR_PROPERTIES_FIRST)
                .enable(DateTimeFeature.WRITE_UTC_AS_OFFSET);
    }
}
