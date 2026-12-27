import { TestBed } from '@angular/core/testing';
import { nothingElseSent, Page, play, sent, setUp, signIn } from '../../../testing/page';
import { AuthenticationService } from '../../authentication.service';
import { FooterComponent } from '../../footer/footer.component';
import { WelcomeComponent } from '../welcome/welcome.component';
import { ResetPasswordComponent } from './reset-password.component';

describe('ResetPasswordComponent', () => {
  let page: Page;
  let startOver: jasmine.Spy;

  beforeEach(() => {
    // Someone can be signed in and still not know their password
    signIn(1, 'PROFESSIONAL');
    setUp([{ path: 'reset-password', component: ResetPasswordComponent }], [ResetPasswordComponent, WelcomeComponent, FooterComponent]);
    startOver = spyOn(TestBed.inject(AuthenticationService), 'startOver');
  });
  const fillIn = (next: string, again = next) => page = new Page().visit('/reset-password?token=abc').type('New password', next).type('New password again', again);

  it('saves the new password and leads to the sign-in page', play(() => {
    fillIn('a new password').press('Save password');
    const request = sent('POST', '/reset-password');
    expect(request.request.body).toEqual({ token: 'abc', newPassword: 'a new password', passwordConfirm: 'a new password' });
    request.flush(null);
    expect(localStorage.getItem('userDetails')).toBeNull();
    expect(startOver).toHaveBeenCalledOnceWith('/login?changed=true');
  }));

  it('offers a new link when this one is too old', play(() => {
    fillIn('a new password').press('Save password').refuse('POST', '/reset-password', 400, 'This link doesn’t work anymore.');
    expect(page.text).toContain('This link doesn’t work anymore. Ask for a new one');
    expect(page.press('Ask for a new one').address).toBe('/forgot-password');
    expect(startOver).not.toHaveBeenCalled();
  }));

  it('checks the password before it sends anything', play(() => {
    fillIn('short').press('Save password');
    expect(page.problemWith('New password')).toBe('Use 8 characters or more');
    fillIn('a new password', 'another password').press('Save password');
    expect(page.problemWith('New password again')).toBe('The two passwords are different');
    nothingElseSent();
  }));

  it('needs the link from the email', play(() => {
    expect(new Page().visit('/reset-password').address).toBe('/forgot-password');
  }));
});
