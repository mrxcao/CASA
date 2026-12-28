import { Component, effect, inject, input, signal } from '@angular/core';
import { HttpErrorResponse } from '@angular/common/http';
import { firstValueFrom } from 'rxjs';
import { ImagensService } from './imagens.service';
import { ImagemArquivo, LIMITE_IMAGENS } from './imagens.model';
import { MiniaturaComponent } from './miniatura.component';

// Seção de imagens de um cadastro. Usa o registro salvo: `base` é o recurso e `id` o registro.
@Component({
  selector: 'app-imagens-editor',
  imports: [MiniaturaComponent],
  templateUrl: './imagens-editor.component.html',
  styleUrl: './imagens-editor.component.css',
})
export class ImagensEditorComponent {
  private readonly servico = inject(ImagensService);

  readonly base = input.required<string>();
  readonly id = input.required<string>();
  readonly limite = LIMITE_IMAGENS;

  readonly imagens = signal<ImagemArquivo[]>([]);
  readonly ocupado = signal(false);
  readonly erro = signal<string | null>(null);
  arquivo: File | null = null;

  constructor() {
    effect(() => {
      this.carregar(this.base(), this.id());
    });
  }

  escolhido(evento: Event): void {
    this.arquivo = (evento.target as HTMLInputElement).files?.[0] ?? null;
  }

  async enviar(): Promise<void> {
    if (!this.arquivo) return;
    this.ocupado.set(true);
    this.erro.set(null);
    try {
      await firstValueFrom(this.servico.enviar(this.base(), this.id(), this.arquivo));
      this.arquivo = null;
      const campo = document.getElementById(this.idInput()) as HTMLInputElement | null;
      if (campo) campo.value = '';
      await this.carregar(this.base(), this.id());
    } catch (err) {
      this.erro.set(this.mensagem(err));
    } finally {
      this.ocupado.set(false);
    }
  }

  async remover(img: ImagemArquivo): Promise<void> {
    if (!confirm('Remover esta imagem? O arquivo também é apagado do servidor.')) return;
    this.ocupado.set(true);
    this.erro.set(null);
    try {
      await firstValueFrom(this.servico.remover(this.base(), this.id(), img.chave));
      await this.carregar(this.base(), this.id());
    } catch (err) {
      this.erro.set(this.mensagem(err));
    } finally {
      this.ocupado.set(false);
    }
  }

  idInput(): string {
    return `arquivo-${this.base().replace(/\W/g, '')}-${this.id()}`;
  }

  private async carregar(base: string, id: string): Promise<void> {
    try {
      const registro = await firstValueFrom(this.servico.imagensDo(base, id));
      this.imagens.set(registro.imagens ?? []);
    } catch (err) {
      this.erro.set(this.mensagem(err));
    }
  }

  private mensagem(err: unknown): string {
    if (err instanceof HttpErrorResponse) {
      if (err.status === 413) return 'Imagem grande demais.';
      if (err.status === 415) return 'Formato não aceito. Use jpeg, png, webp ou heic.';
      return err.error?.error?.message ?? 'Não foi possível concluir.';
    }
    return 'Erro inesperado.';
  }
}
