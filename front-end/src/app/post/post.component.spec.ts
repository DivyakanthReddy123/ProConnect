import { ChangeDetectionStrategy, Component } from '@angular/core';
import { Page, play, sent, setUp, signIn, toast } from '../../testing/page';
import { at, person, post } from '../../testing/samples';
import { PostComponent } from './post.component';

const [me, priya, tomas] = [person(1, 'Maya Rao'), person(2, 'Priya Nair'), person(3, 'Tomas Berg')];

@Component({ selector: 'app-feed-with-one-post', template: '<app-post [post]="post" [wanted]="wanted"></app-post>', changeDetection: ChangeDetectionStrategy.Eager, standalone: false })
class FeedWithOnePostComponent {
  post = post(7, 'We shipped it', priya, {
    likes: 1,
    comments: [{ id: 1, content: 'First', timestamp: at(8), userMadeBy: tomas }, { id: 2, content: 'Second', timestamp: at(9), userMadeBy: me }]
  });
  wanted = false;
}

@Component({ selector: 'app-feed-from-an-alert', template: '<app-post [post]="post" [wanted]="true"></app-post>', changeDetection: ChangeDetectionStrategy.Eager, standalone: false })
class FeedFromAnAlertComponent extends FeedWithOnePostComponent {}

@Component({ selector: 'app-post-from-a-friend-of-a-friend', template: '<app-post [post]="post"></app-post>', changeDetection: ChangeDetectionStrategy.Eager, standalone: false })
class PostFromAFriendOfAFriendComponent {
  post = post(8, 'Hiring two engineers', priya, { likedBy: tomas });
}

@Component({ selector: 'app-post-with-many-comments', template: '<app-post [post]="post"></app-post>', changeDetection: ChangeDetectionStrategy.Eager, standalone: false })
class PostWithManyCommentsComponent {
  post = post(9, 'Any advice?', priya, { comments: [{ id: 22, content: 'Latest', timestamp: at(22), userMadeBy: tomas }], commentCount: 22 });
}

@Component({ selector: 'app-new-post', template: '<app-post [post]="post"></app-post>', changeDetection: ChangeDetectionStrategy.Eager, standalone: false })
class NewPostComponent {
  post = post(10, 'Good morning', priya, { timestamp: new Date() });
}

describe('PostComponent', () => {
  let page: Page;

  beforeEach(() => {
    signIn(1, 'PROFESSIONAL');
    setUp([], [PostComponent, FeedWithOnePostComponent, FeedFromAnAlertComponent, PostFromAFriendOfAFriendComponent, PostWithManyCommentsComponent, NewPostComponent]);
  });

  it('shows a like at once', play(() => {
    page = new Page(FeedWithOnePostComponent).settle().press('Like, 1 so far');
    expect(page.control('Like, 2 so far').getAttribute('aria-pressed')).toBe('true');
    // Someone else liked it at the same time
    page.answer('PUT', '/in/1/feed/post-interested/7', { likes: 3, liked: true }).press('Like, 3 so far');
    expect(page.control('Like, 2 so far').getAttribute('aria-pressed')).toBe('false');
  }));

  it('takes a like back when it didn’t arrive', play(() => {
    page = new Page(FeedWithOnePostComponent).settle().press('Like, 1 so far').refuse('PUT', '/in/1/feed/post-interested/7');
    expect(page.control('Like, 1 so far').getAttribute('aria-pressed')).toBe('false');
    expect(toast()).toBe('That didn’t work. Please try again.');
  }));

  it('says who brought in a post by someone I don’t know', play(() => {
    page = new Page(FeedWithOnePostComponent).settle();
    expect(page.find('.why')).toBeNull();
    const fixture = new Page(PostFromAFriendOfAFriendComponent).settle();
    expect(fixture.find('.why').textContent).toBe('Tomas Berg liked this');
  }));

  it('opens the comments, the oldest first', play(() => {
    page = new Page(FeedWithOnePostComponent).settle();
    expect(page.texts('.said p')).toEqual([]);
    page.press('2 comments');
    expect(page.texts('.said p')).toEqual(['First', 'Second']);
    expect(page.control('2 comments').getAttribute('aria-expanded')).toBe('true');
  }));

  it('brings in the earlier ones on request', play(() => {
    const comment = (id: number) => ({ id, content: `Comment ${id}`, timestamp: at(id), userMadeBy: tomas });
    page = new Page(PostWithManyCommentsComponent).settle().press('22 comments');
    expect(page.texts('.said p')).toEqual(['Latest']);
    page.press('Show earlier comments').refuse('GET', '/in/1/feed/comments/9');
    expect(toast()).toBe('The earlier comments didn’t load. Please try again.');
    // Someone wrote one more in the meantime
    page.press('Show earlier comments').answer('GET', '/in/1/feed/comments/9', Array.from({ length: 23 }, (_, i) => comment(i + 1)));
    expect(page.texts('.said p').length).toBe(23);
    expect(page.control('Show earlier comments')).toBeUndefined();
    expect(page.control('23 comments')).toBeTruthy();
  }));

  it('keeps the time up to date', play(() => {
    page = new Page(NewPostComponent).settle();
    expect(page.find('header time').textContent).toBe('now');
    page.settle(5 * 60 * 1000);
    expect(page.find('header time').textContent).toBe('5m');
  }));

  it('opens them by itself when an alert leads here', play(() => {
    page = new Page(FeedFromAnAlertComponent).settle();
    expect(page.texts('.said p')).toEqual(['First', 'Second']);
  }));

  it('adds a comment under my name', play(() => {
    page = new Page(FeedWithOnePostComponent).settle().press('2 comments');
    page.type('Write a comment to Priya Nair', ' Congratulations! ').press('Send comment');
    const request = sent('PUT', '/in/1/feed/new-comment/7');
    expect(request.request.body).toEqual({ content: 'Congratulations!' });
    request.flush({ id: 3, content: 'Congratulations!', timestamp: at(10), userMadeBy: me });
    page.settle();
    expect(page.texts('.said').pop()).toContain('Maya Rao');
    expect(page.texts('.said p').pop()).toBe('Congratulations!');
    expect(page.field('Write a comment to Priya Nair').value).toBe('');
  }));

  it('keeps the words when a comment didn’t arrive', play(() => {
    page = new Page(FeedWithOnePostComponent).settle().press('2 comments').type('Write a comment to Priya Nair', 'Congratulations!');
    page.press('Send comment').refuse('PUT', '/in/1/feed/new-comment/7');
    expect(page.field('Write a comment to Priya Nair').value).toBe('Congratulations!');
    expect(toast()).toBe('Your comment wasn’t sent. Please try again.');
  }));
});
