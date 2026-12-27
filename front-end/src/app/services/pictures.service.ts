import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { DomSanitizer, SafeUrl } from '@angular/platform-browser';
import { Observable, of } from 'rxjs';
import { catchError, map, shareReplay } from 'rxjs/operators';
import { environment } from '../../environments/environment';
import { AuthenticationService } from '../authentication.service';
import { Picture } from '../model/picture';

/** Gets photos, which the server only gives to members, and keeps each of them while the app is open. */
@Injectable({ providedIn: 'root' })
export class PicturesService {
  private readonly photos = new Map<number, Observable<SafeUrl>>();
  private urls: string[] = [];
  private userId: number = null;

  constructor(private http: HttpClient, private sanitizer: DomSanitizer, authentication: AuthenticationService) {
    authentication.getLoggedInUser().subscribe((details) => {
      const userId = details ? details.id : null;
      if (userId !== this.userId) {
        // The next person to sign in starts with nothing
        this.photos.clear();
        this.urls.forEach((url) => URL.revokeObjectURL(url));
        this.urls = [];
        this.userId = userId;
      }
    });
  }

  /** An address an <img> can show, or null when there is no photo or it cannot be shown. */
  show(picture: Picture): Observable<SafeUrl> {
    if (!picture || !picture.id || !this.userId) {
      return of(null);
    }
    if (!this.photos.has(picture.id)) {
      this.photos.set(picture.id, this.fetch(picture.id));
    }
    return this.photos.get(picture.id);
  }

  private fetch(id: number): Observable<SafeUrl> {
    return this.http.get(`${environment.apiUrl}/in/${this.userId}/pictures/${id}`, { responseType: 'blob' }).pipe(
      map((photo) => {
        const url = URL.createObjectURL(photo);
        this.urls.push(url);
        return this.sanitizer.bypassSecurityTrustUrl(url);
      }),
      catchError(() => {
        // Asked for again the next time it comes up
        this.photos.delete(id);
        return of(null);
      }),
      shareReplay(1)
    );
  }
}
