import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { sent } from '../../testing/page';
import { person } from '../../testing/samples';
import { User } from '../model/user';
import { UserService } from './user.service';

describe('UserService', () => {
  let api: UserService;

  beforeEach(() => {
    TestBed.configureTestingModule({ providers: [provideHttpClient(), provideHttpClientTesting()] });
    api = TestBed.inject(UserService);
  });

  it('gets my own record and the profile of someone else', () => {
    let user: User;
    api.getUser('1').subscribe((found) => user = found);
    sent('GET', '/in/1').flush(person(1, 'Maya Rao'));
    expect(user.name).toBe('Maya');

    api.getOtherUser('1', '2').subscribe((found) => user = found);
    sent('GET', '/in/1/user-profile/2').flush(person(2, 'Priya Nair'));
    expect(user.name).toBe('Priya');
  });

  it('changes the sign-in details and the profile', () => {
    api.changeUsername({ id: 1, newUsername: 'maya@example.com' }).subscribe();
    sent('PUT', '/in/1/settings/change-username').flush(null);
    api.changePassword({ id: 1, newPassword: 'new' }).subscribe();
    sent('PUT', '/in/1/settings/change-password').flush(null);
    api.editUserJob({ id: 1, city: 'Boston' }).subscribe();
    expect(sent('PUT', '/in/1/editJob').request.body).toEqual({ id: 1, city: 'Boston' });
  });
});
