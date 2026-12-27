import { Connection } from '../model/connection';
import { User } from '../model/user';

const text = (value: string): string => (value || '').trim();

export function fullName(user: User): string {
  return user ? [text(user.name), text(user.surname)].filter(Boolean).join(' ') : '';
}

/** What someone does and where, or the best we know about them. */
export function roleLine(user: User): string {
  if (!user) {
    return '';
  }
  return [text(user.currentJob), text(user.currentCompany)].filter(Boolean).join(', ') || text(user.city) || 'ProConnect member';
}

export function initials(name: string): string {
  const words = text(name).split(/\s+/).filter(Boolean);
  const letters = words.length > 1 ? [words[0], words[words.length - 1]] : words;
  return letters.map((word) => word.charAt(0).toUpperCase()).join('');
}

export type LinkState = 'self' | 'connected' | 'sent' | 'received' | 'none';

export interface Link {
  state: LinkState;
  /** The connection to accept when the other person asked first. */
  connectionId?: number;
}

/** Where two people stand, read from the connections on my own record. */
export function linkBetween(me: User, otherId: number): Link {
  if (!me || me.id === otherId) {
    return { state: 'self' };
  }
  const sent = (me.usersFollowing || []).filter((link) => link.userFollowed && link.userFollowed.id === otherId);
  const received = (me.userFollowedBy || []).filter((link) => link.userFollowing && link.userFollowing.id === otherId);
  if ([...sent, ...received].some((link) => link.isAccepted)) {
    return { state: 'connected' };
  }
  if (received.length) {
    return { state: 'received', connectionId: received[0].id };
  }
  return { state: sent.length ? 'sent' : 'none' };
}

/** The person at the other end of a link from me. */
export const otherIn = (link: Connection, me: number): User =>
  link.userFollowing && link.userFollowing.id !== me ? link.userFollowing : link.userFollowed;

/** The people I am connected with, by name. */
export function connectionsOf(me: User): User[] {
  const accepted = [...(me.usersFollowing || []), ...(me.userFollowedBy || [])]
    .filter((link) => link.isAccepted).map((link) => otherIn(link, me.id));
  const unique = Array.from(new Map(accepted.map((user): [number, User] => [user.id, user])).values());
  return unique.sort((a, b) => fullName(a).localeCompare(fullName(b)));
}

/** The people waiting for my answer, the latest first. */
export function requestsTo(me: User): User[] {
  return (me.userFollowedBy || [])
    .filter((link) => !link.isAccepted && link.userFollowing)
    .sort((a, b) => b.id - a.id)
    .map((link) => link.userFollowing);
}
