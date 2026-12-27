import { Job } from '../model/job';
import { day } from '../shared/dates';

const has = (job: Job, word: string): boolean => everything(job).indexOf(word) !== -1;
const everything = (job: Job): string =>
  [job.title, companyOf(job), job.location, job.jobType, job.workMode, job.experienceRequired, job.skillsRequired, job.description]
    .filter(Boolean).join(' ').toLowerCase();

/** Goes by the type the recruiter picked, or by the words of the post when there is none. */
const isType = (job: Job, type: string, words: string[]): boolean =>
  job.jobType ? job.jobType.toLowerCase().indexOf(type) !== -1 : words.some((word) => has(job, word));

export interface JobFilter {
  name: string;
  /** Always offered; the others only when a job would match. */
  usual: boolean;
  fits: (job: Job, saved: number[]) => boolean;
}

export const FILTERS: JobFilter[] = [
  { name: 'All', usual: true, fits: () => true },
  { name: 'Full-time', usual: true, fits: (job) => isType(job, 'full', ['full', 'sde', 'engineer']) },
  { name: 'Internships', usual: true, fits: (job) => isType(job, 'intern', ['intern']) },
  { name: 'Remote', usual: true, fits: (job) => /remote/i.test(`${job.workMode} ${job.location}`) },
  { name: 'Research', usual: false, fits: (job) => has(job, 'research') },
  { name: 'Volunteer', usual: false, fits: (job) => has(job, 'volunteer') },
  { name: 'Saved', usual: true, fits: (job, saved) => saved.indexOf(job.id) !== -1 }
];

export const matchesSearch = (job: Job, query: string): boolean =>
  query.toLowerCase().split(/\s+/).filter(Boolean).every((word) => has(job, word));

/** Jobs from before there was a status count as open, as they do on the server. */
export const isOpen = (job: Job): boolean => !job.status || job.status.toUpperCase() === 'ACTIVE';

export const isMine = (job: Job, userId: number): boolean => !!job.userMadeBy && job.userMadeBy.id === userId;

export const hasApplied = (job: Job, userId: number): boolean => (job.usersApplied || []).some((user) => user.id === userId);

/** Who is hiring, with the recruiter's own company as the fallback. */
export function companyOf(job: Job): string {
  return (job.companyName || (job.userMadeBy && job.userMadeBy.currentCompany) || '').trim();
}

export const placeOf = (job: Job): string => [companyOf(job), job.location].filter(Boolean).join(', ');
export const typeOf = (job: Job): string => [job.jobType, job.workMode].filter(Boolean).join(', ');

/** The short facts of a job, without the ones the recruiter left empty. */
export function factsOf(job: Job): { name: string; value: string }[] {
  return [
    { name: 'Pay', value: job.salary },
    { name: 'Location', value: job.location },
    { name: 'Type', value: typeOf(job) },
    { name: 'Applicants', value: String((job.usersApplied || []).length) },
    { name: 'Experience', value: job.experienceRequired },
    { name: 'Openings', value: job.numberOfOpenings > 1 ? String(job.numberOfOpenings) : '' },
    { name: 'Apply by', value: day(job.applicationDeadline) }
  ].filter((fact) => fact.value);
}
