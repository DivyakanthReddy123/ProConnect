import { nothingElseSent, Page, play, sent, setUp, signIn, toast } from '../../testing/page';
import { person } from '../../testing/samples';
import { FooterComponent } from '../footer/footer.component';
import { UsersettingsComponent } from './usersettings.component';

describe('UsersettingsComponent', () => {
  let page: Page;

  const open = () => {
    signIn(1, 'PROFESSIONAL');
    setUp([{ path: 'settings', component: UsersettingsComponent }], [UsersettingsComponent, FooterComponent]);
    page = new Page().visit('/settings').load(person(1, 'Maya Rao', { username: 'maya@example.com' }));
  };

  it('changes the email', play(() => {
    open();
    page.type('New email', 'rao@example.com').type('Current password', 'a password').press('Change email');
    const request = sent('PUT', '/in/1/settings/change-username');
    expect(request.request.body).toEqual({ id: 1, currentPassword: 'a password', newUsername: 'rao@example.com' });
    request.flush('Successful edit!');
    page.settle();
    expect(page.text).toContain('You sign in with rao@example.com');
    expect(page.field('New email').value).toBe('');
    expect(toast()).toBe('Email changed');
  }));

  it('says when someone else uses the new email', play(() => {
    open();
    page.type('New email', 'ben@example.com').type('Current password', 'a password').press('Change email');
    page.refuse('PUT', '/in/1/settings/change-username', 400, 'Email exists already!');
    expect(page.problemWith('New email')).toBe('Another account uses this email');
    expect(document.activeElement).toBe(page.field('New email'));
    page.type('New email', 'rao@example.com');
    expect(page.problemWith('New email')).toBe('');
  }));

  it('says which password was wrong', play(() => {
    open();
    page.type('New email', 'rao@example.com').type('Current password', 'a guess').press('Change email');
    page.refuse('PUT', '/in/1/settings/change-username', 400, 'Wrong password!');
    expect(page.problemWith('Current password')).toBe('That isn’t your current password');
    expect(document.activeElement).toBe(page.field('Current password'));
  }));

  it('wants a long enough password, twice', play(() => {
    open();
    page.type('New password', 'short').type('New password again', 'shorter').press('Change password');
    expect(page.problemWith('New password')).toBe('Use 8 characters or more');
    expect(page.problemWith('New password again')).toBe('The two passwords are different');
    nothingElseSent();
  }));

  it('changes the password and keeps me signed in here', play(() => {
    open();
    const [, current] = page.all('input[autocomplete=current-password]') as HTMLInputElement[];
    current.value = 'a password';
    current.dispatchEvent(new Event('input'));
    page.type('New password', 'a better one').type('New password again', 'a better one').press('Change password');
    const request = sent('PUT', '/in/1/settings/change-password');
    expect(request.request.body).toEqual({ id: 1, currentPassword: 'a password', newPassword: 'a better one', passwordConfirm: 'a better one' });
    request.flush('Password Changed!', { headers: { Authorization: 'second token' } });
    page.settle();
    expect(JSON.parse(localStorage.getItem('userDetails'))).toEqual({ id: 1, token: 'second token', roles: ['PROFESSIONAL'] });
    expect(toast()).toBe('Password changed');
  }));
});
