import { Comment } from './comment';
import { Picture } from './picture';
import { User } from './user';

export interface Likes {
  likes: number;
  /** Whether I am one of them. */
  liked: boolean;
}

export interface Post extends Likes {
  id: number;
  content: string;
  owner: User;
  timestamp: Date;
  pictures: Picture[];
  /** The last few, the oldest of those first. */
  comments: Comment[];
  /** How many there are in all. */
  commentCount: number;
  /** The connection whose like brought it here, when I don't know who wrote it. */
  likedBy?: User;
}
