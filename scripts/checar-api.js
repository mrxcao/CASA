// Checa a API já rodando: /health e /health/banco, usando PORT e HOST do .env.
// Uso: npm run check   (com a API no ar, em outro terminal: npm run dev)
const host = process.env.HOST && process.env.HOST !== '0.0.0.0' ? process.env.HOST : '127.0.0.1';
const base = `http://${host}:${process.env.PORT ?? 3000}`;

async function checar(caminho) {
  try {
    const res = await fetch(`${base}${caminho}`);
    const corpo = await res.text();
    const ok = res.ok;
    console.log(`${ok ? 'OK ' : 'ERR'} ${caminho} -> HTTP ${res.status} ${corpo}`);
    return ok;
  } catch (err) {
    console.log(`ERR ${caminho} -> sem resposta em ${base} (${err.cause?.code ?? err.message})`);
    return false;
  }
}

const resultados = [await checar('/health'), await checar('/health/banco')];
process.exitCode = resultados.every(Boolean) ? 0 : 1;
