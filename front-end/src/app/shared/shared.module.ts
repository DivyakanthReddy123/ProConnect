import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterModule } from '@angular/router';
import { AvatarComponent } from './avatar/avatar.component';
import { ConnectComponent } from './connect/connect.component';
import { DialogComponent } from './dialog/dialog.component';
import { EmptyStateComponent } from './empty-state/empty-state.component';
import { FieldComponent } from './field/field.component';
import { GrowDirective } from './grow.directive';
import { IconComponent } from './icon/icon.component';
import { KeepFocusDirective } from './keep-focus.directive';
import { LogoComponent } from './logo/logo.component';
import { PersonComponent } from './person/person.component';
import { PhotoComponent } from './photo/photo.component';
import { PhotoPickerComponent } from './photo-picker/photo-picker.component';
import { RevealComponent } from './reveal/reveal.component';
import { SkeletonComponent } from './skeleton/skeleton.component';
import { AgoPipe, DayPipe, FullNamePipe, RoleLinePipe, TrustedPipe } from './text.pipes';
import { ToastComponent } from './toast/toast.component';

const PIECES = [
  AvatarComponent,
  ConnectComponent,
  DialogComponent,
  EmptyStateComponent,
  FieldComponent,
  IconComponent,
  LogoComponent,
  PersonComponent,
  PhotoComponent,
  PhotoPickerComponent,
  RevealComponent,
  SkeletonComponent,
  ToastComponent,
  GrowDirective,
  KeepFocusDirective,
  AgoPipe,
  DayPipe,
  FullNamePipe,
  RoleLinePipe,
  TrustedPipe
];

/** The small parts every page is built from. */
@NgModule({
  declarations: PIECES,
  imports: [CommonModule, FormsModule, RouterModule],
  exports: [CommonModule, FormsModule, RouterModule, ...PIECES]
})
export class SharedModule {}
