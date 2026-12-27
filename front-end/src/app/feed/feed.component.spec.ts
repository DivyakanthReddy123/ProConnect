import { Component, Input } from '@angular/core';
import { Page, play, setUp, signIn, toast } from '../../testing/page';
import { job, person, post } from '../../testing/samples';
import { CreatePostComponent } from '../create-post/create-post.component';
import { Post } from '../model/post';
import { FeedComponent } from './feed.component';
import { HighlightComponent } from './highlight/highlight.component';
import { SuggestionsComponent } from './suggestions/suggestions.component';

@Component({ selector: 'app-post', template: '{{ post.content }}{{ wanted ? " (wanted)" : "" }}' })
class PostStubComponent {
  @Input() post: Post;
  @Input() wanted: boolean;
}

describe('FeedComponent', () => {
  const [me, priya, tomas] = [person(1, 'Maya Rao'), person(2, 'Priya Nair'), person(3, 'Tomas Berg')];
  let page: Page;

  const open = (address = '/feed', ...roles: string[]) => {
    signIn(1, ...(roles.length ? roles : ['PROFESSIONAL']));
    setUp([{ path: 'feed', component: FeedComponent }], [FeedComponent, HighlightComponent, SuggestionsComponent, CreatePostComponent, PostStubComponent]);
    page = new Page().visit(address);
  };

  it('shows the latest posts first', play(() => {
    open('/feed?post=1');
    page.load(me).answer('GET', '/in/1/feed-posts?with=1', [post(2, 'Newer', priya), post(1, 'Older', priya)]);
    expect(page.find('h1').textContent).toBe('Welcome back, Maya');
    expect(page.texts('app-post')).toEqual(['Newer', 'Older (wanted)']);
  }));

  it('shows older posts on request, each of them once', play(() => {
    const posts = (from: number, to: number) => Array.from({ length: from - to + 1 }, (_, i) => post(from - i, `Post ${from - i}`, priya));
    open();
    page.answer('GET', '/in/1/feed-posts', posts(40, 11)).press('Show more').refuse('GET', '/in/1/feed-posts?page=1');
    expect(toast()).toBe('The older posts didn’t load. Please try again.');
    // One post was written since, so the last one of the first page comes again
    page.press('Show more').answer('GET', '/in/1/feed-posts?page=1', posts(11, 1));
    expect(page.texts('app-post').length).toBe(40);
    expect(page.texts('app-post').pop()).toBe('Post 1');
    expect(page.control('Show more')).toBeUndefined();
  }));

  it('keeps the order of the server for relevant posts', play(() => {
    open();
    page.answer('GET', '/in/1/feed-posts', [post(1, 'Older', priya)]).press('Relevant');
    page.answer('GET', '/in/1/recommended-posts', [post(1, 'Older', priya), post(2, 'Newer', priya)]);
    expect(page.texts('app-post')).toEqual(['Older', 'Newer']);
  }));

  it('brings in the new post after sharing', play(() => {
    open();
    page.answer('GET', '/in/1/feed-posts', []);
    expect(page.text).toContain('Nothing here yet');
    page.type('Write a post', 'Hello').press('Share').answer('POST', '/in/1/feed/new-post', null);
    page.answer('GET', '/in/1/feed-posts', [post(3, 'Hello', me)]);
    expect(page.texts('app-post')).toEqual(['Hello']);
  }));

  it('offers to try again', play(() => {
    open();
    page.refuse('GET', '/in/1/feed-posts');
    expect(page.text).toContain('Your feed didn’t load');
    page.press('Try again').answer('GET', '/in/1/feed-posts', [post(1, 'Hello', priya)]);
    expect(page.texts('app-post')).toEqual(['Hello']);
  }));

  it('suggests people my connections know', play(() => {
    open();
    page.load(me).answer('GET', '/in/1/network/suggestions', [tomas, priya, person(4, 'Grace Kim'), person(5, 'Ben Lee')].map((user) => ({ user, shared: 1 })));
    expect(page.texts('app-suggestions li strong')).toEqual(['Tomas Berg', 'Priya Nair', 'Grace Kim']);
  }));

  it('says how the last application is doing', play(() => {
    open();
    page.load({ ...me, lastApplication: job(5, 'Designer', { companyName: 'Northwind', status: 'CLOSED' }) });
    expect(page.find('app-highlight').innerText).toContain('Your application to Northwind');
    expect(page.find('app-highlight').innerText).toContain('Job closed');
    page.press('See the job');
    expect(page.address).toBe('/jobs?job=5');
  }));

  it('points out the newest job to someone who hasn’t applied yet', play(() => {
    open();
    page.load(person(1, 'Maya Rao', { newestJob: job(6, 'Writer', { companyName: 'Lumen Health' }) }));
    expect(page.find('app-highlight').innerText).toContain('New at Lumen Health');
    page.press('See the job');
    expect(page.address).toBe('/jobs?job=6');
  }));

  it('tells recruiters how many jobs they have open', play(() => {
    open('/feed', 'RECRUITER');
    page.load(person(1, 'Maya Rao', { jobsCreated: [job(1, 'Designer'), job(2, 'Writer', { status: 'CLOSED' })] }));
    expect(page.find('app-highlight').innerText).toContain('1 open job');
  }));
});
