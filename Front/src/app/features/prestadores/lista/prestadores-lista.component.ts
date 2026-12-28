import { MiniaturaComponent } from '../../shared/imagens/miniatura.component';
import { Component, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { firstValueFrom } from 'rxjs';
import { PrestadoresService } from '../prestadores.service';
import { Prestador, TipoPrestador } from '../prestadores.model';

const LIMITE = 20;

@Component({
  selector: 'app-prestadores-lista',
  imports: [MiniaturaComponent, FormsModule, RouterLink],
  templateUrl: './prestadores-lista.component.html',
  styleUrl: './prestadores-lista.component.css',
})
export class PrestadoresListaComponent {
  private readonly servico = inject(PrestadoresService);

  readonly itens = signal<Prestador[]>([]);
  readonly total = signal(0);
  readonly page = signal(1);
  readonly carregando = signal(false);
  readonly erro = signal<string | null>(null);

  q = '';
  mostrarInativos = false;
  readonly limite = LIMITE;

  private readonly tiposPorId = signal<Map<string, string>>(new Map());
  readonly paginas = computed(() => Math.max(1, Math.ceil(this.total() / LIMITE)));

  constructor() {
    this.carregarTipos();
    this.carregar();
  }

  nomesDosTipos(p: Prestador): string {
    const mapa = this.tiposPorId();
    return p.tipos.map((id) => mapa.get(id) ?? '—').join(', ');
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

  async desativar(p: Prestador): Promise<void> {
    if (!confirm(`Desativar "${p.nome}"? Ele some da lista, mas os dados são mantidos.`)) return;
    try {
      await firstValueFrom(this.servico.desativar(p._id));
      this.carregar();
    } catch {
      this.erro.set('Não foi possível desativar.');
    }
  }

  private async carregarTipos(): Promise<void> {
    const res = await firstValueFrom(this.servico.tipos());
    this.tiposPorId.set(new Map(res.data.map((t: TipoPrestador) => [t._id, t.nome])));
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
        }),
      );
      this.itens.set(res.data);
      this.total.set(res.total);
    } catch {
      this.erro.set('Não foi possível carregar os prestadores.');
    } finally {
      this.carregando.set(false);
    }
  }
}
