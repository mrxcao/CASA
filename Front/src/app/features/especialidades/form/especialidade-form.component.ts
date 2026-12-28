import { ImagensEditorComponent } from '../../shared/imagens/imagens-editor.component';
import { listarTodos } from '../../shared/listar-todos';
import { Component, inject, signal } from '@angular/core';
import { HttpErrorResponse } from '@angular/common/http';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { firstValueFrom } from 'rxjs';
import { EspecialidadesService } from '../especialidades.service';
import { EspecialidadeEntrada } from '../especialidades.model';
import { TiposPrestadorService } from '../../tipos-prestador/tipos-prestador.service';
import { TipoPrestador } from '../../tipos-prestador/tipos-prestador.model';

@Component({
  selector: 'app-especialidade-form',
  imports: [ReactiveFormsModule, RouterLink, ImagensEditorComponent],
  templateUrl: './especialidade-form.component.html',
  styleUrl: './especialidade-form.component.css',
})
export class EspecialidadeFormComponent {
  private readonly fb = inject(FormBuilder);
  private readonly servico = inject(EspecialidadesService);
  private readonly tiposServico = inject(TiposPrestadorService);
  private readonly router = inject(Router);
  private readonly rota = inject(ActivatedRoute);

  readonly idEdicao = this.rota.snapshot.paramMap.get('id');
  readonly editando = this.idEdicao !== null;

  readonly tipos = signal<TipoPrestador[]>([]);
  readonly carregando = signal(false);
  readonly salvando = signal(false);
  readonly erro = signal<string | null>(null);
  readonly errosDeCampo = signal<{ campo: string; mensagem: string }[]>([]);

  readonly form = this.fb.nonNullable.group({
    nome: ['', [Validators.required, Validators.maxLength(100)]],
    tipo: ['', Validators.required],
    descricao: ['', Validators.maxLength(500)],
  });

  constructor() {
    this.carregarTipos();
    if (this.editando) {
      // O tipo não muda depois de criada (a API recusa), então fica travado na edição.
      this.form.controls.tipo.disable();
      this.carregarEspecialidade(this.idEdicao as string);
    }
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
        const { tipo: _tipo, ...semTipo } = dados;
        await firstValueFrom(this.servico.atualizar(this.idEdicao as string, semTipo));
      } else {
        await firstValueFrom(this.servico.criar(dados));
      }
      await this.router.navigateByUrl('/especialidades');
    } catch (err) {
      this.mostrarErro(err);
    } finally {
      this.salvando.set(false);
    }
  }

  // Campo vazio de descrição não vai no corpo.
  private montarCorpo(): EspecialidadeEntrada {
    const v = this.form.getRawValue();
    const descricao = v.descricao.trim();
    return {
      nome: v.nome.trim(),
      tipo: v.tipo,
      ...(descricao ? { descricao } : {}),
    };
  }

  private async carregarTipos(): Promise<void> {
    const res = await listarTodos((page, limit) =>
      this.tiposServico.listar({ page, limit, q: '', ativo: true }),
    );
    this.tipos.set(res.data);
  }

  private async carregarEspecialidade(id: string): Promise<void> {
    this.carregando.set(true);
    try {
      const e = await firstValueFrom(this.servico.buscar(id));
      this.form.patchValue({ nome: e.nome, tipo: e.tipo, descricao: e.descricao ?? '' });
    } catch {
      this.erro.set('Não foi possível carregar esta especialidade.');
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
        this.erro.set('Já existe uma especialidade com este nome neste tipo.');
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
