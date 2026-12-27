import { Component, ElementRef, OnDestroy, OnInit } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { Subscription } from 'rxjs';
import { Chat } from '../model/chat';
import { Message } from '../model/message';
import { User } from '../model/user';
import { AccountService } from '../services/account.service';
import { ChatService } from '../services/chat.service';
import { RecentService } from '../services/recent.service';
import { newestFirst } from '../shared/dates';
import { Turns } from '../shared/turns';
import { SentMessage } from './conversation/conversation.component';

const lastOf = (chat: Chat): Message => chat.messages[chat.messages.length - 1];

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

  private subscription: Subscription;

  constructor(
    public account: AccountService,
    private api: ChatService,
    private recent: RecentService,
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
    this.load();
  }

  ngOnDestroy(): void {
    this.subscription.unsubscribe();
  }

  load(): void {
    this.failed = false;
    this.recent.load('chats', this.api.getChats(this.account.id)).subscribe(
      (chats) => {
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

  /** Goes by the id: the list may have been brought up to date while the message was on its way. */
  sent({ message, chatId }: SentMessage): void {
    const chat = this.chats.find((each) => each.id === chatId);
    if (chat && !chat.messages.some((each) => each.id === message.id)) {
      chat.messages = [...chat.messages, message];
      this.chats = this.arrange(this.chats);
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
    if (this.selected) {
      this.account.sawChat(this.selected);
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
