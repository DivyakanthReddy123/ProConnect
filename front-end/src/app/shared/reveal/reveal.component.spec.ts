import { ChangeDetectionStrategy, Component } from '@angular/core';
import { Page, play, setUp } from '../../../testing/page';

@Component({ template: '<app-reveal><input type="password" aria-label="Password"></app-reveal>', changeDetection: ChangeDetectionStrategy.Eager, standalone: false })
class PasswordComponent {}

describe('RevealComponent', () => {
  it('shows what you typed and hides it again', play(() => {
    setUp([], [PasswordComponent]);
    const page = new Page(PasswordComponent).settle().type('Password', 'a password').press('Show the password');
    expect(page.field('Password').type).toBe('text');
    page.press('Hide the password');
    expect(page.field('Password').type).toBe('password');
    expect(page.field('Password').value).toBe('a password');
  }));
});
