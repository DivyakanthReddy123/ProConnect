import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { sent } from '../../testing/page';
import { job, person } from '../../testing/samples';
import { JobsService } from './jobs.service';

describe('JobsService', () => {
  const designer = job(5, 'Designer');
  let api: JobsService;
  let found: string[];

  beforeEach(() => {
    TestBed.configureTestingModule({ providers: [provideHttpClient(), provideHttpClientTesting()] });
    api = TestBed.inject(JobsService);
  });

  it('gets the latest, the recommended and the recruiter’s own jobs', () => {
    api.getJobs(1).subscribe((jobs) => found = jobs.map((each) => each.title));
    sent('GET', '/in/1/jobs').flush([designer]);
    expect(found).toEqual(['Designer']);

    api.getRecommendedJobs(1).subscribe((jobs) => found = jobs.map((each) => each.title));
    sent('GET', '/in/1/recommended-jobs').flush([]);
    expect(found).toEqual([]);

    api.getRecruiterJobs(1).subscribe((jobs) => found = jobs.map((each) => each.title));
    sent('GET', '/in/1/recruiter/jobs').flush([designer]);
    expect(found).toEqual(['Designer']);
  });

  it('gets one job, applies for it and gets its applicants', () => {
    api.getJob(5, 1).subscribe((opening) => found = [opening.title]);
    sent('GET', '/in/1/jobs/5').flush(designer);
    expect(found).toEqual(['Designer']);

    api.apply(5, 1).subscribe();
    sent('PUT', '/in/1/jobs/make-application/5').flush(designer);

    api.getApplicants(1, 5).subscribe((people) => found = people.map((each) => each.name));
    sent('GET', '/in/1/jobs/5/applicants').flush([person(2, 'Priya Nair')]);
    expect(found).toEqual(['Priya']);
  });

  it('saves a job and lets go of it', () => {
    api.save(5, 1, true).subscribe();
    expect(sent('PUT', '/in/1/jobs/5/saved').request.body).toEqual({});
    api.save(5, 1, false).subscribe();
    expect(sent('DELETE', '/in/1/jobs/5/saved').request.body).toBeNull();
  });

  it('publishes, changes and deletes a job', () => {
    api.addJob(designer, 1).subscribe();
    expect(sent('POST', '/in/1/new-job').request.body).toBe(designer);

    api.updateJob(1, 5, { status: 'CLOSED' }).subscribe();
    expect(sent('PUT', '/in/1/jobs/5').request.body).toEqual({ status: 'CLOSED' });

    api.deleteJob(1, 5).subscribe();
    sent('DELETE', '/in/1/jobs/5').flush(null);
  });
});
