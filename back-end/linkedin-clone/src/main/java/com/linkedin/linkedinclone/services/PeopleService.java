package com.linkedin.linkedinclone.services;

import com.linkedin.linkedinclone.dto.JobSummary;
import com.linkedin.linkedinclone.dto.LinkView;
import com.linkedin.linkedinclone.dto.MeView;
import com.linkedin.linkedinclone.dto.PersonView;
import com.linkedin.linkedinclone.dto.ProfileView;
import com.linkedin.linkedinclone.dto.SuggestionView;
import com.linkedin.linkedinclone.enumerations.SkillType;
import com.linkedin.linkedinclone.exceptions.ApiException;
import com.linkedin.linkedinclone.model.Job;
import com.linkedin.linkedinclone.model.SkillsAndExperience;
import com.linkedin.linkedinclone.model.User;
import com.linkedin.linkedinclone.repositories.ConnectionRepository;
import com.linkedin.linkedinclone.repositories.JobsRepository;
import com.linkedin.linkedinclone.repositories.SkillsAndExperienceRepository;
import com.linkedin.linkedinclone.repositories.UserRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.PageRequest;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.Collections;
import java.util.Comparator;
import java.util.HashMap;
import java.util.HashSet;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.stream.Collectors;

/** What members see about themselves and about each other. */
@Service
@RequiredArgsConstructor
public class PeopleService {

    private static final int MOST_FOUND = 50;
    private static final int MOST_SUGGESTED = 8;

    private final Audience audience;
    private final ConnectionRepository connectionRepository;
    private final JobsRepository jobsRepository;
    private final SkillsAndExperienceRepository entryRepository;
    private final UserRepository userRepository;

    @Transactional(readOnly = true)
    public MeView me(Long userId) {
        List<LinkView> links = connectionRepository.findAllOf(userId).stream().map(LinkView::of).collect(Collectors.toList());
        List<JobSummary> jobs = jobsRepository.findPostedBy(userId).stream().map(JobSummary::of).collect(Collectors.toList());
        return new MeView(find(userId), entryRepository.findByOwner(userId), audience.connectionsOf(userId).size(), links, jobs,
                first(jobsRepository.findAppliedBy(userId, PageRequest.of(0, 1))), first(jobsRepository.findOpen(PageRequest.of(0, 1))));
    }

    private static JobSummary first(List<Job> jobs) {
        return jobs.isEmpty() ? null : JobSummary.of(jobs.get(0));
    }

    @Transactional(readOnly = true)
    public ProfileView profile(Long readerId, Long userId) {
        Set<Long> known = audience.connectionsOf(readerId);
        Set<Long> theirs = audience.connectionsOf(userId);
        List<SkillsAndExperience> entries = entryRepository.findByOwner(userId).stream()
                .filter((entry) -> readerId.equals(userId) || maySee(entry, known.contains(userId)))
                .collect(Collectors.toList());
        int connections = theirs.size();
        theirs.retainAll(known);
        return new ProfileView(find(userId), entries, connections, theirs.size());
    }

    /** Private skills are shared with connections; private jobs and schools with nobody. */
    private static boolean maySee(SkillsAndExperience entry, boolean connected) {
        return Integer.valueOf(1).equals(entry.getIsPublic()) || (connected && entry.getType() == SkillType.SKILL);
    }

    @Transactional(readOnly = true)
    public List<PersonView> network(Long userId) {
        return userRepository.findAllById(audience.connectionsOf(userId)).stream().map(PersonView::of)
                .sorted(Comparator.comparing(PeopleSearch::nameOf)).collect(Collectors.toList());
    }

    @Transactional(readOnly = true)
    public List<PersonView> search(Long userId, String query) {
        return PeopleSearch.find(userRepository.findMembersExcept(userId), query).stream().limit(MOST_FOUND).collect(Collectors.toList());
    }

    /** People this member's connections know, the best known first. */
    @Transactional(readOnly = true)
    public List<SuggestionView> suggestions(Long userId) {
        Set<Long> connections = audience.connectionsOf(userId);
        if (connections.isEmpty()) {
            return Collections.emptyList();
        }
        Set<Long> known = new HashSet<>(connections);
        known.add(userId);
        connectionRepository.findAllOf(userId).forEach((link) -> {
            known.add(link.getUserFollowing().getId());
            known.add(link.getUserFollowed().getId());
        });
        Map<Long, Set<Long>> knownBy = new HashMap<>();
        for (Object[] pair : connectionRepository.findPairsAround(connections)) {
            note(knownBy, connections, known, (Long) pair[0], (Long) pair[1]);
            note(knownBy, connections, known, (Long) pair[1], (Long) pair[0]);
        }
        return userRepository.findAllById(knownBy.keySet()).stream()
                .map((user) -> new SuggestionView(PersonView.of(user), knownBy.get(user.getId()).size()))
                .sorted(Comparator.comparing(SuggestionView::getShared).reversed().thenComparing((suggestion) -> PeopleSearch.nameOf(suggestion.getUser())))
                .limit(MOST_SUGGESTED)
                .collect(Collectors.toList());
    }

    private static void note(Map<Long, Set<Long>> knownBy, Set<Long> connections, Set<Long> known, Long connection, Long person) {
        if (connections.contains(connection) && !known.contains(person)) {
            knownBy.computeIfAbsent(person, (id) -> new HashSet<>()).add(connection);
        }
    }

    private User find(Long userId) {
        return userRepository.findById(userId).orElseThrow(() -> ApiException.notFound("This person"));
    }
}
