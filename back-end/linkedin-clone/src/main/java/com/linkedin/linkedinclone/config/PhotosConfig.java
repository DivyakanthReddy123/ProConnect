package com.linkedin.linkedinclone.config;

import org.springframework.boot.tomcat.servlet.TomcatServletWebServerFactory;
import org.springframework.boot.web.server.WebServerFactoryCustomizer;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

@Configuration
public class PhotosConfig {

    /** Tomcat alone turns down a post with 50 photos, however small they are. Here only the size of a request counts, 10 MB. */
    @Bean
    public WebServerFactoryCustomizer<TomcatServletWebServerFactory> manyPhotos() {
        return (server) -> server.addConnectorCustomizers((connector) -> connector.setMaxPartCount(1000));
    }
}
