import { MiniaturaComponent } from '../../shared/imagens/miniatura.component';
import { listarTodos } from '../../shared/listar-todos';
import { Component, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { firstValueFrom } from 'rxjs';
import { EspecialidadesService } from '../especialidades.service';
import { Especialidade } from '../especialidades.model';
import { TiposPrestadorService } from '../../tipos-prestador/tipos-prestador.service';
import { TipoPrestador } from '../../tipos-prestador/tipos-prestador.model';

const LIMITE = 20;

@Component({
  selector: 'app-especialidades-lista',
  imports: [MiniaturaComponent, FormsModule, RouterLink],
  templateUrl: './especialidades-lista.component.html',
  styleUrl: './especialidades-lista.component.css',
})
export class EspecialidadesListaComponent {
  private readonly servico = inject(EspecialidadesService);
  private readonly tiposServico = inject(TiposPrestadorService);

  readonly itens = signal<Especialidade[]>([]);
  readonly total = signal(0);
  readonly page = signal(1);
  readonly carregando = signal(false);
  readonly erro = signal<string | null>(null);
  readonly tipos = signal<TipoPrestador[]>([]);
  private readonly tiposPorId = computed(
    () => new Map(this.tipos().map((t) => [t._id, t.nome] as const)),
  );
  readonly paginas = computed(() => Math.max(1, Math.ceil(this.total() / LIMITE)));

  q = '';
  tipoFiltro = '';
  mostrarInativos = false;

  constructor() {
    this.carregarTipos();
    this.carregar();
  }

  nomeDoTipo(e: Especialidade): string {
    return this.tiposPorId().get(e.tipo) ?? '—';
  }

  buscar(): void {
    this.page.set(1);
    this.carregar();
  }

  irParaPagina(n: number): void {
    if (n < 1 || n > this.paginas()) return;
    this.page.set(n);
    this.carregar();
  }

  alternarInativos(): void {
    this.mostrarInativos = !this.mostrarInativos;
    this.buscar();
  }

  async desativar(e: Especialidade): Promise<void> {
    if (!confirm(`Desativar "${e.nome}"? Ela some da lista, mas os dados são mantidos.`)) return;
    try {
      await firstValueFrom(this.servico.desativar(e._id));
      this.carregar();
    } catch {
      this.erro.set('Não foi possível desativar.');
    }
  }

  private async carregarTipos(): Promise<void> {
    const res = await listarTodos((page, limit) =>
      this.tiposServico.listar({ page, limit, q: '', ativo: true }),
    );
    this.tipos.set(res.data);
  }

  async reativar(x: { _id: string }): Promise<void> {
    try {
      await firstValueFrom(this.servico.reativar(x._id));
      this.carregar();
    } catch {
      this.erro.set('Não foi possível reativar.');
    }
  }

  private async carregar(): Promise<void> {
    this.carregando.set(true);
    this.erro.set(null);
    try {
      const res = await firstValueFrom(
        this.servico.listar({
          page: this.page(),
          limit: LIMITE,
          q: this.q,
          ativo: !this.mostrarInativos,
          tipo: this.tipoFiltro || undefined,
        }),
      );
      this.itens.set(res.data);
      this.total.set(res.total);
    } catch {
      this.erro.set('Não foi possível carregar as especialidades.');
    } finally {
      this.carregando.set(false);
    }
  }
}
