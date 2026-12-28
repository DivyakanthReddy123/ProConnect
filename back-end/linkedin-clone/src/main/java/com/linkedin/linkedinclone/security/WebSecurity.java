package com.linkedin.linkedinclone.security;

import com.linkedin.linkedinclone.config.Site;
import com.linkedin.linkedinclone.enumerations.RoleType;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpMethod;
import org.springframework.security.config.Customizer;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.annotation.web.configuration.EnableWebSecurity;
import org.springframework.security.config.annotation.web.configurers.AbstractHttpConfigurer;
import org.springframework.security.config.http.SessionCreationPolicy;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.security.web.SecurityFilterChain;
import org.springframework.security.web.access.expression.WebExpressionAuthorizationManager;
import org.springframework.security.web.authentication.UsernamePasswordAuthenticationFilter;
import org.springframework.web.cors.CorsConfiguration;
import org.springframework.web.cors.CorsConfigurationSource;
import org.springframework.web.cors.UrlBasedCorsConfigurationSource;

import java.util.Arrays;
import java.util.Collections;

/** Who may ask for what. */
@Configuration
@EnableWebSecurity
public class WebSecurity {

    @Bean
    public SecurityFilterChain rules(HttpSecurity http, TokenService tokens, Refusals refusals) throws Exception {
        return http
                .cors(Customizer.withDefaults())
                // Another site has nothing to borrow, because nothing is kept in cookies
                .csrf(AbstractHttpConfigurer::disable)
                .logout(AbstractHttpConfigurer::disable)
                .sessionManagement((sessions) -> sessions.sessionCreationPolicy(SessionCreationPolicy.STATELESS))
                .addFilterBefore(new TokenFilter(tokens), UsernamePasswordAuthenticationFilter.class)
                .exceptionHandling((problems) -> problems.authenticationEntryPoint(refusals).accessDeniedHandler(refusals))
                .authorizeHttpRequests((requests) -> requests
                        .requestMatchers(HttpMethod.POST, "/login", "/signup", "/forgot-password", "/reset-password").permitAll()
                        // "/error" is where the server itself goes to say what went wrong
                        .requestMatchers("/error", "/swagger-ui/**", "/swagger-ui.html", "/v3/api-docs/**").permitAll()
                        .requestMatchers("/in/{id}/**").access(new WebExpressionAuthorizationManager("isAuthenticated() and principal.toString() == #id"))
                        .requestMatchers("/admin/**").hasAuthority(RoleType.ADMIN.name())
                        .anyRequest().authenticated())
                .build();
    }

    @Bean
    public PasswordEncoder passwordEncoder() {
        return new BCryptPasswordEncoder();
    }

    /** Only the site itself may use this server from a browser, and whatever runs on the same computer while you work on it. */
    @Bean
    public CorsConfigurationSource corsConfigurationSource(Site site) {
        CorsConfiguration rules = new CorsConfiguration();
        rules.setAllowedOriginPatterns(Arrays.asList(site.getOrigin(), "http://localhost:[*]", "https://localhost:[*]", "http://127.0.0.1:[*]"));
        rules.setAllowedMethods(Arrays.asList("GET", "POST", "PUT", "DELETE"));
        rules.setAllowedHeaders(Collections.singletonList(CorsConfiguration.ALL));
        rules.addExposedHeader(HttpHeaders.AUTHORIZATION);
        UrlBasedCorsConfigurationSource everywhere = new UrlBasedCorsConfigurationSource();
        everywhere.registerCorsConfiguration("/**", rules);
        return everywhere;
    }
}
