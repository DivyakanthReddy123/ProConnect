package com.linkedin.linkedinclone.config;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;

import java.net.URI;

/** Where people open the site. */
@Component
public class Site {

    private final URI address;

    public Site(@Value("${app.site-url:http://localhost:4200}") URI address) {
        this.address = address;
    }

    /** The way a browser names it. */
    public String getOrigin() {
        return address.getScheme() + "://" + address.getRawAuthority();
    }

    /** A page of it, for a letter. */
    public String linkTo(String page) {
        return address.toString().replaceAll("/$", "") + page;
    }
}
