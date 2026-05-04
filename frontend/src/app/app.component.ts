import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ContentInputComponent } from './components/content-input/content-input.component';
import { TestViewComponent } from './components/test-view/test-view.component';
import { ResultsViewComponent } from './components/results-view/results-view.component';
import { ManualModalComponent } from './components/manual-modal/manual-modal.component';
import { TestService } from './services/test.service';
import {
  Question,
  SubmitAnswersResponse,
  UserAnswer,
} from './models/test.models';

type Phase = 'input' | 'test' | 'results';

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [
    CommonModule,
    ContentInputComponent,
    TestViewComponent,
    ResultsViewComponent,
    ManualModalComponent,
  ],
  template: `
    <div class="container">
      <header class="app-header">
        <h1>📚 Smart Study</h1>
        <button class="help-btn" (click)="manualOpen = true" aria-label="Abrir manual de uso">
          📖 Manual de uso
        </button>
      </header>

      <div *ngIf="error" class="error">{{ error }}</div>

      <app-content-input
        *ngIf="phase === 'input'"
        [loading]="loadingGenerate"
        (generate)="onGenerate($event)"
      ></app-content-input>

      <app-test-view
        *ngIf="phase === 'test'"
        [questions]="questions"
        [submitting]="loadingSubmit"
        (submit)="onSubmit($event)"
        (reset)="reset()"
      ></app-test-view>

      <app-results-view
        *ngIf="phase === 'results' && result"
        [result]="result"
        [questions]="questions"
        (restart)="reset()"
      ></app-results-view>

      <app-manual-modal
        [open]="manualOpen"
        (close)="manualOpen = false"
      ></app-manual-modal>
    </div>
  `,
  styles: [`
    .app-header {
      display: flex;
      align-items: center;
      justify-content: space-between;
      margin-bottom: 8px;
    }
    .help-btn {
      background: #fff;
      color: #2563eb;
      border: 1px solid #2563eb;
      border-radius: 6px;
      padding: 8px 14px;
      font-size: 13px;
      cursor: pointer;
    }
    .help-btn:hover { background: #eff6ff; }
  `],
})
export class AppComponent {
  phase: Phase = 'input';
  testId: string | null = null;
  questions: Question[] = [];
  result: SubmitAnswersResponse | null = null;
  loadingGenerate = false;
  loadingSubmit = false;
  error: string | null = null;
  manualOpen = false;

  constructor(private api: TestService) {}

  onGenerate(content: string): void {
    this.error = null;
    this.loadingGenerate = true;
    this.api.generateTest(content).subscribe({
      next: (res) => {
        this.testId = res.test_id;
        this.questions = res.questions;
        this.phase = 'test';
        this.loadingGenerate = false;
      },
      error: (err) => {
        this.error = this.extractError(err);
        this.loadingGenerate = false;
      },
    });
  }

  onSubmit(answers: UserAnswer[]): void {
    if (!this.testId) return;
    this.error = null;
    this.loadingSubmit = true;
    this.api.submitAnswers(this.testId, answers).subscribe({
      next: (res) => {
        this.result = res;
        this.phase = 'results';
        this.loadingSubmit = false;
      },
      error: (err) => {
        this.error = this.extractError(err);
        this.loadingSubmit = false;
      },
    });
  }

  reset(): void {
    this.phase = 'input';
    this.testId = null;
    this.questions = [];
    this.result = null;
    this.error = null;
  }

  private extractError(err: unknown): string {
    const e = err as { error?: { detail?: { detail?: string } | string } };
    const detail = e?.error?.detail;
    if (typeof detail === 'string') return detail;
    if (detail && typeof detail === 'object' && 'detail' in detail) {
      return (detail as { detail: string }).detail;
    }
    return 'Error inesperado al comunicarse con el servidor.';
  }
}
