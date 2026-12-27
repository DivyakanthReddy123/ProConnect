import { NgModule } from '@angular/core';
import { PreloadAllModules, RouterModule, Routes } from '@angular/router';

import { ForgotPasswordComponent } from './auth/forgot-password/forgot-password.component';
import { LoginComponent } from './auth/login/login.component';
import { MemberGuard } from './auth/member.guard';
import { ResetPasswordComponent } from './auth/reset-password/reset-password.component';
import { SignupComponent } from './auth/signup/signup.component';
import { FeedComponent } from './feed/feed.component';
import { NetworkComponent } from './network/network.component';
import { NotFoundComponent } from './not-found/not-found.component';
import { NotificationsComponent } from './notifications/notifications.component';
import { UsersettingsComponent } from './usersettings/usersettings.component';

const canActivate = [MemberGuard];

const routes: Routes = [
  { path: '', redirectTo: 'login', pathMatch: 'full' },
  { path: 'login', component: LoginComponent, data: { title: 'Sign in' } },
  { path: 'signup', component: SignupComponent, data: { title: 'Create an account' } },
  { path: 'forgot-password', component: ForgotPasswordComponent, data: { title: 'Forgot your password?' } },
  { path: 'reset-password', component: ResetPasswordComponent, data: { title: 'Choose a new password' } },
  { path: 'feed', canActivate, component: FeedComponent, data: { title: 'Home' } },
  { path: 'network', canActivate, component: NetworkComponent, data: { title: 'Network' } },
  { path: 'jobs', canActivate, loadChildren: () => import('./jobs/jobs.module').then((area) => area.JobsModule) },
  { path: 'messaging', canActivate, loadChildren: () => import('./messaging/messaging.module').then((area) => area.MessagingModule) },
  { path: 'notifications', canActivate, component: NotificationsComponent, data: { title: 'Notifications' } },
  { path: 'users', canActivate, loadChildren: () => import('./user-details/user-details.module').then((area) => area.UserDetailsModule) },
  { path: 'settings', canActivate, component: UsersettingsComponent, data: { title: 'Settings' } },
  {
    path: 'recruiter', canActivate, data: { roles: ['RECRUITER', 'ADMIN'] },
    loadChildren: () => import('./recruiter/recruiter.module').then((area) => area.RecruiterModule)
  },
  { path: 'admin', canActivate, data: { roles: ['ADMIN'] }, loadChildren: () => import('./admin/admin.module').then((area) => area.AdminModule) },
  { path: '**', component: NotFoundComponent, data: { title: 'Page not found' } }
];

@NgModule({
  // The larger areas arrive in the background, after the first page is on screen
  imports: [RouterModule.forRoot(routes, { preloadingStrategy: PreloadAllModules })],
  exports: [RouterModule]
})
export class AppRoutingModule { }
