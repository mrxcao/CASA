import { firstValueFrom, Observable } from 'rxjs';
import { Paginado } from '../prestadores/prestadores.model';

const TAMANHO_PAGINA = 100;

// Lê todas as páginas de uma listagem (a API devolve no máximo 100 por página).
// Devolve no formato paginado, com todos os itens em `data`.
export async function listarTodos<T>(
  buscar: (page: number, limit: number) => Observable<Paginado<T>>,
): Promise<Paginado<T>> {
  const todos: T[] = [];
  let page = 1;
  while (true) {
    const res = await firstValueFrom(buscar(page, TAMANHO_PAGINA));
    todos.push(...res.data);
    if (res.data.length === 0 || todos.length >= res.total) break;
    page++;
  }
  return { data: todos, page: 1, limit: todos.length, total: todos.length };
}
