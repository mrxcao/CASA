import { MiniaturaComponent } from '../../shared/imagens/miniatura.component';
import { Component, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { firstValueFrom } from 'rxjs';
import { LojasService } from '../lojas.service';
import { LojaDetalhe } from '../lojas.model';

const LIMITE = 20;

@Component({
  selector: 'app-lojas-lista',
  imports: [MiniaturaComponent, FormsModule, RouterLink],
  templateUrl: './lojas-lista.component.html',
  styleUrl: './lojas-lista.component.css',
})
export class LojasListaComponent {
  private readonly servico = inject(LojasService);

  readonly itens = signal<LojaDetalhe[]>([]);
  readonly total = signal(0);
  readonly page = signal(1);
  readonly carregando = signal(false);
  readonly erro = signal<string | null>(null);
  readonly paginas = computed(() => Math.max(1, Math.ceil(this.total() / LIMITE)));

  q = '';
  mostrarInativos = false;

  constructor() {
    this.carregar();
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

  async desativar(l: LojaDetalhe): Promise<void> {
    if (!confirm(`Desativar "${l.nome}"? Ela some da lista, mas os dados são mantidos.`)) return;
    try {
      await firstValueFrom(this.servico.desativar(l._id));
      this.carregar();
    } catch {
      this.erro.set('Não foi possível desativar.');
    }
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
      this.erro.set('Não foi possível carregar as lojas.');
    } finally {
      this.carregando.set(false);
    }
  }
}
