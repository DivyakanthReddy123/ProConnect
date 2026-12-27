import { Component } from '@angular/core';
import { Page, play, setUp, signIn, toast } from '../../testing/page';
import { at, person, post } from '../../testing/samples';
import { PostComponent } from './post.component';

const [me, priya, tomas] = [person(1, 'Maya Rao'), person(2, 'Priya Nair'), person(3, 'Tomas Berg')];

@Component({ template: '<app-post [post]="post" [wanted]="wanted"></app-post>' })
class FeedWithOnePostComponent {
  post = post(7, 'We shipped it', priya, {
    interestReactions: [{ id: 1, userMadeBy: tomas, post: null }],
    comments: [
      { id: 2, content: 'Second', timestamp: at(9), userMadeBy: me, post: null },
      { id: 1, content: 'First', timestamp: at(8), userMadeBy: tomas, post: null }
    ]
  });
  wanted = false;
}

@Component({ template: '<app-post [post]="post" [wanted]="true"></app-post>' })
class FeedFromAnAlertComponent extends FeedWithOnePostComponent {}

describe('PostComponent', () => {
  let page: Page;

  beforeEach(() => {
    signIn(1, 'PROFESSIONAL');
    setUp([], [PostComponent, FeedWithOnePostComponent, FeedFromAnAlertComponent]);
  });

  it('shows a like at once', play(() => {
    page = new Page(FeedWithOnePostComponent).settle().press('Like, 1 so far');
    expect(page.control('Like, 2 so far').getAttribute('aria-pressed')).toBe('true');
    page.answer('PUT', '/in/1/feed/post-interested/7', null).press('Like, 2 so far');
    expect(page.control('Like, 1 so far').getAttribute('aria-pressed')).toBe('false');
  }));

  it('takes a like back when it didn’t arrive', play(() => {
    page = new Page(FeedWithOnePostComponent).settle().press('Like, 1 so far').refuse('PUT', '/in/1/feed/post-interested/7');
    expect(page.control('Like, 1 so far').getAttribute('aria-pressed')).toBe('false');
    expect(toast()).toBe('That didn’t work. Please try again.');
  }));

  it('opens the comments, the oldest first', play(() => {
    page = new Page(FeedWithOnePostComponent).settle();
    expect(page.texts('.said p')).toEqual([]);
    page.press('2 comments');
    expect(page.texts('.said p')).toEqual(['First', 'Second']);
    expect(page.control('2 comments').getAttribute('aria-expanded')).toBe('true');
  }));

  it('opens them by itself when an alert leads here', play(() => {
    page = new Page(FeedFromAnAlertComponent).settle();
    expect(page.texts('.said p')).toEqual(['First', 'Second']);
  }));

  it('adds a comment under my name', play(() => {
    page = new Page(FeedWithOnePostComponent).settle().load(me).press('2 comments');
    page.type('Write a comment to Priya Nair', ' Congratulations! ').press('Send comment').answer('PUT', '/in/1/feed/new-comment/7', null);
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
