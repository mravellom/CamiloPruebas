import { Component, EventEmitter, HostListener, Input, Output } from '@angular/core';
import { CommonModule } from '@angular/common';

@Component({
  selector: 'app-manual-modal',
  standalone: true,
  imports: [CommonModule],
  template: `
    <div *ngIf="open" class="modal-backdrop" (click)="onBackdropClick($event)">
      <div class="modal" role="dialog" aria-labelledby="manual-title" aria-modal="true">
        <header class="modal-header">
          <h2 id="manual-title">📖 Manual de uso</h2>
          <button class="close-btn" (click)="close.emit()" aria-label="Cerrar">×</button>
        </header>

        <div class="modal-body">
          <section>
            <h3>¿Qué hace Smart Study?</h3>
            <p>
              Genera pruebas universitarias a partir de un resumen, te permite responderlas y
              corrige tus respuestas con feedback pedagógico.
            </p>
          </section>

          <section>
            <h3>1️⃣ Pega tu resumen</h3>
            <ul>
              <li>Pega el texto en el cuadro de la pantalla principal.</li>
              <li>Mínimo 30 caracteres. Cuanto más completo el resumen, mejores las preguntas.</li>
              <li>Click en <strong>"Generar prueba"</strong>. La IA tarda unos segundos.</li>
            </ul>
          </section>

          <section>
            <h3>2️⃣ Responde la prueba</h3>
            <ul>
              <li>Verás 5+ preguntas con su dificultad (
                <span class="tag easy">easy</span>
                <span class="tag medium">medium</span>
                <span class="tag hard">hard</span>) y el tema.
              </li>
              <li><strong>Multiple choice:</strong> selecciona una opción.</li>
              <li><strong>Pregunta abierta:</strong> escribe tu respuesta con tus palabras.</li>
              <li>Debes responder todas para poder enviar.</li>
            </ul>
          </section>

          <section>
            <h3>3️⃣ Revisa tus resultados</h3>
            <ul>
              <li><strong>Score (0–100):</strong> ponderado por dificultad (easy=1, medium=2, hard=3).</li>
              <li><strong>Feedback:</strong> qué estuvo bien o mal en cada respuesta.</li>
              <li><strong>Cómo mejorar:</strong> acción concreta (qué releer, qué practicar).</li>
              <li><strong>Temas débiles:</strong> en qué enfocar tu próximo repaso.</li>
            </ul>
          </section>

          <section>
            <h3>Tipos de error</h3>
            <ul>
              <li><strong>conceptual:</strong> confundes dos ideas relacionadas.</li>
              <li><strong>factual:</strong> dato erróneo o contradicción con el resumen.</li>
              <li><strong>incompleto:</strong> tu respuesta omite puntos clave esperados.</li>
            </ul>
          </section>

          <section>
            <h3>Consejos</h3>
            <ul>
              <li>Para preguntas abiertas, estructura: define → explica → ejemplo.</li>
              <li>Si un tema aparece como débil, vuelve al resumen y genera una nueva prueba.</li>
              <li>Puedes volver atrás con el botón <strong>"Volver"</strong> sin perder el resumen.</li>
            </ul>
          </section>
        </div>

        <footer class="modal-footer">
          <button (click)="close.emit()">Entendido</button>
        </footer>
      </div>
    </div>
  `,
  styles: [`
    .modal-backdrop {
      position: fixed;
      inset: 0;
      background: rgba(15, 23, 42, 0.55);
      display: flex;
      align-items: center;
      justify-content: center;
      z-index: 1000;
      padding: 16px;
    }
    .modal {
      background: #fff;
      border-radius: 10px;
      width: 100%;
      max-width: 640px;
      max-height: 85vh;
      display: flex;
      flex-direction: column;
      box-shadow: 0 20px 50px rgba(0,0,0,0.25);
      animation: pop .15s ease-out;
    }
    @keyframes pop {
      from { transform: scale(0.95); opacity: 0; }
      to { transform: scale(1); opacity: 1; }
    }
    .modal-header {
      display: flex;
      align-items: center;
      justify-content: space-between;
      padding: 16px 20px;
      border-bottom: 1px solid #e3e6ea;
    }
    .modal-header h2 { margin: 0; font-size: 18px; }
    .close-btn {
      background: transparent;
      color: #475569;
      border: 0;
      font-size: 28px;
      line-height: 1;
      padding: 0 6px;
      cursor: pointer;
    }
    .close-btn:hover { color: #1a1a1a; }
    .modal-body {
      padding: 16px 20px;
      overflow-y: auto;
    }
    .modal-body section { margin-bottom: 18px; }
    .modal-body h3 { margin: 0 0 6px; font-size: 15px; }
    .modal-body p, .modal-body li { font-size: 14px; line-height: 1.5; }
    .modal-body ul { margin: 4px 0; padding-left: 20px; }
    .modal-footer {
      padding: 12px 20px;
      border-top: 1px solid #e3e6ea;
      text-align: right;
    }
  `],
})
export class ManualModalComponent {
  @Input() open = false;
  @Output() close = new EventEmitter<void>();

  onBackdropClick(event: MouseEvent): void {
    if (event.target === event.currentTarget) {
      this.close.emit();
    }
  }

  @HostListener('document:keydown.escape')
  onEscape(): void {
    if (this.open) this.close.emit();
  }
}
