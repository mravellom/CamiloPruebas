import { Component, EventEmitter, Input, Output } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Question, SubmitAnswersResponse } from '../../models/test.models';

@Component({
  selector: 'app-results-view',
  standalone: true,
  imports: [CommonModule],
  template: `
    <div class="card">
      <h2>3. Resultados</h2>
      <p class="score">{{ result.score }}/100</p>
      <p *ngIf="result.weak_topics.length">
        <strong>Temas débiles:</strong> {{ result.weak_topics.join(', ') }}
      </p>

      <div *ngFor="let r of result.results" style="margin: 16px 0; border-top: 1px solid #e3e6ea; padding-top: 12px;">
        <p>
          <strong>P{{ r.question_id }}.</strong>
          {{ findQuestion(r.question_id) }}
        </p>
        <p [class.correct]="r.is_correct" [class.wrong]="!r.is_correct">
          {{ r.is_correct ? '✓ Correcto' : '✗ ' + r.error_type }}
        </p>
        <p><strong>Feedback:</strong> {{ r.feedback }}</p>
        <p><strong>Cómo mejorar:</strong> {{ r.improvement }}</p>
      </div>

      <button class="secondary" (click)="restart.emit()">Empezar de nuevo</button>
    </div>
  `,
})
export class ResultsViewComponent {
  @Input({ required: true }) result!: SubmitAnswersResponse;
  @Input({ required: true }) questions: Question[] = [];
  @Output() restart = new EventEmitter<void>();

  findQuestion(id: number): string {
    return this.questions.find((q) => q.id === id)?.question ?? '';
  }
}
