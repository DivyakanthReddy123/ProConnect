import { ChangeDetectionStrategy, Component, ElementRef, HostListener, OnDestroy, OnInit, ViewChild } from '@angular/core';
import { NavigationEnd, Router } from '@angular/router';
import { Subscription } from 'rxjs';
import { filter } from 'rxjs/operators';
import { AuthenticationService } from '../authentication.service';
import { AccountService } from '../services/account.service';
import { Unread, UnreadService } from '../services/unread.service';
import { IconName } from '../shared/icon/icon.component';

interface NavItem {
  label: string;
  icon: IconName;
  link: string;
  /** Pages under this address belong to the item too. */
  area: string;
}

interface SearchPlace {
  label: string;
  icon: IconName;
  link: string;
}

const HOME: NavItem = { label: 'Home', icon: 'home', link: '/feed', area: '/feed' };
const NETWORK: NavItem = { label: 'Network', icon: 'network', link: '/network', area: '/network' };
const JOBS: NavItem = { label: 'Jobs', icon: 'jobs', link: '/jobs', area: '/jobs' };
const MESSAGES: NavItem = { label: 'Messages', icon: 'messages', link: '/messaging', area: '/messaging' };
const RECRUITING: NavItem = { label: 'Recruiting', icon: 'chart', link: '/recruiter/dashboard', area: '/recruiter' };
const USERS: NavItem = { label: 'Users', icon: 'user', link: '/admin', area: '/admin' };

const FIND_JOBS: SearchPlace = { label: 'Jobs matching', icon: 'jobs', link: '/jobs' };
const FIND_PEOPLE: SearchPlace = { label: 'People matching', icon: 'network', link: '/network' };

/** The menu: a column on the left, or a top bar with tabs at the bottom on phones. */
@Component({
  selector: 'app-navbar',
  templateUrl: './navbar.component.html',
  changeDetection: ChangeDetectionStrategy.Eager,
  standalone: false
})
export class NavbarComponent implements OnInit, OnDestroy {
  items: NavItem[] = [];
  /** The highlighted item. Keeps its last place while hidden, so it does not jump on the way back. */
  at = 0;
  highlighted = false;
  adminArea = false;
  path = '';
  query = '';
  places: SearchPlace[] = [FIND_JOBS, FIND_PEOPLE];
  menuOpen = false;

  @ViewChild('accountButton') private accountButton: ElementRef;
  private loadedAt = 0;
  private subscription: Subscription;

  constructor(
    public account: AccountService,
    public unread: UnreadService,
    private authentication: AuthenticationService,
    private router: Router,
    private host: ElementRef
  ) {}

  ngOnInit(): void {
    this.moveTo(this.router.url);
    this.subscription = this.router.events
      .pipe(filter((event): event is NavigationEnd => event instanceof NavigationEnd))
      .subscribe((event) => this.moveTo(event.urlAfterRedirects));
    this.subscription.add(this.unread.watch());
    // When the record didn’t arrive, an answer about something else means that the server is back
    this.subscription.add(this.unread.counts$.pipe(filter(() => !this.loadedAt)).subscribe(() => this.loadAccount()));
  }

  ngOnDestroy(): void {
    this.subscription.unsubscribe();
  }

  label(item: NavItem, unread: Unread): string {
    const waiting = this.badge(item, unread);
    return waiting ? `${item.label}, ${waiting} unread` : item.label;
  }

  badge(item: NavItem, unread: Unread): number {
    return item === MESSAGES && unread ? unread.messages : 0;
  }

  search(place: SearchPlace): void {
    const q = this.query.trim();
    if (q) {
      this.router.navigate([place.link], { queryParams: { q } });
      this.query = '';
      (document.activeElement as HTMLElement).blur();
    }
  }

  logout(): void {
    this.authentication.logout();
  }

  @HostListener('document:click', ['$event'])
  closeMenu(event: Event): void {
    if (this.menuOpen && !this.host.nativeElement.querySelector('.account').contains(event.target)) {
      this.menuOpen = false;
    }
  }

  @HostListener('keydown.escape')
  escape(): void {
    if (this.menuOpen) {
      this.menuOpen = false;
      this.accountButton.nativeElement.focus();
    }
  }

  private moveTo(url: string): void {
    this.path = url.split(/[?#]/)[0];
    this.menuOpen = false;
    this.chooseItems();

    const found = this.items.findIndex((item) => this.path === item.area || this.path.startsWith(`${item.area}/`));
    this.highlighted = found !== -1;
    this.at = this.highlighted ? found : this.at;
    this.places = this.path === NETWORK.link ? [FIND_PEOPLE, FIND_JOBS] : [FIND_JOBS, FIND_PEOPLE];
    this.loadAccount();
  }

  private chooseItems(): void {
    const admin = this.account.hasRole('ADMIN');
    this.adminArea = admin && /^\/(admin|users|settings)(\/|$)/.test(this.path);
    if (this.adminArea) {
      this.items = [USERS];
      return;
    }
    this.items = [HOME, NETWORK, JOBS, MESSAGES];
    if (this.account.hasRole('RECRUITER')) {
      this.items.push(RECRUITING);
    }
    if (admin) {
      this.items.push(USERS);
    }
  }

  /** Loads the name and photo, and brings them up to date while moving between pages. */
  private loadAccount(): void {
    if (Date.now() - this.loadedAt > 30 * 1000) {
      this.loadedAt = Date.now();
      this.account.refresh().subscribe({ error: () => this.loadedAt = 0 });
    }
  }
}
