package com.linkedin.linkedinclone.controllers;

import com.linkedin.linkedinclone.dto.CommentView;
import com.linkedin.linkedinclone.dto.LikesView;
import com.linkedin.linkedinclone.dto.NewText;
import com.linkedin.linkedinclone.dto.PostView;
import com.linkedin.linkedinclone.services.FeedService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.MediaType;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RequestPart;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.multipart.MultipartFile;

import java.util.List;

@RestController
@RequiredArgsConstructor
public class FeedController {

    private final FeedService feedService;

    /** The latest posts. Page 1 has the ones before those on page 0, and "with" names one that has to be there. */
    @GetMapping("/in/{id}/feed-posts")
    public List<PostView> getFeedPosts(@PathVariable Long id, @RequestParam(defaultValue = "0") int page, @RequestParam(required = false) Long with) {
        return feedService.latest(id, page, with);
    }

    @GetMapping("/in/{id}/recommended-posts")
    public List<PostView> getRecommendedPosts(@PathVariable Long id) {
        return feedService.relevant(id);
    }

    @PostMapping(value = "/in/{id}/feed/new-post", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public PostView newPost(@PathVariable Long id, @Valid @RequestPart("object") NewText post,
                            @RequestPart(value = "imageFile", required = false) MultipartFile[] files) {
        return feedService.share(id, post.getContent(), files);
    }

    @PutMapping("/in/{id}/feed/post-interested/{postId}")
    public LikesView newInterestedPost(@PathVariable Long id, @PathVariable Long postId) {
        return feedService.like(id, postId);
    }

    @GetMapping("/in/{id}/feed/is-interested/{postId}")
    public LikesView isInterestedPost(@PathVariable Long id, @PathVariable Long postId) {
        return feedService.likes(id, postId);
    }

    @GetMapping("/in/{id}/feed/comments/{postId}")
    public List<CommentView> getComments(@PathVariable Long id, @PathVariable Long postId) {
        return feedService.comments(id, postId);
    }

    @PutMapping("/in/{id}/feed/new-comment/{postId}")
    public CommentView newComment(@PathVariable Long id, @PathVariable Long postId, @Valid @RequestBody NewText comment) {
        return feedService.comment(id, postId, comment.getContent());
    }
}
