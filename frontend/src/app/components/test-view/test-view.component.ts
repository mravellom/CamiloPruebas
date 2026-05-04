import { Component, EventEmitter, Input, Output } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Question, UserAnswer } from '../../models/test.models';

@Component({
  selector: 'app-test-view',
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
    <div class="card">
      <h2>2. Responde la prueba</h2>
      <div *ngFor="let q of questions" style="margin-bottom: 24px;">
        <div>
          <span class="tag" [class.easy]="q.difficulty === 'easy'"
                            [class.medium]="q.difficulty === 'medium'"
                            [class.hard]="q.difficulty === 'hard'">
            {{ q.difficulty }}
          </span>
          <span class="tag">{{ q.topic }}</span>
        </div>
        <p><strong>P{{ q.id }}.</strong> {{ q.question }}</p>

        <ng-container *ngIf="q.type === 'multiple_choice'">
          <label class="option" *ngFor="let opt of $any(q).options">
            <input
              type="radio"
              [name]="'q' + q.id"
              [value]="opt"
              [(ngModel)]="answers[q.id]"
            />
            {{ opt }}
          </label>
        </ng-container>

        <ng-container *ngIf="q.type === 'open'">
          <textarea
            rows="4"
            [(ngModel)]="answers[q.id]"
            [name]="'q' + q.id"
            placeholder="Escribe tu respuesta…"
          ></textarea>
        </ng-container>
      </div>

      <div style="display: flex; gap: 8px;">
        <button (click)="onSubmit()" [disabled]="submitting || !allAnswered()">
          {{ submitting ? 'Corrigiendo…' : 'Enviar respuestas' }}
        </button>
        <button class="secondary" (click)="reset.emit()">Volver</button>
        <small *ngIf="!allAnswered()">Responde todas las preguntas.</small>
      </div>
    </div>
  `,
})
export class TestViewComponent {
  @Input({ required: true }) questions: Question[] = [];
  @Input() submitting = false;
  @Output() submit = new EventEmitter<UserAnswer[]>();
  @Output() reset = new EventEmitter<void>();

  answers: Record<number, string> = {};

  allAnswered(): boolean {
    return this.questions.every((q) => (this.answers[q.id] ?? '').trim().length > 0);
  }

  onSubmit(): void {
    if (!this.allAnswered()) return;
    const payload: UserAnswer[] = this.questions.map((q) => ({
      question_id: q.id,
      answer: this.answers[q.id].trim(),
    }));
    this.submit.emit(payload);
  }
}
