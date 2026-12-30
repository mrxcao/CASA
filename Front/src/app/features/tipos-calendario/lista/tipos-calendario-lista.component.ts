import { Component, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { firstValueFrom } from 'rxjs';
import { MiniaturaComponent } from '../../shared/imagens/miniatura.component';
import { TiposCalendarioService } from '../tipos-calendario.service';
import { ROTULO_VINCULO, TipoCalendario } from '../tipos-calendario.model';

const LIMITE = 20;

@Component({
  selector: 'app-tipos-calendario-lista',
  imports: [MiniaturaComponent, FormsModule, RouterLink],
  templateUrl: './tipos-calendario-lista.component.html',
  styleUrl: './tipos-calendario-lista.component.css',
})
export class TiposCalendarioListaComponent {
  private readonly servico = inject(TiposCalendarioService);

  readonly rotulosVinculo = ROTULO_VINCULO;
  readonly itens = signal<TipoCalendario[]>([]);
  readonly total = signal(0);
  readonly page = signal(1);
  readonly carregando = signal(false);
  readonly erro = signal<string | null>(null);

  q = '';
  mostrarInativos = false;
  readonly paginas = computed(() => Math.max(1, Math.ceil(this.total() / LIMITE)));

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

  async desativar(t: TipoCalendario): Promise<void> {
    const aviso = `Desativar "${t.nome}"? Ele some dos seletores, mas os lançamentos antigos continuam com esse tipo.`;
    if (!confirm(aviso)) return;
    try {
      await firstValueFrom(this.servico.desativar(t._id));
      this.carregar();
    } catch {
      this.erro.set('Não foi possível desativar.');
    }
  }

  async reativar(t: TipoCalendario): Promise<void> {
    try {
      await firstValueFrom(this.servico.reativar(t._id));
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
      this.erro.set('Não foi possível carregar os tipos de calendário.');
    } finally {
      this.carregando.set(false);
    }
  }
}
