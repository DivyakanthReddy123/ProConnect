package com.linkedin.linkedinclone.services;

import com.linkedin.linkedinclone.config.Site;
import com.linkedin.linkedinclone.delivery.EmailSender;
import com.linkedin.linkedinclone.delivery.Letter;
import com.linkedin.linkedinclone.dto.ForgottenPassword;
import com.linkedin.linkedinclone.dto.NewEmail;
import com.linkedin.linkedinclone.dto.NewPassword;
import com.linkedin.linkedinclone.dto.ResetPassword;
import com.linkedin.linkedinclone.dto.SignIn;
import com.linkedin.linkedinclone.dto.SignUp;
import com.linkedin.linkedinclone.enumerations.RoleType;
import com.linkedin.linkedinclone.exceptions.ApiException;
import com.linkedin.linkedinclone.model.User;
import com.linkedin.linkedinclone.repositories.RoleRepository;
import com.linkedin.linkedinclone.repositories.UserRepository;
import com.linkedin.linkedinclone.security.Limit;
import com.linkedin.linkedinclone.security.TokenService;
import lombok.RequiredArgsConstructor;
import org.springframework.context.ApplicationEventPublisher;
import org.springframework.lang.Nullable;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;

import java.nio.charset.StandardCharsets;
import java.time.Duration;
import java.util.Optional;

/** Becoming a member, signing in, and changing what someone signs in with. */
@Service
@RequiredArgsConstructor
public class AccountService {

    private static final int SHORTEST_PASSWORD = 8;
    /** What bcrypt reads of a password. It ignores the rest, so a longer one would promise more than it does. */
    private static final int LONGEST_PASSWORD = 72;
    /** Earlier versions came with this administrator, and with a password that everyone could read. */
    private static final String KNOWN_ADMINISTRATOR = "admin@mail.com";

    private final UserRepository userRepository;
    private final RoleRepository roleRepository;
    private final PictureService pictureService;
    private final PasswordEncoder encoder;
    private final TokenService tokens;
    private final ApplicationEventPublisher events;
    private final EmailSender emails;
    private final Site site;
    /** Nobody can fill someone's mailbox by asking again and again. */
    private final Limit links = new Limit(3, Duration.ofHours(1));

    public User signIn(SignIn details) {
        Optional<User> user = userRepository.findByEmail(details.getUsername().trim());
        if (!user.isPresent()) {
            // Takes as long as a wrong password does, so the time tells nobody who has an account
            encoder.encode(details.getPassword());
        }
        return user.filter((found) -> encoder.matches(details.getPassword(), found.getPassword()))
                .orElseThrow(() -> ApiException.notSignedIn("Bad credentials"));
    }

    @Transactional
    public User signUp(SignUp details, @Nullable MultipartFile photo) {
        String email = free(details.getUsername(), null);
        User user = new User(email, hash(details.getPassword(), details.getPasswordConfirm()), details.getName().trim(), details.getSurname().trim());
        user.setPhoneNumber(trim(details.getPhoneNumber()));
        user.setCurrentJob(trim(details.getCurrentJob()));
        user.setCurrentCompany(trim(details.getCurrentCompany()));
        user.setCity(trim(details.getCity()));
        user.setWebsite(trim(details.getWebsite()));
        boolean recruits = RoleType.RECRUITER.name().equalsIgnoreCase(details.getSignupRole());
        user.getRoles().add(roleRepository.findByName(recruits ? RoleType.RECRUITER : RoleType.PROFESSIONAL));
        if (photo != null) {
            user.setProfilePicture(pictureService.from(photo));
        }
        return userRepository.save(user);
    }

    /** Whether nobody looks after the members yet, or only someone whose password everyone can know. */
    @Transactional(readOnly = true)
    public boolean needsAdministrator() {
        return knownAdministrator().isPresent() || !userRepository.existsByRolesName(RoleType.ADMIN);
    }

    /** Someone to look after the members. Nobody can sign up for this. The administrator of an earlier version goes on under this name. */
    @Transactional
    public void addAdministrator(String email, String password) {
        Optional<User> known = knownAdministrator();
        String address = free(email, known.map(User::getId).orElse(null));
        String hash = hash(password, password);
        if (known.isPresent()) {
            known.get().setUsername(address);
            known.get().setPassword(hash);
            return;
        }
        User user = new User(address, hash, "Admin", "ProConnect");
        user.getRoles().add(roleRepository.findByName(RoleType.ADMIN));
        user.getRoles().add(roleRepository.findByName(RoleType.PROFESSIONAL));
        userRepository.save(user);
    }

    private Optional<User> knownAdministrator() {
        return userRepository.findByEmail(KNOWN_ADMINISTRATOR).filter((user) -> user.is(RoleType.ADMIN));
    }

    @Transactional
    public User changePassword(Long userId, NewPassword details) {
        String password = hash(details.getNewPassword(), details.getPasswordConfirm());
        User user = confirm(userId, details.getCurrentPassword());
        user.setPassword(password);
        return user;
    }

    /** Sends a link to choose a new password. Whoever asks is not told whether there is an account with this email. */
    @Transactional(readOnly = true)
    public void forgotPassword(ForgottenPassword details) {
        if (!emails.isReady()) {
            throw ApiException.notReady("ProConnect isn’t set up to send emails yet. Please ask whoever runs this site.");
        }
        userRepository.findByEmail(details.getUsername().trim()).filter((user) -> links.allows(user.getId())).ifPresent((user) -> {
            String link = site.linkTo("/reset-password?token=" + tokens.forNewPassword(user));
            events.publishEvent(Letter.aboutPassword(user, link, TokenService.LINK_WORKS_FOR));
        });
    }

    /** The link in the email stands in for the old password. */
    @Transactional
    public void resetPassword(ResetPassword details) {
        String password = hash(details.getNewPassword(), details.getPasswordConfirm());
        tokens.choosesPassword(details.getToken())
                .orElseThrow(() -> ApiException.badRequest("This link doesn’t work anymore."))
                .setPassword(password);
    }

    @Transactional
    public void changeEmail(Long userId, NewEmail details) {
        User user = confirm(userId, details.getCurrentPassword());
        user.setUsername(free(details.getNewUsername(), userId));
    }

    /** Someone who walks up to an open computer still has to know the password. */
    private User confirm(Long userId, String password) {
        User user = userRepository.findById(userId).orElseThrow(() -> ApiException.notFound("This person"));
        if (!encoder.matches(password, user.getPassword())) {
            throw ApiException.badRequest("Wrong password!");
        }
        return user;
    }

    /** The email without spaces around it, if nobody but this person uses it. */
    private String free(String email, @Nullable Long userId) {
        String address = email.trim();
        if (userRepository.findByEmail(address).filter((user) -> !user.getId().equals(userId)).isPresent()) {
            throw ApiException.badRequest("Email exists already!");
        }
        return address;
    }

    private String hash(String password, String again) {
        if (!password.equals(again)) {
            throw ApiException.badRequest("Passwords do not match!");
        }
        if (password.length() < SHORTEST_PASSWORD) {
            throw ApiException.badRequest("Use " + SHORTEST_PASSWORD + " characters or more for your password");
        }
        if (password.getBytes(StandardCharsets.UTF_8).length > LONGEST_PASSWORD) {
            throw ApiException.badRequest("This password is too long. Please choose a shorter one.");
        }
        return encoder.encode(password);
    }

    private static String trim(String text) {
        return text == null ? null : text.trim();
    }
}
