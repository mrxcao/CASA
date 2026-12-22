import { Component, inject, signal } from '@angular/core';
import { DatePipe } from '@angular/common';
import { DashboardService, ResumoDashboard } from './dashboard.service';

@Component({
  selector: 'app-dashboard',
  imports: [DatePipe],
  templateUrl: './dashboard.component.html',
  styleUrl: './dashboard.component.css',
})
export class DashboardComponent {
  private readonly servico = inject(DashboardService);

  readonly carregando = signal(true);
  readonly erro = signal<string | null>(null);
  readonly resumo = signal<ResumoDashboard | null>(null);

  constructor() {
    this.atualizar();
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
