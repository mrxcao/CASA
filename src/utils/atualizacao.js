// Aplica uma atualização parcial num documento Mongoose.
// Campo enviado como null vira "remover o campo" (undefined), e não a gravação de null.
// Isso mantém o índice único parcial do CNPJ funcionando.
export function aplicarAlteracoes(documento, dados) {
  for (const [campo, valor] of Object.entries(dados)) {
    documento.set(campo, valor === null ? undefined : valor);
  }
  return documento;
}
