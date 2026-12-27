# SMS and Email Notification Setup

ProConnect can send emails and text messages about three things:

| What happened | Email | SMS |
| ---- | ---- | ---- |
| Someone sent you a connection request | Yes | Yes |
| A recruiter posted a new job | Yes, to every professional | Yes |
| You forgot your password | Yes, with a link that works for 30 minutes | No |

Connection requests and new jobs show up under Notifications in the app as well. External delivery is best-effort and happens in the background: if an email or a text message fails, the app action still succeeds, and the log says what went wrong.

The code is in the `delivery` package of the back end. `DeliveryService` hands each `Letter` to `EmailSender`, which uses Spring Mail, and to `TextMessageSender`, which uses the Twilio REST API.

## Enable email

In `back-end/linkedin-clone/src/main/resources/application.properties`, set:

```properties
app.notifications.email.enabled=true
app.notifications.email.from=your_email@gmail.com
spring.mail.username=your_email@gmail.com
spring.mail.password=your_gmail_app_password
```

For Gmail, use an App Password, not your normal Gmail password.

## Enable SMS

In `application.properties`, set:

```properties
app.notifications.sms.enabled=true
twilio.account-sid=YOUR_TWILIO_ACCOUNT_SID
twilio.auth-token=YOUR_TWILIO_AUTH_TOKEN
twilio.from-number=+1234567890
```

User phone numbers must include country code, for example:

```text
+14155552671
```

## Safe defaults

Both are disabled by default:

```properties
app.notifications.email.enabled=false
app.notifications.sms.enabled=false
```

So the app runs normally without provider credentials. Only the link for a forgotten password needs email, and the page says so while email is off.

## Try it without a mail server

While email is off, this line in `application.properties` writes every email to the log of the back end instead, with the link for a new password in it. Use it on your own computer only.

```properties
logging.level.com.linkedin.linkedinclone.delivery=debug
```
