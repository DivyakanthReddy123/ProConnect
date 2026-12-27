import { HttpClientTestingModule } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { sent } from '../../testing/page';
import { NotificationsService } from './notifications.service';

describe('NotificationsService', () => {
  let api: NotificationsService;

  beforeEach(() => {
    TestBed.configureTestingModule({ imports: [HttpClientTestingModule] });
    api = TestBed.inject(NotificationsService);
  });

  it('says what has been on screen', () => {
    api.saw(1, 12).subscribe();
    expect(sent('PUT', '/in/1/notifications/seen').request.body).toEqual({ upTo: 12 });
  });

  it('accepts a request to connect', () => {
    api.acceptConnection(1, 12).subscribe();
    expect(sent('PUT', '/in/1/notifications/12/accept-connection')).toBeTruthy();
  });
});
