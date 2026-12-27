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

export interface Suggestion {
  user: User;
  /** How many of my connections know this person. */
  shared: number;
}

/** People my connections know and I do not, the best known first. */
export function peopleToMeet(me: User, network: User[]): Suggestion[] {
  const found = new Map<number, Suggestion>();
  network.forEach((friend) => {
    const known = [
      ...(friend.usersFollowing || []).filter((link) => link.isAccepted).map((link) => link.userFollowed),
      ...(friend.userFollowedBy || []).filter((link) => link.isAccepted).map((link) => link.userFollowing)
    ];
    known.filter((user) => user && user.id !== me.id).forEach((user) => {
      const already = found.get(user.id);
      found.set(user.id, { user, shared: already ? already.shared + 1 : 1 });
    });
  });
  const mine = new Set(network.map((friend) => friend.id));
  return Array.from(found.values())
    .filter(({ user }) => !mine.has(user.id) && linkBetween(me, user.id).state === 'none')
    .sort((a, b) => b.shared - a.shared || fullName(a.user).localeCompare(fullName(b.user)));
}

/** The people with every word at the start of a name, their work or city, or whose name is one slip of the finger away. */
export function matchPeople(people: User[], query: string): User[] {
  const words = plain(query).split(' ').filter(Boolean);
  const unique = Array.from(new Map(people.map((user): [number, User] => [user.id, user])).values());
  const about = (user: User): string =>
    ` ${plain([user.name, user.surname, user.currentJob, user.currentCompany, user.city].filter(Boolean).join(' '))}`;

  const exact = unique.filter((user) => words.every((word) => about(user).indexOf(` ${word}`) !== -1));
  const found = exact.length ? exact : unique.filter((user) =>
    words.every((word) => word.length > 3 && plain(fullName(user)).split(' ').some((part) => oneSlip(word, part))));
  return found.sort((a, b) => fullName(a).localeCompare(fullName(b)));
}

/** Lower case words without accents, so "jose" finds "José". */
const plain = (value: string): string =>
  text(value).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^\p{L}\p{N}]+/gu, ' ').trim();

/** True when one letter was added, left out, changed or swapped with the next. */
function oneSlip(a: string, b: string): boolean {
  let start = 0;
  while (start < a.length && a[start] === b[start]) {
    start++;
  }
  const [left, right] = [a.slice(start), b.slice(start)];
  return left.slice(1) === right || left === right.slice(1) || left.slice(1) === right.slice(1)
    || (left.length > 1 && left[0] === right[1] && left[1] === right[0] && left.slice(2) === right.slice(2));
}

/** The people I am connected with, by name. */
export function connectionsOf(me: User): User[] {
  const accepted = [
    ...(me.usersFollowing || []).filter((link) => link.isAccepted).map((link) => link.userFollowed),
    ...(me.userFollowedBy || []).filter((link) => link.isAccepted).map((link) => link.userFollowing)
  ].filter(Boolean);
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
