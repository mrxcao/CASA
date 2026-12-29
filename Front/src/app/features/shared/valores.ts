// Valores e datas do formulário. A API guarda dinheiro em centavos (inteiro) e datas em UTC.

// Formato aceito no campo de valor: "R$ 1.234,56", "6.661,90", "3799" ou "12,5".
// Ponto é separador de milhar (sempre em grupos de 3) e vírgula separa os centavos.
export const PADRAO_VALOR_REAIS = /^(R\$\s?)?(\d{1,3}(\.\d{3})+|\d+)(,\d{1,2})?$/;

// "R$ 1.234,56" ou "1.234,56" → 123456. Vazio vira undefined (campo opcional).
export function reaisParaCentavos(texto: string): number | undefined {
  const limpo = texto.replace(/R\$/gi, '').replace(/\s/g, '');
  if (!limpo) return undefined;
  const reais = Number(limpo.replace(/\./g, '').replace(',', '.'));
  return Number.isFinite(reais) ? Math.round(reais * 100) : undefined;
}

export function centavosParaReais(centavos?: number | null): string {
  if (centavos === undefined || centavos === null) return '';
  return (centavos / 100).toFixed(2).replace('.', ',');
}

// Data do input type="date" ("2027-03-10") vira meio-dia de Brasília em UTC.
// Assim o dia não muda por causa do fuso, em nenhuma ponta.
export function diaParaIso(dia: string): string | undefined {
  return dia ? new Date(`${dia}T12:00:00-03:00`).toISOString() : undefined;
}

// Inverso: ISO da API vira "YYYY-MM-DD" do dia em Brasília.
export function isoParaDia(iso?: string | null): string {
  if (!iso) return '';
  const deslocado = new Date(new Date(iso).getTime() - 3 * 60 * 60 * 1000);
  return deslocado.toISOString().slice(0, 10);
}

// ISO da API vira "YYYY-MM-DDTHH:mm" no horário do navegador (campo datetime-local).
export function isoParaDataHoraLocal(iso?: string | null): string {
  if (!iso) return '';
  const d = new Date(iso);
  const p = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}T${p(d.getHours())}:${p(d.getMinutes())}`;
}

// Inverso: campo datetime-local vira ISO em UTC.
export function dataHoraLocalParaIso(valor: string): string | undefined {
  return valor ? new Date(valor).toISOString() : undefined;
}

// Data e hora para exibição, no horário do navegador.
export function formatarDataHora(iso?: string | null): string {
  if (!iso) return '—';
  return new Date(iso).toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short' });
}
