import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { sent } from '../../testing/page';
import { SkillsExperienceService } from './skills-experience.service';

describe('SkillsExperienceService', () => {
  it('adds an entry to the profile', () => {
    TestBed.configureTestingModule({ providers: [provideHttpClient(), provideHttpClientTesting()] });
    const skill = { type: 'SKILL', description: 'Research', isPublic: 1 };
    TestBed.inject(SkillsExperienceService).add(skill, 1).subscribe((entry) => expect(entry.id).toBe(7));
    const request = sent('PUT', '/in/1/profile/new-info');
    expect(request.request.body).toBe(skill);
    request.flush({ ...skill, id: 7 });
  });
});
