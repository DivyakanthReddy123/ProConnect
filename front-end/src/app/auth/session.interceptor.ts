import { HttpEvent, HttpHandler, HttpInterceptor, HttpRequest } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { NEVER, Observable, throwError } from 'rxjs';
import { catchError } from 'rxjs/operators';
import { environment } from '../../environments/environment';
import { AuthenticationService } from '../authentication.service';

/** Shows our own server who is asking, and notices when it no longer takes the member's word for it. */
@Injectable()
export class SessionInterceptor implements HttpInterceptor {
  constructor(private authentication: AuthenticationService) {}

  intercept(request: HttpRequest<any>, next: HttpHandler): Observable<HttpEvent<any>> {
    const token = this.authentication.member?.token;
    if (!token || !request.url.startsWith(environment.apiUrl)) {
      return next.handle(request);
    }
    return next.handle(request.clone({ setHeaders: { Authorization: token } })).pipe(catchError((problem) => {
      // A token that has been replaced since then says nothing about this session
      if (problem.status !== 401 || token !== this.authentication.member?.token) {
        return throwError(() => problem);
      }
      this.authentication.ended();
      // The page is about to go away, so there is nothing left to tell it
      return NEVER;
    }));
  }
}
