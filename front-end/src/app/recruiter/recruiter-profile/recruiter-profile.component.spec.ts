import { Page, play, sent, setUp, signIn, toast } from '../../../testing/page';
import { person } from '../../../testing/samples';
import { RecruiterTabsComponent } from '../recruiter-tabs/recruiter-tabs.component';
import { RecruiterProfileComponent } from './recruiter-profile.component';

describe('RecruiterProfileComponent', () => {
  let page: Page;

  const open = () => {
    signIn(1, 'RECRUITER');
    setUp([{ path: 'recruiter/profile', component: RecruiterProfileComponent }], [RecruiterProfileComponent, RecruiterTabsComponent]);
    page = new Page().visit('/recruiter/profile').load(person(1, 'Daniel Osei', { currentCompany: 'Northwind', github: 'Logistics' }));
  };

  it('keeps the industry and the company page where the server expects them', play(() => {
    open();
    expect(page.field('Industry').value).toBe('Logistics');
    page.type('Company page', 'northwind.example/about').press('Save');
    const request = sent('PUT', '/in/1/editJob');
    expect(request.request.body).toEqual(jasmine.objectContaining({ id: 1, currentCompany: 'Northwind', github: 'Logistics', twitter: 'northwind.example/about' }));
    request.flush(null);
    page.settle();
    expect(toast()).toBe('Company profile saved');
  }));

  it('can be tried again when the details didn’t load', play(() => {
    signIn(1, 'RECRUITER');
    setUp([{ path: 'recruiter/profile', component: RecruiterProfileComponent }], [RecruiterProfileComponent, RecruiterTabsComponent]);
    page = new Page().visit('/recruiter/profile').refuse('GET', '/in/1');
    expect(page.text).toContain('Your details didn’t load');
    page.press('Try again').answer('GET', '/in/1', person(1, 'Daniel Osei', { currentCompany: 'Northwind' }));
    expect(page.field('Company').value).toBe('Northwind');
  }));

  it('says when it wasn’t saved', play(() => {
    open();
    page.press('Save').refuse('PUT', '/in/1/editJob');
    expect(page.text).toContain('This wasn’t saved. Please try again.');
  }));
});
