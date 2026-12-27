import { job, person } from '../../testing/samples';
import { companyOf, factsOf, FILTERS, isMine, isOpen, matchesSearch } from './job-facts';

describe('job facts', () => {
  const daniel = person(7, 'Daniel Osei', { currentCompany: 'Northwind' });
  const designer = job(1, 'Product designer', {
    jobType: 'Full-time', workMode: 'Hybrid', location: 'Boston', salary: '$90k', numberOfOpenings: 1, applicationDeadline: '2026-03-01',
    userMadeBy: daniel, applicants: 1, description: 'Design tools for nurses'
  });

  it('filters by what the recruiter picked, or by the words of an older post', () => {
    const fits = (name: string, opening = designer) => FILTERS.find((filter) => filter.name === name).fits(opening);
    expect(fits('Full-time')).toBeTrue();
    expect(fits('Internships')).toBeFalse();
    expect(fits('Internships', job(2, 'Summer intern'))).toBeTrue();
    expect(fits('Internships', job(3, 'Engineer', { jobType: 'Full-time', description: 'Lead our interns' }))).toBeFalse();
    expect(fits('Remote')).toBeFalse();
    expect(fits('Remote', job(4, 'Writer', { location: 'Remote, US' }))).toBeTrue();
    expect([fits('Saved'), fits('Saved', { ...designer, saved: true })]).toEqual([false, true]);
  });

  it('finds a job by any of its words, in any order', () => {
    expect(matchesSearch(designer, 'boston designer')).toBeTrue();
    expect(matchesSearch(designer, 'northwind')).toBeTrue();
    expect(matchesSearch(designer, 'designer paris')).toBeFalse();
    expect(matchesSearch(designer, '')).toBeTrue();
  });

  it('knows whether a job is open or mine', () => {
    expect(isOpen(designer)).toBeTrue();
    expect(isOpen(job(2, 'Older post', { status: null }))).toBeTrue();
    expect(isOpen(job(3, 'Filled', { status: 'CLOSED' }))).toBeFalse();
    expect([isMine(designer, 7), isMine(designer, 8)]).toEqual([true, false]);
  });

  it('names the company of the recruiter when the job has none', () => {
    expect(companyOf(designer)).toBe('Northwind');
    expect(companyOf(job(2, 'Nurse', { companyName: 'Lumen Health', userMadeBy: daniel }))).toBe('Lumen Health');
    expect(companyOf(job(3, 'Nurse'))).toBe('');
  });

  it('lists only the facts there are', () => {
    expect(factsOf(designer).map((fact) => `${fact.name}: ${fact.value}`)).toEqual([
      'Pay: $90k', 'Location: Boston', 'Type: Full-time, Hybrid', 'Applicants: 1', 'Apply by: Mar 1, 2026'
    ]);
  });
});
