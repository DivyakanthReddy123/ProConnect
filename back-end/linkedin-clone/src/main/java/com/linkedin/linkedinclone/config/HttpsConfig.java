package com.linkedin.linkedinclone.config;

import org.apache.catalina.connector.Connector;
import org.apache.tomcat.util.descriptor.web.SecurityCollection;
import org.apache.tomcat.util.descriptor.web.SecurityConstraint;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.boot.web.embedded.tomcat.TomcatServletWebServerFactory;
import org.springframework.boot.web.server.WebServerFactoryCustomizer;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

/** With a key for HTTPS in the settings, whoever comes in over plain HTTP is sent on to the safe address. */
@Configuration
@ConditionalOnProperty("server.ssl.key-store")
public class HttpsConfig {

    @Bean
    public WebServerFactoryCustomizer<TomcatServletWebServerFactory> httpsOnly(@Value("${server.port:8080}") int safePort,
                                                                               @Value("${app.http-port:8080}") int plainPort) {
        return (server) -> {
            SecurityCollection everything = new SecurityCollection();
            everything.addPattern("/*");
            SecurityConstraint safe = new SecurityConstraint();
            safe.setUserConstraint("CONFIDENTIAL");
            safe.addCollection(everything);
            server.addContextCustomizers((context) -> context.addConstraint(safe));

            if (safePort != plainPort) {
                Connector plain = new Connector(TomcatServletWebServerFactory.DEFAULT_PROTOCOL);
                plain.setPort(plainPort);
                plain.setRedirectPort(safePort);
                server.addAdditionalTomcatConnectors(plain);
            }
        };
    }
}
