import { User } from './user';

/** Someone you may know. */
export interface Suggestion {
  user: User;
  /** How many of my connections know this person. */
  shared: number;
}
