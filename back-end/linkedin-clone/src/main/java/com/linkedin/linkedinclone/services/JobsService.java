package com.linkedin.linkedinclone.services;

import com.linkedin.linkedinclone.delivery.Letter;
import com.linkedin.linkedinclone.dto.ApplicantView;
import com.linkedin.linkedinclone.dto.DashboardView;
import com.linkedin.linkedinclone.dto.EntryView;
import com.linkedin.linkedinclone.dto.JobDetails;
import com.linkedin.linkedinclone.dto.JobView;
import com.linkedin.linkedinclone.dto.PersonView;
import com.linkedin.linkedinclone.enumerations.NotificationType;
import com.linkedin.linkedinclone.enumerations.RoleType;
import com.linkedin.linkedinclone.exceptions.ApiException;
import com.linkedin.linkedinclone.model.Job;
import com.linkedin.linkedinclone.model.JobApplication;
import com.linkedin.linkedinclone.model.SavedJob;
import com.linkedin.linkedinclone.model.User;
import com.linkedin.linkedinclone.recommendation.Relevance;
import com.linkedin.linkedinclone.repositories.JobApplicationRepository;
import com.linkedin.linkedinclone.repositories.JobsRepository;
import com.linkedin.linkedinclone.repositories.NotificationRepository;
import com.linkedin.linkedinclone.repositories.SavedJobRepository;
import com.linkedin.linkedinclone.repositories.SkillsAndExperienceRepository;
import com.linkedin.linkedinclone.repositories.UserRepository;
import com.linkedin.linkedinclone.security.Limit;
import lombok.RequiredArgsConstructor;
import org.springframework.context.ApplicationEventPublisher;
import org.springframework.data.domain.PageRequest;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.sql.Timestamp;
import java.time.Duration;
import java.util.Collections;
import java.util.Comparator;
import java.util.HashMap;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Objects;
import java.util.Set;
import java.util.function.Consumer;
import java.util.stream.Collectors;
import java.util.stream.Stream;

/** Jobs: who posts them, who finds them and who applies. */
@Service
@RequiredArgsConstructor
public class JobsService {

    private static final int MOST_SENT = 500;
    /** How many of the latest jobs are put in order for someone. */
    private static final int MOST_COMPARED = 200;
    private static final int ON_DASHBOARD = 5;
    private static final int SKILLS_OF_APPLICANT = 4;
    /** How many times closer a job is to someone who applied for it. */
    private static final int APPLIED = 3;

    private final ApplicationEventPublisher events;
    private final JobApplicationRepository applicationRepository;
    private final JobsRepository jobsRepository;
    private final NotificationRepository notificationRepository;
    private final Relevance relevance;
    private final SavedJobRepository savedRepository;
    private final SkillsAndExperienceRepository entryRepository;
    private final UserRepository userRepository;
    /** A letter about a new job goes to every professional. Whoever posts more than this in a day reaches them on the site only. */
    private final Limit announcements = new Limit(10, Duration.ofDays(1));

    /** The jobs someone can apply for, and those they posted, applied for or saved before, open or not. The latest first. */
    @Transactional(readOnly = true)
    public List<JobView> latest(Long userId) {
        return show(userId, jobsRepository.findInReach(userId, PageRequest.of(0, MOST_SENT)));
    }

    /** The latest open jobs, the best match first. Those someone already applied for come after the others. */
    @Transactional(readOnly = true)
    public List<JobView> relevant(Long userId) {
        Map<Long, Job> jobs = new LinkedHashMap<>();
        jobsRepository.findOpen(PageRequest.of(0, MOST_COMPARED)).forEach((job) -> jobs.put(job.getId(), job));
        Map<Long, String> texts = new LinkedHashMap<>();
        jobs.forEach((id, job) -> texts.put(id, Stream.of(job.getTitle(), job.getSkillsRequired()).filter(Objects::nonNull).collect(Collectors.joining(" "))));
        Map<Long, Map<Long, Integer>> ties = new HashMap<>();
        if (!jobs.isEmpty()) {
            applicationRepository.findPairs(jobs.keySet())
                    .forEach((pair) -> ties.computeIfAbsent((Long) pair[1], (person) -> new HashMap<>()).put((Long) pair[0], APPLIED));
        }
        Set<Long> applied = ties.getOrDefault(userId, Collections.emptyMap()).keySet();
        return show(userId, relevance.rank(userId, texts, ties).stream()
                .sorted(Comparator.comparing(applied::contains)).map(jobs::get).collect(Collectors.toList()));
    }

    /** One job, for someone who has a link to it. */
    @Transactional(readOnly = true)
    public JobView one(Long userId, Long jobId) {
        return show(userId, find(jobId));
    }

    @Transactional(readOnly = true)
    public List<JobView> postedBy(Long userId) {
        return show(userId, jobsRepository.findPostedBy(userId));
    }

    @Transactional(readOnly = true)
    public DashboardView dashboard(Long userId) {
        List<Job> jobs = jobsRepository.findPostedBy(userId);
        List<JobView> shown = show(userId, jobs);
        return new DashboardView(jobs.size(), jobs.stream().filter(Job::isOpen).count(), shown.stream().mapToLong(JobView::getApplicants).sum(),
                shown.subList(0, Math.min(ON_DASHBOARD, shown.size())));
    }

    /** Posts a job. Every professional finds it in their notifications, and usually in their mailbox. */
    @Transactional
    public JobView post(Long userId, JobDetails details) {
        User recruiter = findUser(userId);
        if (!recruiter.is(RoleType.RECRUITER) && !recruiter.is(RoleType.ADMIN)) {
            throw ApiException.notAllowed("Only recruiters can post jobs.");
        }
        Job job = new Job();
        job.setUserMadeBy(recruiter);
        job.setTimestamp(now());
        fill(job, details);
        if (isBlank(job.getCompanyName())) {
            job.setCompanyName(recruiter.getCurrentCompany());
        }
        if (isBlank(job.getLocation())) {
            job.setLocation(recruiter.getCity());
        }
        jobsRepository.save(job);
        notificationRepository.announceJob(NotificationType.JOB_POST, RoleType.PROFESSIONAL, userId, job.getId());
        if (announcements.allows(userId)) {
            userRepository.findRecipients(RoleType.PROFESSIONAL, userId).forEach((person) -> events.publishEvent(Letter.aboutJob(job, person)));
        }
        return show(userId, job);
    }

    @Transactional
    public JobView change(Long userId, Long jobId, JobDetails changes) {
        Job job = find(jobId);
        if (!isInCharge(userId, job)) {
            throw ApiException.notAllowed("You can update only your own job posts.");
        }
        fill(job, changes);
        return show(userId, job);
    }

    /** Takes a job away with everything about it: who applied, who saved it and the notifications. */
    @Transactional
    public void remove(Long userId, Long jobId) {
        Job job = find(jobId);
        if (!isInCharge(userId, job)) {
            throw ApiException.notAllowed("You can delete only your own job posts.");
        }
        notificationRepository.deleteAboutJob(jobId);
        applicationRepository.deleteByJob(jobId);
        savedRepository.deleteByJob(jobId);
        jobsRepository.delete(job);
    }

    @Transactional
    public JobView apply(Long userId, Long jobId) {
        if (findUser(userId).is(RoleType.RECRUITER)) {
            throw ApiException.notAllowed("Recruiters cannot apply to jobs.");
        }
        Job job = find(jobId);
        if (applicationRepository.existsById(new JobApplication.Key(jobId, userId))) {
            throw ApiException.badRequest("Application has already been made!");
        }
        if (isBy(userId, job)) {
            throw ApiException.badRequest("This is your own job");
        }
        if (!job.isOpen()) {
            throw ApiException.badRequest("This job is closed");
        }
        applicationRepository.save(new JobApplication(jobId, userId, now()));
        return show(userId, job);
    }

    /** Puts a job aside for later. Doing it twice changes nothing. */
    @Transactional
    public void save(Long userId, Long jobId) {
        savedRepository.save(new SavedJob(userId, find(jobId).getId()));
    }

    @Transactional
    public void forget(Long userId, Long jobId) {
        savedRepository.deleteOne(userId, jobId);
    }

    @Transactional(readOnly = true)
    public List<ApplicantView> applicants(Long userId, Long jobId) {
        if (!isInCharge(userId, find(jobId))) {
            throw ApiException.notAllowed("You can see only who applied for your own jobs.");
        }
        List<PersonView> people = applicationRepository.findApplicants(jobId);
        if (people.isEmpty()) {
            return Collections.emptyList();
        }
        Map<Long, List<EntryView>> skills = entryRepository.findPublicSkills(people.stream().map(PersonView::getId).collect(Collectors.toList())).stream()
                .collect(Collectors.groupingBy((skill) -> skill.getUserSk().getId(), Collectors.mapping(EntryView::of, Collectors.toList())));
        return people.stream().map((person) -> new ApplicantView(person, skills.getOrDefault(person.getId(), Collections.emptyList())
                .stream().limit(SKILLS_OF_APPLICANT).collect(Collectors.toList()))).collect(Collectors.toList());
    }

    private Job find(Long jobId) {
        return jobsRepository.findById(jobId).orElseThrow(() -> ApiException.notFound("This job"));
    }

    private User findUser(Long userId) {
        return userRepository.findById(userId).orElseThrow(() -> ApiException.notFound("This person"));
    }

    private boolean isInCharge(Long userId, Job job) {
        return isBy(userId, job) || findUser(userId).is(RoleType.ADMIN);
    }

    private static boolean isBy(Long userId, Job job) {
        return job.getUserMadeBy() != null && job.getUserMadeBy().getId().equals(userId);
    }

    private static void fill(Job job, JobDetails details) {
        set(details.getTitle(), job::setTitle);
        set(details.getDescription(), job::setDescription);
        set(details.getCompanyName(), job::setCompanyName);
        set(details.getLocation(), job::setLocation);
        set(details.getJobType(), job::setJobType);
        set(details.getExperienceRequired(), job::setExperienceRequired);
        set(details.getSalary(), job::setSalary);
        set(details.getSkillsRequired(), job::setSkillsRequired);
        set(details.getWorkMode(), job::setWorkMode);
        set(details.getApplicationDeadline(), job::setApplicationDeadline);
        set(details.getStatus(), job::setStatus);
        if (details.getNumberOfOpenings() != null) {
            job.setNumberOfOpenings(details.getNumberOfOpenings());
        }
    }

    private static void set(String text, Consumer<String> field) {
        if (text != null) {
            field.accept(text.trim());
        }
    }

    private JobView show(Long userId, Job job) {
        return show(userId, Collections.singletonList(job)).get(0);
    }

    private List<JobView> show(Long userId, List<Job> jobs) {
        if (jobs.isEmpty()) {
            return Collections.emptyList();
        }
        List<Long> ids = jobs.stream().map(Job::getId).collect(Collectors.toList());
        Map<Long, Long> applicants = applicationRepository.countByJobs(ids).stream().collect(Collectors.toMap((count) -> (Long) count[0], (count) -> (Long) count[1]));
        Set<Long> applied = applicationRepository.findApplied(userId, ids);
        Set<Long> saved = savedRepository.findSaved(userId, ids);
        return jobs.stream().map((job) -> new JobView(job, applicants.getOrDefault(job.getId(), 0L), applied.contains(job.getId()), saved.contains(job.getId())))
                .collect(Collectors.toList());
    }

    private static boolean isBlank(String text) {
        return text == null || text.trim().isEmpty();
    }

    private static Timestamp now() {
        return new Timestamp(System.currentTimeMillis());
    }
}
