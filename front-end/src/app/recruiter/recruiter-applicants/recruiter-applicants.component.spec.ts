import { Page, play, setUp, signIn } from '../../../testing/page';
import { job, person } from '../../../testing/samples';
import { SkillsAndExperience } from '../../model/skills-experience';
import { RecruiterTabsComponent } from '../recruiter-tabs/recruiter-tabs.component';
import { RecruiterApplicantsComponent } from './recruiter-applicants.component';

describe('RecruiterApplicantsComponent', () => {
  const skill = (id: number, description: string) => ({ id, description } as SkillsAndExperience);
  let page: Page;

  const open = () => {
    signIn(1, 'RECRUITER');
    setUp([{ path: 'recruiter/jobs/:jobId/applicants', component: RecruiterApplicantsComponent }], [RecruiterApplicantsComponent, RecruiterTabsComponent]);
    page = new Page().visit('/recruiter/jobs/5/applicants').load(person(1, 'Daniel Osei', { jobsCreated: [job(5, 'Designer')] }));
  };

  it('lists who applied, with the skills they show to everyone', play(() => {
    open();
    page.answer('GET', '/in/1/jobs/5/applicants', [
      person(5, 'Ben Carter', { skills: [skill(1, 'Research'), skill(2, 'Excel')] }), person(6, 'Sofia Rossi')
    ]);
    expect(page.text).toContain('Designer');
    expect(page.texts('app-person strong')).toEqual(['Ben Carter', 'Sofia Rossi']);
    expect(page.text).toContain('Research, Excel');
  }));

  it('says when nobody has applied yet, or when the list didn’t load', play(() => {
    open();
    page.refuse('GET', '/in/1/jobs/5/applicants').press('Try again').answer('GET', '/in/1/jobs/5/applicants', []);
    expect(page.all('app-person').length).toBe(0);
    expect(page.find('app-empty-state h2')).toBeTruthy();
  }));
});
