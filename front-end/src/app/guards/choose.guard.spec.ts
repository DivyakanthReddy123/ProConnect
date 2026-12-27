import { HttpClientTestingModule } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { RouterTestingModule } from '@angular/router/testing';

import { ChooseGuard } from './choose.guard';

describe('ChooseGuard', () => {
  let guard: ChooseGuard;

  beforeEach(() => {
    TestBed.configureTestingModule({ imports: [HttpClientTestingModule, RouterTestingModule] });
    guard = TestBed.inject(ChooseGuard);
  });

  it('should be created', () => {
    expect(guard).toBeTruthy();
  });
});
