import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed, tick } from '@angular/core/testing';
import { play, sent } from '../../testing/page';
import { person, photo, post } from '../../testing/samples';
import { Post } from '../model/post';
import { FeedService } from './feed.service';

describe('FeedService', () => {
  let api: FeedService;

  beforeEach(() => {
    TestBed.configureTestingModule({ providers: [provideHttpClient(), provideHttpClientTesting()] });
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

  it('shares a post, likes one and comments on one', play(() => {
    api.addPost(1, 'We shipped it', [photo(), photo()]).subscribe();
    tick();
    expect(sent('POST', '/in/1/feed/new-post').request.body.getAll('imageFile').length).toBe(2);

    api.like(1, 7).subscribe();
    expect(sent('PUT', '/in/1/feed/post-interested/7').request.body).toEqual({});

    api.addComment(1, 7, 'Congratulations!').subscribe();
    expect(sent('PUT', '/in/1/feed/new-comment/7').request.body).toEqual({ content: 'Congratulations!' });
  }));
});
