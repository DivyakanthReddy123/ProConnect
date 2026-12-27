package com.linkedin.linkedinclone.security;

import com.linkedin.linkedinclone.enumerations.RoleType;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpMethod;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.annotation.web.configuration.EnableWebSecurity;
import org.springframework.security.config.http.SessionCreationPolicy;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.security.web.SecurityFilterChain;
import org.springframework.security.web.authentication.UsernamePasswordAuthenticationFilter;
import org.springframework.web.cors.CorsConfiguration;
import org.springframework.web.cors.CorsConfigurationSource;
import org.springframework.web.cors.UrlBasedCorsConfigurationSource;

import java.net.URI;
import java.util.Arrays;
import java.util.Collections;

/** Who may ask for what. */
@Configuration
@EnableWebSecurity
public class WebSecurity {

    @Bean
    public SecurityFilterChain rules(HttpSecurity http, TokenService tokens, Refusals refusals) throws Exception {
        return http
                .cors().and()
                // Another site has nothing to borrow, because nothing is kept in cookies
                .csrf().disable()
                .logout().disable()
                .sessionManagement().sessionCreationPolicy(SessionCreationPolicy.STATELESS).and()
                .addFilterBefore(new TokenFilter(tokens), UsernamePasswordAuthenticationFilter.class)
                .exceptionHandling().authenticationEntryPoint(refusals).accessDeniedHandler(refusals).and()
                .authorizeRequests()
                .antMatchers(HttpMethod.POST, "/login", "/signup").permitAll()
                // "/error" is where the server itself goes to say what went wrong
                .antMatchers("/error", "/swagger-ui/**", "/swagger-ui.html", "/v3/api-docs/**").permitAll()
                .antMatchers("/in/{id}/**").access("isAuthenticated() and principal.toString() == #id")
                .antMatchers("/admin/**").hasAuthority(RoleType.ADMIN.name())
                .anyRequest().authenticated().and()
                .build();
    }

    @Bean
    public PasswordEncoder passwordEncoder() {
        return new BCryptPasswordEncoder();
    }

    /** Only the site itself may use this server from a browser, and whatever runs on the same computer while you work on it. */
    @Bean
    public CorsConfigurationSource corsConfigurationSource(@Value("${app.site-url:http://localhost:4200}") URI site) {
        CorsConfiguration rules = new CorsConfiguration();
        rules.setAllowedOriginPatterns(Arrays.asList(site.getScheme() + "://" + site.getRawAuthority(),
                "http://localhost:[*]", "https://localhost:[*]", "http://127.0.0.1:[*]"));
        rules.setAllowedMethods(Arrays.asList("GET", "POST", "PUT", "DELETE"));
        rules.setAllowedHeaders(Collections.singletonList(CorsConfiguration.ALL));
        rules.addExposedHeader(HttpHeaders.AUTHORIZATION);
        UrlBasedCorsConfigurationSource everywhere = new UrlBasedCorsConfigurationSource();
        everywhere.registerCorsConfiguration("/**", rules);
        return everywhere;
    }
}
