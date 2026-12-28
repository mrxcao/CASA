import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { API_BASE } from '../../../core/api.config';
import { ImagemArquivo } from './imagens.model';

// `base` é o caminho do recurso, ex.: '/api/v1/empresas'. Todas as chamadas passam pelo interceptor (token).
@Injectable({ providedIn: 'root' })
export class ImagensService {
  private readonly http = inject(HttpClient);

  // Busca o binário autenticado da imagem (a tag <img> sozinha não envia o token).
  binario(chave: string): Observable<Blob> {
    return this.http.get(`${API_BASE}/api/v1/arquivos/${chave}`, { responseType: 'blob' });
  }

  // Lê o registro para pegar a lista atual de imagens.
  imagensDo(base: string, id: string): Observable<{ imagens?: ImagemArquivo[] }> {
    return this.http.get<{ imagens?: ImagemArquivo[] }>(`${API_BASE}${base}/${id}`);
  }

  enviar(base: string, id: string, arquivo: File): Observable<ImagemArquivo> {
    const corpo = new FormData();
    corpo.append('arquivo', arquivo, arquivo.name);
    return this.http.post<ImagemArquivo>(`${API_BASE}${base}/${id}/imagens`, corpo);
  }

  remover(base: string, id: string, chave: string): Observable<void> {
    return this.http.delete<void>(`${API_BASE}${base}/${id}/imagens/${chave}`);
  }
}
