import { ImagensEditorComponent } from '../../shared/imagens/imagens-editor.component';
import { Component, inject, signal } from '@angular/core';
import { HttpErrorResponse } from '@angular/common/http';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { firstValueFrom } from 'rxjs';
import { TiposCalendarioService } from '../tipos-calendario.service';
import { ROTULO_VINCULO, TipoCalendarioCriacao, Vinculo } from '../tipos-calendario.model';

@Component({
  selector: 'app-tipos-calendario-form',
  imports: [ReactiveFormsModule, RouterLink, ImagensEditorComponent],
  templateUrl: './tipos-calendario-form.component.html',
  styleUrl: './tipos-calendario-form.component.css',
})
export class TiposCalendarioFormComponent {
  private readonly fb = inject(FormBuilder);
  private readonly servico = inject(TiposCalendarioService);
  private readonly router = inject(Router);
  private readonly rota = inject(ActivatedRoute);

  readonly idEdicao = this.rota.snapshot.paramMap.get('id');
  readonly editando = this.idEdicao !== null;
  readonly rotulosVinculo = Object.entries(ROTULO_VINCULO) as [Vinculo, string][];

  readonly carregando = signal(false);
  readonly salvando = signal(false);
  readonly erro = signal<string | null>(null);
  readonly errosDeCampo = signal<{ campo: string; mensagem: string }[]>([]);

  readonly form = this.fb.nonNullable.group({
    nome: ['', [Validators.required, Validators.maxLength(100)]],
    vinculo: ['nenhum' as Vinculo],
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
      if (this.editando) {
        await firstValueFrom(this.servico.atualizar(this.idEdicao as string, this.montarEdicao()));
      } else {
        await firstValueFrom(this.servico.criar(this.montarCriacao()));
      }
      await this.router.navigateByUrl('/tipos-calendario');
    } catch (err) {
      this.mostrarErro(err);
    } finally {
      this.salvando.set(false);
    }
  }

  private montarCriacao(): TipoCalendarioCriacao {
    const v = this.form.getRawValue();
    const descricao = v.descricao.trim();
    return {
      nome: v.nome.trim(),
      vinculo: v.vinculo,
      ...(descricao ? { descricao } : {}),
    };
  }

  // O vínculo não entra na edição: a API não aceita trocá-lo.
  private montarEdicao(): { nome: string; descricao?: string } {
    const v = this.form.getRawValue();
    const descricao = v.descricao.trim();
    return {
      nome: v.nome.trim(),
      ...(descricao ? { descricao } : {}),
    };
  }

  private async carregarTipo(id: string): Promise<void> {
    this.carregando.set(true);
    try {
      const t = await firstValueFrom(this.servico.buscar(id));
      this.form.patchValue({ nome: t.nome, vinculo: t.vinculo, descricao: t.descricao ?? '' });
      this.form.controls.vinculo.disable();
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
