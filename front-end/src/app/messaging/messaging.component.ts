import { ChangeDetectionStrategy, Component, ElementRef, OnDestroy, OnInit } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { EMPTY, Observable, Subscription } from 'rxjs';
import { catchError, exhaustMap, tap, timeout } from 'rxjs/operators';
import { Chat } from '../model/chat';
import { Message } from '../model/message';
import { User } from '../model/user';
import { AccountService } from '../services/account.service';
import { ChatService } from '../services/chat.service';
import { PATIENCE, RecentService } from '../services/recent.service';
import { UnreadService } from '../services/unread.service';
import { newestFirst } from '../shared/dates';
import { together } from '../shared/lists';
import { Turns } from '../shared/turns';
import { whileVisible } from '../shared/while-visible';

const lastOf = (chat: Chat): Message => chat.messages[chat.messages.length - 1];
/** How often the page asks for new messages. */
const OFTEN = 5 * 1000;

/** Your conversations with the chosen one beside them, or on its own on a phone. */
@Component({
  selector: 'app-messaging',
  templateUrl: './messaging.component.html',
  styleUrls: ['./messaging.component.css'],
  changeDetection: ChangeDetectionStrategy.Eager,
  standalone: false
})
export class MessagingComponent implements OnInit, OnDestroy {
  readonly last = lastOf;
  readonly turns: Turns;
  chats: Chat[] = null;
  selected: Chat = null;
  /** The person in the address; on a phone their conversation takes the place of the list. */
  openId: number = null;
  failed = false;
  /** The list is the server’s. Until it arrives there can be the one from last time. */
  upToDate = false;
  /** Which conversations are here from their start. The list only brings the last message of each. */
  readonly parts = new Map<number, 'loading' | 'whole' | 'failed'>();

  /**
   * The newest message the server told this page about, which is where the next question starts.
   * What I send doesn’t count: something else can have arrived right before it.
   */
  private newest = 0;
  private loading = Subscription.EMPTY;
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
    this.subscription.add(whileVisible(OFTEN).pipe(exhaustMap(() => this.news())).subscribe((messages) => this.receive(messages)));
    this.load();
  }

  ngOnDestroy(): void {
    this.loading.unsubscribe();
    this.subscription.unsubscribe();
  }

  load(): void {
    this.loading.unsubscribe();
    const latest = this.api.getChats(this.account.id).pipe(tap((chats) => this.start(chats)));
    this.loading = this.recent.load('chats', latest).subscribe(
      (chats) => {
        chats.forEach((chat) => this.keepEarlier(chat));
        this.chats = this.arrange(chats);
        this.select();
      },
      () => this.failed = true
    );
  }

  again(): void {
    this.failed = false;
    this.load();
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
    const newIn = (chat: Chat) => messages.filter((message) => message.chatId === chat.id && !chat.messages.some((each) => each.id === message.id));
    const changed = this.chats.filter((chat) => newIn(chat).length);
    changed.forEach((chat) => {
      chat.messages = together(chat.messages, newIn(chat));
      chat.unread = lastOf(chat).userMadeBy.id !== this.account.id;
    });
    if (changed.length) {
      this.chats = this.arrange(this.chats);
      this.read();
      if (this.chats.some((chat) => chat.unread)) {
        this.unread.check();
      }
    }
    if (messages.some((message) => !this.chats.some((chat) => chat.id === message.chatId))) {
      // Someone I was not connected with when the list was loaded
      this.upToDate = false;
      this.load();
    }
  }

  /** Brings in what was said before the last message. Anything newer comes with the next question for new messages. */
  complete(): void {
    const { id } = this.selected;
    const until = lastOf(this.selected).id;
    this.parts.set(id, 'loading');
    this.subscription.add(this.api.getChat(this.account.id, id).pipe(timeout(PATIENCE)).subscribe(
      (whole) => {
        this.parts.set(id, 'whole');
        const before = whole.messages.filter((message) => message.id <= until);
        this.chats.filter((chat) => chat.id === id).forEach((chat) => chat.messages = together(before, chat.messages));
      },
      () => this.parts.set(id, 'failed')
    ));
  }

  byId(_: number, chat: Chat): number {
    return chat.id;
  }

  /** Sees the server’s own list before anything from this page is added to it. */
  private start(chats: Chat[]): void {
    this.newest = this.newest || Math.max(0, ...chats.filter(lastOf).map((chat) => lastOf(chat).id));
    this.upToDate = true;
    this.failed = false;
  }

  /** What was written since the server was last asked. */
  private news(): Observable<Message[]> {
    if (this.upToDate) {
      return this.api.getNewMessages(this.account.id, this.newest).pipe(
        tap((messages) => this.newest = Math.max(this.newest, ...messages.map((message) => message.id))),
        catchError(() => EMPTY)
      );
    }
    if (this.chats && this.loading.closed) {
      // The list on the page is an older one, because the server could not be reached
      this.load();
    }
    return EMPTY;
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
    const part = this.parts.get(chat.id);
    if (this.upToDate && chat.messages.length && part !== 'loading' && part !== 'whole') {
      this.complete();
    }
  }

  /** What is on the page already stays when a newer list arrives. */
  private keepEarlier(chat: Chat): void {
    const before = (this.chats || []).find((each) => each.id === chat.id);
    if (before) {
      chat.messages = together(before.messages, chat.messages);
    }
  }

  private openFromAddress(id: number): void {
    const before = this.openId;
    this.openId = id;
    if (before !== id && this.chats) {
      this.turns.arrive(!!id, id ? 'app-conversation' : `[data-person="${before}"]`);
    }
  }
}
