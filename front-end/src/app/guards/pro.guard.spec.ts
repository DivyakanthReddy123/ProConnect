import { HttpClientTestingModule } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { RouterTestingModule } from '@angular/router/testing';

import { HostGuard } from './pro.guard';

describe('HostGuard', () => {
  let guard: HostGuard;

  beforeEach(() => {
    TestBed.configureTestingModule({ imports: [HttpClientTestingModule, RouterTestingModule] });
    guard = TestBed.inject(HostGuard);
  });

  it('should be created', () => {
    expect(guard).toBeTruthy();
  });
});
