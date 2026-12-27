import { nothingElseSent, Page, play, setUp, signIn } from '../../../testing/page';
import { FooterComponent } from '../../footer/footer.component';
import { WelcomeComponent } from '../welcome/welcome.component';
import { ForgotPasswordComponent } from './forgot-password.component';

describe('ForgotPasswordComponent', () => {
  let page: Page;

  beforeEach(() => {
    signIn();
    setUp([{ path: 'forgot-password', component: ForgotPasswordComponent }], [ForgotPasswordComponent, WelcomeComponent, FooterComponent]);
  });

  it('sends a link, and again when it doesn’t arrive', play(() => {
    page = new Page().visit('/forgot-password').type('Email', ' maya@example.com ').press('Send the link').answer('POST', '/forgot-password', null);
    expect(page.text).toContain('If there’s an account for maya@example.com, a link is on its way.');
    page.press('Send it again').refuse('POST', '/forgot-password');
    expect(page.text).toContain('The link wasn’t sent. Please try again in a moment.');
    expect(page.press('Back to sign in').address).toBe('/login');
  }));

  it('asks for an email first', play(() => {
    page = new Page().visit('/forgot-password').press('Send the link');
    expect(page.problemWith('Email')).toBe('Please enter your email');
    nothingElseSent();
  }));

  it('starts with the email someone had typed already', play(() => {
    history.replaceState({ email: 'maya@example.com' }, '');
    page = new Page(ForgotPasswordComponent).settle();
    expect(page.field('Email').value).toBe('maya@example.com');
    history.replaceState(null, '');
  }));
});
