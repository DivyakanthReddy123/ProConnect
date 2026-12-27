import { HttpClientTestingModule } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { sent } from '../../testing/page';
import { person, post } from '../../testing/samples';
import { Comment } from '../model/comment';
import { Post } from '../model/post';
import { FeedService } from './feed.service';

describe('FeedService', () => {
  let api: FeedService;

  beforeEach(() => {
    TestBed.configureTestingModule({ imports: [HttpClientTestingModule] });
    api = TestBed.inject(FeedService);
  });

  it('gets the latest and the recommended posts', () => {
    const found: Post[][] = [];
    api.getFeedPosts(1).subscribe((posts) => found.push(posts));
    sent('GET', '/in/1/feed-posts').flush([post(1, 'Hello', person(2, 'Priya Nair'))]);
    api.getRecommendedPosts(1).subscribe((posts) => found.push(posts));
    sent('GET', '/in/1/recommended-posts').flush([]);
    expect(found.map((posts) => posts.length)).toEqual([1, 0]);
  });

  it('shares a post, likes one and comments on one', () => {
    const form = new FormData();
    api.addPost(form, 1).subscribe();
    expect(sent('POST', '/in/1/feed/new-post').request.body).toBe(form);

    api.addPostReaction(7, 1).subscribe();
    sent('PUT', '/in/1/feed/post-interested/7').flush(null);

    const comment = { content: 'Congratulations!' } as Comment;
    api.addNewComment(1, 7, comment).subscribe();
    expect(sent('PUT', '/in/1/feed/new-comment/7').request.body).toBe(comment);
  });
});
