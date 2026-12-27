import { Job } from '../model/job';
import { User } from '../model/user';

/*
 * The server sends every person with most of what belongs to them, many times over in one reply.
 * These keep what the lists show and let the rest go, so a long list stays quick.
 */

export function lightUser(user: User): User {
  if (!user) {
    return null;
  }
  const { id, name, surname, username, city, currentJob, currentCompany, profilePicture, roles } = user;
  return { id, name, surname, username, city, currentJob, currentCompany, profilePicture, roles } as User;
}

/** A person with everything their profile shows. */
export function lightProfile(user: User): User {
  const { website, github, twitter, workExperience, education, skills } = user;
  return { ...lightUser(user), website, github, twitter, workExperience, education, skills } as User;
}

export function lightJob(job: Job): Job {
  return {
    ...job,
    recommendedTo: undefined,
    userMadeBy: lightUser(job.userMadeBy),
    usersApplied: (job.usersApplied || []).map(lightUser)
  } as Job;
}
