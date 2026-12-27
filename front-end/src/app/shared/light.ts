import { Connection } from '../model/connection';
import { Job } from '../model/job';
import { Post } from '../model/post';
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

/** A person along with who they know. */
export function lightNeighbor(user: User): User {
  const link = (connection: Connection): Connection => ({
    id: connection.id,
    isAccepted: connection.isAccepted,
    userFollowed: lightUser(connection.userFollowed),
    userFollowing: lightUser(connection.userFollowing)
  });
  return {
    ...lightUser(user),
    usersFollowing: (user.usersFollowing || []).map(link),
    userFollowedBy: (user.userFollowedBy || []).map(link)
  } as User;
}

/** A person with everything their profile shows. */
export function lightProfile(user: User): User {
  const { website, github, twitter, workExperience, education, skills } = user;
  return { ...lightNeighbor(user), website, github, twitter, workExperience, education, skills } as User;
}

export function lightPost(post: Post): Post {
  const { id, content, timestamp, owner, comments, interestReactions, pictures } = post;
  return {
    id, content, timestamp,
    owner: lightUser(owner),
    pictures: pictures || [],
    comments: (comments || []).map((comment) => ({
      id: comment.id, content: comment.content, timestamp: comment.timestamp, userMadeBy: lightUser(comment.userMadeBy)
    })),
    interestReactions: (interestReactions || []).map((like) => ({ id: like.id, userMadeBy: lightUser(like.userMadeBy) }))
  } as Post;
}

export function lightJob(job: Job): Job {
  return {
    ...job,
    recommendedTo: undefined,
    userMadeBy: lightUser(job.userMadeBy),
    usersApplied: (job.usersApplied || []).map(lightUser)
  } as Job;
}
