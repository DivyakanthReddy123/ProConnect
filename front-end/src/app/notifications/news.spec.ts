import { at, job, person, post } from '../../testing/samples';
import { Notification } from '../model/notification';
import { newsFrom } from './news';

describe('newsFrom', () => {
  const [me, priya, tomas, grace] = [person(1, 'Maya Rao'), person(2, 'Priya Nair'), person(3, 'Tomas Berg'), person(4, 'Grace Kim')];
  const shipped = post(20, 'We shipped it', me);
  const like = (id: number, userMadeBy = priya, about = shipped) =>
    ({ id, type: 'INTEREST', isShown: true, new_interest: { id, userMadeBy, post: about } } as Notification);
  const line = (note: Notification) => {
    const [news] = newsFrom([note]);
    return `${news.who} ${news.did}`;
  };

  it('puts the latest first and marks what is new', () => {
    const comment = { id: 31, type: 'COMMENT', isShown: false, new_comment: { id: 1, content: 'Congratulations!', timestamp: at(3), userMadeBy: tomas, post: shipped } } as Notification;
    const news = newsFrom([like(30), comment]);
    expect(news.map((item) => [item.id, item.isNew])).toEqual([[31, true], [30, false]]);
    expect(news[0]).toEqual(jasmine.objectContaining({ who: 'Tomas Berg', did: 'commented on your post', quote: 'Congratulations!', link: '/feed', query: { post: 20 } }));
  });

  it('can keep something marked as new after it was seen', () => {
    expect(newsFrom([like(30), like(31, priya, post(21, 'Another one', me))], new Set([30])).map((item) => [item.id, item.isNew])).toEqual([[31, false], [30, true]]);
  });

  it('puts the likes of one post on one line', () => {
    expect(line(like(30))).toBe('Priya Nair liked your post');
    expect(newsFrom([like(30), like(31, tomas)]).map((item) => item.who)).toEqual(['Tomas Berg and Priya Nair']);
    expect(newsFrom([like(30), like(31, tomas), like(32, grace)]).map((item) => item.who)).toEqual(['Grace Kim and 2 others']);
    // The same person again after they changed their mind
    expect(newsFrom([like(30), like(31)]).map((item) => item.who)).toEqual(['Priya Nair']);
  });

  it('leads to a new job and says when it has closed', () => {
    const note = (more: object) => ({ id: 40, type: 'JOB_POST', new_job: job(9, 'Designer', more) } as Notification);
    expect(line(note({ companyName: 'Northwind', location: 'Boston' }))).toBe('Designer New job at Northwind, Boston');
    expect(newsFrom([note({ status: 'CLOSED' })])[0]).toEqual(jasmine.objectContaining({ closed: true, link: '/jobs', query: { job: 9 } }));
  });

  it('leaves out requests, which have their own place, and alerts without a subject', () => {
    expect(newsFrom([{ id: 1, type: 'CONNECTION_REQUEST' }, { id: 2, type: 'COMMENT' }, { id: 3, type: 'JOB_POST' }] as Notification[])).toEqual([]);
  });
});
