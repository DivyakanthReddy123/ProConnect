import { nothingElseSent, Page, play, sent, setUp, signIn, toast } from '../../../testing/page';
import { person } from '../../../testing/samples';
import { RecruiterTabsComponent } from '../recruiter-tabs/recruiter-tabs.component';
import { RecruiterPostJobComponent } from './recruiter-post-job.component';

describe('RecruiterPostJobComponent', () => {
  const me = person(1, 'Daniel Osei', { currentCompany: 'Northwind', city: 'Boston' });
  let page: Page;

  const open = () => {
    signIn(1, 'RECRUITER');
    setUp([{ path: 'recruiter/post-job', component: RecruiterPostJobComponent }], [RecruiterPostJobComponent, RecruiterTabsComponent]);
    page = new Page().visit('/recruiter/post-job').load(me);
  };

  it('starts with what the profile already says', play(() => {
    open();
    expect([page.field('Company').value, page.field('Location').value]).toEqual(['Northwind', 'Boston']);
  }));

  it('asks for what is missing before it sends anything', play(() => {
    open();
    page.type('Openings', '0').press('Publish job');
    expect(page.problemWith('Job title')).toBe('Please enter the job title');
    expect(page.problemWith('Description')).toBe('Please describe the job');
    expect(page.problemWith('Openings')).toBe('Please enter 1 or more');
    nothingElseSent();
  }));

  it('publishes a job and shows it in the list', play(() => {
    open();
    page.type('Job title', 'Designer').type('Description', 'Design tools for nurses').type('Where people work', 'Remote').press('Publish job');
    const request = sent('POST', '/in/1/new-job');
    expect(request.request.body).toEqual(jasmine.objectContaining({
      title: 'Designer', companyName: 'Northwind', location: 'Boston', jobType: 'Full-time', workMode: 'Remote', status: 'ACTIVE'
    }));
    request.flush(null);
    page.settle();
    expect(page.address).toBe('/recruiter/jobs');
    expect(toast()).toBe('Job published');
  }));

  it('keeps everything when it didn’t arrive', play(() => {
    open();
    page.type('Job title', 'Designer').type('Description', 'Design tools for nurses').press('Publish job').refuse('POST', '/in/1/new-job');
    expect(page.text).toContain('Your job wasn’t published. Please try again.');
    expect(page.field('Job title').value).toBe('Designer');
  }));
});
