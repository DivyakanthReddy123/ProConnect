import { companyOf, isOpen } from '../jobs/job-facts';
import { Notification } from '../model/notification';
import { User } from '../model/user';
import { When } from '../shared/dates';
import { IconName } from '../shared/icon/icon.component';
import { fullName } from '../shared/people';

/** One line on the notifications page. */
export interface News {
  id: number;
  isNew: boolean;
  icon: IconName;
  /** Who did it, or the company behind a job. */
  person?: User;
  company?: string;
  who: string;
  did: string;
  quote?: string;
  when?: When;
  closed?: boolean;
  link: string;
  query: { post?: number; job?: number };
}

/** Comments, likes and jobs with the latest first. Likes of the same post share one line. Some may be new although they were seen. */
export function newsFrom(notes: Notification[], alsoNew = new Set<number>()): News[] {
  const news: News[] = [];
  const likes = new Map<number, Notification[]>();
  [...notes].sort((a, b) => b.id - a.id).forEach((note) => {
    const basics = { id: note.id, isNew: !note.isShown || alsoNew.has(note.id) };
    const { new_comment: comment, new_interest: like, new_job: job } = note;
    if (note.type === 'COMMENT' && comment && comment.post) {
      news.push({
        ...basics, icon: 'messages', person: comment.userMadeBy, who: fullName(comment.userMadeBy), did: 'commented on your post',
        quote: comment.content, when: comment.timestamp, link: '/feed', query: { post: comment.post.id }
      });
    } else if (note.type === 'JOB_POST' && job) {
      news.push({
        ...basics, icon: 'jobs', company: companyOf(job) || job.title, who: job.title, did: placeText(companyOf(job), job.location),
        when: job.timestamp, closed: !isOpen(job), link: '/jobs', query: { job: job.id }
      });
    } else if (note.type === 'INTEREST' && like && like.post) {
      const together = likes.get(like.post.id) || [];
      likes.set(like.post.id, [...together, note]);
      if (!together.length) {
        news.push({
          ...basics, icon: 'heart', person: like.userMadeBy, who: '', did: 'liked your post',
          quote: like.post.content, link: '/feed', query: { post: like.post.id }
        });
      }
    }
  });
  news.filter((item) => item.icon === 'heart').forEach((item) => item.who = names(likes.get(item.query.post)));
  return news;
}

function names(likes: Notification[]): string {
  const people = Array.from(new Set(likes.map((note) => fullName(note.new_interest.userMadeBy))));
  const others = people.length - 1;
  if (!others) {
    return people[0];
  }
  return `${people[0]} and ${others === 1 ? people[1] : `${others} others`}`;
}

const placeText = (company: string, location: string): string =>
  [company ? `New job at ${company}` : 'New job', location].filter(Boolean).join(', ');
