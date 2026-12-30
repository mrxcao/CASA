import { listarTodos } from '../../shared/listar-todos';
import { Component, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { firstValueFrom } from 'rxjs';
import { CalendarioService } from '../calendario.service';
import { Agenda, ROTULO_STATUS } from '../calendario.model';
import { TiposCalendarioService } from '../../tipos-calendario/tipos-calendario.service';
import { TipoCalendario } from '../../tipos-calendario/tipos-calendario.model';
import { PrestadoresService } from '../../prestadores/prestadores.service';
import { ProdutosService } from '../../produtos/produtos.service';
import { ProdutoDetalhe } from '../../produtos/produtos.model';
import { Prestador } from '../../prestadores/prestadores.model';
import { formatarDataHora } from '../../shared/valores';

const LIMITE = 50;

@Component({
  selector: 'app-calendario-lista',
  imports: [FormsModule, RouterLink],
  templateUrl: './calendario-lista.component.html',
  styleUrl: './calendario-lista.component.css',
})
export class CalendarioListaComponent {
  private readonly servico = inject(CalendarioService);
  private readonly prestadoresServico = inject(PrestadoresService);
  private readonly produtosServico = inject(ProdutosService);
  private readonly tiposServico = inject(TiposCalendarioService);

  readonly itens = signal<Agenda[]>([]);
  readonly total = signal(0);
  readonly page = signal(1);
  readonly carregando = signal(false);
  readonly erro = signal<string | null>(null);
  readonly paginas = computed(() => Math.max(1, Math.ceil(this.total() / LIMITE)));

  // Mês em exibição (primeiro dia, horário do navegador).
  readonly mes = signal(new Date(new Date().getFullYear(), new Date().getMonth(), 1));
  readonly rotuloMes = computed(() =>
    this.mes().toLocaleString('pt-BR', { month: 'long', year: 'numeric' }),
  );

  private readonly nomesPrestadores = signal<Map<string, string>>(new Map());
  private readonly nomesProdutos = signal<Map<string, string>>(new Map());
  // Todos os tipos, inclusive desativados, para mostrar o nome de lançamentos antigos.
  readonly tiposMapa = signal<Map<string, TipoCalendario>>(new Map());
  // Só os ativos aparecem no filtro.
  readonly tiposFiltro = signal<TipoCalendario[]>([]);

  tipoFiltro = '';

  constructor() {
    this.carregarNomes();
    this.carregar();
  }

  formatar = formatarDataHora;
  rotuloStatus = (s: Agenda['status']) => ROTULO_STATUS[s];

  // O que a linha mostra: o prestador da visita ou o produto da compra.
  quemOuO(a: Agenda): string {
    const vinculo = this.tiposMapa().get(a.tipo)?.vinculo;
    if (vinculo === 'prestador') return this.nomesPrestadores().get(a.prestador ?? '') ?? '—';
    if (vinculo === 'produto') return this.nomesProdutos().get(a.produto ?? '') ?? '—';
    return '—';
  }

  nomeDoTipo(a: Agenda): string {
    return this.tiposMapa().get(a.tipo)?.nome ?? '—';
  }

  mesAnterior(): void {
    const m = this.mes();
    this.mes.set(new Date(m.getFullYear(), m.getMonth() - 1, 1));
    this.page.set(1);
    this.carregar();
  }

  mesSeguinte(): void {
    const m = this.mes();
    this.mes.set(new Date(m.getFullYear(), m.getMonth() + 1, 1));
    this.page.set(1);
    this.carregar();
  }

  filtrarPorTipo(): void {
    this.page.set(1);
    this.carregar();
  }

  irParaPagina(n: number): void {
    if (n < 1 || n > this.paginas()) return;
    this.page.set(n);
    this.carregar();
  }

  async remover(a: Agenda): Promise<void> {
    if (!confirm('Excluir este registro do calendário? Não tem como desfazer.')) return;
    try {
      await firstValueFrom(this.servico.remover(a._id));
      this.carregar();
    } catch {
      this.erro.set('Não foi possível excluir.');
    }
  }

  private async carregarNomes(): Promise<void> {
    const [ativos, inativos, prestadores, produtos] = await Promise.all([
      listarTodos((page, limit) => this.tiposServico.listar({ page, limit, q: '', ativo: true })),
      listarTodos((page, limit) => this.tiposServico.listar({ page, limit, q: '', ativo: false })),
      listarTodos((page, limit) =>
        this.prestadoresServico.listar({ page, limit, q: '', ativo: true }),
      ),
      listarTodos((page, limit) =>
        this.produtosServico.listar({ page, limit, q: '', ativo: true }),
      ),
    ]);
    this.tiposFiltro.set(ativos.data);
    this.tiposMapa.set(new Map([...ativos.data, ...inativos.data].map((t) => [t._id, t] as const)));
    this.nomesPrestadores.set(
      new Map(prestadores.data.map((p: Prestador) => [p._id, p.nome] as const)),
    );
    this.nomesProdutos.set(
      new Map(produtos.data.map((p: ProdutoDetalhe) => [p._id, p.nome] as const)),
    );
  }

  private async carregar(): Promise<void> {
    const inicio = this.mes();
    const fim = new Date(inicio.getFullYear(), inicio.getMonth() + 1, 0, 23, 59, 59);
    this.carregando.set(true);
    this.erro.set(null);
    try {
      const res = await firstValueFrom(
        this.servico.listar({
          page: this.page(),
          limit: LIMITE,
          de: inicio.toISOString(),
          ate: fim.toISOString(),
          tipo: this.tipoFiltro || undefined,
        }),
      );
      this.itens.set(res.data);
      this.total.set(res.total);
    } catch {
      this.erro.set('Não foi possível carregar o calendário.');
    } finally {
      this.carregando.set(false);
    }
  }
}
