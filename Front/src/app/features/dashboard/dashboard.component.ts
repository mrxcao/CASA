import { Component, inject, signal } from '@angular/core';
import { firstValueFrom } from 'rxjs';
import { CalendarioService } from '../calendario/calendario.service';
import { DatePipe } from '@angular/common';
import { DashboardService, EventoCalendario, ResumoDashboard } from './dashboard.service';

@Component({
  selector: 'app-dashboard',
  imports: [DatePipe],
  templateUrl: './dashboard.component.html',
  styleUrl: './dashboard.component.css',
})
export class DashboardComponent {
  private readonly servico = inject(DashboardService);
  private readonly calendario = inject(CalendarioService);
  // Id do compromisso que está sendo marcado como realizado (desabilita o botão).
  readonly marcando = signal<string | null>(null);

  readonly carregando = signal(true);
  readonly erro = signal<string | null>(null);
  readonly resumo = signal<ResumoDashboard | null>(null);

  constructor() {
    this.atualizar();
  }

  nomeDoTipo(e: EventoCalendario): string {
    return this.resumo()?.tipos[e.tipo] ?? '—';
  }

  async marcarRealizado(e: EventoCalendario): Promise<void> {
    this.marcando.set(e._id);
    try {
      await firstValueFrom(this.calendario.atualizar(e._id, { status: 'realizado' }));
      await this.atualizar();
    } catch {
      this.erro.set('Não foi possível marcar como realizado.');
    } finally {
      this.marcando.set(null);
    }
  }

  async atualizar(): Promise<void> {
    this.carregando.set(true);
    this.erro.set(null);
    try {
      this.resumo.set(await this.servico.carregar());
    } catch {
      this.erro.set('Não foi possível carregar o dashboard. A API está no ar?');
    } finally {
      this.carregando.set(false);
    }
  }
}
