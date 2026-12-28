import { ImagensEditorComponent } from '../../shared/imagens/imagens-editor.component';
import { Component, inject, signal } from '@angular/core';
import { HttpErrorResponse } from '@angular/common/http';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { firstValueFrom } from 'rxjs';
import { TiposPrestadorService } from '../tipos-prestador.service';
import { TipoPrestadorEntrada } from '../tipos-prestador.model';

@Component({
  selector: 'app-tipo-prestador-form',
  imports: [ReactiveFormsModule, RouterLink, ImagensEditorComponent],
  templateUrl: './tipo-prestador-form.component.html',
  styleUrl: './tipo-prestador-form.component.css',
})
export class TipoPrestadorFormComponent {
  private readonly fb = inject(FormBuilder);
  private readonly servico = inject(TiposPrestadorService);
  private readonly router = inject(Router);
  private readonly rota = inject(ActivatedRoute);

  readonly idEdicao = this.rota.snapshot.paramMap.get('id');
  readonly editando = this.idEdicao !== null;

  readonly carregando = signal(false);
  readonly salvando = signal(false);
  readonly erro = signal<string | null>(null);
  readonly errosDeCampo = signal<{ campo: string; mensagem: string }[]>([]);

  readonly form = this.fb.nonNullable.group({
    nome: ['', [Validators.required, Validators.maxLength(100)]],
    atendeNaCasa: [false],
    descricao: ['', Validators.maxLength(500)],
  });

  constructor() {
    if (this.editando) this.carregarTipo(this.idEdicao as string);
  }

  async salvar(): Promise<void> {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    this.salvando.set(true);
    this.erro.set(null);
    this.errosDeCampo.set([]);
    try {
      const dados = this.montarCorpo();
      if (this.editando) {
        await firstValueFrom(this.servico.atualizar(this.idEdicao as string, dados));
      } else {
        await firstValueFrom(this.servico.criar(dados));
      }
      await this.router.navigateByUrl('/tipos-prestador');
    } catch (err) {
      this.mostrarErro(err);
    } finally {
      this.salvando.set(false);
    }
  }

  // Campo vazio vira ausente no corpo (a API não aceita strings vazias em descricao).
  private montarCorpo(): TipoPrestadorEntrada {
    const v = this.form.getRawValue();
    const descricao = v.descricao.trim();
    return {
      nome: v.nome.trim(),
      atendeNaCasa: v.atendeNaCasa,
      ...(descricao ? { descricao } : {}),
    };
  }

  private async carregarTipo(id: string): Promise<void> {
    this.carregando.set(true);
    try {
      const t = await firstValueFrom(this.servico.buscar(id));
      this.form.patchValue({
        nome: t.nome,
        atendeNaCasa: t.atendeNaCasa,
        descricao: t.descricao ?? '',
      });
    } catch {
      this.erro.set('Não foi possível carregar este tipo.');
    } finally {
      this.carregando.set(false);
    }
  }

  private mostrarErro(err: unknown): void {
    if (err instanceof HttpErrorResponse) {
      const corpo = err.error?.error;
      if (err.status === 0) {
        this.erro.set('Não foi possível falar com a API.');
        return;
      }
      if (err.status === 401) {
        this.erro.set('Sua sessão terminou. Entre de novo.');
        return;
      }
      if (err.status === 409) {
        this.erro.set('Já existe um tipo com este nome, desativado ou não.');
        return;
      }
      if (corpo?.details?.length) {
        this.errosDeCampo.set(corpo.details);
      }
      this.erro.set(corpo?.message ?? 'Não foi possível salvar.');
      return;
    }
    this.erro.set('Erro inesperado ao salvar.');
  }
}
