package com.linkedin.linkedinclone.security;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.linkedin.linkedinclone.dto.Problem;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.security.core.AuthenticationException;
import org.springframework.security.web.AuthenticationEntryPoint;
import org.springframework.security.web.access.AccessDeniedHandler;
import org.springframework.stereotype.Component;

import java.io.IOException;
import java.nio.charset.StandardCharsets;

/** What someone hears who is not signed in, or who asks for what is not theirs. */
@Component
@RequiredArgsConstructor
public class Refusals implements AuthenticationEntryPoint, AccessDeniedHandler {

    private final ObjectMapper json;

    @Override
    public void commence(HttpServletRequest request, HttpServletResponse response, AuthenticationException problem) throws IOException {
        response.setHeader(HttpHeaders.WWW_AUTHENTICATE, TokenFilter.PREFIX.trim());
        answer(response, HttpStatus.UNAUTHORIZED, "Please sign in first");
    }

    @Override
    public void handle(HttpServletRequest request, HttpServletResponse response, AccessDeniedException problem) throws IOException {
        answer(response, HttpStatus.FORBIDDEN, "You don’t have access to this");
    }

    private void answer(HttpServletResponse response, HttpStatus status, String message) throws IOException {
        response.setStatus(status.value());
        response.setContentType(MediaType.APPLICATION_JSON_VALUE);
        response.setCharacterEncoding(StandardCharsets.UTF_8.name());
        json.writeValue(response.getWriter(), new Problem(status, message));
    }
}
