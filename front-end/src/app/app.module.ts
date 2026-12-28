import { HTTP_INTERCEPTORS, provideHttpClient, withInterceptorsFromDi, withXhr } from '@angular/common/http';
import { NgModule } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { BrowserModule } from '@angular/platform-browser';

import { AppRoutingModule } from './app-routing.module';
import { AppComponent } from './app.component';
import { ForgotPasswordComponent } from './auth/forgot-password/forgot-password.component';
import { LoginComponent } from './auth/login/login.component';
import { ResetPasswordComponent } from './auth/reset-password/reset-password.component';
import { SessionInterceptor } from './auth/session.interceptor';
import { SignupComponent } from './auth/signup/signup.component';
import { WelcomeComponent } from './auth/welcome/welcome.component';
import { CreatePostComponent } from './create-post/create-post.component';
import { FeedComponent } from './feed/feed.component';
import { HighlightComponent } from './feed/highlight/highlight.component';
import { SuggestionsComponent } from './feed/suggestions/suggestions.component';
import { FooterComponent } from './footer/footer.component';
import { NavbarComponent } from './navbar/navbar.component';
import { NetworkComponent } from './network/network.component';
import { NotFoundComponent } from './not-found/not-found.component';
import { NotificationsComponent } from './notifications/notifications.component';
import { PostComponent } from './post/post.component';
import { SharedModule } from './shared/shared.module';
import { UsersettingsComponent } from './usersettings/usersettings.component';

@NgModule({
  declarations: [
    AppComponent,
    CreatePostComponent,
    FeedComponent,
    FooterComponent,
    ForgotPasswordComponent,
    HighlightComponent,
    LoginComponent,
    NavbarComponent,
    NetworkComponent,
    NotFoundComponent,
    NotificationsComponent,
    PostComponent,
    ResetPasswordComponent,
    SignupComponent,
    SuggestionsComponent,
    UsersettingsComponent,
    WelcomeComponent
  ],
  imports: [
    BrowserModule,
    AppRoutingModule,
    FormsModule,
    SharedModule
  ],
  providers: [
    provideHttpClient(withXhr(), withInterceptorsFromDi()),
    { provide: HTTP_INTERCEPTORS, useClass: SessionInterceptor, multi: true }
  ],
  bootstrap: [AppComponent]
})
export class AppModule {}
