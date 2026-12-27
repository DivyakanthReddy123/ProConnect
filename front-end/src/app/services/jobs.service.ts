import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../environments/environment';
import { Job } from '../model/job';
import { User } from '../model/user';

@Injectable({
  providedIn: 'root'
})
export class JobsService {

  private baseUrl = environment.apiUrl;

  constructor(private http: HttpClient) {}

  addJob(job: Partial<Job>, userId: number): Observable<Job> {
    return this.http.post<Job>(`${this.baseUrl}/in/${userId}/new-job`, job);
  }

  /** The open jobs and those I posted or applied for, the latest first. */
  getJobs(userId: number): Observable<Job[]> {
    return this.http.get<Job[]>(`${this.baseUrl}/in/${userId}/jobs`);
  }

  /** The open jobs, the best match first. */
  getRecommendedJobs(userId: number): Observable<Job[]> {
    return this.http.get<Job[]>(`${this.baseUrl}/in/${userId}/recommended-jobs`);
  }

  /** Any job, also one that is closed by now. */
  getJob(jobId: number, userId: number): Observable<Job> {
    return this.http.get<Job>(`${this.baseUrl}/in/${userId}/jobs/${jobId}`);
  }

  apply(jobId: number, userId: number): Observable<Job> {
    return this.http.put<Job>(`${this.baseUrl}/in/${userId}/jobs/make-application/${jobId}`, {});
  }

  /** Puts a job aside for later, or lets go of it. */
  save(jobId: number, userId: number, saved: boolean): Observable<void> {
    const address = `${this.baseUrl}/in/${userId}/jobs/${jobId}/saved`;
    return saved ? this.http.put<void>(address, {}) : this.http.delete<void>(address);
  }

  getRecruiterJobs(userId: number): Observable<Job[]> {
    return this.http.get<Job[]>(`${this.baseUrl}/in/${userId}/recruiter/jobs`);
  }

  /** Everyone who applied, by name, with the first skills they show to everyone. */
  getApplicants(userId: number, jobId: number): Observable<User[]> {
    return this.http.get<User[]>(`${this.baseUrl}/in/${userId}/jobs/${jobId}/applicants`);
  }

  /** Changes what is given; anything left out stays as it was. */
  updateJob(userId: number, jobId: number, job: Partial<Job>): Observable<Job> {
    return this.http.put<Job>(`${this.baseUrl}/in/${userId}/jobs/${jobId}`, job);
  }

  deleteJob(userId: number, jobId: number): Observable<void> {
    return this.http.delete<void>(`${this.baseUrl}/in/${userId}/jobs/${jobId}`);
  }
}
