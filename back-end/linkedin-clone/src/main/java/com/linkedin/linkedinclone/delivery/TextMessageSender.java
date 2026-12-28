package com.linkedin.linkedinclone.delivery;

import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.http.client.ClientHttpRequestFactoryBuilder;
import org.springframework.boot.http.client.HttpClientSettings;
import org.springframework.http.MediaType;
import org.springframework.stereotype.Component;
import org.springframework.util.LinkedMultiValueMap;
import org.springframework.util.MultiValueMap;
import org.springframework.web.client.RestClient;
import org.springframework.web.client.RestClientException;

import java.time.Duration;
import java.util.stream.Stream;

/** Sends text messages through Twilio when they are switched on in the settings and there is an account to send them from. */
@Slf4j
@Component
public class TextMessageSender {

    private static final String ADDRESS = "https://api.twilio.com/2010-04-01/Accounts/{account}/Messages.json";

    private final RestClient twilio;
    private final boolean on;
    private final String account;
    private final String from;

    public TextMessageSender(RestClient.Builder builder,
                             @Value("${app.notifications.sms.enabled:false}") boolean on,
                             @Value("${twilio.account-sid:}") String account,
                             @Value("${twilio.auth-token:}") String token,
                             @Value("${twilio.from-number:}") String from) {
        this.on = on && Stream.of(account, token, from).noneMatch((setting) -> setting.trim().isEmpty());
        this.account = account;
        this.from = from;
        HttpClientSettings patience = HttpClientSettings.defaults().withTimeouts(Duration.ofSeconds(5), Duration.ofSeconds(10));
        RestClient.Builder client = builder.requestFactory(ClientHttpRequestFactoryBuilder.detect().build(patience));
        this.twilio = (this.on ? client.defaultHeaders((headers) -> headers.setBasicAuth(account, token)) : client).build();
    }

    public void send(String to, String text) {
        if (!on || to == null || to.trim().isEmpty()) {
            return;
        }
        MultiValueMap<String, String> message = new LinkedMultiValueMap<>();
        message.add("From", from);
        message.add("To", to);
        message.add("Body", text);
        try {
            twilio.post().uri(ADDRESS, account).contentType(MediaType.APPLICATION_FORM_URLENCODED).body(message).retrieve().toBodilessEntity();
        } catch (RestClientException problem) {
            log.warn("A text message was not sent: {}", problem.getMessage());
        }
    }
}
