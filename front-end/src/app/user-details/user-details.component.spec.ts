import { nothingElseSent, Page, play, sent, setUp, signIn, toast } from '../../testing/page';
import { asked, link, person } from '../../testing/samples';
import { SkillsAndExperience } from '../model/skills-experience';
import { UserDetailsComponent } from './user-details.component';

describe('UserDetailsComponent', () => {
  const entry = (id: number, description: string, isPublic: number) => ({ id, description, isPublic } as SkillsAndExperience);
  const tomas = person(3, 'Tomas Berg');
  const me = person(1, 'Maya Rao', {
    username: 'maya@example.com', currentJob: 'Designer', currentCompany: 'Fable Studio', city: 'Boston', website: 'maya.example',
    usersFollowing: [asked(9, tomas, true)], skills: [entry(1, 'Research', 0)]
  });
  const priya = person(2, 'Priya Nair', {
    username: 'priya@example.com', connections: 3, shared: 1, workExperience: [entry(2, 'Northwind', 1)]
  });
  let page: Page;

  const open = (id: number) => {
    signIn(1, 'PROFESSIONAL');
    setUp([{ path: 'users/:id', component: UserDetailsComponent }], [UserDetailsComponent]);
    page = new Page().visit(`/users/${id}`).load(me);
  };

  it('shows someone else what they share, and how to reach them', play(() => {
    open(2);
    page.answer('GET', '/in/1/user-profile/2', priya);
    expect(page.find('h1').textContent).toBe('Priya Nair');
    expect(page.text).toContain('3 connections, 1 shared');
    expect(page.texts('h2')).toEqual(['Experience', 'Contact']);
    expect(page.text).toContain('Northwind');
    expect(page.control('Connect with Priya Nair')).toBeTruthy();
    expect(page.control('Edit profile')).toBeUndefined();
  }));

  it('shows more of someone once we are connected', play(() => {
    open(2);
    page.answer('GET', '/in/1/user-profile/2', priya).press('Connect with Priya Nair').answer('PUT', '/in/1/new-connection/2', link(10, priya, me, true));
    page.answer('GET', '/in/1/user-profile/2', { ...priya, skills: [entry(4, 'Negotiation', 0)] });
    expect(page.texts('.skills li')).toEqual(['Negotiation']);
    expect(page.control('Message Priya Nair')).toBeTruthy();
  }));

  it('says when someone is not here', play(() => {
    open(99);
    page.refuse('GET', '/in/1/user-profile/99', 404);
    expect(page.find('h2').textContent).toBe('This profile isn’t here');
  }));

  it('changes my own profile in place', play(() => {
    open(1);
    expect(page.texts('.skills li')).toEqual(['ResearchYou and your connections']);
    page.press('Edit profile').type('Job title', 'Lead designer').type('Website', '').press('Save');
    const request = sent('PUT', '/in/1/editJob');
    expect(request.request.body).toEqual(jasmine.objectContaining({ id: 1, currentJob: 'Lead designer', city: 'Boston', website: '', github: '' }));
    request.flush(null);
    page.settle();
    expect(page.find('.lead').textContent).toBe('Lead designer, Fable Studio');
    expect(toast()).toBe('Profile updated');
  }));

  it('can be tried again when my own profile didn’t load', play(() => {
    signIn(1, 'PROFESSIONAL');
    setUp([{ path: 'users/:id', component: UserDetailsComponent }], [UserDetailsComponent]);
    page = new Page().visit('/users/1').refuse('GET', '/in/1');
    expect(page.text).toContain('The profile didn’t load');
    page.press('Try again').answer('GET', '/in/1', me);
    expect(page.find('h1').textContent).toBe('Maya Rao');
    // Changes to my own record stay off someone else's page
    page.visit('/users/2').answer('GET', '/in/1/user-profile/2', priya).press('Connect with Priya Nair').answer('PUT', '/in/1/new-connection/2', link(10, me, priya));
    expect(page.find('h1').textContent).toBe('Priya Nair');
  }));

  it('adds to my own list when someone else’s profile is open by then', play(() => {
    open(1);
    page.press('Add a skill').type('Your skill', 'Prototyping').press('Save').visit('/users/2');
    page.answer('GET', '/in/1/user-profile/2', priya).answer('PUT', '/in/1/profile/new-info', entry(5, 'Prototyping', 1)).visit('/users/1');
    expect(page.texts('.skills li')).toEqual(['ResearchYou and your connections', 'Prototyping']);
  }));

  it('leaves everything as it was when I cancel', play(() => {
    open(1);
    page.press('Edit profile').type('Job title', 'Astronaut').press('Cancel');
    expect(page.find('.lead').textContent).toBe('Designer, Fable Studio');
    nothingElseSent();
  }));

  it('adds a skill, and keeps the words when that fails', play(() => {
    open(1);
    page.press('Add a skill').type('Your skill', ' Prototyping ').press('Save').refuse('PUT', '/in/1/profile/new-info');
    expect(page.text).toContain('This wasn’t saved. Please try again.');
    page.press('Save');
    const request = sent('PUT', '/in/1/profile/new-info');
    expect(request.request.body).toEqual({ type: 'SKILL', description: 'Prototyping', isPublic: 1 });
    request.flush(entry(5, 'Prototyping', 1));
    page.settle();
    expect(page.texts('.skills li').pop()).toBe('Prototyping');
  }));
});
