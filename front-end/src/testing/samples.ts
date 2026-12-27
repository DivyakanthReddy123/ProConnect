import { Chat } from '../app/model/chat';
import { Connection } from '../app/model/connection';
import { Job } from '../app/model/job';
import { Message } from '../app/model/message';
import { Post } from '../app/model/post';
import { Role } from '../app/model/role';
import { User } from '../app/model/user';

/** Made-up people, posts and jobs, with only what a spec is about. */

export function person(id: number, fullName: string, more: Partial<User> = {}): User {
  const [name, surname] = fullName.split(' ');
  return {
    id, name, surname, roles: [role('PROFESSIONAL')], usersFollowing: [], userFollowedBy: [], workExperience: [], education: [], skills: [], ...more
  } as User;
}

export const role = (name: string): Role => ({ name } as Role);

/** What the server says about two people, the one who asked first. */
export const link = (id: number, userFollowing: User, userFollowed: User, isAccepted = false): Connection => ({ id, isAccepted, userFollowing, userFollowed });
/** I asked them. */
export const asked = (id: number, userFollowed: User, isAccepted = false): Connection => ({ id, isAccepted, userFollowed } as Connection);
/** They asked me. */
export const askedBy = (id: number, userFollowing: User, isAccepted = false): Connection => ({ id, isAccepted, userFollowing } as Connection);

export const job = (id: number, title: string, more: Partial<Job> = {}): Job =>
  ({ id, title, status: 'ACTIVE', timestamp: at(id), applicants: 0, applied: false, saved: false, ...more } as Job);

export const post = (id: number, content: string, owner: User, more: Partial<Post> = {}): Post =>
  ({ id, content, owner, timestamp: at(id), comments: [], commentCount: more.comments?.length || 0, pictures: [], likes: 0, liked: false, ...more });

export const message = (id: number, content: string, from: User, timestamp = at(id), chatId = 0): Message =>
  ({ id, chatId, content, timestamp, userMadeBy: { id: from.id } });

export const chat = (id: number, users: User[], messages: Message[], unread = false): Chat =>
  ({ id, users, unread, timestamp: at(0), messages: messages.map((each) => ({ ...each, chatId: id })) });

/** A photo small enough to go as it is. */
export const photo = (name = 'me.png', type = 'image/png'): File => new File([name], name, { type });

/** A time in the past; higher numbers are later. */
export function at(minute: number): Date {
  return new Date(2026, 0, 5, 9, minute);
}
