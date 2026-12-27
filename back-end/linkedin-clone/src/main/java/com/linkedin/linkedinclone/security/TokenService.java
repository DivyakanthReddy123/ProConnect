package com.linkedin.linkedinclone.security;

import com.auth0.jwt.JWT;
import com.auth0.jwt.algorithms.Algorithm;
import com.auth0.jwt.exceptions.JWTVerificationException;
import com.auth0.jwt.interfaces.DecodedJWT;
import com.linkedin.linkedinclone.model.User;
import com.linkedin.linkedinclone.repositories.UserRepository;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.security.SecureRandom;
import java.time.Duration;
import java.time.Instant;
import java.util.Base64;
import java.util.Date;
import java.util.Optional;

/** Makes the tokens that keep someone signed in or let them choose a new password, and tells whose they are. */
@Slf4j
@Service
public class TokenService {

    private static final int SHORTEST_SECRET = 32;
    private static final Duration SIGNED_IN_FOR = Duration.ofDays(10);
    private static final String SITE = "site";
    /** How long the link for a new password works. */
    public static final Duration LINK_WORKS_FOR = Duration.ofMinutes(30);
    private static final String NEW_PASSWORD = "new password";
    /** Goes by the password of that moment, so a new password ends every token made before it. */
    private static final String STAMP = "stamp";

    private final UserRepository userRepository;
    private final Algorithm algorithm;

    public TokenService(UserRepository userRepository, @Value("${app.jwt.secret:}") String secret) {
        this.userRepository = userRepository;
        this.algorithm = Algorithm.HMAC512(bytesOf(secret.trim()));
    }

    private static byte[] bytesOf(String secret) {
        if (secret.isEmpty()) {
            log.warn("app.jwt.secret is not set. This works, but everyone has to sign in again after each restart.");
            byte[] random = new byte[64];
            new SecureRandom().nextBytes(random);
            return random;
        }
        if (secret.length() < SHORTEST_SECRET) {
            throw new IllegalStateException("app.jwt.secret needs at least " + SHORTEST_SECRET + " characters");
        }
        return secret.getBytes(StandardCharsets.UTF_8);
    }

    public String signIn(User user) {
        return make(user, SITE, SIGNED_IN_FOR);
    }

    /** The person who is signed in with this token, with their roles. Nobody when it has run out or is not one of ours. */
    public Optional<User> signedIn(String token) {
        return whose(token, SITE);
    }

    /** For someone who forgot their password. It works once, because the new password ends it. */
    public String forNewPassword(User user) {
        return make(user, NEW_PASSWORD, LINK_WORKS_FOR);
    }

    public Optional<User> choosesPassword(String token) {
        return whose(token, NEW_PASSWORD);
    }

    private String make(User user, String purpose, Duration validFor) {
        return JWT.create()
                .withSubject(String.valueOf(user.getId()))
                .withAudience(purpose)
                .withClaim(STAMP, stampOf(user))
                .withExpiresAt(Date.from(Instant.now().plus(validFor)))
                .sign(algorithm);
    }

    private Optional<User> whose(String token, String purpose) {
        DecodedJWT read;
        try {
            read = JWT.require(algorithm).withAudience(purpose).build().verify(token);
        } catch (JWTVerificationException notGood) {
            return Optional.empty();
        }
        return userRepository.findWithRolesById(Long.valueOf(read.getSubject()))
                .filter((user) -> stampOf(user).equals(read.getClaim(STAMP).asString()));
    }

    private static String stampOf(User user) {
        try {
            byte[] digest = MessageDigest.getInstance("SHA-256").digest(String.valueOf(user.getPassword()).getBytes(StandardCharsets.UTF_8));
            return Base64.getUrlEncoder().withoutPadding().encodeToString(digest).substring(0, 16);
        } catch (NoSuchAlgorithmException impossible) {
            throw new IllegalStateException(impossible);
        }
    }
}
