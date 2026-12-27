import { NgModule } from '@angular/core';
import { RouterModule, UrlMatchResult, UrlSegment } from '@angular/router';
import { SharedModule } from '../shared/shared.module';
import { ConversationComponent } from './conversation/conversation.component';
import { MessagingComponent } from './messaging.component';

/** One page with or without a person in the address, so opening a conversation does not build the list again. */
export function anyone(rest: UrlSegment[]): UrlMatchResult {
  return rest.length < 2 ? { consumed: rest, posParams: rest.length ? { id: rest[0] } : {} } : null;
}

@NgModule({
  declarations: [ConversationComponent, MessagingComponent],
  imports: [SharedModule, RouterModule.forChild([{ matcher: anyone, component: MessagingComponent, data: { title: 'Messages' } }])]
})
export class MessagingModule {}
