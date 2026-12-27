import { Injectable } from '@angular/core';
import { ActivatedRouteSnapshot, CanActivate, Router, RouterStateSnapshot, UrlTree } from '@angular/router';
import { AccountService, RoleName } from '../services/account.service';

/** Lets members in, or only those with one of the roles a page asks for. Everyone else goes to where they can go on. */
@Injectable({ providedIn: 'root' })
export class MemberGuard implements CanActivate {
  constructor(private account: AccountService, private router: Router) {}

  canActivate(route: ActivatedRouteSnapshot, state: RouterStateSnapshot): boolean | UrlTree {
    if (!this.account.signedIn) {
      return this.router.createUrlTree(['/login'], { queryParams: { returnUrl: state.url } });
    }
    const roles: RoleName[] = route.data.roles;
    return !roles || roles.some((role) => this.account.hasRole(role)) || this.router.parseUrl(this.account.startPage);
  }
}
