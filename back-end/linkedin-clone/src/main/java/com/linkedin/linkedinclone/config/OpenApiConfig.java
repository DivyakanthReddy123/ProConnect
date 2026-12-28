package com.linkedin.linkedinclone.config;

import com.fasterxml.jackson.annotation.JsonAutoDetect.Visibility;
import io.swagger.v3.core.jackson.ModelResolver;
import io.swagger.v3.oas.models.Components;
import io.swagger.v3.oas.models.OpenAPI;
import io.swagger.v3.oas.models.info.Info;
import io.swagger.v3.oas.models.security.SecurityRequirement;
import io.swagger.v3.oas.models.security.SecurityScheme;
import org.springdoc.core.providers.ObjectMapperProvider;
import org.springframework.boot.http.converter.autoconfigure.ServerHttpMessageConvertersCustomizer;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.http.converter.yaml.JacksonYamlHttpMessageConverter;

@Configuration
public class OpenApiConfig {

    private static final String SECURITY_SCHEME_NAME = "bearerAuth";

    @Bean
    public OpenAPI proConnectOpenAPI() {
        return new OpenAPI()
                .info(new Info()
                        .title("ProConnect API Documentation")
                        .description("API documentation for ProConnect - Professional Networking Platform")
                        .version("1.0"))
                .addSecurityItem(new SecurityRequirement().addList(SECURITY_SCHEME_NAME))
                .components(new Components()
                        .addSecuritySchemes(SECURITY_SCHEME_NAME,
                                new SecurityScheme()
                                        .name(SECURITY_SCHEME_NAME)
                                        .type(SecurityScheme.Type.HTTP)
                                        .scheme("bearer")
                                        .bearerFormat("JWT")));
    }

    /** Describes an answer by what is in it. What it is made from, such as everything about a member, stays out of the documentation. */
    @Bean
    public ModelResolver answers(ObjectMapperProvider mappers) {
        return new ModelResolver(mappers.jsonMapper().rebuild()
                .changeDefaultVisibility((parts) -> parts.withCreatorVisibility(Visibility.NONE)).build()).openapi31(mappers.isOpenapi31());
    }

    /** The library behind the documentation knows YAML, and Spring would accept that from everyone. This API speaks JSON only. */
    @Bean
    public ServerHttpMessageConvertersCustomizer onlyJson() {
        return (converters) -> converters.configureMessageConvertersList((all) -> all.removeIf(JacksonYamlHttpMessageConverter.class::isInstance));
    }
}
