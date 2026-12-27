import { Page, play, setUp, signIn } from '../../testing/page';
import { NotFoundComponent } from './not-found.component';

describe('NotFoundComponent', () => {
  const open = (): Page => {
    setUp([{ path: 'nowhere', component: NotFoundComponent }], [NotFoundComponent]);
    return new Page().visit('/nowhere');
  };

  it('shows members the way back', play(() => {
    signIn(1, 'RECRUITER');
    const page = open();
    expect(page.texts('[aria-level="1"]')).toEqual(['This page isn’t here']);
    expect(page.press('Go to your start page').address).toBe('/recruiter/dashboard');
  }));

  it('lets visitors sign in', play(() => {
    signIn();
    expect(open().press('Sign in').address).toBe('/login');
  }));
});
