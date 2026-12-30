import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { API_BASE } from '../../core/api.config';
import { Paginado } from '../prestadores/prestadores.model';
import { Agenda, AgendaEntrada, TipoAgenda } from './calendario.model';

export interface FiltrosAgenda {
  page: number;
  limit: number;
  de: string;
  ate: string;
  tipo?: TipoAgenda;
}

@Injectable({ providedIn: 'root' })
export class CalendarioService {
  private readonly http = inject(HttpClient);
  private readonly base = `${API_BASE}/api/v1/calendario`;

  listar(f: FiltrosAgenda): Observable<Paginado<Agenda>> {
    let params = new HttpParams()
      .set('page', f.page)
      .set('limit', f.limit)
      .set('de', f.de)
      .set('ate', f.ate);
    if (f.tipo) params = params.set('tipo', f.tipo);
    return this.http.get<Paginado<Agenda>>(this.base, { params });
  }

  buscar(id: string): Observable<Agenda> {
    return this.http.get<Agenda>(`${this.base}/${id}`);
  }

  criar(dados: AgendaEntrada): Observable<Agenda> {
    return this.http.post<Agenda>(this.base, dados);
  }

  atualizar(id: string, dados: Partial<AgendaEntrada>): Observable<Agenda> {
    return this.http.patch<Agenda>(`${this.base}/${id}`, dados);
  }

  // Exclusão física: é o único cadastro que apaga de verdade.
  remover(id: string): Observable<void> {
    return this.http.delete<void>(`${this.base}/${id}`);
  }
}
