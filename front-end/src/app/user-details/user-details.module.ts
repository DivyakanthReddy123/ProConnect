import { NgModule } from '@angular/core';
import { RouterModule } from '@angular/router';
import { SharedModule } from '../shared/shared.module';
import { UserDetailsComponent } from './user-details.component';

@NgModule({
  declarations: [UserDetailsComponent],
  imports: [SharedModule, RouterModule.forChild([{ path: ':id', component: UserDetailsComponent, data: { title: 'Profile' } }])]
})
export class UserDetailsModule {}
