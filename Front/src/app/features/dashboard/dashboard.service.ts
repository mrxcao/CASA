import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { firstValueFrom } from 'rxjs';
import { API_BASE } from '../../core/api.config';

export interface Paginado<T> {
  data: T[];
  page: number;
  limit: number;
  total: number;
}

export interface GarantiaProximaVencer {
  _id: string;
  nome: string;
  marca?: string;
  modelo?: string;
  garantiaAte: string;
  valorCentavos?: number;
}

export interface EventoCalendario {
  _id: string;
  tipo: 'visita' | 'compra';
  entrada: string;
  titulo?: string;
  status: 'agendado' | 'realizado' | 'cancelado';
}

export interface ResumoDashboard {
  prestadores: number;
  produtos: number;
  manuais: number;
  garantias: GarantiaProximaVencer[];
  proximos: EventoCalendario[];
}

const DIAS_PROXIMOS = 14;

@Injectable({ providedIn: 'root' })
export class DashboardService {
  private readonly http = inject(HttpClient);

  // Um pedido por seção. O total vem do campo `total` da listagem paginada.
  async carregar(): Promise<ResumoDashboard> {
    const agora = new Date();
    const ate = new Date(agora.getTime() + DIAS_PROXIMOS * 24 * 60 * 60 * 1000);

    const [prestadores, produtos, manuais, garantias, calendario] = await Promise.all([
      this.total('/api/v1/prestadores'),
      this.total('/api/v1/produtos'),
      this.total('/api/v1/manuais'),
      firstValueFrom(
        this.http.get<{ data: GarantiaProximaVencer[] }>(`${API_BASE}/api/v1/produtos/garantias`),
      ),
      firstValueFrom(
        this.http.get<Paginado<EventoCalendario>>(`${API_BASE}/api/v1/calendario`, {
          params: new HttpParams()
            .set('de', agora.toISOString())
            .set('ate', ate.toISOString())
            .set('limit', 100),
        }),
      ),
    ]);

    const proximos = calendario.data
      .filter((e) => e.status === 'agendado')
      .sort((a, b) => a.entrada.localeCompare(b.entrada));

    return {
      prestadores,
      produtos,
      manuais,
      garantias: garantias.data,
      proximos,
    };
  }

  private async total(caminho: string): Promise<number> {
    const res = await firstValueFrom(
      this.http.get<Paginado<unknown>>(`${API_BASE}${caminho}`, {
        params: new HttpParams().set('limit', 1),
      }),
    );
    return res.total;
  }
}
