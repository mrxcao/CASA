import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { API_BASE } from '../../core/api.config';
import { Paginado } from '../prestadores/prestadores.model';
import { ManualDetalhe, ManualEntrada, TipoItemManual } from './manuais.model';

@Injectable({ providedIn: 'root' })
export class ManuaisService {
  private readonly http = inject(HttpClient);
  private readonly base = `${API_BASE}/api/v1/manuais`;

  listar(page: number, limit: number, produto?: string): Observable<Paginado<ManualDetalhe>> {
    let params = new HttpParams().set('page', page).set('limit', limit);
    if (produto) params = params.set('produto', produto);
    return this.http.get<Paginado<ManualDetalhe>>(this.base, { params });
  }

  buscar(id: string): Observable<ManualDetalhe> {
    return this.http.get<ManualDetalhe>(`${this.base}/${id}`);
  }

  criar(dados: ManualEntrada): Observable<ManualDetalhe> {
    return this.http.post<ManualDetalhe>(this.base, dados);
  }

  atualizar(id: string, dados: Partial<ManualEntrada>): Observable<ManualDetalhe> {
    return this.http.patch<ManualDetalhe>(`${this.base}/${id}`, dados);
  }

  // Exclusão física: remove também os arquivos do manual.
  remover(id: string): Observable<void> {
    return this.http.delete<void>(`${this.base}/${id}`);
  }

  adicionarTexto(id: string, texto: string): Observable<unknown> {
    return this.http.post(`${this.base}/${id}/conteudo`, { tipo: 'texto', texto });
  }

  adicionarLink(id: string, url: string): Observable<unknown> {
    return this.http.post(`${this.base}/${id}/conteudo`, { tipo: 'link', url });
  }

  // Envio multipart: o tipo declarado precisa bater com o conteúdo do arquivo.
  adicionarArquivo(id: string, tipo: Exclude<TipoItemManual, 'texto' | 'link'>, arquivo: File) {
    const corpo = new FormData();
    corpo.append('tipo', tipo);
    corpo.append('arquivo', arquivo, arquivo.name);
    return this.http.post(`${this.base}/${id}/conteudo/arquivo`, corpo);
  }

  removerItem(id: string, itemId: string): Observable<void> {
    return this.http.delete<void>(`${this.base}/${id}/conteudo/${itemId}`);
  }

  // Arquivos exigem token, então o navegador não abre o link direto: baixa com o interceptor.
  baixarArquivo(chave: string): Observable<Blob> {
    return this.http.get(`${API_BASE}/api/v1/arquivos/${chave}`, { responseType: 'blob' });
  }
}
