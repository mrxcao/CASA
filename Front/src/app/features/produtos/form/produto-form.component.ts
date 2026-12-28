import { ImagensEditorComponent } from '../../shared/imagens/imagens-editor.component';
import { listarTodos } from '../../shared/listar-todos';
import { Component, inject, signal } from '@angular/core';
import { HttpErrorResponse } from '@angular/common/http';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { firstValueFrom } from 'rxjs';
import { ProdutosService } from '../produtos.service';
import { ProdutoDetalhe, ProdutoEntrada } from '../produtos.model';
import { EmpresasService } from '../../empresas/empresas.service';
import { EmpresaDetalhe } from '../../empresas/empresas.model';
import { LojasService } from '../../lojas/lojas.service';
import { LojaDetalhe } from '../../lojas/lojas.model';
import { texto } from '../../shared/contato-forms';
import { centavosParaReais, diaParaIso, isoParaDia, reaisParaCentavos } from '../../shared/valores';

@Component({
  selector: 'app-produto-form',
  imports: [ReactiveFormsModule, RouterLink, ImagensEditorComponent],
  templateUrl: './produto-form.component.html',
  styleUrl: './produto-form.component.css',
})
export class ProdutoFormComponent {
  private readonly fb = inject(FormBuilder).nonNullable;
  private readonly servico = inject(ProdutosService);
  private readonly empresasServico = inject(EmpresasService);
  private readonly lojasServico = inject(LojasService);
  private readonly router = inject(Router);
  private readonly rota = inject(ActivatedRoute);

  readonly idEdicao = this.rota.snapshot.paramMap.get('id');
  readonly editando = this.idEdicao !== null;

  readonly empresas = signal<EmpresaDetalhe[]>([]);
  readonly lojas = signal<LojaDetalhe[]>([]);
  readonly carregando = signal(false);
  readonly salvando = signal(false);
  readonly erro = signal<string | null>(null);
  readonly errosDeCampo = signal<{ campo: string; mensagem: string }[]>([]);

  readonly form = this.fb.group({
    nome: ['', [Validators.required, Validators.maxLength(150)]],
    categoria: ['', Validators.maxLength(60)],
    marca: ['', Validators.maxLength(60)],
    modelo: ['', Validators.maxLength(60)],
    numeroSerie: ['', Validators.maxLength(60)],
    fabricante: [''],
    loja: [''],
    dataCompra: [''],
    valor: ['', Validators.pattern(/^[\d.]*(,\d{1,2})?$/)],
    garantiaAte: [''],
    comodo: ['', Validators.maxLength(60)],
    observacoes: ['', Validators.maxLength(2000)],
  });

  constructor() {
    this.carregarApoio();
    if (this.editando) this.carregarProduto(this.idEdicao as string);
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
      await this.router.navigateByUrl('/produtos');
    } catch (err) {
      this.mostrarErro(err);
    } finally {
      this.salvando.set(false);
    }
  }

  // Vazio vai como null: na criação é ignorado; na edição remove o valor ou o vínculo.
  private montarCorpo(): ProdutoEntrada {
    const v = this.form.getRawValue();
    return {
      nome: v.nome.trim(),
      categoria: texto(v.categoria),
      marca: texto(v.marca),
      modelo: texto(v.modelo),
      numeroSerie: texto(v.numeroSerie),
      fabricante: v.fabricante || null,
      loja: v.loja || null,
      dataCompra: diaParaIso(v.dataCompra) ?? null,
      valorCentavos: reaisParaCentavos(v.valor) ?? null,
      garantiaAte: diaParaIso(v.garantiaAte) ?? null,
      comodo: texto(v.comodo),
      observacoes: texto(v.observacoes),
    };
  }

  private async carregarApoio(): Promise<void> {
    const [empresas, lojas] = await Promise.all([
      listarTodos((page, limit) =>
        this.empresasServico.listar({ page, limit, q: '', ativo: true }),
      ),
      listarTodos((page, limit) => this.lojasServico.listar({ page, limit, q: '', ativo: true })),
    ]);
    this.empresas.set(empresas.data);
    this.lojas.set(lojas.data);
  }

  private async carregarProduto(id: string): Promise<void> {
    this.carregando.set(true);
    try {
      const p = await firstValueFrom(this.servico.buscar(id));
      this.preencher(p);
    } catch {
      this.erro.set('Não foi possível carregar este produto.');
    } finally {
      this.carregando.set(false);
    }
  }

  private preencher(p: ProdutoDetalhe): void {
    this.form.patchValue({
      nome: p.nome,
      categoria: p.categoria ?? '',
      marca: p.marca ?? '',
      modelo: p.modelo ?? '',
      numeroSerie: p.numeroSerie ?? '',
      fabricante: p.fabricante ?? '',
      loja: p.loja ?? '',
      dataCompra: isoParaDia(p.dataCompra),
      valor: centavosParaReais(p.valorCentavos),
      garantiaAte: isoParaDia(p.garantiaAte),
      comodo: p.comodo ?? '',
      observacoes: p.observacoes ?? '',
    });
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
      if (corpo?.details?.length) {
        this.errosDeCampo.set(corpo.details);
      }
      this.erro.set(corpo?.message ?? 'Não foi possível salvar.');
      return;
    }
    this.erro.set('Erro inesperado ao salvar.');
  }
}
