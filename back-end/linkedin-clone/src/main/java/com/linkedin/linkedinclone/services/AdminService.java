package com.linkedin.linkedinclone.services;

import com.linkedin.linkedinclone.dto.AccountView;
import com.linkedin.linkedinclone.dto.RecordView;
import com.linkedin.linkedinclone.model.User;
import com.linkedin.linkedinclone.repositories.CommentRepository;
import com.linkedin.linkedinclone.repositories.ConnectionRepository;
import com.linkedin.linkedinclone.repositories.InterestReactionRepository;
import com.linkedin.linkedinclone.repositories.JobsRepository;
import com.linkedin.linkedinclone.repositories.PostRepository;
import com.linkedin.linkedinclone.repositories.SkillsAndExperienceRepository;
import com.linkedin.linkedinclone.repositories.UserRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.Optional;
import java.util.stream.Collectors;

/** What administrators see about the members. */
@Service
@RequiredArgsConstructor
public class AdminService {

    private final CommentRepository commentRepository;
    private final ConnectionRepository connectionRepository;
    private final InterestReactionRepository likeRepository;
    private final JobsRepository jobsRepository;
    private final PostRepository postRepository;
    private final SkillsAndExperienceRepository entryRepository;
    private final UserRepository userRepository;

    /** Everyone, by name. */
    @Transactional(readOnly = true)
    public List<AccountView> everyone() {
        return userRepository.findAll(Sort.by("name", "surname", "id")).stream().map(AccountView::new).collect(Collectors.toList());
    }

    /** The records of these people, in the order they were picked. */
    @Transactional(readOnly = true)
    public List<RecordView> records(List<Long> ids) {
        return ids.stream().distinct().map(userRepository::findById).filter(Optional::isPresent).map((user) -> record(user.get())).collect(Collectors.toList());
    }

    private RecordView record(User user) {
        Long id = user.getId();
        return new RecordView(user, entryRepository.findByOwner(id), userRepository.findAllById(connectionRepository.findConnectedIds(id)),
                postRepository.findByWriter(id), commentRepository.findByWriter(id), likeRepository.findByPerson(id),
                jobsRepository.findPostedBy(id), jobsRepository.findAppliedBy(id, Pageable.unpaged()));
    }
}
