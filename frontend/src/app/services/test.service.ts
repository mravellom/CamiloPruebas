import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import {
  GenerateTestResponse,
  SubmitAnswersResponse,
  UserAnswer,
} from '../models/test.models';

@Injectable({ providedIn: 'root' })
export class TestService {
  private readonly baseUrl = 'http://localhost:8000';

  constructor(private http: HttpClient) {}

  generateTest(content: string): Observable<GenerateTestResponse> {
    return this.http.post<GenerateTestResponse>(
      `${this.baseUrl}/generate-test`,
      { content },
    );
  }

  submitAnswers(
    testId: string,
    answers: UserAnswer[],
  ): Observable<SubmitAnswersResponse> {
    return this.http.post<SubmitAnswersResponse>(
      `${this.baseUrl}/submit-answers`,
      { test_id: testId, answers },
    );
  }
}
