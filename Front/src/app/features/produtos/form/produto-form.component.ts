import { ImagensEditorComponent } from '../../shared/imagens/imagens-editor.component';
import { listarTodos } from '../../shared/listar-todos';
import { ImagensService } from '../../shared/imagens/imagens.service';
import { ImagemArquivo } from '../../shared/imagens/imagens.model';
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
import { ManuaisService } from '../../manuais/manuais.service';
import { ManualDetalhe } from '../../manuais/manuais.model';
import {
  PADRAO_VALOR_REAIS,
  centavosParaReais,
  diaParaIso,
  isoParaDia,
  reaisParaCentavos,
} from '../../shared/valores';

@Component({
  selector: 'app-produto-form',
  imports: [ReactiveFormsModule, RouterLink, ImagensEditorComponent],
  templateUrl: './produto-form.component.html',
  styleUrl: './produto-form.component.css',
})
export class ProdutoFormComponent {
  private readonly fb = inject(FormBuilder).nonNullable;
  private readonly servico = inject(ProdutosService);
  private readonly imagens = inject(ImagensService);
  private readonly empresasServico = inject(EmpresasService);
  private readonly lojasServico = inject(LojasService);
  private readonly router = inject(Router);
  private readonly rota = inject(ActivatedRoute);

  readonly idEdicao = this.rota.snapshot.paramMap.get('id');
  // Manuais deste produto, para mostrar a lista no formulário.
  readonly manuais = signal<ManualDetalhe[]>([]);
  private readonly manuaisServico = inject(ManuaisService);
  readonly editando = this.idEdicao !== null;

  readonly empresas = signal<EmpresaDetalhe[]>([]);
  readonly lojas = signal<LojaDetalhe[]>([]);
  readonly notaFiscal = signal<ImagemArquivo | null>(null);
  readonly ocupadoNota = signal(false);
  readonly erroNota = signal<string | null>(null);
  private arquivoNota: File | null = null;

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
    valor: ['', Validators.pattern(PADRAO_VALOR_REAIS)],
    garantiaAte: [''],
    comodo: ['', Validators.maxLength(60)],
    observacoes: ['', Validators.maxLength(2000)],
  });

  constructor() {
    this.carregarApoio();
    if (this.editando) {
      this.carregarProduto(this.idEdicao as string);
      this.carregarManuais(this.idEdicao as string);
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

  private async carregarManuais(produtoId: string): Promise<void> {
    try {
      const res = await listarTodos((page, limit) =>
        this.manuaisServico.listar(page, limit, produtoId),
      );
      this.manuais.set(res.data.sort((a, b) => a.titulo.localeCompare(b.titulo)));
    } catch {
      this.erro.set('Não foi possível carregar os manuais deste produto.');
    }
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

  escolhidaNota(evento: Event): void {
    this.arquivoNota = (evento.target as HTMLInputElement).files?.[0] ?? null;
  }

  async enviarNota(): Promise<void> {
    if (!this.arquivoNota || !this.idEdicao) return;
    this.ocupadoNota.set(true);
    this.erroNota.set(null);
    try {
      await firstValueFrom(this.servico.enviarNotaFiscal(this.idEdicao, this.arquivoNota));
      this.arquivoNota = null;
      await this.recarregarNota();
    } catch (err) {
      this.erroNota.set(this.mensagemNota(err));
    } finally {
      this.ocupadoNota.set(false);
    }
  }

  async removerNota(): Promise<void> {
    if (!this.idEdicao) return;
    if (!confirm('Remover a nota fiscal? O arquivo também é apagado do servidor.')) return;
    this.ocupadoNota.set(true);
    this.erroNota.set(null);
    try {
      await firstValueFrom(this.servico.removerNotaFiscal(this.idEdicao));
      this.notaFiscal.set(null);
    } catch (err) {
      this.erroNota.set(this.mensagemNota(err));
    } finally {
      this.ocupadoNota.set(false);
    }
  }

  async baixarNota(): Promise<void> {
    const nota = this.notaFiscal();
    if (!nota) return;
    try {
      const blob = await firstValueFrom(this.imagens.binario(nota.chave));
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = nota.nomeOriginal;
      link.click();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
    } catch {
      this.erroNota.set('Não foi possível baixar a nota fiscal.');
    }
  }

  private async recarregarNota(): Promise<void> {
    const p = await firstValueFrom(this.servico.buscar(this.idEdicao as string));
    this.notaFiscal.set(p.notaFiscal ?? null);
  }

  private mensagemNota(err: unknown): string {
    if (err instanceof HttpErrorResponse) {
      if (err.status === 413) return 'Arquivo grande demais.';
      if (err.status === 415) return 'Formato não aceito. Use PDF, jpeg, png, webp ou heic.';
      return err.error?.error?.message ?? 'Não foi possível concluir.';
    }
    return 'Erro inesperado.';
  }

  private preencher(p: ProdutoDetalhe): void {
    this.notaFiscal.set(p.notaFiscal ?? null);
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
