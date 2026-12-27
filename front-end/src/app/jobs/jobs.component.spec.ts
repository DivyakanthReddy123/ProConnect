import { Page, play, setUp, signIn, toast } from '../../testing/page';
import { job, person } from '../../testing/samples';
import { Job } from '../model/job';
import { Turns } from '../shared/turns';
import { JobDetailComponent } from './job-detail/job-detail.component';
import { JobsComponent } from './jobs.component';
import { lastApplication, savedJobs } from './kept-jobs';

describe('JobsComponent', () => {
  const daniel = person(7, 'Daniel Osei', { currentCompany: 'Northwind' });
  let page: Page;

  const open = (address: string, jobs: Job[], ...roles: string[]) => {
    signIn(1, ...(roles.length ? roles : ['PROFESSIONAL']));
    setUp([{ path: 'jobs', component: JobsComponent }], [JobsComponent, JobDetailComponent]);
    page = new Page().visit(address).answer('GET', '/in/1/jobs', jobs);
  };
  const jobs = () => [
    job(4, 'Job I had', { userMadeBy: daniel, status: 'CLOSED', applicants: 1, applied: true }),
    job(2, 'Writer', { userMadeBy: daniel, workMode: 'Remote', jobType: 'Full-time' }),
    job(1, 'Nurse', { userMadeBy: daniel, location: 'Boston', jobType: 'Full-time' })
  ];
  const listed = () => page.texts('.option > .option-text > strong');
  const chosen = () => page.find('app-job-detail h2').textContent;

  beforeEach(() => spyOnProperty(Turns.prototype, 'onPhone').and.returnValue(false));

  it('lists the jobs and opens the first one', play(() => {
    open('/jobs', jobs());
    expect(listed()).toEqual(['Job I had', 'Writer', 'Nurse']);
    expect(chosen()).toBe('Job I had');
    expect(page.text).toContain('Applied');
  }));

  it('opens the job in the address, and puts the one you choose there', play(() => {
    open('/jobs?job=1', jobs());
    expect(chosen()).toBe('Nurse');
    page.all('.option')[1].click();
    page.settle();
    expect(chosen()).toBe('Writer');
    expect(page.address).toBe('/jobs?job=2');
  }));

  it('filters, and says when nothing is left', play(() => {
    open('/jobs', jobs());
    page.press('Remote');
    expect(listed()).toEqual(['Writer']);
    page.press('Internships');
    expect(page.text).toContain('No jobs match this filter');
    page.press('Show all jobs');
    expect(listed().length).toBe(3);
  }));

  it('searches for the words in the address', play(() => {
    open('/jobs?q=boston', jobs());
    expect(page.find('h1').textContent).toBe('Results for “boston”');
    expect(listed()).toEqual(['Nurse']);
    page.visit('/jobs?q=pilot');
    expect(page.text).toContain('No jobs match “pilot”');
    page.press('Search people instead');
    expect(page.address).toBe('/network?q=pilot');
  }));

  it('applies, and remembers it for the feed', play(() => {
    open('/jobs?job=2', jobs());
    page.press('Apply now');
    expect(page.text).toContain('Sending');
    page.answer('PUT', '/in/1/jobs/make-application/2', job(2, 'Writer', { applicants: 5, applied: true }));
    expect(toast()).toBe('Application sent to Northwind');
    expect(page.texts('.facts dd')).toContain('5');
    expect(page.control('Apply now')).toBeUndefined();
    expect(lastApplication(1)).toEqual({ id: 2, title: 'Writer', company: 'Northwind', open: true });
  }));

  it('remembers the job I applied for, not the one I opened since', play(() => {
    open('/jobs?job=2', jobs());
    page.press('Apply now').visit('/jobs?job=1').answer('PUT', '/in/1/jobs/make-application/2', job(2, 'Writer'));
    expect(lastApplication(1).title).toBe('Writer');
    page.visit('/jobs?job=2');
    expect(page.control('Apply now')).toBeUndefined();
  }));

  it('marks an application in a list that arrived in the meantime', play(() => {
    open('/jobs?job=2', jobs());
    page.visit('/elsewhere').visit('/jobs?job=2').press('Apply now').answer('GET', '/in/1/jobs', jobs());
    page.answer('PUT', '/in/1/jobs/make-application/2', job(2, 'Writer'));
    expect(page.control('Apply now')).toBeUndefined();
  }));

  it('remembers the last application when the relevant jobs leave it out', play(() => {
    open('/jobs', jobs());
    expect(lastApplication(1).title).toBe('Job I had');
    page.press('Relevant').answer('GET', '/in/1/recommended-jobs', [jobs()[2]]);
    expect(lastApplication(1).title).toBe('Job I had');
  }));

  it('says when the job in a link is gone', play(() => {
    open('/jobs?job=99', jobs());
    page.refuse('GET', '/in/1/jobs/99', 404);
    expect(toast()).toBe('That job isn’t here anymore');
    expect(page.address).toBe('/jobs');
    expect(chosen()).toBe('Job I had');
  }));

  it('opens a closed job from a link without putting it in the list', play(() => {
    open('/jobs?job=3', jobs());
    page.refuse('GET', '/in/1/jobs/3').press('Try again').answer('GET', '/in/1/jobs', jobs());
    page.answer('GET', '/in/1/jobs/3', job(3, 'Filled job', { userMadeBy: daniel, status: 'CLOSED' }));
    expect(chosen()).toBe('Filled job');
    expect(page.text).toContain('This job is closed.');
    expect(listed()).toEqual(['Job I had', 'Writer', 'Nurse']);
  }));

  it('finds a job that was posted while the page was open', play(() => {
    open('/jobs', jobs());
    page.visit('/jobs?job=9').answer('GET', '/in/1/jobs/9', job(9, 'Baker', { userMadeBy: daniel }));
    expect(chosen()).toBe('Baker');
    expect(listed()).toEqual(['Baker', 'Job I had', 'Writer', 'Nurse']);
  }));

  it('waits for a job that is newer than the list from last time', play(() => {
    open('/jobs', jobs());
    page.visit('/elsewhere').visit('/jobs?job=9');
    expect(page.find('app-job-detail')).toBeNull();
    page.answer('GET', '/in/1/jobs', [job(9, 'Baker'), ...jobs()]);
    expect(chosen()).toBe('Baker');
  }));

  it('can be tried again when an application didn’t arrive', play(() => {
    open('/jobs?job=2', jobs());
    page.press('Apply now').refuse('PUT', '/in/1/jobs/make-application/2');
    expect(toast()).toBe('Your application wasn’t sent. Please try again.');
    expect(page.control('Apply now').disabled).toBeFalse();
  }));

  it('saves jobs on this device', play(() => {
    open('/jobs?job=2', jobs());
    page.press('Save Writer');
    expect(savedJobs(1)).toEqual([2]);
    expect(page.control('Save Writer').getAttribute('aria-pressed')).toBe('true');
    page.press('Saved');
    expect(listed()).toEqual(['Writer']);
    page.press('Save Writer');
    expect(savedJobs(1)).toEqual([]);
    expect(page.texts('.split-list h2')).toEqual(['No saved jobs yet']);
  }));

  it('lets recruiters look, but not apply', play(() => {
    open('/jobs?job=2', [...jobs(), job(5, 'My own post', { userMadeBy: person(1, 'Maya Rao') })], 'RECRUITER', 'PROFESSIONAL');
    expect(page.control('Apply now')).toBeUndefined();
    page.visit('/jobs?job=5').press('See applicants');
    expect(page.address).toBe('/recruiter/jobs/5/applicants');
  }));
});
