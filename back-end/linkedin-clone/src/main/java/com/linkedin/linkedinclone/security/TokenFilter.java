package com.linkedin.linkedinclone.security;

import com.linkedin.linkedinclone.model.User;
import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpHeaders;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.web.filter.OncePerRequestFilter;

import java.io.IOException;
import java.util.stream.Collectors;

/** Finds out who is asking from the token that comes with a request. Without a good one the request goes on as a visitor's. */
@RequiredArgsConstructor
public class TokenFilter extends OncePerRequestFilter {

    /** Comes before the token in the header, both ways. */
    public static final String PREFIX = "Bearer ";

    private final TokenService tokens;

    @Override
    protected void doFilterInternal(HttpServletRequest request, HttpServletResponse response, FilterChain chain) throws ServletException, IOException {
        String header = request.getHeader(HttpHeaders.AUTHORIZATION);
        if (header != null && header.startsWith(PREFIX)) {
            tokens.signedIn(header.substring(PREFIX.length())).map(TokenFilter::as).ifPresent(SecurityContextHolder.getContext()::setAuthentication);
        }
        chain.doFilter(request, response);
    }

    /** From here on someone goes by their id, which stays the same when their email changes. */
    private static Authentication as(User user) {
        return new UsernamePasswordAuthenticationToken(user.getId(), null,
                user.getRoles().stream().map((role) -> new SimpleGrantedAuthority(role.getName().name())).collect(Collectors.toList()));
    }
}
