import { HTTP_INTERCEPTORS, HttpClientModule } from '@angular/common/http';
import { NgModule } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { BrowserModule } from '@angular/platform-browser';

import { AppRoutingModule } from './app-routing.module';
import { AppComponent } from './app.component';
import { ErrorInterceptor } from './auth/helpers/error.interceptor';
import { JwtInterceptor } from './auth/helpers/jwt.interceptor';
import { LoginComponent } from './auth/login/login.component';
import { SignupComponent } from './auth/signup/signup.component';
import { WelcomeComponent } from './auth/welcome/welcome.component';
import { AuthenticationService } from './authentication.service';
import { CreatePostComponent } from './create-post/create-post.component';
import { FeedComponent } from './feed/feed.component';
import { FooterComponent } from './footer/footer.component';
import { NavbarComponent } from './navbar/navbar.component';
import { NetworkComponent } from './network/network.component';
import { NotificationsComponent } from './notifications/notifications.component';
import { UserService } from './services/user.service';
import { SharedModule } from './shared/shared.module';
import { UsersettingsComponent } from './usersettings/usersettings.component';
import { BrowserAnimationsModule } from '@angular/platform-browser/animations';
import { MatSliderModule } from '@angular/material/slider';
import { MatInputModule } from '@angular/material/input';
import { MatRadioModule } from '@angular/material/radio';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatGridListModule } from '@angular/material/grid-list';
import { NgbModule } from '@ng-bootstrap/ng-bootstrap';
import { TooltipModule } from 'ngx-bootstrap/tooltip';
import { NgxPaginationModule } from 'ngx-pagination';
import { JobsComponent } from './jobs/jobs.component';
import { MessagingComponent } from './messaging/messaging.component';
import { UserDetailsComponent } from './user-details/user-details.component';
import { RecruiterApplicantsComponent } from './recruiter/recruiter-applicants/recruiter-applicants.component';
import { RecruiterDashboardComponent } from './recruiter/recruiter-dashboard/recruiter-dashboard.component';
import { RecruiterMyJobsComponent } from './recruiter/recruiter-my-jobs/recruiter-my-jobs.component';
import { RecruiterPostJobComponent } from './recruiter/recruiter-post-job/recruiter-post-job.component';
import { RecruiterProfileComponent } from './recruiter/recruiter-profile/recruiter-profile.component';
import { AdminComponent } from './admin/admin.component';
import { AdminNavComponent } from './admin/admin-nav/admin-nav.component';
import { PostsinfeedComponent } from './postsinfeed/postsinfeed.component';
import { ProfileCardComponent } from './profile-card/profile-card.component';

@NgModule({
  declarations: [
    JobsComponent,
    MessagingComponent,
    UserDetailsComponent,
    RecruiterApplicantsComponent,
    RecruiterDashboardComponent,
    RecruiterMyJobsComponent,
    RecruiterPostJobComponent,
    RecruiterProfileComponent,
    AdminComponent,
    AdminNavComponent,
    PostsinfeedComponent,
    ProfileCardComponent,
    AppComponent,
    CreatePostComponent,
    FeedComponent,
    FooterComponent,
    LoginComponent,
    NavbarComponent,
    NetworkComponent,
    NotificationsComponent,
    SignupComponent,
    UsersettingsComponent,
    WelcomeComponent
  ],
  imports: [
    BrowserModule,
    AppRoutingModule,
    HttpClientModule,
    FormsModule,
    SharedModule,
    BrowserAnimationsModule,
    MatSliderModule,
    MatInputModule,
    MatRadioModule,
    MatFormFieldModule,
    MatGridListModule,
    NgbModule,
    NgxPaginationModule,
    TooltipModule.forRoot()
  ],
  providers: [
    UserService,
    AuthenticationService,
    { provide: HTTP_INTERCEPTORS, useClass: JwtInterceptor, multi: true },
    { provide: HTTP_INTERCEPTORS, useClass: ErrorInterceptor, multi: true }
  ],
  bootstrap: [AppComponent]
})
export class AppModule {}
