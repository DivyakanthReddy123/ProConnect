import { HttpClientTestingModule } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { RouterTestingModule } from '@angular/router/testing';
import { signIn } from '../../testing/page';
import { ErrorService } from '../error.service';
import { ErrorComponent } from './error.component';

describe('ErrorComponent', () => {
  let fixture: ComponentFixture<ErrorComponent>;

  beforeEach(() => {
    signIn();
    TestBed.configureTestingModule({ declarations: [ErrorComponent], imports: [HttpClientTestingModule, RouterTestingModule] });
    TestBed.inject(ErrorService).setErrMsg('Something went wrong');
    fixture = TestBed.createComponent(ErrorComponent);
    fixture.detectChanges();
  });

  it('shows the message', () => {
    expect(fixture.nativeElement.querySelector('h1').textContent).toBe('Something went wrong');
  });
});
