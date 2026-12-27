import { person, role } from '../../testing/samples';
import { addressOf, contactOf, shortAddress } from './profile-parts';

describe('profile parts', () => {
  it('makes a safe address of whatever someone typed', () => {
    expect(addressOf('https://priya.dev')).toBe('https://priya.dev');
    expect(addressOf(' priya.dev ')).toBe('https://priya.dev');
    expect(addressOf('@priya', 'https://github.com/')).toBe('https://github.com/priya');
    expect(addressOf('github.com/priya', 'https://github.com/')).toBe('https://github.com/priya');
    expect(addressOf('javascript:alert(1)')).toMatch(/^https:/);
    expect(shortAddress('https://www.priya.dev/')).toBe('priya.dev');
  });

  it('reads the same two fields differently for recruiters', () => {
    const links = { username: 'someone@example.com', github: 'Health care', twitter: 'lumen.example/about' };
    const names = (name: string) => contactOf(person(3, 'Ana Diaz', { ...links, roles: [role(name)] })).map((line) => line.name);
    expect(names('PROFESSIONAL')).toEqual(['Email', 'GitHub', 'Twitter']);
    expect(names('RECRUITER')).toEqual(['Email', 'Industry', 'Company page']);
  });
});
