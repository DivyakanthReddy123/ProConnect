import { NgModule } from '@angular/core';
import { RouterModule, Routes } from '@angular/router';

import { LoginComponent } from './auth/login/login.component';
import { SignupComponent } from './auth/signup/signup.component';
import { FeedComponent } from './feed/feed.component';
import { NetworkComponent } from './network/network.component';
import { NotificationsComponent } from './notifications/notifications.component';
import { UsersettingsComponent } from './usersettings/usersettings.component';
import { JobsComponent } from './jobs/jobs.component';
import { MessagingComponent } from './messaging/messaging.component';
import { UserDetailsComponent } from './user-details/user-details.component';
import { RecruiterApplicantsComponent } from './recruiter/recruiter-applicants/recruiter-applicants.component';
import { RecruiterDashboardComponent } from './recruiter/recruiter-dashboard/recruiter-dashboard.component';
import { RecruiterMyJobsComponent } from './recruiter/recruiter-my-jobs/recruiter-my-jobs.component';
import { RecruiterPostJobComponent } from './recruiter/recruiter-post-job/recruiter-post-job.component';
import { RecruiterProfileComponent } from './recruiter/recruiter-profile/recruiter-profile.component';
import { AdminComponent } from './admin/admin.component';

const routes: Routes = [
  { path: '', redirectTo: 'login', pathMatch: 'full' },
  { path: 'login', component: LoginComponent, data: { title: 'Sign in' } },
  { path: 'signup', component: SignupComponent, data: { title: 'Create an account' } },
  { path: 'feed', component: FeedComponent, data: { title: 'Home' } },
  { path: 'network', component: NetworkComponent, data: { title: 'Network' } },
  { path: 'jobs', component: JobsComponent, data: { title: 'Jobs' } },
  { path: 'messaging/:id', component: MessagingComponent, data: { title: 'Messages' } },
  { path: 'messaging', component: MessagingComponent, data: { title: 'Messages' } },
  { path: 'notifications', component: NotificationsComponent, data: { title: 'Notifications' } },
  { path: 'users/:id', component: UserDetailsComponent, data: { title: 'Profile' } },
  { path: 'settings', component: UsersettingsComponent, data: { title: 'Settings' } },
  { path: 'recruiter/dashboard', component: RecruiterDashboardComponent, data: { title: 'Recruiting' } },
  { path: 'recruiter/post-job', component: RecruiterPostJobComponent, data: { title: 'Post a job' } },
  { path: 'recruiter/jobs', component: RecruiterMyJobsComponent, data: { title: 'My jobs' } },
  { path: 'recruiter/jobs/:jobId/applicants', component: RecruiterApplicantsComponent, data: { title: 'Applicants' } },
  { path: 'recruiter/profile', component: RecruiterProfileComponent, data: { title: 'Company profile' } },
  { path: 'admin', component: AdminComponent, data: { title: 'Users' } }
];

@NgModule({
  imports: [RouterModule.forRoot(routes)],
  exports: [RouterModule]
})
export class AppRoutingModule { }
