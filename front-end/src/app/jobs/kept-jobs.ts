import { Job } from '../model/job';
import { readStore, writeStore } from '../services/device-store';
import { companyOf, isOpen } from './job-facts';

/** What the feed says about the last job a member applied to. */
export interface Application {
  id: number;
  title: string;
  company: string;
  open: boolean;
}

export const savedJobs = (userId: number): number[] => readStore('saved-jobs', userId, []);
export const keepSavedJobs = (userId: number, ids: number[]): void => writeStore('saved-jobs', userId, ids);

export const lastApplication = (userId: number): Application => readStore('application', userId, null);
export const keepApplication = (userId: number, job: Job): void =>
  writeStore('application', userId, job && { id: job.id, title: job.title, company: companyOf(job), open: isOpen(job) });
