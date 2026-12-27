import { Component, ElementRef, OnDestroy, OnInit } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { EMPTY, Subscription } from 'rxjs';
import { catchError, exhaustMap, filter } from 'rxjs/operators';
import { Chat } from '../model/chat';
import { Message } from '../model/message';
import { User } from '../model/user';
import { AccountService } from '../services/account.service';
import { ChatService, LISTED } from '../services/chat.service';
import { RecentService } from '../services/recent.service';
import { UnreadService } from '../services/unread.service';
import { newestFirst } from '../shared/dates';
import { Turns } from '../shared/turns';
import { whileVisible } from '../shared/while-visible';

const lastOf = (chat: Chat): Message => chat.messages[chat.messages.length - 1];
/** How often the page asks for new messages. */
const OFTEN = 5 * 1000;

/** Your conversations with the chosen one beside them, or on its own on a phone. */
@Component({
  selector: 'app-messaging',
  templateUrl: './messaging.component.html',
  styleUrls: ['./messaging.component.css']
})
export class MessagingComponent implements OnInit, OnDestroy {
  readonly last = lastOf;
  readonly turns: Turns;
  chats: Chat[] = null;
  selected: Chat = null;
  /** The person in the address; on a phone their conversation takes the place of the list. */
  openId: number = null;
  failed = false;

  /** Long conversations that were loaded from their start. */
  private readonly complete = new Set<number>();
  private subscription: Subscription;

  constructor(
    public account: AccountService,
    private api: ChatService,
    private recent: RecentService,
    private unread: UnreadService,
    private route: ActivatedRoute,
    private router: Router,
    private host: ElementRef<HTMLElement>
  ) {
    this.turns = new Turns(host.nativeElement);
  }

  ngOnInit(): void {
    this.subscription = this.route.paramMap.subscribe((params) => {
      this.openFromAddress(Number(params.get('id')) || null);
      this.select();
    });
    this.subscription.add(whileVisible(OFTEN)
      .pipe(
        filter(() => !!this.chats),
        exhaustMap(() => this.api.getNewMessages(this.account.id, this.newest()).pipe(catchError(() => EMPTY)))
      )
      .subscribe((messages) => this.receive(messages)));
    this.load();
  }

  ngOnDestroy(): void {
    this.subscription.unsubscribe();
  }

  load(): void {
    this.failed = false;
    this.recent.load('chats', this.api.getChats(this.account.id)).subscribe(
      (chats) => {
        chats.forEach((chat) => this.keepEarlier(chat));
        this.chats = this.arrange(chats);
        this.select();
      },
      () => this.failed = !this.chats
    );
  }

  person(chat: Chat): User {
    return chat.users.find((user) => user.id !== this.account.id);
  }

  preview(chat: Chat): string {
    const last = lastOf(chat);
    return !last ? 'Say hello' : last.userMadeBy.id === this.account.id ? `You: ${last.content}` : last.content;
  }

  /** Ready to write as soon as a conversation opens, except on phones, where the keyboard would cover it. */
  chosen(): void {
    this.turns.leaveList();
    if (!this.turns.onPhone) {
      setTimeout(() => {
        const box = this.host.nativeElement.querySelector('textarea');
        if (box) {
          box.focus({ preventScroll: true });
        }
      });
    }
  }

  backToList(): void {
    if (!this.turns.goBack()) {
      this.router.navigate(['/messaging'], { replaceUrl: true });
    }
  }

  /** Puts messages where they belong, whether I sent them or they arrived. */
  receive(messages: Message[]): void {
    const known = messages.filter((message) => this.chats.some((chat) => chat.id === message.chatId));
    known.forEach((message) => {
      const chat = this.chats.find((each) => each.id === message.chatId);
      chat.unread = message.userMadeBy.id !== this.account.id;
      chat.messages = together(chat.messages, [message]);
    });
    if (known.length) {
      this.chats = this.arrange(this.chats);
      this.read();
      if (this.chats.some((chat) => chat.unread)) {
        this.unread.check();
      }
    }
    if (known.length < messages.length) {
      // Someone I was not connected with when the list was loaded
      this.load();
    }
  }

  byId(_: number, chat: Chat): number {
    return chat.id;
  }

  private arrange(chats: Chat[]): Chat[] {
    return chats
      .filter((chat) => this.person(chat))
      .sort((a, b) => newestFirst(lastOf(a) || a, lastOf(b) || b));
  }

  private select(): void {
    const chats = this.chats || [];
    const before = this.selected;
    // Without a person in the address, what is open stays open when a newer list arrives
    this.selected = this.openId
      ? chats.find((chat) => this.person(chat).id === this.openId) || null
      : this.turns.onPhone ? null : chats.find((chat) => before && chat.id === before.id) || chats[0] || null;
    this.read();
  }

  /** The open conversation counts as read, and shows what was said from its start. */
  private read(): void {
    const chat = this.selected;
    if (!chat) {
      return;
    }
    if (chat.unread) {
      chat.unread = false;
      this.api.saw(this.account.id, chat.id, lastOf(chat).id).subscribe(() => this.unread.check(), () => null);
    }
    if (chat.messages.length >= LISTED && !this.complete.has(chat.id)) {
      this.complete.add(chat.id);
      this.api.getChat(this.account.id, chat.id).subscribe(
        (whole) => (this.chats || []).filter((each) => each.id === whole.id).forEach((each) => each.messages = together(whole.messages, each.messages)),
        () => this.complete.delete(chat.id)
      );
    }
  }

  /** The list only comes with the latest messages; the ones that are here already stay. */
  private keepEarlier(chat: Chat): void {
    const before = (this.chats || []).find((each) => each.id === chat.id);
    if (before) {
      chat.messages = together(before.messages, chat.messages);
    }
  }

  private newest(): number {
    return Math.max(0, ...this.chats.map((chat) => chat.messages.length ? lastOf(chat).id : 0));
  }

  private openFromAddress(id: number): void {
    const before = this.openId;
    this.openId = id;
    if (before !== id && this.chats) {
      this.turns.arrive(!!id, id ? 'app-conversation' : `[data-person="${before}"]`);
    }
  }
}

/** Two parts of a conversation as one, each message once, in the order they were written. */
function together(some: Message[], others: Message[]): Message[] {
  const byId = new Map([...some, ...others].map((message): [number, Message] => [message.id, message]));
  return Array.from(byId.values()).sort((a, b) => a.id - b.id);
}
