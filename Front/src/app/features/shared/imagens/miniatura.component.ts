import { Component, DestroyRef, HostListener, effect, inject, input, signal } from '@angular/core';
import { ImagensService } from './imagens.service';

// Miniatura de uma imagem protegida por token. Busca o binário e mostra com um object URL.
// Clicar na miniatura abre a imagem ampliada (a mesma URL, sem nova requisição).
@Component({
  selector: 'app-miniatura',
  template: `
    @if (url(); as src) {
      <button
        type="button"
        class="abrir"
        (click)="ampliar()"
        [attr.aria-label]="'Ampliar ' + alt()"
      >
        <img [src]="src" [alt]="alt()" />
      </button>
    } @else {
      <span class="sem-imagem">...</span>
    }

    @if (ampliada() && url(); as src) {
      <div class="ampliada" role="dialog" aria-modal="true" (click)="fechar()">
        <img [src]="src" [alt]="alt()" />
        <button type="button" class="fechar" (click)="fechar()" aria-label="Fechar">✕</button>
      </div>
    }
  `,
  styles: `
    .abrir {
      display: block;
      padding: 0;
      border: 0;
      background: none;
      cursor: zoom-in;
      line-height: 0;
    }
    img,
    .sem-imagem {
      display: block;
      width: 56px;
      height: 56px;
      border-radius: 6px;
      border: 1px solid var(--cor-borda);
      object-fit: cover;
    }
    .sem-imagem {
      background: var(--cor-superficie);
    }
    .ampliada {
      position: fixed;
      inset: 0;
      z-index: 1000;
      display: flex;
      align-items: center;
      justify-content: center;
      background: rgba(0, 0, 0, 0.85);
      cursor: zoom-out;
    }
    .ampliada img {
      width: auto;
      height: auto;
      max-width: 92vw;
      max-height: 92vh;
      border: 0;
      border-radius: 8px;
      object-fit: contain;
    }
    .fechar {
      position: absolute;
      top: 16px;
      right: 16px;
      padding: 6px 12px;
      border: 0;
      border-radius: 6px;
      background: rgba(255, 255, 255, 0.9);
      color: #111;
      font-size: 18px;
      cursor: pointer;
    }
  `,
})
export class MiniaturaComponent {
  private readonly servico = inject(ImagensService);

  readonly chave = input.required<string>();
  readonly alt = input('Imagem');
  readonly url = signal<string | null>(null);
  readonly ampliada = signal(false);
  private atual: string | null = null;

  constructor() {
    effect((onCleanup) => {
      const chave = this.chave();
      let vivo = true;
      const sub = this.servico.binario(chave).subscribe({
        next: (blob) => {
          if (!vivo) return;
          this.trocar(URL.createObjectURL(blob));
        },
        error: () => this.trocar(null),
      });
      onCleanup(() => {
        vivo = false;
        sub.unsubscribe();
      });
    });
    inject(DestroyRef).onDestroy(() => this.trocar(null));
  }

  ampliar(): void {
    this.ampliada.set(true);
  }

  fechar(): void {
    this.ampliada.set(false);
  }

  @HostListener('document:keydown.escape')
  protected aoApertarEsc(): void {
    this.fechar();
  }

  // Libera o object URL anterior para não vazar memória.
  private trocar(novo: string | null): void {
    if (this.atual) URL.revokeObjectURL(this.atual);
    this.atual = novo;
    this.url.set(novo);
  }
}
