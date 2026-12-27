import { Pipe, PipeTransform } from '@angular/core';
import { DomSanitizer, SafeUrl } from '@angular/platform-browser';
import { User } from '../model/user';
import { ago, day, When } from './dates';
import { fullName, roleLine } from './people';

@Pipe({ name: 'fullName' })
export class FullNamePipe implements PipeTransform {
  transform(user: User): string {
    return fullName(user);
  }
}

@Pipe({ name: 'roleLine' })
export class RoleLinePipe implements PipeTransform {
  transform(user: User): string {
    return roleLine(user);
  }
}

/** Looks at the clock every time, because "now" doesn’t stay true. */
@Pipe({ name: 'ago', pure: false })
export class AgoPipe implements PipeTransform {
  transform(value: When, length: 'short' | 'long' = 'short'): string {
    return ago(value, length === 'long');
  }
}

@Pipe({ name: 'day' })
export class DayPipe implements PipeTransform {
  transform(value: string): string {
    return day(value);
  }
}

/** For addresses this app made itself, such as the preview of a photo someone just picked. */
@Pipe({ name: 'trusted' })
export class TrustedPipe implements PipeTransform {
  constructor(private sanitizer: DomSanitizer) {}

  transform(url: string): SafeUrl {
    return this.sanitizer.bypassSecurityTrustUrl(url);
  }
}
