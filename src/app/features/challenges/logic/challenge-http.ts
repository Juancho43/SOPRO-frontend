import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../../../environments/environment';
import {
  Challenge,
  Milestone,
  CreateChallengeDto,
  UpdateChallengeDto,
  CreateMilestoneDto,
} from './challenge.model';

@Injectable({
  providedIn: 'root',
})
export class ChallengeHttp {
  private http = inject(HttpClient);

  // --- Retos (Challenges) ---
  getChallenges(status?: string): Observable<Challenge[]> {
    const url = status
      ? `${environment.apiUrl}/v1/challenges?status=${status}`
      : `${environment.apiUrl}/v1/challenges`;
    return this.http.get<Challenge[]>(url);
  }

  getChallengeById(id: string): Observable<Challenge> {
    return this.http.get<Challenge>(`${environment.apiUrl}/v1/challenges/${id}`);
  }

  createChallenge(dto: CreateChallengeDto): Observable<Challenge> {
    return this.http.post<Challenge>(`${environment.apiUrl}/v1/challenges`, dto);
  }

  updateChallenge(id: string, dto: UpdateChallengeDto): Observable<Challenge> {
    return this.http.put<Challenge>(`${environment.apiUrl}/v1/challenges/${id}`, dto);
  }

  updateChallengeStatus(
    id: string,
    status: 'ACTIVE' | 'COMPLETED' | 'FAILED' | 'ARCHIVED'
  ): Observable<Challenge> {
    return this.http.patch<Challenge>(`${environment.apiUrl}/v1/challenges/${id}/status`, {
      status,
    });
  }

  // --- Hitos (Milestones) ---
  createMilestone(challengeId: string, dto: CreateMilestoneDto): Observable<Milestone> {
    return this.http.post<Milestone>(
      `${environment.apiUrl}/v1/challenges/${challengeId}/milestones`,
      dto
    );
  }

  updateMilestone(
    challengeId: string,
    milestoneId: string,
    data: { is_completed?: boolean; title?: string; due_date?: string }
  ): Observable<Milestone> {
    return this.http.patch<Milestone>(
      `${environment.apiUrl}/v1/challenges/${challengeId}/milestones/${milestoneId}`,
      data
    );
  }

  deleteMilestone(challengeId: string, milestoneId: string): Observable<void> {
    return this.http.delete<void>(
      `${environment.apiUrl}/v1/challenges/${challengeId}/milestones/${milestoneId}`
    );
  }

  getUpcomingDeadlines(days: number = 3): Observable<any[]> {
    return this.http.get<any[]>(
      `${environment.apiUrl}/v1/challenges/upcoming-deadlines?days=${days}`
    );
  }
}
