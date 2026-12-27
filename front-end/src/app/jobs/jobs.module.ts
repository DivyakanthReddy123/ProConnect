import { NgModule } from '@angular/core';
import { RouterModule } from '@angular/router';
import { SharedModule } from '../shared/shared.module';
import { JobDetailComponent } from './job-detail/job-detail.component';
import { JobsComponent } from './jobs.component';

@NgModule({
  declarations: [JobDetailComponent, JobsComponent],
  imports: [SharedModule, RouterModule.forChild([{ path: '', component: JobsComponent, data: { title: 'Jobs' } }])]
})
export class JobsModule {}
