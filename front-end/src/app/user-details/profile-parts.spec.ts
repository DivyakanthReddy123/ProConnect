import { person, role } from '../../testing/samples';
import { SkillsAndExperience } from '../model/skills-experience';
import { addressOf, contactOf, PROFILE_PARTS, shortAddress, visibleEntries } from './profile-parts';

describe('profile parts', () => {
  const [experience, , skills] = PROFILE_PARTS;
  const entry = (id: number, description: string, isPublic: number) => ({ id, description, isPublic } as SkillsAndExperience);
  const priya = person(2, 'Priya Nair', {
    workExperience: [entry(2, 'Northwind', 1), entry(1, 'A startup that failed', 0)],
    skills: [entry(3, 'Research', 1), entry(4, 'Juggling', 0)]
  });
  const seen = (part: typeof skills, mine: boolean, connected: boolean) => visibleEntries(priya, part, mine, connected).map((each) => each.description);

  it('shows private entries to nobody else, except skills to connections', () => {
    expect(seen(experience, true, false)).toEqual(['A startup that failed', 'Northwind']);
    expect(seen(experience, false, true)).toEqual(['Northwind']);
    expect(seen(skills, false, true)).toEqual(['Research', 'Juggling']);
    expect(seen(skills, false, false)).toEqual(['Research']);
  });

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
