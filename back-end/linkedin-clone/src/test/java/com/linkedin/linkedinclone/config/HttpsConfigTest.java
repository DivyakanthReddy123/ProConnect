package com.linkedin.linkedinclone.config;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.io.TempDir;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.test.context.DynamicPropertyRegistry;
import org.springframework.test.context.DynamicPropertySource;
import org.springframework.test.util.TestSocketUtils;

import javax.net.ssl.HttpsURLConnection;
import javax.net.ssl.SSLContext;
import javax.net.ssl.TrustManagerFactory;
import java.io.InputStream;
import java.net.HttpURLConnection;
import java.net.URL;
import java.nio.file.Files;
import java.nio.file.Path;
import java.security.KeyStore;
import java.util.UUID;
import java.util.stream.IntStream;

import static org.junit.jupiter.api.Assertions.assertEquals;

/** Runs the server the way the README sets it up, with a key made by the same command. */
@SpringBootTest(webEnvironment = SpringBootTest.WebEnvironment.DEFINED_PORT)
class HttpsConfigTest {

    private static final int SAFE = freePort();
    private static final int PLAIN = freePort();
    private static final String PASSWORD = UUID.randomUUID().toString();

    @TempDir
    static Path folder;

    @DynamicPropertySource
    static void withAKey(DynamicPropertyRegistry settings) throws Exception {
        Process keytool = new ProcessBuilder(System.getProperty("java.home") + "/bin/keytool", "-genkeypair", "-alias", "proconnect",
                "-keyalg", "RSA", "-validity", "2", "-storetype", "PKCS12", "-dname", "CN=localhost", "-ext", "SAN=dns:localhost,ip:127.0.0.1",
                "-storepass", PASSWORD, "-keystore", key().toString()).inheritIO().start();
        assertEquals(0, keytool.waitFor());

        settings.add("server.port", () -> SAFE);
        settings.add("app.http-port", () -> PLAIN);
        settings.add("server.ssl.key-store", () -> key().toUri());
        settings.add("server.ssl.key-store-type", () -> "PKCS12");
        settings.add("server.ssl.key-alias", () -> "proconnect");
        settings.add("server.ssl.key-store-password", () -> PASSWORD);
    }

    /** Connections to other computers get their ports from 32768 on, so one of those could be taken before the server starts. */
    private static int freePort() {
        return IntStream.generate(TestSocketUtils::findAvailableTcpPort).filter((port) -> port < 32768).findFirst().getAsInt();
    }

    private static Path key() {
        return folder.resolve("proconnect.p12");
    }

    @Test
    void answersOverHttps() throws Exception {
        HttpsURLConnection request = (HttpsURLConnection) new URL("https://localhost:" + SAFE + "/in/1").openConnection();
        request.setSSLSocketFactory(trustingOurKey().getSocketFactory());

        assertEquals(401, request.getResponseCode());
    }

    @Test
    void sendsPlainRequestsToTheSafeAddress() throws Exception {
        HttpURLConnection request = (HttpURLConnection) new URL("http://localhost:" + PLAIN + "/in/1").openConnection();
        request.setInstanceFollowRedirects(false);

        assertEquals(302, request.getResponseCode());
        assertEquals("https://localhost:" + SAFE + "/in/1", request.getHeaderField("Location"));
    }

    private static SSLContext trustingOurKey() throws Exception {
        KeyStore ours = KeyStore.getInstance("PKCS12");
        try (InputStream file = Files.newInputStream(key())) {
            ours.load(file, PASSWORD.toCharArray());
        }
        TrustManagerFactory trust = TrustManagerFactory.getInstance(TrustManagerFactory.getDefaultAlgorithm());
        trust.init(ours);
        SSLContext context = SSLContext.getInstance("TLS");
        context.init(null, trust.getTrustManagers(), null);
        return context;
    }
}
