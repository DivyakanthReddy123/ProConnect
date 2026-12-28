import { TestBed } from '@angular/core/testing';
import { AnotherPageComponent, nothingElseSent, Page, play, setUp, signIn, toast } from '../testing/page';
import { person } from '../testing/samples';
import { AppComponent } from './app.component';
import { AuthenticationService } from './authentication.service';
import { NavbarComponent } from './navbar/navbar.component';

describe('AppComponent', () => {
  const alert = window.alert;
  /** What went wrong with the code of the jobs page. */
  let problem: Error;
  const open = (address: string): Page => {
    setUp([
      { path: 'login', component: AnotherPageComponent, data: { title: 'Sign in' } },
      { path: 'feed', component: AnotherPageComponent, data: { title: 'Home' } },
      { path: 'jobs', loadChildren: () => Promise.reject(problem) }
    ], [AppComponent, NavbarComponent]);
    return new Page(AppComponent).visit(address);
  };

  afterEach(() => window.alert = alert);

  it('shows members the menu, and names the page in the title', play(() => {
    signIn(1, 'PROFESSIONAL');
    const page = open('/feed').answer('GET', '/in/1', person(1, 'Maya Rao'));
    expect(page.find('app-navbar').textContent).toContain('Maya Rao');
    expect(document.title).toBe('Home | ProConnect');
  }));

  it('leaves the menu out where people sign in', play(() => {
    signIn();
    const page = open('/login');
    expect(page.find('app-navbar')).toBeNull();
    expect(document.title).toBe('Sign in | ProConnect');
    nothingElseSent();
  }));

  it('starts reading at the new page after a link', play(() => {
    signIn();
    const page = open('/login').visit('/elsewhere');
    expect(document.activeElement).toBe(page.find('#page'));
    expect(document.title).toBe('ProConnect');
  }));

  // As Chrome, Firefox and Safari put it
  [
    'Failed to fetch dynamically imported module: http://localhost/jobs.js',
    'error loading dynamically imported module: http://localhost/jobs.js',
    'Importing a module script failed.',
    '\'text/html\' is not a valid JavaScript MIME type for module script \'http://localhost/jobs.js\'.'
  ].forEach((words) => it(`says so when a page does not arrive: ${words}`, play(() => {
    signIn();
    const page = open('/login');
    problem = new TypeError(words);
    expect(() => page.visit('/jobs')).toThrowError(new RegExp(words.slice(0, 20)));
    expect(toast()).toBe('That page didn’t open. Please reload and try again.');
  })));

  it('hears about signing in or out in another tab', play(() => {
    signIn();
    open('/login');
    const follow = spyOn(TestBed.inject(AuthenticationService), 'followOtherTabs');
    window.dispatchEvent(new StorageEvent('storage'));
    expect(follow).toHaveBeenCalled();
  }));

  it('says what a page alerts in a message on the page', play(() => {
    signIn();
    open('/login');
    window.alert('Please check your photo');
    expect(toast()).toBe('Please check your photo');
  }));
});
