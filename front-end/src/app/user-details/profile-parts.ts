import { SkillsAndExperience } from '../model/skills-experience';
import { User } from '../model/user';
import { IconName } from '../shared/icon/icon.component';

/** One section of a profile and the words for adding to it. */
export interface ProfilePart {
  type: 'EXPERIENCE' | 'EDUCATION' | 'SKILL';
  list: 'workExperience' | 'education' | 'skills';
  heading: string;
  icon: IconName;
  /** What the owner reads while the section is empty. */
  nothing: string;
  action: string;
  label: string;
  example: string;
  /** Who sees a private entry. */
  secret: string;
  added: string;
}

export const PROFILE_PARTS: ProfilePart[] = [
  {
    type: 'EXPERIENCE', list: 'workExperience', heading: 'Experience', icon: 'jobs', nothing: 'Add the jobs and projects you’re proud of.',
    action: 'Add experience', label: 'What you did, where and when', example: 'Product designer at Lumen Health, 2021 to today',
    secret: 'Only you', added: 'Experience added'
  },
  {
    type: 'EDUCATION', list: 'education', heading: 'Education', icon: 'school', nothing: 'Add a school, a degree or a course.',
    action: 'Add education', label: 'What you studied and where', example: 'BSc in biology, Eastbridge University',
    secret: 'Only you', added: 'Education added'
  },
  {
    type: 'SKILL', list: 'skills', heading: 'Skills', icon: 'spark', nothing: 'Add what you’re good at, so the right jobs find you.',
    action: 'Add a skill', label: 'Your skill', example: 'Data analysis',
    secret: 'You and your connections', added: 'Skill added'
  }
];

/** What this visitor may see, in the order it was added. Private skills are shared with connections. */
export function visibleEntries(person: User, part: ProfilePart, mine: boolean, connected: boolean): SkillsAndExperience[] {
  return (person[part.list] || [])
    .filter((entry) => mine || entry.isPublic === 1 || (part.type === 'SKILL' && connected))
    .sort((a, b) => (a.id || Infinity) - (b.id || Infinity));
}

export const isRecruiter = (person: User): boolean => (person.roles || []).some((role) => role.name === 'RECRUITER');

/** A way to find someone elsewhere, or a plain fact when there is no address. */
export interface ContactLine {
  name: string;
  text: string;
  address?: string;
}

/** Recruiters keep their company page and industry where others keep Twitter and GitHub. */
export function contactOf(person: User): ContactLine[] {
  const { username, website, github, twitter } = person;
  const recruiter = isRecruiter(person);
  return [
    { name: 'Email', text: username, address: `mailto:${username}` },
    website && { name: 'Website', text: shortAddress(website), address: addressOf(website) },
    github && (recruiter ? { name: 'Industry', text: github } : { name: 'GitHub', text: shortAddress(github), address: addressOf(github, 'https://github.com/') }),
    twitter && (recruiter
      ? { name: 'Company page', text: shortAddress(twitter), address: addressOf(twitter) }
      : { name: 'Twitter', text: shortAddress(twitter), address: addressOf(twitter, 'https://twitter.com/') })
  ].filter(Boolean);
}

const isAddress = (text: string): boolean => /^https?:\/\//i.test(text);

/** A full address for what someone typed: an address, a site without https, or just their name on GitHub or Twitter. */
export function addressOf(value: string, site = ''): string {
  const text = value.trim().replace(/^@/, '');
  if (isAddress(text)) {
    return text;
  }
  return site && !/[./]/.test(text) ? site + text : `https://${text}`;
}

/** The same without the parts nobody reads. */
export const shortAddress = (value: string): string => value.trim().replace(/^https?:\/\/(www\.)?/i, '').replace(/\/$/, '');
