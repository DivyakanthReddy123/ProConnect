import { User } from './user';

export interface Job {
  id: number;
  title: string;
  description: string;
  timestamp: Date;
  companyName: string;
  location: string;
  jobType: string;
  experienceRequired: string;
  salary: string;
  skillsRequired: string;
  workMode: string;
  numberOfOpenings: number;
  applicationDeadline: string;
  status: string;
  userMadeBy: User;
  /** How many people applied, and whether I am one of them. */
  applicants: number;
  applied: boolean;
  /** I put it aside for later. */
  saved: boolean;
}
