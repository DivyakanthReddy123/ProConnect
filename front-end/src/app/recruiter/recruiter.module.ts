import { NgModule } from '@angular/core';
import { RouterModule, Routes } from '@angular/router';
import { SharedModule } from '../shared/shared.module';
import { RecruiterApplicantsComponent } from './recruiter-applicants/recruiter-applicants.component';
import { RecruiterDashboardComponent } from './recruiter-dashboard/recruiter-dashboard.component';
import { RecruiterMyJobsComponent } from './recruiter-my-jobs/recruiter-my-jobs.component';
import { RecruiterPostJobComponent } from './recruiter-post-job/recruiter-post-job.component';
import { RecruiterProfileComponent } from './recruiter-profile/recruiter-profile.component';
import { RecruiterTabsComponent } from './recruiter-tabs/recruiter-tabs.component';

const routes: Routes = [
  { path: 'dashboard', component: RecruiterDashboardComponent, data: { title: 'Recruiting' } },
  { path: 'post-job', component: RecruiterPostJobComponent, data: { title: 'Post a job' } },
  { path: 'jobs', component: RecruiterMyJobsComponent, data: { title: 'My jobs' } },
  { path: 'jobs/:jobId/applicants', component: RecruiterApplicantsComponent, data: { title: 'Applicants' } },
  { path: 'profile', component: RecruiterProfileComponent, data: { title: 'Company profile' } }
];

@NgModule({
  declarations: [
    RecruiterApplicantsComponent,
    RecruiterDashboardComponent,
    RecruiterMyJobsComponent,
    RecruiterPostJobComponent,
    RecruiterProfileComponent,
    RecruiterTabsComponent
  ],
  imports: [SharedModule, RouterModule.forChild(routes)]
})
export class RecruiterModule {}
