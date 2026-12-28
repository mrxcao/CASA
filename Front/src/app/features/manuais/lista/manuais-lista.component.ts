import { MiniaturaComponent } from '../../shared/imagens/miniatura.component';
import { listarTodos } from '../../shared/listar-todos';
import { Component, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { firstValueFrom } from 'rxjs';
import { ManuaisService } from '../manuais.service';
import { ManualDetalhe } from '../manuais.model';
import { ProdutosService } from '../../produtos/produtos.service';
import { ProdutoDetalhe } from '../../produtos/produtos.model';

const LIMITE = 20;

@Component({
  selector: 'app-manuais-lista',
  imports: [MiniaturaComponent, RouterLink],
  templateUrl: './manuais-lista.component.html',
  styleUrl: './manuais-lista.component.css',
})
export class ManuaisListaComponent {
  private readonly servico = inject(ManuaisService);
  private readonly produtosServico = inject(ProdutosService);

  readonly itens = signal<ManualDetalhe[]>([]);
  readonly total = signal(0);
  readonly page = signal(1);
  readonly carregando = signal(false);
  readonly erro = signal<string | null>(null);
  readonly paginas = computed(() => Math.max(1, Math.ceil(this.total() / LIMITE)));
  private readonly nomesProdutos = signal<Map<string, string>>(new Map());

  constructor() {
    this.carregarProdutos();
    this.carregar();
  }

  nomeDoProduto(m: ManualDetalhe): string {
    return this.nomesProdutos().get(m.produto) ?? '—';
  }

  irParaPagina(n: number): void {
    if (n < 1 || n > this.paginas()) return;
    this.page.set(n);
    this.carregar();
  }

  async remover(m: ManualDetalhe): Promise<void> {
    const aviso = `Excluir o manual "${m.titulo}"? Os arquivos dele também são apagados. Não tem como desfazer.`;
    if (!confirm(aviso)) return;
    try {
      await firstValueFrom(this.servico.remover(m._id));
      this.carregar();
    } catch {
      this.erro.set('Não foi possível excluir.');
    }
  }

  private async carregarProdutos(): Promise<void> {
    const res = await listarTodos((page, limit) =>
      this.produtosServico.listar({ page, limit, q: '', ativo: true }),
    );
    this.nomesProdutos.set(new Map(res.data.map((p: ProdutoDetalhe) => [p._id, p.nome] as const)));
  }

  private async carregar(): Promise<void> {
    this.carregando.set(true);
    this.erro.set(null);
    try {
      const res = await firstValueFrom(this.servico.listar(this.page(), LIMITE));
      this.itens.set(res.data);
      this.total.set(res.total);
    } catch {
      this.erro.set('Não foi possível carregar os manuais.');
    } finally {
      this.carregando.set(false);
    }
  }
}
