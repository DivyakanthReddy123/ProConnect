import { HttpClientTestingModule } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { sent } from '../../testing/page';
import { person } from '../../testing/samples';
import { User } from '../model/user';
import { AdminService } from './admin.service';

describe('AdminService', () => {
  it('lists everyone', () => {
    TestBed.configureTestingModule({ imports: [HttpClientTestingModule] });
    let people: User[];
    TestBed.inject(AdminService).getUsers().subscribe((users) => people = users);
    sent('GET', '/admin/users').flush([person(1, 'Maya Rao')]);
    expect(people.length).toBe(1);
  });
});
