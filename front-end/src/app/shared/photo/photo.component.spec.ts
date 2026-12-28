import { ChangeDetectionStrategy, Component } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { sent, setUp, signIn } from '../../../testing/page';

@Component({ template: '<app-photo [picture]="{ id: 5 }" about="Our new office"></app-photo>', changeDetection: ChangeDetectionStrategy.Eager, standalone: false })
class PostWithAPhotoComponent {}

/** The browser says when something comes into view, a moment after it is on the page. */
describe('PhotoComponent', () => {
  let fixture: ComponentFixture<PostWithAPhotoComponent>;
  const photo = (): HTMLElement => fixture.nativeElement.querySelector('app-photo');
  const inView = () => new Promise<void>((done) => new IntersectionObserver((_, watcher) => {
    watcher.disconnect();
    setTimeout(done);
  }).observe(photo()));

  beforeEach(async () => {
    signIn(1, 'PROFESSIONAL');
    setUp([], [PostWithAPhotoComponent]);
    fixture = TestBed.createComponent(PostWithAPhotoComponent);
    fixture.detectChanges();
    await inView();
    fixture.detectChanges();
  });

  it('shows the photo with its description', () => {
    sent('GET', '/in/1/pictures/5').flush(new Blob(['a photo']));
    fixture.detectChanges();
    expect(photo().querySelector('img').alt).toBe('Our new office');
    expect(photo().querySelector('img').src).toMatch(/^blob:/);
    expect(photo().className).not.toContain('is-loading');
  });

  it('leaves no gap when the photo cannot be shown', () => {
    expect(photo().offsetHeight).toBeGreaterThan(200);
    sent('GET', '/in/1/pictures/5').flush(null, { status: 404, statusText: 'Not found' });
    fixture.detectChanges();
    expect(photo().offsetHeight).toBe(0);
  });
});
