import { SecurityContext } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { DomSanitizer, SafeUrl } from '@angular/platform-browser';
import { AuthenticationService } from '../authentication.service';
import { nothingElseSent, sent, setUp, signIn } from '../../testing/page';
import { PicturesService } from './pictures.service';

describe('PicturesService', () => {
  let pictures: PicturesService;
  let shown: SafeUrl[];
  const show = (id: number): any => pictures.show({ id }).subscribe((url) => shown.push(url));
  const read = (url: SafeUrl): string => TestBed.inject(DomSanitizer).sanitize(SecurityContext.URL, url);

  beforeEach(() => {
    signIn(1, 'PROFESSIONAL');
    setUp([], []);
    pictures = TestBed.inject(PicturesService);
    shown = [];
  });

  it('asks for a photo once and shows it wherever it is needed', () => {
    show(5);
    sent('GET', '/in/1/pictures/5').flush(new Blob(['a photo']));
    show(5);
    expect(shown.length).toBe(2);
    expect(read(shown[0])).toMatch(/^blob:/);
    expect(shown[1]).toBe(shown[0]);
    nothingElseSent();
  });

  it('shows nothing when there is no photo or it didn’t arrive, and asks again later', () => {
    pictures.show(null).subscribe((url) => shown.push(url));
    show(5);
    sent('GET', '/in/1/pictures/5').flush(null, { status: 404, statusText: 'Not found' });
    expect(shown).toEqual([null, null]);
    show(5);
    sent('GET', '/in/1/pictures/5').flush(new Blob(['a photo']));
    expect(read(shown[2])).toMatch(/^blob:/);
  });

  it('forgets every photo when someone signs out', () => {
    const revoke = spyOn(URL, 'revokeObjectURL');
    show(5);
    sent('GET', '/in/1/pictures/5').flush(new Blob(['a photo']));
    TestBed.inject(AuthenticationService).setLoggedInUser(null);
    expect(revoke).toHaveBeenCalledWith(read(shown[0]));
    show(5);
    expect(shown[1]).toBeNull();
    nothingElseSent();
  });
});
