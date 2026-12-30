import { listarTodos } from '../../shared/listar-todos';
import { Component, inject, signal } from '@angular/core';
import { HttpErrorResponse } from '@angular/common/http';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { firstValueFrom } from 'rxjs';
import { CalendarioService } from '../calendario.service';
import { AgendaEntrada, ROTULO_STATUS, StatusAgenda } from '../calendario.model';
import { PrestadoresService } from '../../prestadores/prestadores.service';
import { Prestador } from '../../prestadores/prestadores.model';
import { ProdutosService } from '../../produtos/produtos.service';
import { ProdutoDetalhe } from '../../produtos/produtos.model';
import { LojasService } from '../../lojas/lojas.service';
import { LojaDetalhe } from '../../lojas/lojas.model';
import { TiposCalendarioService } from '../../tipos-calendario/tipos-calendario.service';
import { TipoCalendario } from '../../tipos-calendario/tipos-calendario.model';
import { texto } from '../../shared/contato-forms';
import {
  centavosParaReais,
  dataHoraLocalParaIso,
  isoParaDataHoraLocal,
  PADRAO_VALOR_REAIS,
  reaisParaCentavos,
} from '../../shared/valores';

@Component({
  selector: 'app-calendario-form',
  imports: [ReactiveFormsModule, RouterLink],
  templateUrl: './calendario-form.component.html',
  styleUrl: './calendario-form.component.css',
})
export class CalendarioFormComponent {
  private readonly fb = inject(FormBuilder).nonNullable;
  private readonly servico = inject(CalendarioService);
  private readonly tiposServico = inject(TiposCalendarioService);
  private readonly prestadoresServico = inject(PrestadoresService);
  private readonly produtosServico = inject(ProdutosService);
  private readonly lojasServico = inject(LojasService);
  private readonly router = inject(Router);
  private readonly rota = inject(ActivatedRoute);

  readonly idEdicao = this.rota.snapshot.paramMap.get('id');
  readonly editando = this.idEdicao !== null;
  readonly rotulosStatus = Object.entries(ROTULO_STATUS) as [StatusAgenda, string][];

  readonly tipos = signal<TipoCalendario[]>([]);
  readonly prestadores = signal<Prestador[]>([]);
  readonly produtos = signal<ProdutoDetalhe[]>([]);
  readonly lojas = signal<LojaDetalhe[]>([]);
  readonly carregando = signal(false);
  readonly salvando = signal(false);
  readonly erro = signal<string | null>(null);
  readonly errosDeCampo = signal<{ campo: string; mensagem: string }[]>([]);

  readonly form = this.fb.group({
    tipo: ['', Validators.required],
    entrada: ['', Validators.required],
    saida: [''],
    prestador: [''],
    produto: [''],
    loja: [''],
    titulo: ['', Validators.maxLength(150)],
    descricao: ['', Validators.maxLength(2000)],
    valor: ['', Validators.pattern(PADRAO_VALOR_REAIS)],
    status: this.fb.control<StatusAgenda>('agendado'),
  });

  constructor() {
    // Os tipos precisam estar carregados antes do registro, para saber o vínculo na edição.
    this.carregarApoio().then(() => {
      if (this.editando) this.carregarRegistro(this.idEdicao as string);
    });
    if (!this.editando) this.preencherHoje();
  }

  // Vínculo do tipo escolhido (ou do tipo já salvo, na edição).
  get vinculoAtual(): string | undefined {
    const id = this.form.controls.tipo.value;
    return this.tipos().find((t) => t._id === id)?.vinculo;
  }

  get ehPrestador(): boolean {
    return this.vinculoAtual === 'prestador';
  }

  get ehProduto(): boolean {
    return this.vinculoAtual === 'produto';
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
        await firstValueFrom(this.servico.atualizar(this.idEdicao as string, this.montarCorpo()));
      } else {
        await firstValueFrom(this.servico.criar(this.montarCorpo()));
      }
      await this.router.navigateByUrl('/calendario');
    } catch (err) {
      this.mostrarErro(err);
    } finally {
      this.salvando.set(false);
    }
  }

  // Cadastro novo começa no dia de hoje: 00:00 até 23:59 (horário do navegador).
  private preencherHoje(): void {
    const agora = new Date();
    const p = (n: number) => String(n).padStart(2, '0');
    const dia = `${agora.getFullYear()}-${p(agora.getMonth() + 1)}-${p(agora.getDate())}`;
    this.form.patchValue({ entrada: `${dia}T00:00`, saida: `${dia}T23:59` });
  }

  // Só segue as referências do vínculo do tipo: prestador, produto e loja, cada um só quando cabe.
  private montarCorpo(): AgendaEntrada {
    const v = this.form.getRawValue();
    const corpo: AgendaEntrada = {
      entrada: dataHoraLocalParaIso(v.entrada) as string,
      saida: dataHoraLocalParaIso(v.saida) ?? null,
      prestador: this.ehPrestador ? v.prestador || null : null,
      produto: this.ehProduto ? v.produto || null : null,
      loja: this.ehProduto ? v.loja || null : null,
      titulo: texto(v.titulo),
      descricao: texto(v.descricao),
      valorCentavos: reaisParaCentavos(v.valor) ?? null,
      status: v.status,
    };
    if (!this.editando) corpo.tipo = v.tipo;
    return corpo;
  }

  private async carregarApoio(): Promise<void> {
    const [ativos, inativos, prestadores, produtos, lojas] = await Promise.all([
      listarTodos((page, limit) => this.tiposServico.listar({ page, limit, q: '', ativo: true })),
      listarTodos((page, limit) => this.tiposServico.listar({ page, limit, q: '', ativo: false })),
      listarTodos((page, limit) =>
        this.prestadoresServico.listar({ page, limit, q: '', ativo: true }),
      ),
      listarTodos((page, limit) =>
        this.produtosServico.listar({ page, limit, q: '', ativo: true }),
      ),
      listarTodos((page, limit) => this.lojasServico.listar({ page, limit, q: '', ativo: true })),
    ]);
    // Desativados entram na lista para um registro antigo ainda mostrar o tipo dele.
    this.tipos.set([...ativos.data, ...inativos.data]);
    this.prestadores.set(prestadores.data);
    this.produtos.set(produtos.data);
    this.lojas.set(lojas.data);
  }

  private async carregarRegistro(id: string): Promise<void> {
    this.carregando.set(true);
    try {
      const a = await firstValueFrom(this.servico.buscar(id));
      this.form.patchValue({
        tipo: a.tipo,
        entrada: isoParaDataHoraLocal(a.entrada),
        saida: isoParaDataHoraLocal(a.saida),
        prestador: a.prestador ?? '',
        produto: a.produto ?? '',
        loja: a.loja ?? '',
        titulo: a.titulo ?? '',
        descricao: a.descricao ?? '',
        valor: centavosParaReais(a.valorCentavos),
        status: a.status,
      });
      // O tipo não muda depois de criado: a API guarda a referência junto.
      this.form.controls.tipo.disable();
    } catch {
      this.erro.set('Não foi possível carregar este registro.');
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
      if (corpo?.details?.length) {
        this.errosDeCampo.set(corpo.details);
      }
      this.erro.set(corpo?.message ?? 'Não foi possível salvar.');
      return;
    }
    this.erro.set('Erro inesperado ao salvar.');
  }
}
