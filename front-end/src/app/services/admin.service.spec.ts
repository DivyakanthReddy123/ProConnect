import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { sent } from '../../testing/page';
import { person } from '../../testing/samples';
import { User } from '../model/user';
import { AdminService } from './admin.service';

describe('AdminService', () => {
  let api: AdminService;

  beforeEach(() => {
    TestBed.configureTestingModule({ providers: [provideHttpClient(), provideHttpClientTesting()] });
    api = TestBed.inject(AdminService);
  });

  it('lists everyone', () => {
    let people: User[];
    api.getUsers().subscribe((users) => people = users);
    sent('GET', '/admin/users').flush([person(1, 'Maya Rao')]);
    expect(people.length).toBe(1);
  });

  it('gets the records of the people who were picked', () => {
    let records: object[];
    api.getRecords([2, 1]).subscribe((found) => records = found);
    const request = sent('POST', '/admin/users/export');
    expect(request.request.body).toEqual({ ids: [2, 1] });
    request.flush([{ id: 2 }, { id: 1 }]);
    expect(records.length).toBe(2);
  });
});
