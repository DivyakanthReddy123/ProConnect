import { Message } from './message';
import { User } from './user';

export class Chat {
  id: number;
  timestamp: Date;
  users: User[];
  /** In the order they were written. */
  messages: Message[];
  /** The other person wrote something I have not looked at. */
  unread: boolean;
}
