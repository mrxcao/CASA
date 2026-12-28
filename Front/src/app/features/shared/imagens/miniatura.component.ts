import { Component, DestroyRef, effect, inject, input, signal } from '@angular/core';
import { ImagensService } from './imagens.service';

// Miniatura de uma imagem protegida por token. Busca o binário e mostra com um object URL.
@Component({
  selector: 'app-miniatura',
  template: `
    @if (url(); as src) {
      <img [src]="src" [alt]="alt()" />
    } @else {
      <span class="sem-imagem">...</span>
    }
  `,
  styles: `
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
  `,
})
export class MiniaturaComponent {
  private readonly servico = inject(ImagensService);

  readonly chave = input.required<string>();
  readonly alt = input('Imagem');
  readonly url = signal<string | null>(null);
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

  // Libera o object URL anterior para não vazar memória.
  private trocar(novo: string | null): void {
    if (this.atual) URL.revokeObjectURL(this.atual);
    this.atual = novo;
    this.url.set(novo);
  }
}
