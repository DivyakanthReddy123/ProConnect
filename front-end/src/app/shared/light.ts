import { Chat } from '../model/chat';
import { Connection } from '../model/connection';
import { Job } from '../model/job';
import { Message } from '../model/message';
import { Notification } from '../model/notification';
import { Post } from '../model/post';
import { User } from '../model/user';
import { oldestFirst } from './dates';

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

/** A conversation in the order it was written, with only the id of who wrote what. */
export function lightChat(chat: Chat): Chat {
  return {
    id: chat.id,
    timestamp: chat.timestamp,
    users: (chat.users || []).map(lightUser),
    messages: (chat.messages || []).map(lightMessage).sort(oldestFirst)
  } as Chat;
}

export function lightMessage(message: Message): Message {
  const { id, content, timestamp, userMadeBy } = message;
  return { id, content, timestamp, userMadeBy: { id: userMadeBy && userMadeBy.id } } as Message;
}

/** An alert with only the names, words and ids it needs. */
export function lightNotification(note: Notification): Notification {
  const about = (post: Post) => post && { id: post.id, content: post.content };
  const { id, isShown, type, new_comment, new_interest, new_job } = note;
  return {
    id, isShown, type,
    new_comment: new_comment && { ...new_comment, userMadeBy: lightUser(new_comment.userMadeBy), post: about(new_comment.post) },
    new_interest: new_interest && { ...new_interest, userMadeBy: lightUser(new_interest.userMadeBy), post: about(new_interest.post) },
    new_job: new_job && lightJob(new_job)
  } as Notification;
}
