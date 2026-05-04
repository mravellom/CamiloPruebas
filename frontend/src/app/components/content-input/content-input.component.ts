import { Component, EventEmitter, Input, Output } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { CommonModule } from '@angular/common';

@Component({
  selector: 'app-content-input',
  standalone: true,
  imports: [FormsModule, CommonModule],
  template: `
    <div class="card">
      <h2>1. Pega tu resumen</h2>
      <p>Pega el resumen de la materia. La IA generará una prueba universitaria.</p>
      <textarea
        rows="10"
        [(ngModel)]="content"
        placeholder="Ej: La Revolución Industrial fue un proceso de transformación económica..."
      ></textarea>
      <div style="margin-top: 12px; display: flex; gap: 8px; align-items: center;">
        <button (click)="onGenerate()" [disabled]="loading || !canSubmit()">
          {{ loading ? 'Generando…' : 'Generar prueba' }}
        </button>
        <small *ngIf="!canSubmit()">Mínimo 30 caracteres.</small>
      </div>
    </div>
  `,
})
export class ContentInputComponent {
  content = '';
  @Input() loading = false;
  @Output() generate = new EventEmitter<string>();

  canSubmit(): boolean {
    return this.content.trim().length >= 30;
  }

  onGenerate(): void {
    if (this.canSubmit()) {
      this.generate.emit(this.content.trim());
    }
  }
}
