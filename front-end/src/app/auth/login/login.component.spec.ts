import { nothingElseSent, Page, play, sent, setUp, signIn } from '../../../testing/page';
import { person, role } from '../../../testing/samples';
import { FooterComponent } from '../../footer/footer.component';
import { WelcomeComponent } from '../welcome/welcome.component';
import { LoginComponent } from './login.component';

describe('LoginComponent', () => {
  let page: Page;

  const open = (address = '/login') => {
    setUp([{ path: 'login', component: LoginComponent }], [LoginComponent, WelcomeComponent, FooterComponent]);
    page = new Page().visit(address);
  };
  const fillIn = () => page.type('Email', 'maya@example.com').type('Password', 'a password');
  const accept = (...roles: string[]) => {
    sent('POST', '/login').flush(person(1, 'Maya Rao', { roles: roles.map(role) }), { headers: { Authorization: 'a token' } });
    page.settle();
  };

  beforeEach(() => signIn());

  it('signs in and opens the start page', play(() => {
    open();
    fillIn().press('Sign in');
    accept('RECRUITER', 'PROFESSIONAL');
    expect(JSON.parse(localStorage.getItem('userDetails'))).toEqual({ id: 1, token: 'a token', roles: ['RECRUITER', 'PROFESSIONAL'] });
    expect(page.address).toBe('/recruiter/dashboard');
  }));

  it('returns to the page someone came for', play(() => {
    open('/login?returnUrl=%2Fjobs');
    fillIn().press('Sign in');
    accept('PROFESSIONAL');
    expect(page.address).toBe('/jobs');
  }));

  it('says why someone is here', play(() => {
    open('/login?returnUrl=%2Fjobs');
    expect(page.text).toContain('Please sign in to open that page.');
    page.visit('/elsewhere').visit('/login?returnUrl=%2Fjobs&ended=true');
    expect(page.text).toContain('You’ve been signed out. Sign in again to go on where you were.');
    page.visit('/elsewhere').visit('/login?changed=true');
    expect(page.text).toContain('Your password is changed. Sign in with the new one.');
    page.visit('/elsewhere').visit('/login');
    expect(page.find('.notice')).toBeNull();
  }));

  it('says when the email and password don’t match', play(() => {
    open();
    fillIn().press('Sign in').refuse('POST', '/login', 401, 'Bad credentials');
    expect(page.text).toContain('That email and password don’t match. Please try again.');
    expect(page.control('Sign in').disabled).toBeFalse();
  }));

  it('asks for what is missing before it sends anything', play(() => {
    open();
    page.type('Email', 'maya').press('Sign in');
    expect(page.problemWith('Email')).toBe('Please enter an email like name@example.com');
    expect(page.problemWith('Password')).toBe('Please enter your password');
    nothingElseSent();
  }));

  it('sends members on to their start page', play(() => {
    signIn(1, 'PROFESSIONAL');
    open();
    expect(page.address).toBe('/feed');
  }));
});
