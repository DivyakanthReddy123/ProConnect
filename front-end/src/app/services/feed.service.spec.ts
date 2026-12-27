import { HttpClientTestingModule } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { sent } from '../../testing/page';
import { person, post } from '../../testing/samples';
import { Post } from '../model/post';
import { FeedService } from './feed.service';

describe('FeedService', () => {
  let api: FeedService;

  beforeEach(() => {
    TestBed.configureTestingModule({ imports: [HttpClientTestingModule] });
    api = TestBed.inject(FeedService);
  });

  it('gets the latest, the older and the recommended posts', () => {
    const found: Post[][] = [];
    const answer = (path: string) => sent('GET', path).flush([post(found.length, 'Hello', person(2, 'Priya Nair'))]);
    api.getFeedPosts(1).subscribe((posts) => found.push(posts));
    answer('/in/1/feed-posts');
    api.getFeedPosts(1, 7).subscribe((posts) => found.push(posts));
    answer('/in/1/feed-posts?with=7');
    api.getOlderPosts(1, 2).subscribe((posts) => found.push(posts));
    answer('/in/1/feed-posts?page=2');
    api.getRecommendedPosts(1).subscribe((posts) => found.push(posts));
    answer('/in/1/recommended-posts');
    expect(found.length).toBe(4);
  });

  it('shares a post, likes one and comments on one', () => {
    const form = new FormData();
    api.addPost(1, form).subscribe();
    expect(sent('POST', '/in/1/feed/new-post').request.body).toBe(form);

    api.like(1, 7).subscribe();
    expect(sent('PUT', '/in/1/feed/post-interested/7').request.body).toEqual({});

    api.addComment(1, 7, 'Congratulations!').subscribe();
    expect(sent('PUT', '/in/1/feed/new-comment/7').request.body).toEqual({ content: 'Congratulations!' });
  });
});
