import { AnotherPageComponent, Page, play, setUp, signIn } from '../../testing/page';
import { MemberGuard } from './member.guard';

describe('MemberGuard', () => {
  const canActivate = [MemberGuard];
  const open = (address: string): string => {
    setUp([
      { path: 'jobs', canActivate, component: AnotherPageComponent },
      { path: 'recruiter', canActivate, data: { roles: ['RECRUITER', 'ADMIN'] }, component: AnotherPageComponent }
    ], []);
    return new Page().visit(address).address;
  };

  it('lets members in', play(() => {
    signIn(1, 'PROFESSIONAL');
    expect(open('/jobs?job=7')).toBe('/jobs?job=7');
  }));

  it('asks visitors to sign in and remembers where they were going', play(() => {
    signIn();
    expect(open('/jobs?job=7')).toBe('/login?returnUrl=%2Fjobs%3Fjob%3D7');
  }));

  it('opens the pages of a role to those who have it', play(() => {
    signIn(1, 'RECRUITER');
    expect(open('/recruiter')).toBe('/recruiter');
  }));

  it('takes everyone else to their own start page', play(() => {
    signIn(1, 'PROFESSIONAL');
    expect(open('/recruiter')).toBe('/feed');
  }));
});
