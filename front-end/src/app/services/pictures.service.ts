import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { DomSanitizer, SafeUrl } from '@angular/platform-browser';
import { Observable, of } from 'rxjs';
import { catchError, map, shareReplay } from 'rxjs/operators';
import { environment } from '../../environments/environment';
import { Picture } from '../model/picture';
import { AccountService } from './account.service';

/** Gets photos, which the server only gives to members, and keeps each of them while the app is open. */
@Injectable({ providedIn: 'root' })
export class PicturesService {
  private readonly photos = new Map<number, Observable<SafeUrl>>();

  constructor(private http: HttpClient, private sanitizer: DomSanitizer, private account: AccountService) {}

  /** An address an <img> can show, or null when there is no photo or it cannot be shown. */
  show(picture: Picture): Observable<SafeUrl> {
    if (!picture || !picture.id) {
      return of(null);
    }
    if (!this.photos.has(picture.id)) {
      this.photos.set(picture.id, this.fetch(picture.id));
    }
    return this.photos.get(picture.id);
  }

  private fetch(id: number): Observable<SafeUrl> {
    return this.http.get(`${environment.apiUrl}/in/${this.account.id}/pictures/${id}`, { responseType: 'blob' }).pipe(
      map((photo) => this.sanitizer.bypassSecurityTrustUrl(URL.createObjectURL(photo))),
      catchError(() => {
        // Asked for again the next time it comes up
        this.photos.delete(id);
        return of(null);
      }),
      shareReplay(1)
    );
  }
}
