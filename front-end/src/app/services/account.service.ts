import { Injectable } from '@angular/core';
import { BehaviorSubject, combineLatest, defer, Observable, of } from 'rxjs';
import { filter, finalize, map, share, switchMap, take, tap, timeout } from 'rxjs/operators';
import { AuthenticationService } from '../authentication.service';
import { Chat } from '../model/chat';
import { Notification } from '../model/notification';
import { User } from '../model/user';
import { UserDetails } from '../model/user-details';
import { newestFirst } from '../shared/dates';
import { lightUser } from '../shared/light';
import { readStore, writeStore } from './device-store';
import { PATIENCE } from './recent.service';
import { UserService } from './user.service';

/** What this member has already looked at, on this device. */
interface Seen {
  notification: number;
  messages: { [chatId: number]: number };
}

export interface Unread {
  notifications: number;
  messages: number;
}

const NOTHING_SEEN: Seen = { notification: 0, messages: {} };

/** The signed-in member, loaded once and shared by the menu and every page. */
@Injectable({ providedIn: 'root' })
export class AccountService {
  private readonly me = new BehaviorSubject<User>(null);
  private readonly seen = new BehaviorSubject<Seen>(NOTHING_SEEN);
  private details: UserDetails = null;
  /** Counts the changes made here, to notice a reply that is older than one of them. */
  private changes = 0;
  /** The first request for the record, while it is on its way. */
  private first: Observable<User> = null;

  /** The member's own record; waits until it has loaded. */
  readonly me$: Observable<User> = this.me.pipe(filter((user) => !!user));

  readonly unread$: Observable<Unread> = combineLatest([this.me$, this.seen]).pipe(
    map(([user, seen]) => ({
      notifications: (user.notifications || []).filter((note) => isActive(note) && note.id > seen.notification).length,
      messages: (user.chats || []).filter((chat) => isUnread(chat, user.id, seen)).length
    }))
  );

  constructor(authentication: AuthenticationService, private users: UserService) {
    authentication.getLoggedInUser().subscribe((details) => {
      this.details = details;
      this.seen.next(details ? readStore('seen', details.id, NOTHING_SEEN) : NOTHING_SEEN);
      if (!details) {
        this.me.next(null);
      }
    });
  }

  get id(): number {
    return this.details ? this.details.id : null;
  }

  get signedIn(): boolean {
    return !!this.details;
  }

  hasRole(role: 'ADMIN' | 'RECRUITER' | 'PROFESSIONAL'): boolean {
    return !!this.details && (this.details.roles || []).indexOf(role) !== -1;
  }

  /** The first page for this kind of member. */
  get startPage(): string {
    if (this.hasRole('ADMIN')) {
      return '/admin';
    }
    if (this.hasRole('RECRUITER')) {
      return '/recruiter/dashboard';
    }
    return this.hasRole('PROFESSIONAL') ? '/feed' : '/login';
  }

  /** The member's own record for a page that cannot do without it. Fails when it does not arrive, and asks again next time. */
  load(): Observable<User> {
    return defer(() => this.me.value ? this.me$ : this.refresh().pipe(take(1), switchMap(() => this.me$)));
  }

  refresh(): Observable<User> {
    return defer(() => {
      if (this.me.value) {
        return this.latest();
      }
      // The menu and the page both ask at the start; one request is enough
      this.first = this.first || this.latest().pipe(finalize(() => this.first = null), share());
      return this.first;
    });
  }

  /** Shows a change everywhere at once, without asking the server for the whole record again. */
  update(change: Partial<User>): void {
    if (this.me.value) {
      this.changes++;
      this.me.next({ ...this.me.value, ...change });
    }
  }

  /** Someone was asked to connect. */
  asked(person: User): void {
    const request = { id: null, isAccepted: false, userFollowed: lightUser(person), userFollowing: null };
    this.update({ usersFollowing: [...(this.me.value.usersFollowing || []), request] });
  }

  /** A request was accepted. The server also opened a conversation for it, so the record is loaded again. */
  accepted(connectionId: number): void {
    this.update({
      userFollowedBy: this.me.value.userFollowedBy.map((link) => link.id === connectionId ? { ...link, isAccepted: true } : link)
    });
    this.refresh().subscribe({ error: () => null });
  }

  get lastNotificationSeen(): number {
    return this.seen.value.notification;
  }

  sawNotifications(notes: Notification[]): void {
    const newest = notes.reduce((highest, note) => Math.max(highest, note.id), this.seen.value.notification);
    this.keep({ ...this.seen.value, notification: newest });
  }

  sawChat(chat: Chat): void {
    const newest = (chat.messages || []).reduce((highest, message) => Math.max(highest, message.id), 0);
    this.keep({ ...this.seen.value, messages: { ...this.seen.value.messages, [chat.id]: newest } });
  }

  hasUnread(chat: Chat): boolean {
    return isUnread(chat, this.id, this.seen.value);
  }

  /** A reply that left the server before a change was made here would undo it, so the record is asked for once more. */
  private latest(): Observable<User> {
    return defer(() => {
      const changes = this.changes;
      return this.users.getUser(String(this.id)).pipe(
        timeout(PATIENCE),
        switchMap((user) => changes === this.changes ? of(user).pipe(tap(() => this.me.next(user))) : this.latest())
      );
    });
  }

  private keep(seen: Seen): void {
    this.seen.next(seen);
    writeStore('seen', this.id, seen);
  }
}

function isActive(note: Notification): boolean {
  return !note.isShown && !(note.type === 'CONNECTION_REQUEST' && (!note.connection_request || note.connection_request.isAccepted));
}

function isUnread(chat: Chat, myId: number, seen: Seen): boolean {
  const last = [...(chat.messages || [])].sort(newestFirst)[0];
  return !!last && !!last.userMadeBy && last.userMadeBy.id !== myId && last.id > (seen.messages[chat.id] || 0);
}
