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

  it('changes the email and keeps me signed in', play(() => {
    open();
    page.type('New email', 'rao@example.com').type('Current password', 'a password').press('Change email');
    const request = sent('PUT', '/in/1/settings/change-username');
    expect(request.request.body).toEqual({ id: 1, currentPassword: 'a password', newUsername: 'rao@example.com' });
    request.flush(null, { headers: { Authorization: 'second token' } });
    page.settle();
    expect(JSON.parse(localStorage.getItem('userDetails'))).toEqual({ id: 1, token: 'second token', roles: ['PROFESSIONAL'] });
    expect(page.text).toContain('You sign in with rao@example.com');
    expect(page.field('New email').value).toBe('');
    expect(toast()).toBe('Email changed');
  }));

  it('says which password was wrong', play(() => {
    open();
    page.type('New email', 'rao@example.com').type('Current password', 'a guess').press('Change email');
    page.refuse('PUT', '/in/1/settings/change-username', 400, 'Wrong password!');
    expect(page.problemWith('Current password')).toBe('That isn’t your current password');
    expect(document.activeElement).toBe(page.field('Current password'));
  }));

  it('wants the new password twice', play(() => {
    open();
    page.type('New password', 'one').type('New password again', 'two').press('Change password');
    expect(page.problemWith('New password again')).toBe('The two passwords are different');
    nothingElseSent();
  }));
});
