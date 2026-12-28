package com.linkedin.linkedinclone.services;

import com.linkedin.linkedinclone.dto.CommentView;
import com.linkedin.linkedinclone.dto.LikesView;
import com.linkedin.linkedinclone.dto.PersonView;
import com.linkedin.linkedinclone.dto.PostView;
import com.linkedin.linkedinclone.dto.Ref;
import com.linkedin.linkedinclone.exceptions.ApiException;
import com.linkedin.linkedinclone.model.Comment;
import com.linkedin.linkedinclone.model.InterestReaction;
import com.linkedin.linkedinclone.model.Notification;
import com.linkedin.linkedinclone.model.Picture;
import com.linkedin.linkedinclone.model.Post;
import com.linkedin.linkedinclone.model.User;
import com.linkedin.linkedinclone.recommendation.Relevance;
import com.linkedin.linkedinclone.repositories.CommentRepository;
import com.linkedin.linkedinclone.repositories.InterestReactionRepository;
import com.linkedin.linkedinclone.repositories.NotificationRepository;
import com.linkedin.linkedinclone.repositories.PictureRepository;
import com.linkedin.linkedinclone.repositories.PostRepository;
import com.linkedin.linkedinclone.repositories.UserRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.PageRequest;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;

import java.sql.Timestamp;
import java.util.ArrayList;
import java.util.Collections;
import java.util.HashMap;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.stream.Collectors;
import java.util.stream.Stream;

/** Posts, and what people say about them. */
@Service
@RequiredArgsConstructor
public class FeedService {

    /** How many posts are sent at a time. */
    private static final int PAGE = 30;
    /** The latest posts that are put in order for someone, and how many of those they get. */
    private static final int MOST_COMPARED = 200;
    private static final int MOST_RELEVANT = 50;
    /** How many comments a post comes with, and how many more there are for someone who asks. */
    private static final int COMMENTS = 20;
    private static final int MOST_COMMENTS = 1000;

    private final Audience audience;
    private final CommentRepository commentRepository;
    private final InterestReactionRepository likeRepository;
    private final NotificationRepository notificationRepository;
    private final PictureRepository pictureRepository;
    private final PictureService pictureService;
    private final PostRepository postRepository;
    private final Relevance relevance;
    private final UserRepository userRepository;

    /** The latest posts. The one someone came for is always among them, at the top when it is older than the rest. */
    @Transactional(readOnly = true)
    public List<PostView> latest(Long userId, int page, Long wanted) {
        Set<Long> circle = audience.circleOf(userId);
        List<Post> posts = new ArrayList<>(postRepository.findFeed(circle, PageRequest.of(Math.max(0, page), PAGE)));
        if (wanted != null && posts.stream().noneMatch((post) -> post.getId().equals(wanted))) {
            postRepository.findById(wanted).filter((post) -> audience.mayRead(userId, post)).ifPresent((post) -> posts.add(0, post));
        }
        return show(userId, circle, posts);
    }

    @Transactional(readOnly = true)
    public List<PostView> relevant(Long userId) {
        Set<Long> circle = audience.circleOf(userId);
        Map<Long, Post> posts = new LinkedHashMap<>();
        postRepository.findFeed(circle, PageRequest.of(0, MOST_COMPARED)).forEach((post) -> posts.put(post.getId(), post));
        Map<Long, String> texts = new LinkedHashMap<>();
        posts.forEach((id, post) -> texts.put(id, post.getContent()));
        List<Post> best = relevance.rank(userId, texts, tiesTo(posts.keySet())).stream()
                .limit(MOST_RELEVANT).map(posts::get).collect(Collectors.toList());
        return show(userId, circle, best);
    }

    /** A like brings a post three times closer to someone, and every comment brings it closer still. */
    private Map<Long, Map<Long, Integer>> tiesTo(Set<Long> posts) {
        Map<Long, Map<Long, Integer>> ties = new HashMap<>();
        if (!posts.isEmpty()) {
            likeRepository.findPairs(posts).forEach((like) -> tie(ties, like, 3));
            commentRepository.countByPostsAndPeople(posts).forEach((said) -> tie(ties, said, ((Long) said[2]).intValue() + 1));
        }
        return ties;
    }

    private static void tie(Map<Long, Map<Long, Integer>> ties, Object[] postAndPerson, int closer) {
        ties.computeIfAbsent((Long) postAndPerson[1], (person) -> new HashMap<>()).merge((Long) postAndPerson[0], closer, (one, other) -> one * other);
    }

    @Transactional
    public PostView share(Long userId, String content, MultipartFile[] photos) {
        // A photo that is turned down stops the post before anything is saved, also in tables that cannot take something back
        List<Picture> pictures = Stream.of(photos == null ? new MultipartFile[0] : photos).map(pictureService::from).collect(Collectors.toList());
        Post post = new Post(content.trim());
        post.setOwner(userRepository.getReferenceById(userId));
        post.setTimestamp(now());
        postRepository.save(post);
        for (Picture picture : pictures) {
            picture.setPost(post);
            pictureRepository.save(picture);
        }
        return show(userId, Collections.singleton(userId), Collections.singletonList(post)).get(0);
    }

    /** Likes a post, or takes the like back. */
    @Transactional
    public LikesView like(Long userId, Long postId) {
        Post post = find(userId, postId);
        List<InterestReaction> mine = likeRepository.findByPostIdAndUserMadeById(postId, userId);
        if (mine.isEmpty()) {
            User user = userRepository.getReferenceById(userId);
            InterestReaction like = new InterestReaction(user, post);
            like.setTimestamp(now());
            likeRepository.save(like);
            if (!post.getOwner().getId().equals(userId)) {
                notificationRepository.save(new Notification(post.getOwner(), like));
            }
        } else {
            mine.forEach((like) -> notificationRepository.deleteAboutLike(like.getId()));
            likeRepository.deleteAll(mine);
        }
        return likesOf(postId, mine.isEmpty());
    }

    @Transactional(readOnly = true)
    public LikesView likes(Long userId, Long postId) {
        find(userId, postId);
        return likesOf(postId, !likeRepository.findByPostIdAndUserMadeById(postId, userId).isEmpty());
    }

    private LikesView likesOf(Long postId, boolean liked) {
        return new LikesView(likeRepository.countByPosts(Collections.singleton(postId)).stream().mapToLong((count) -> (Long) count[1]).sum(), liked);
    }

    /** Everything people said about a post, not only the last of it. */
    @Transactional(readOnly = true)
    public List<CommentView> comments(Long userId, Long postId) {
        find(userId, postId);
        return latestComments(commentRepository.findPairs(Collections.singleton(postId)), MOST_COMMENTS).getOrDefault(postId, Collections.emptyList());
    }

    /** The last few comments on each post. */
    private Map<Long, List<CommentView>> latestComments(List<Object[]> postsAndComments, int howMany) {
        Map<Long, List<Long>> ids = postsAndComments.stream()
                .collect(Collectors.groupingBy((pair) -> (Long) pair[0], Collectors.mapping((pair) -> (Long) pair[1], Collectors.toList())));
        List<Long> latest = ids.values().stream().flatMap((all) -> all.subList(Math.max(0, all.size() - howMany), all.size()).stream()).collect(Collectors.toList());
        return latest.isEmpty() ? Collections.emptyMap() : commentRepository.findWithWriters(latest).stream()
                .collect(Collectors.groupingBy((comment) -> comment.getPost().getId(), Collectors.mapping(CommentView::of, Collectors.toList())));
    }

    @Transactional
    public CommentView comment(Long userId, Long postId, String content) {
        Post post = find(userId, postId);
        Comment comment = new Comment(content.trim(), userRepository.getReferenceById(userId), post);
        comment.setTimestamp(now());
        commentRepository.save(comment);
        if (!post.getOwner().getId().equals(userId)) {
            notificationRepository.save(new Notification(post.getOwner(), comment));
        }
        return CommentView.of(comment);
    }

    private Post find(Long userId, Long postId) {
        return postRepository.findById(postId).filter((post) -> audience.mayRead(userId, post)).orElseThrow(() -> ApiException.notFound("This post"));
    }

    /** Looks up everything around the posts in one go instead of post by post. */
    private List<PostView> show(Long userId, Set<Long> circle, List<Post> posts) {
        if (posts.isEmpty()) {
            return Collections.emptyList();
        }
        List<Long> ids = posts.stream().map(Post::getId).collect(Collectors.toList());
        List<Object[]> said = commentRepository.findPairs(ids);
        Map<Long, Long> commentCounts = said.stream().collect(Collectors.groupingBy((pair) -> (Long) pair[0], Collectors.counting()));
        Map<Long, List<CommentView>> comments = latestComments(said, COMMENTS);
        Map<Long, List<Ref>> pictures = pictureRepository.findPairs(ids).stream()
                .collect(Collectors.groupingBy((pair) -> (Long) pair[0], Collectors.mapping((pair) -> new Ref((Long) pair[1]), Collectors.toList())));
        Map<Long, Long> likes = likeRepository.countByPosts(ids).stream().collect(Collectors.toMap((count) -> (Long) count[0], (count) -> (Long) count[1]));
        Map<Long, List<User>> known = likeRepository.findByPostsAndPeople(ids, circle).stream()
                .collect(Collectors.groupingBy((like) -> like.getPost().getId(), Collectors.mapping(InterestReaction::getUserMadeBy, Collectors.toList())));
        return posts.stream().map((post) -> {
            List<User> who = known.getOrDefault(post.getId(), Collections.emptyList());
            boolean liked = who.stream().anyMatch((person) -> person.getId().equals(userId));
            User broughtBy = circle.contains(post.getOwner().getId()) ? null
                    : who.stream().filter((person) -> !person.getId().equals(userId)).findFirst().orElse(null);
            return new PostView(post, pictures.getOrDefault(post.getId(), Collections.emptyList()), comments.getOrDefault(post.getId(), Collections.emptyList()),
                    commentCounts.getOrDefault(post.getId(), 0L), new LikesView(likes.getOrDefault(post.getId(), 0L), liked), PersonView.of(broughtBy));
        }).collect(Collectors.toList());
    }

    private static Timestamp now() {
        return new Timestamp(System.currentTimeMillis());
    }
}
