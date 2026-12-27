import { TestBed } from '@angular/core/testing';
import { Page, play, setUp, signIn } from '../../testing/page';
import { askedBy, job, person, post } from '../../testing/samples';
import { AccountService } from '../services/account.service';
import { NotificationsComponent } from './notifications.component';

describe('NotificationsComponent', () => {
  const [me, priya] = [person(1, 'Maya Rao'), person(2, 'Priya Nair')];
  const notes = [
    { id: 5, type: 'INTEREST', new_interest: { id: 1, userMadeBy: priya, post: post(7, 'We shipped it', me) } },
    { id: 6, type: 'JOB_POST', new_job: job(9, 'Designer', { companyName: 'Northwind' }) }
  ];
  let page: Page;

  const open = () => {
    signIn(1, 'PROFESSIONAL');
    localStorage.setItem('proconnect.seen.1', '{"notification":5,"messages":{}}');
    setUp([{ path: 'notifications', component: NotificationsComponent }], [NotificationsComponent]);
    page = new Page().visit('/notifications');
  };

  it('keeps what is new apart, and marks it as seen', play(() => {
    open();
    page.answer('GET', '/in/1/notifications', notes);
    expect(page.texts('h2')).toEqual(['New', 'Earlier']);
    expect(page.texts('.option strong')).toEqual(['Designer', 'Priya Nair']);
    expect(TestBed.inject(AccountService).lastNotificationSeen).toBe(6);
  }));

  it('leads to what it is about', play(() => {
    open();
    page.answer('GET', '/in/1/notifications', notes);
    page.all('.option')[1].click();
    page.settle();
    expect(page.address).toBe('/feed?post=7');
  }));

  it('puts requests to connect first', play(() => {
    open();
    page.load(person(1, 'Maya Rao', { userFollowedBy: [askedBy(3, priya)] })).answer('GET', '/in/1/notifications', []);
    expect(page.texts('h2')).toEqual(['1 person wants to connect']);
    expect(page.control('Accept the request from Priya Nair')).toBeTruthy();
    expect(page.text).not.toContain('Nothing new');
  }));

  it('says when there is nothing, or when it didn’t load', play(() => {
    open();
    page.load(me).refuse('GET', '/in/1/notifications');
    expect(page.text).toContain('Your notifications didn’t load');
    page.press('Try again').answer('GET', '/in/1/notifications', []);
    expect(page.text).toContain('Nothing new');
  }));
});
