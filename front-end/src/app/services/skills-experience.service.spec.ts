import { HttpClientTestingModule } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { sent } from '../../testing/page';
import { SkillsExperienceService } from './skills-experience.service';

describe('SkillsExperienceService', () => {
  it('adds an entry to the profile', () => {
    TestBed.configureTestingModule({ imports: [HttpClientTestingModule] });
    const skill = { type: 'SKILL', description: 'Research', isPublic: 1 };
    TestBed.inject(SkillsExperienceService).addSkill(skill, 1).subscribe();
    expect(sent('PUT', '/in/1/profile/new-info').request.body).toBe(skill);
  });
});
