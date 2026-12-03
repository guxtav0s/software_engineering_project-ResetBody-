const test = require("node:test");
const assert = require("node:assert/strict");
const http = require("node:http");

const dbModule = require("../database/database");
const { createApp } = require("../server");
const { Atividade, Alongamento, PausaAtiva, Hidratacao } = require("../src/backend/models/Atividade");
const Pomodoro = require("../src/backend/models/Pomodoro");
const Usuario = require("../src/backend/models/Usuario");

function iniciarServidorTeste() {
  const testDb = dbModule.createDatabase(":memory:");
  const app = createApp(testDb);
  const server = http.createServer(app);

  return new Promise((resolve) => {
    server.listen(0, "127.0.0.1", () => {
      const { port } = server.address();
      resolve({
        baseUrl: `http://127.0.0.1:${port}`,
        db: testDb,
        app,
        fechar: () => new Promise((res) => {
          app.locals.cancelAllSchedules();
          server.close(() => {
            testDb.close();
            res();
          });
        })
      });
    });
  });
}

test("Modelagem POO: superclasse abstrata Atividade, herança e Pomodoro", () => {
  assert.throws(
    () => new Atividade({ nome: "Teste", descricao: "Desc", tipo: "tempo" }),
    /classe abstrata/i
  );

  const along = new Alongamento({ id: 1, nome: "Alongar", descricao: "Pescoço", duracao: 30 });
  assert.equal(along.tipo, "tempo");
  assert.match(along.getDetalhes(), /30s/);

  const pausa = new PausaAtiva({ id: 2, nome: "Agachar", descricao: "Pernas", repeticoes: 12, tempoSegundos: 36 });
  assert.equal(pausa.cronometrar().repeticoes, 12);

  const hidra = new Hidratacao({ id: 3, nome: "Água", descricao: "Copo" });
  assert.equal(hidra.tipo, "hidratacao");

  const pomo = new Pomodoro({ tempoTrabalho: 25, tempoDescanso: 5 });
  assert.equal(pomo.emExecucao, false);
  pomo.iniciar();
  assert.equal(pomo.emExecucao, true);
  pomo.alternarModo();
  assert.equal(pomo.modoAtual, "break");
  assert.equal(pomo.tempoRestante, 5 * 60);
  pomo.personalizarIntervalo(30, 10);
  assert.equal(pomo.tempoTrabalho, 30);
  assert.equal(pomo.tempoDescanso, 10);
});

test("Banco SQLite: seed inicial de 9 atividades e restrições CHECK", () => {
  const memDb = dbModule.createDatabase(":memory:");
  const todas = Atividade.listarTodas(memDb);
  assert.equal(todas.length, 9);

  assert.throws(() => {
    memDb.prepare(
      "INSERT INTO atividades (nome, descricao, tipo, duracao, repeticoes) VALUES ('Inválida', 'Sem duração', 'tempo', NULL, NULL)"
    ).run();
  });

  memDb.close();
});

test("API: sorteio filtrado, cadastro/login, conta, salvos, rotinas e conquistas", async (t) => {
  const ctx = await iniciarServidorTeste();
  t.after(() => ctx.fechar());

  // 1. Páginas estáticas e manifesto
  const pageRes = await fetch(`${ctx.baseUrl}/pages/index.html`);
  assert.equal(pageRes.status, 200);
  const manifestRes = await fetch(`${ctx.baseUrl}/manifest.json`);
  assert.equal(manifestRes.status, 200);

  // 2. Sorteio filtrado por tipo
  const sortRes = await fetch(`${ctx.baseUrl}/api/atividades/sortear?tipos=hidratacao`);
  assert.equal(sortRes.status, 200);
  const sortBody = await sortRes.json();
  assert.equal(sortBody.atividade.tipo, "hidratacao");

  // 3. Cadastro e autenticação (UC004), incluindo CORS entre portas locais (ex.: Live Server :5500 -> :3000)
  const preflightRes = await fetch(`${ctx.baseUrl}/api/auth/register`, {
    method: "OPTIONS",
    headers: {
      Origin: "http://127.0.0.1:5500",
      "Access-Control-Request-Method": "POST",
      "Access-Control-Request-Headers": "Content-Type, Authorization"
    }
  });
  assert.equal(preflightRes.status, 204);
  assert.equal(preflightRes.headers.get("access-control-allow-origin"), "http://127.0.0.1:5500");

  const regRes = await fetch(`${ctx.baseUrl}/api/auth/register`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Origin: "http://127.0.0.1:5500"
    },
    body: JSON.stringify({
      nome: "Maria Silva",
      email: "maria@resetbody.test",
      senha: "1234",
      confirmarSenha: "1234"
    })
  });
  assert.equal(regRes.status, 201);
  const regData = await regRes.json();
  assert.ok(regData.token);
  const authHeaders = {
    "Content-Type": "application/json",
    Authorization: `Bearer ${regData.token}`
  };

  // 4. Atualização de conta e preferências (UC007 e UC009)
  const updRes = await fetch(`${ctx.baseUrl}/api/conta`, {
    method: "PUT",
    headers: authHeaders,
    body: JSON.stringify({ nome: "Maria S. Oliveira" })
  });
  assert.equal(updRes.status, 200);
  const updData = await updRes.json();
  assert.equal(updData.usuario.nome, "Maria S. Oliveira");

  const prefRes = await fetch(`${ctx.baseUrl}/api/conta/preferencias`, {
    method: "PUT",
    headers: authHeaders,
    body: JSON.stringify({ tipos: ["tempo", "repeticao"], intervaloMinutos: 20, somAtivo: false })
  });
  assert.equal(prefRes.status, 200);

  // 5. Salvos e Rotinas (UC005 e UC006)
  const favRes = await fetch(`${ctx.baseUrl}/api/salvos`, {
    method: "POST",
    headers: authHeaders,
    body: JSON.stringify({ atividadeId: 1 })
  });
  assert.equal(favRes.status, 201);

  const rotRes = await fetch(`${ctx.baseUrl}/api/rotinas`, {
    method: "POST",
    headers: authHeaders,
    body: JSON.stringify({
      nome: "Rotina Matinal",
      descricao: "Alongamento + água",
      atividadeIds: [1, 4, 7]
    })
  });
  assert.equal(rotRes.status, 201);

  const listSalvos = await (await fetch(`${ctx.baseUrl}/api/salvos`, { headers: authHeaders })).json();
  assert.equal(listSalvos.favoritos.length, 1);
  assert.equal(listSalvos.rotinas.length, 1);
  assert.equal(listSalvos.rotinas[0].atividades.length, 3);

  // 6. Conclusão de atividades e desbloqueio automático de Conquistas (UC008)
  for (const idAtiv of [1, 2, 3, 4, 5]) {
    const concRes = await fetch(`${ctx.baseUrl}/api/atividades/concluir`, {
      method: "POST",
      headers: authHeaders,
      body: JSON.stringify({ atividadeId: idAtiv, origem: "sortear" })
    });
    assert.equal(concRes.status, 201);
  }

  const conqData = await (await fetch(`${ctx.baseUrl}/api/conquistas`, { headers: authHeaders })).json();
  assert.equal(conqData.autenticado, true);
  assert.equal(conqData.estatisticas.totalPausas, 5);
  // Com 5 atividades distintas concluídas: "Primeiro passo" (1), "Ritmo constante" (3) e "Corpo em movimento" (5) são desbloqueadas!
  assert.equal(conqData.desbloqueadasCount, 3);

  // 7. Redefinição de senha e novo login
  const resetRes = await fetch(`${ctx.baseUrl}/api/auth/reset-password`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      email: "maria@resetbody.test",
      novaSenha: "novaSenha456",
      confirmarSenha: "novaSenha456"
    })
  });
  assert.equal(resetRes.status, 200);
  assert.ok(Usuario.autenticar(ctx.db, "maria@resetbody.test", "novaSenha456"));

  // 8. Web Push endpoints (UC002)
  const keyRes = await (await fetch(`${ctx.baseUrl}/api/push/public-key`)).json();
  assert.ok(keyRes.publicKey.length > 20);
});
