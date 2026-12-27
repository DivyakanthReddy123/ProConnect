import { Page, play, sent, setUp, signIn, toast } from '../../../testing/page';
import { job } from '../../../testing/samples';
import { RecruiterTabsComponent } from '../recruiter-tabs/recruiter-tabs.component';
import { RecruiterMyJobsComponent } from './recruiter-my-jobs.component';

describe('RecruiterMyJobsComponent', () => {
  let page: Page;

  const open = () => {
    signIn(1, 'RECRUITER');
    setUp([{ path: 'recruiter/jobs', component: RecruiterMyJobsComponent }], [RecruiterMyJobsComponent, RecruiterTabsComponent]);
    page = new Page().visit('/recruiter/jobs').answer('GET', '/in/1/recruiter/jobs', [job(5, 'Designer'), job(6, 'Writer')]);
  };

  it('closes a job and opens it again', play(() => {
    open();
    page.press('Close Designer');
    const request = sent('PUT', '/in/1/jobs/5');
    expect(request.request.body).toEqual({ status: 'CLOSED' });
    request.flush(null);
    page.settle();
    expect(page.texts('.tag')).toEqual(['Closed', 'Open']);
    page.press('Reopen Designer').answer('PUT', '/in/1/jobs/5', null);
    expect(page.texts('.tag')).toEqual(['Open', 'Open']);
  }));

  it('leaves a job as it was when a change didn’t arrive', play(() => {
    open();
    page.press('Close Designer').refuse('PUT', '/in/1/jobs/5');
    expect(page.texts('.tag')).toEqual(['Open', 'Open']);
    expect(toast()).toBe('That didn’t work. Please try again.');
  }));

  it('asks before it deletes a job', play(() => {
    open();
    page.press('Delete Designer');
    expect(page.find('dialog').textContent).toContain('“Designer” and its list of 0 applicants will be gone for good.');
    page.press('Delete job').answer('DELETE', '/in/1/jobs/5', null);
    expect(page.texts('article h2')).toEqual(['Writer']);
    expect(toast()).toBe('Job deleted');
  }));

  it('takes the right job off a list that arrived in the meantime', play(() => {
    open();
    page.visit('/elsewhere').visit('/recruiter/jobs').press('Delete Designer');
    page.answer('GET', '/in/1/recruiter/jobs', [job(5, 'Designer'), job(6, 'Writer')]);
    page.press('Delete job').answer('DELETE', '/in/1/jobs/5', null);
    expect(page.texts('article h2')).toEqual(['Writer']);
  }));

  it('keeps a job the server could not delete, and says what to do instead', play(() => {
    open();
    page.press('Delete Designer').press('Delete job').refuse('DELETE', '/in/1/jobs/5');
    expect(page.texts('article h2')).toEqual(['Designer', 'Writer']);
    expect((page.find('dialog') as any).open).toBeFalse();
    expect(toast()).toBe('This job couldn’t be deleted. You can close it instead.');
  }));
});
