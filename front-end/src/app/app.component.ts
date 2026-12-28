import { ChangeDetectionStrategy, Component, HostListener, OnInit } from '@angular/core';
import { Title } from '@angular/platform-browser';
import { ActivatedRouteSnapshot, NavigationEnd, NavigationError, Router } from '@angular/router';
import { filter } from 'rxjs/operators';
import { AuthenticationService } from './authentication.service';
import { AccountService } from './services/account.service';
import { ToastService } from './shared/toast/toast.service';

/** What Chrome and Firefox, or Safari, say about code that did not arrive. The last one is for a host that sends its start page instead. */
const NOT_ARRIVED = /dynamically imported module|module script failed|valid JavaScript MIME type/i;
const PAGES_WITHOUT_MENU = ['/', '/login', '/signup', '/forgot-password', '/reset-password'];

@Component({
  selector: 'app-root',
  templateUrl: './app.component.html',
  changeDetection: ChangeDetectionStrategy.Eager,
  standalone: false
})
export class AppComponent implements OnInit {
  withMenu = false;
  private path: string = null;

  constructor(
    private router: Router,
    private title: Title,
    private authentication: AuthenticationService,
    private account: AccountService,
    private toast: ToastService
  ) {}

  ngOnInit(): void {
    window.alert = (message?: any) => this.toast.error(String(message || 'Something went wrong'));

    this.router.events
      .pipe(filter((event): event is NavigationEnd => event instanceof NavigationEnd))
      .subscribe((event) => this.arrive(event.urlAfterRedirects.split(/[?#]/)[0]));

    // An area that has not arrived yet cannot open without a connection
    this.router.events
      .pipe(filter((event) => event instanceof NavigationError && NOT_ARRIVED.test(event.error?.message)))
      .subscribe(() => this.toast.error('That page didn’t open. Please reload and try again.'));
  }

  @HostListener('window:storage')
  followOtherTabs(): void {
    this.authentication.followOtherTabs();
  }

  skipToPage(event: Event): void {
    // A plain "#page" link would leave the current address, because of the page's <base>
    event.preventDefault();
    document.getElementById('page').focus();
  }

  private arrive(address: string): void {
    // Choosing another conversation is not a new page
    const path = address.replace(/^\/messaging\/.*/, '/messaging');
    this.withMenu = this.account.signedIn && PAGES_WITHOUT_MENU.indexOf(path) === -1;
    const name = this.pageName(this.router.routerState.snapshot.root);
    this.title.setTitle(name ? `${name} | ProConnect` : 'ProConnect');

    if (path !== this.path) {
      window.scrollTo(0, 0);
      if (this.path !== null) {
        // Start reading and tabbing from the new page, not from the link that opened it
        setTimeout(() => document.getElementById('page').focus({ preventScroll: true }));
      }
      this.path = path;
    }
  }

  private pageName(route: ActivatedRouteSnapshot): string {
    while (route.firstChild) {
      route = route.firstChild;
    }
    return route.data.title;
  }
}
