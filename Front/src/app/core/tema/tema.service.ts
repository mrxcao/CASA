import { DOCUMENT } from '@angular/common';
import { Injectable, effect, inject, signal } from '@angular/core';

export type Tema = 'claro' | 'escuro';
const CHAVE = 'casa.tema';

// Tema salvo pelo usuário; se não houver, segue a preferência do sistema.
@Injectable({ providedIn: 'root' })
export class TemaService {
  private readonly documento = inject(DOCUMENT);

  readonly tema = signal<Tema>(this.inicial());

  constructor() {
    effect(() => {
      const tema = this.tema();
      this.documento.documentElement.setAttribute('data-tema', tema);
      localStorage.setItem(CHAVE, tema);
    });
  }

  alternar(): void {
    this.tema.update((t) => (t === 'claro' ? 'escuro' : 'claro'));
  }

  private inicial(): Tema {
    const salvo = localStorage.getItem(CHAVE);
    if (salvo === 'claro' || salvo === 'escuro') return salvo;
    return window.matchMedia?.('(prefers-color-scheme: dark)').matches ? 'escuro' : 'claro';
  }
}
