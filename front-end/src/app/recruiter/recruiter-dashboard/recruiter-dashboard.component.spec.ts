import { Page, play, setUp, signIn } from '../../../testing/page';
import { job } from '../../../testing/samples';
import { RecruiterTabsComponent } from '../recruiter-tabs/recruiter-tabs.component';
import { RecruiterDashboardComponent } from './recruiter-dashboard.component';

describe('RecruiterDashboardComponent', () => {
  let page: Page;

  const open = () => {
    signIn(1, 'RECRUITER');
    setUp([{ path: 'recruiter/dashboard', component: RecruiterDashboardComponent }], [RecruiterDashboardComponent, RecruiterTabsComponent]);
    page = new Page().visit('/recruiter/dashboard');
  };

  it('adds up how the jobs are doing', play(() => {
    open();
    page.answer('GET', '/in/1/recruiter/jobs', [job(2, 'Designer', { applicants: 2 }), job(1, 'Writer', { status: 'CLOSED', applicants: 1 })]);
    expect(page.texts('.stats > div')).toEqual(['Open jobs1', 'Applicants3', 'Jobs posted2']);
    expect(page.texts('.number')).toEqual(['2 applicants', '1 applicant']);
    expect(page.all('.bar').map((bar) => bar.style.getPropertyValue('--share'))).toEqual(['1', '0.5']);
  }));

  it('helps with the first job', play(() => {
    open();
    page.answer('GET', '/in/1/recruiter/jobs', []).press('Post your first job');
    expect(page.address).toBe('/recruiter/post-job');
  }));
});
