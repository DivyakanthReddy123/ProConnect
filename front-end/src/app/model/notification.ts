import { Job } from './job';
import { User } from './user';

/** A comment on my post, or a like, which has no words of its own. */
export interface Reaction {
  id: number;
  content?: string;
  timestamp?: Date;
  userMadeBy: User;
  post: { id: number, content: string };
}

export interface Notification {
  id: number;
  /** Whether it has been on screen. */
  isShown: boolean;
  type: 'COMMENT' | 'INTEREST' | 'CONNECTION_REQUEST' | 'JOB_POST';
  /** Only the one it is about. */
  new_comment?: Reaction;
  new_interest?: Reaction;
  new_job?: Job;
}
