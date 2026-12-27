import { HttpClientTestingModule } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { sent } from '../../testing/page';
import { at, chat, person, post } from '../../testing/samples';
import { Notification } from '../model/notification';
import { NotificationsService } from './notifications.service';

describe('NotificationsService', () => {
  let api: NotificationsService;

  beforeEach(() => {
    TestBed.configureTestingModule({ imports: [HttpClientTestingModule] });
    api = TestBed.inject(NotificationsService);
  });

  it('gets the alerts with only what they show', () => {
    let notes: Notification[];
    api.getNotifications(1).subscribe((found) => notes = found);
    const priya = person(2, 'Priya Nair', { chats: [chat(1, [], [])] });
    const comment = { id: 4, content: 'Congratulations!', timestamp: at(1), userMadeBy: priya, post: post(7, 'We shipped it', priya) };
    sent('GET', '/in/1/notifications').flush([{ id: 3, type: 'COMMENT', new_comment: comment }]);
    expect(notes[0].new_comment.userMadeBy.name).toBe('Priya');
    expect(notes[0].new_comment.userMadeBy.chats).toBeUndefined();
    expect(notes[0].new_comment.post).toEqual({ id: 7, content: 'We shipped it' } as any);
  });

  it('accepts a request to connect', () => {
    api.acceptConnection(1, 12).subscribe();
    expect(sent('PUT', '/in/1/notifications/12/accept-connection')).toBeTruthy();
  });
});
