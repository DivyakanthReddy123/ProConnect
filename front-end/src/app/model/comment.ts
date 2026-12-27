import { User } from './user';

export interface Comment {
  id: number;
  content: string;
  timestamp: Date;
  userMadeBy: User;
}
