import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import request from 'supertest';
import { app } from '../src/app.js';
import { Usuario } from '../src/modules/usuarios/usuario.model.js';
import { emitirToken } from '../src/modules/tokens/token.service.js';
import { hashSenha } from '../src/shared/senha.js';
import { iniciarBancoTeste, pararBanco } from './helpers/banco.js';

let token;

beforeAll(async () => {
  await iniciarBancoTeste();
  const usuario = await Usuario.create({
    nome: 'Teste',
    email: 'especialidades@casa.test',
    papel: 'membro',
    senhaHash: await hashSenha('senha-forte-123'),
  });
  token = await emitirToken({
    usuario: usuario._id,
    papel: 'membro',
    tipo: 'sessao',
    nome: 'teste',
  });
});

afterAll(pararBanco);

const auth = () => ({ Authorization: `Bearer ${token}` });

async function criarTipo(nome) {
  const res = await request(app).post('/api/v1/tipos-prestador').set(auth()).send({ nome });
  return res.body._id;
}

async function criarEspecialidade(nome, tipo) {
  const res = await request(app).post('/api/v1/especialidades').set(auth()).send({ nome, tipo });
  return res.body._id;
}

describe('especialidades', () => {
  it('exige autenticação', async () => {
    const res = await request(app).get('/api/v1/especialidades');
    expect(res.status).toBe(401);
  });

  it('cria, filtra por tipo, atualiza e desativa', async () => {
    const medico = await criarTipo('Médico');
    const dentista = await criarTipo('Dentista');
    const onco = await criarEspecialidade('Oncologista', medico);
    await criarEspecialidade('Ortodontista', dentista);

    const criada = await request(app).get(`/api/v1/especialidades/${onco}`).set(auth());
    expect(criada.body.tipo).toBe(medico);

    const doMedico = await request(app).get(`/api/v1/especialidades?tipo=${medico}`).set(auth());
    expect(doMedico.body.total).toBe(1);
    expect(doMedico.body.data[0].nome).toBe('Oncologista');

    const atualiza = await request(app)
      .patch(`/api/v1/especialidades/${onco}`)
      .set(auth())
      .send({ descricao: 'Câncer' });
    expect(atualiza.body.descricao).toBe('Câncer');

    const desativa = await request(app).delete(`/api/v1/especialidades/${onco}`).set(auth());
    expect(desativa.status).toBe(204);
    const ativas = await request(app).get(`/api/v1/especialidades?tipo=${medico}`).set(auth());
    expect(ativas.body.total).toBe(0);
  });

  it('mesmo nome é permitido em tipos diferentes, mas não duas vezes no mesmo tipo', async () => {
    const tipoA = await criarTipo('Especialidade A');
    const tipoB = await criarTipo('Especialidade B');
    await criarEspecialidade('Geral', tipoA);
    const outroTipo = await request(app)
      .post('/api/v1/especialidades')
      .set(auth())
      .send({ nome: 'Geral', tipo: tipoB });
    expect(outroTipo.status).toBe(201);

    const repetida = await request(app)
      .post('/api/v1/especialidades')
      .set(auth())
      .send({ nome: 'Geral', tipo: tipoA });
    expect(repetida.status).toBe(409);
  });

  it('tipo inexistente devolve 400 REFERENCIA_INVALIDA', async () => {
    const res = await request(app)
      .post('/api/v1/especialidades')
      .set(auth())
      .send({ nome: 'Fantasma', tipo: '6b2aec842937bb0e30ca01a8' });
    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('REFERENCIA_INVALIDA');
  });

  it('não permite trocar o tipo depois de criada', async () => {
    const tipo = await criarTipo('Fisioterapeuta');
    const outro = await criarTipo('Nutricionista');
    const id = await criarEspecialidade('Esportiva', tipo);
    const res = await request(app)
      .patch(`/api/v1/especialidades/${id}`)
      .set(auth())
      .send({ tipo: outro });
    expect(res.status).toBe(400);
  });
});

describe('especialidades do prestador', () => {
  it('aceita várias especialidades do(s) tipo(s) do prestador', async () => {
    const medico = await criarTipo('Médico clínico');
    const onco = await criarEspecialidade('Oncologista clínico', medico);
    const cardio = await criarEspecialidade('Cardiologista', medico);

    const res = await request(app)
      .post('/api/v1/prestadores')
      .set(auth())
      .send({ nome: 'Dra. Ana', tipos: [medico], especialidades: [onco, cardio] });
    expect(res.status).toBe(201);
    expect(res.body.especialidades).toEqual([onco, cardio]);
  });

  it('especialidade de outro tipo devolve 400 ESPECIALIDADE_INVALIDA', async () => {
    const medico = await criarTipo('Médico X');
    const dentista = await criarTipo('Dentista X');
    const ortodontia = await criarEspecialidade('Ortodontia X', dentista);

    const res = await request(app)
      .post('/api/v1/prestadores')
      .set(auth())
      .send({ nome: 'Dr. Bruno', tipos: [medico], especialidades: [ortodontia] });
    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('ESPECIALIDADE_INVALIDA');
  });

  it('especialidade desativada devolve 400', async () => {
    const tipo = await criarTipo('Veterinário');
    const id = await criarEspecialidade('Felinos', tipo);
    await request(app).delete(`/api/v1/especialidades/${id}`).set(auth());

    const res = await request(app)
      .post('/api/v1/prestadores')
      .set(auth())
      .send({ nome: 'Dra. Carla', tipos: [tipo], especialidades: [id] });
    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('ESPECIALIDADE_INVALIDA');
  });

  it('trocar o tipo sem ajustar as especialidades devolve 400; [] remove todas', async () => {
    const medico = await criarTipo('Médico Y');
    const enfermeiro = await criarTipo('Enfermeiro Y');
    const onco = await criarEspecialidade('Oncologista Y', medico);
    const criado = await request(app)
      .post('/api/v1/prestadores')
      .set(auth())
      .send({ nome: 'Dr. Diego', tipos: [medico], especialidades: [onco] });
    const id = criado.body._id;

    const trocaTipo = await request(app)
      .patch(`/api/v1/prestadores/${id}`)
      .set(auth())
      .send({ tipos: [enfermeiro] });
    expect(trocaTipo.status).toBe(400);
    expect(trocaTipo.body.error.code).toBe('ESPECIALIDADE_INVALIDA');

    const trocaComLimpeza = await request(app)
      .patch(`/api/v1/prestadores/${id}`)
      .set(auth())
      .send({ tipos: [enfermeiro], especialidades: [] });
    expect(trocaComLimpeza.status).toBe(200);
    expect(trocaComLimpeza.body.especialidades).toEqual([]);
  });
});

describe('reativação de especialidade', () => {
  it('volta a ficar ativa com PATCH ativo true', async () => {
    const tipo = await criarTipo('Veterinário reativação');
    const id = await criarEspecialidade('Felinos reativação', tipo);
    await request(app).delete(`/api/v1/especialidades/${id}`).set(auth());

    const res = await request(app)
      .patch(`/api/v1/especialidades/${id}`)
      .set(auth())
      .send({ ativo: true });
    expect(res.status).toBe(200);
    expect(res.body.ativo).toBe(true);
  });
});
