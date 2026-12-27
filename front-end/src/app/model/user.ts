import { Picture } from './picture';
import { Role } from './role';
import { SkillsAndExperience } from './skills-experience';
import { Connection } from './connection';
import { Job } from './job';

export class User {
  id: number;
  name: string;
  surname: string;
  username: string;
  password: string;
  passwordConfirm: string;
  signupRole: string;
  roles: Array<Role> = new Array<Role>();
  phoneNumber: string;
  profilePicture: Picture;
  city: string;
  currentJob: string;
  currentCompany: string;
  usersFollowing:  Array<Connection> = new Array<Connection>();
  userFollowedBy:  Array<Connection> = new Array<Connection>();
  /** On someone else's profile: how many people they know, and how many of those I know too. */
  connections: number;
  shared: number;
  education: Array <SkillsAndExperience> = new Array <SkillsAndExperience>();
  workExperience: Array <SkillsAndExperience> = new Array <SkillsAndExperience>();
  skills: Array <SkillsAndExperience> = new Array <SkillsAndExperience>();
  website: string;
  twitter: string;
  github: string;
  jobsCreated: Array <Job> = new Array <Job>();
  /** On my own record: the last job I applied for, and the latest one anyone can apply for. */
  lastApplication: Job;
  newestJob: Job;

}
