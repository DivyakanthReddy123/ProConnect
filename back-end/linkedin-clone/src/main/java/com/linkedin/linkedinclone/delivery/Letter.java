package com.linkedin.linkedinclone.delivery;

import com.linkedin.linkedinclone.model.Job;
import com.linkedin.linkedinclone.model.User;
import lombok.Value;

import java.time.Duration;
import java.util.Objects;
import java.util.stream.Stream;

/** What someone hears about by email, and in a few words by text message. */
@Value
public class Letter {
    Recipient to;
    String subject;
    String text;
    /** Empty when it is not for a phone. */
    String shortText;

    private static Letter to(Recipient to, String subject, String text, String shortText) {
        return new Letter(to, subject, "Hi " + firstOf(to.getName()) + ",\n\n" + text + "\n\nProConnect", shortText);
    }

    public static Letter aboutRequest(User sender, User receiver) {
        String name = (firstOf(sender.getName()) + " " + firstOf(sender.getSurname())).trim();
        return to(Recipient.of(receiver), name + " sent you a connection request",
                name + " wants to connect with you on ProConnect.\nOpen the app and check your notifications to accept or view the profile.",
                name + " sent you a connection request on ProConnect.");
    }

    public static Letter aboutJob(Job job, Recipient receiver) {
        User recruiter = job.getUserMadeBy();
        String company = firstOf(job.getCompanyName(), recruiter.getCurrentCompany(), "the company");
        return to(receiver, "New job posted: " + job.getTitle(),
                (firstOf(recruiter.getName()) + " " + firstOf(recruiter.getSurname())).trim() + " posted a new job on ProConnect.\n\n"
                        + "Role: " + job.getTitle() + "\nCompany: " + company + "\nLocation: " + firstOf(job.getLocation(), "Location not specified")
                        + "\n\nOpen the Jobs page in the app to view and apply.",
                "New job posted on ProConnect: " + job.getTitle() + " at " + company + ".");
    }

    public static Letter aboutPassword(User receiver, String link, Duration worksFor) {
        return to(Recipient.of(receiver), "Choose a new password",
                "You asked for a new password for ProConnect. Open this link within " + worksFor.toMinutes() + " minutes to choose one:\n\n" + link
                        + "\n\nIf it wasn’t you who asked, you don’t have to do anything. Your password stays as it is.", null);
    }

    /** The first of these that says something. */
    private static String firstOf(String... texts) {
        return Stream.of(texts).filter(Objects::nonNull).map(String::trim).filter((text) -> !text.isEmpty()).findFirst().orElse("");
    }
}
