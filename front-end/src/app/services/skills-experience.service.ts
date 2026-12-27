import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../environments/environment';
import { SkillsAndExperience } from '../model/skills-experience';

/** The jobs, schools and skills on my profile. */
@Injectable({ providedIn: 'root' })
export class SkillsExperienceService {
  constructor(private http: HttpClient) {}

  add(entry: SkillsAndExperience, userId: number): Observable<SkillsAndExperience> {
    return this.http.put<SkillsAndExperience>(`${environment.apiUrl}/in/${userId}/profile/new-info`, entry);
  }
}
