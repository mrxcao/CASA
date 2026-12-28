import { MiniaturaComponent } from '../../shared/imagens/miniatura.component';
import { Component, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { firstValueFrom } from 'rxjs';
import { EmpresasService } from '../empresas.service';
import { EmpresaDetalhe, ROTULO_PAPEL } from '../empresas.model';

const LIMITE = 20;

@Component({
  selector: 'app-empresas-lista',
  imports: [MiniaturaComponent, FormsModule, RouterLink],
  templateUrl: './empresas-lista.component.html',
  styleUrl: './empresas-lista.component.css',
})
export class EmpresasListaComponent {
  private readonly servico = inject(EmpresasService);

  readonly itens = signal<EmpresaDetalhe[]>([]);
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

  papeisDe(e: EmpresaDetalhe): string {
    return (e.papeis ?? []).map((p) => ROTULO_PAPEL[p]).join(', ') || '—';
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

  async desativar(e: EmpresaDetalhe): Promise<void> {
    if (!confirm(`Desativar "${e.nome}"? Ela some da lista, mas os dados são mantidos.`)) return;
    try {
      await firstValueFrom(this.servico.desativar(e._id));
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
      this.erro.set('Não foi possível carregar as empresas.');
    } finally {
      this.carregando.set(false);
    }
  }
}
