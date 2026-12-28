import { ChangeDetectionStrategy, Component, ElementRef, EventEmitter, Input, OnChanges, OnDestroy, Output, SimpleChanges, ViewChild } from '@angular/core';
import { Chat } from '../../model/chat';
import { Message } from '../../model/message';
import { User } from '../../model/user';
import { AccountService } from '../../services/account.service';
import { ChatService } from '../../services/chat.service';
import { dayName } from '../../shared/dates';
import { problemWith } from '../../shared/forms';
import { ToastService } from '../../shared/toast/toast.service';

/** Messages one person sent shortly after each other. The time is written once, below them. */
interface Run {
  /** Only on the first messages of a day. */
  day: string;
  mine: boolean;
  messages: Message[];
}

const PAUSE = 10 * 60 * 1000;

/** One conversation: who it is with, what was said and a place to write. */
@Component({
  selector: 'app-conversation',
  templateUrl: './conversation.component.html',
  styleUrls: ['./conversation.component.css'],
  changeDetection: ChangeDetectionStrategy.Eager,
  standalone: false
})
export class ConversationComponent implements OnChanges, OnDestroy {
  /** The most the server keeps. */
  readonly longest = 255;
  @Input() chat: Chat;
  @Input() messages: Message[];
  @Input() person: User;
  /** Whether what was said before the last message is here. */
  @Input() part: 'loading' | 'whole' | 'failed' = 'whole';
  @Output() sent = new EventEmitter<Message>();
  /** Asks for the earlier messages once more. */
  @Output() again = new EventEmitter<void>();
  @Output() back = new EventEmitter<void>();
  runs: Run[] = [];
  draft = '';
  sending = false;
  /** Nothing but the last message is here yet. It waits for the others, so that they all appear at once. */
  waiting = false;
  /** The message that was just sent or arrived, which moves into place. */
  latest: Message = null;

  @ViewChild('scroll') private scroll: ElementRef<HTMLElement>;
  private closed = false;

  constructor(private account: AccountService, private api: ChatService, private toast: ToastService) {}

  ngOnChanges({ chat, messages }: SimpleChanges): void {
    if (chat && (!chat.previousValue || chat.previousValue.id !== this.chat.id)) {
      if (chat.previousValue) {
        this.keepDraft(chat.previousValue);
      }
      this.draft = this.api.drafts.get(this.chat.id) || '';
      this.latest = null;
      this.waiting = this.messages.length === 1;
      this.showNewest();
    } else if (messages && lastId(messages.previousValue) < lastId(this.messages)) {
      this.latest = this.messages[this.messages.length - 1];
    }
    // What someone can see already stays while the others are on their way
    this.waiting = this.waiting && this.part === 'loading';
    this.runs = runsOf(this.messages, this.account.id);
  }

  ngOnDestroy(): void {
    this.closed = true;
    this.keepDraft(this.chat);
  }

  /** Enter sends and Shift with Enter starts a new line. */
  sendOnEnter(event: Event): void {
    // Some languages use Enter to finish a word. In Safari only the number 229 tells.
    const { isComposing, keyCode } = event as KeyboardEvent;
    if (!isComposing && keyCode !== 229) {
      event.preventDefault();
      this.send();
    }
  }

  send(): void {
    const chat = this.chat;
    const content = this.draft.trim();
    if (!content || this.sending) {
      return;
    }
    const stillOpen = () => !this.closed && chat.id === this.chat.id;
    this.sending = true;
    this.api.drafts.delete(chat.id);
    this.api.newMessage(content, this.account.id, chat.id).subscribe(
      (message) => {
        this.sending = false;
        if (stillOpen()) {
          this.draft = '';
          this.showNewest();
        }
        this.sent.emit(message);
      },
      (error) => {
        this.sending = false;
        if (!stillOpen()) {
          this.api.drafts.set(chat.id, content);
        }
        this.toast.error(problemWith(error, 'Your message wasn’t sent. Please try again.'));
      }
    );
  }

  byFirst(_: number, run: Run): number {
    return run.messages[0].id;
  }

  byId(_: number, message: Message): number {
    return message.id;
  }

  /** What was being written waits for the next time, unless it is on its way. */
  private keepDraft(chat: Chat): void {
    if (!this.sending) {
      this.api.drafts.set(chat.id, this.draft);
    }
  }

  /** The list is anchored at its end, so its newest message is at zero. */
  private showNewest(): void {
    if (this.scroll) {
      this.scroll.nativeElement.scrollTop = 0;
    }
  }
}

const lastId = (messages: Message[]): number => messages.length ? messages[messages.length - 1].id : 0;

function runsOf(messages: Message[], myId: number): Run[] {
  const runs: Run[] = [];
  messages.forEach((message, index) => {
    const mine = message.userMadeBy.id === myId;
    const before = messages[index - 1];
    const day = dayName(message.timestamp);
    const newDay = !before || dayName(before.timestamp) !== day;
    const run = runs[runs.length - 1];
    const later = before && new Date(message.timestamp).getTime() - new Date(before.timestamp).getTime() > PAUSE;
    if (newDay || later || run.mine !== mine) {
      runs.push({ day: newDay ? day : '', mine, messages: [message] });
    } else {
      run.messages.push(message);
    }
  });
  return runs;
}
