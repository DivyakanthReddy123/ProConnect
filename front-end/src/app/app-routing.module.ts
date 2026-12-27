import { NgModule } from '@angular/core';
import { RouterModule, Routes } from '@angular/router';

import { LoginComponent } from './auth/login/login.component';
import { SignupComponent } from './auth/signup/signup.component';
import { AdminComponent } from './admin/admin.component';
import { UserDetailsComponent } from './user-details/user-details.component';
import { FeedComponent } from './feed/feed.component';
import { UsersettingsComponent } from './usersettings/usersettings.component';
import { NetworkComponent } from './network/network.component';
import { NotificationsComponent } from './notifications/notifications.component';
import { JobsComponent } from './jobs/jobs.component';
import { MessagingComponent } from './messaging/messaging.component';
import { RecruiterDashboardComponent } from './recruiter/recruiter-dashboard/recruiter-dashboard.component';
import { RecruiterPostJobComponent } from './recruiter/recruiter-post-job/recruiter-post-job.component';
import { RecruiterMyJobsComponent } from './recruiter/recruiter-my-jobs/recruiter-my-jobs.component';
import { RecruiterApplicantsComponent } from './recruiter/recruiter-applicants/recruiter-applicants.component';
import { RecruiterProfileComponent } from './recruiter/recruiter-profile/recruiter-profile.component';

const routes: Routes = [
  {
    path: '',
    redirectTo: 'login',
    pathMatch: 'full',
  },
  { path: 'users', children: [
    {path: ':id' , 
    children: [
        {path: '', component: UserDetailsComponent},
        // {path: 'passwordchange', component: ChangePasswordComponent, canActivate: [UserGuard]},
        // {path: 'edit', component: UserEditComponent, canActivate: [UserGuard]},
        // { path: 'messages', component: MessagePageComponent, canActivate: [UserGuard]}
        ] }
    ] 
  },
  {
    path: 'login',
    component: LoginComponent,
  },
  {
    path: 'signup',
    component: SignupComponent,
  },
  {
    path: 'feed',
    component: FeedComponent,
  },
  {
    path: 'messaging/:id',
    component: MessagingComponent,
  },
  {
    path: 'messaging',
    component: MessagingComponent,
  },
  { path: 'admin', children: [
    {path: '', component: AdminComponent},
    // {path: 'exportdata', component: AppDataExportComponent }
   ] //, canActivate: [AdminGuard]
  },
  { path: 'settings', component: UsersettingsComponent},
  { path: 'network', component: NetworkComponent},
  { path: 'notifications', component: NotificationsComponent},
  { path: 'jobs', component: JobsComponent},
  { path: 'recruiter/dashboard', component: RecruiterDashboardComponent },
  { path: 'recruiter/post-job', component: RecruiterPostJobComponent },
  { path: 'recruiter/jobs', component: RecruiterMyJobsComponent },
  { path: 'recruiter/jobs/:jobId/applicants', component: RecruiterApplicantsComponent },
  { path: 'recruiter/profile', component: RecruiterProfileComponent },
];

@NgModule({
  imports: [RouterModule.forRoot(routes)],
  exports: [RouterModule]
})
export class AppRoutingModule { }
