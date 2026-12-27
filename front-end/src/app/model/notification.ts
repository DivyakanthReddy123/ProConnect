import { Comment } from './comment';
import { InterestReaction } from './interestReaction';
import { Job } from './job';

export class Notification {
  id: number;
  /** Whether it has been on screen. */
  isShown: boolean;
  type: 'COMMENT' | 'INTEREST' | 'CONNECTION_REQUEST' | 'JOB_POST';
  /** Only the one it is about. */
  new_comment?: Comment;
  new_interest?: InterestReaction;
  new_job?: Job;
}
