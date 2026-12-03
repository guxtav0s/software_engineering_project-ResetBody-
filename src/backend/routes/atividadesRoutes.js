const express = require("express");
const { Atividade } = require("../models/Atividade");
const Conquista = require("../models/Conquista");
const { autenticarOpcional } = require("../middleware/auth");

function obterIdsSalvos(db, usuario) {
  if (!usuario) return new Set();
  const rows = db.prepare("SELECT atividade_id FROM salvos WHERE usuario_id = ?").all(usuario.id);
  return new Set(rows.map((r) => r.atividade_id));
}

function createAtividadesRoutes(db) {
  const router = express.Router();

  router.get("/atividades", autenticarOpcional(db), (req, res) => {
    const tipos = req.query.tipos ? String(req.query.tipos).split(",").map((s) => s.trim()).filter(Boolean) : [];
    const lista = Atividade.listarTodas(db, { tipos });
    const salvosSet = obterIdsSalvos(db, req.usuario);

    res.json({
      atividades: lista.map((item) => ({
        ...item.toJSON(),
        salva: salvosSet.has(item.id)
      }))
    });
  });

  router.get("/atividades/sortear", autenticarOpcional(db), (req, res) => {
    let tipos = req.query.tipos
      ? String(req.query.tipos).split(",").map((s) => s.trim()).filter(Boolean)
      : [];

    if (tipos.length === 0 && req.usuario?.preferencias?.tipos?.length) {
      tipos = req.usuario.preferencias.tipos;
    }

    const ids = req.query.ids
      ? String(req.query.ids).split(",").map((s) => Number(s.trim())).filter(Boolean)
      : [];

    const excluirId = req.query.excluirId ? Number(req.query.excluirId) : null;
    const sorteada = Atividade.sortear(db, { tipos, ids, excluirId });

    if (!sorteada) {
      return res.status(404).json({ error: "Nenhuma atividade encontrada para o sorteio." });
    }

    const salvosSet = obterIdsSalvos(db, req.usuario);
    res.json({
      atividade: {
        ...sorteada.toJSON(),
        salva: salvosSet.has(sorteada.id)
      }
    });
  });

  router.post("/atividades/concluir", autenticarOpcional(db), (req, res) => {
    const { atividadeId = null, origem = "sortear" } = req.body || {};
    const origensValidas = ["sortear", "pomodoro", "rotina", "salvos"];
    const origemSegura = origensValidas.includes(origem) ? origem : "sortear";

    let idAtividade = null;
    if (atividadeId !== null && atividadeId !== undefined) {
      const encontrada = Atividade.buscarPorId(db, atividadeId);
      if (!encontrada) {
        return res.status(404).json({ error: "Atividade informada não existe." });
      }
      idAtividade = encontrada.id;
    }

    if (!req.usuario) {
      return res.json({
        registrado: false,
        visitante: true,
        message: "Pausa concluída! Entre na sua conta para acumular histórico e conquistas."
      });
    }

    db.prepare(`
      INSERT INTO historico_atividades (usuario_id, atividade_id, origem)
      VALUES (?, ?, ?)
    `).run(req.usuario.id, idAtividade, origemSegura);

    const sincronizacao = Conquista.sincronizarConquistasUsuario(db, req.usuario.id);
    res.status(201).json({
      registrado: true,
      message: "Atividade concluída e registrada com sucesso!",
      novasConquistas: sincronizacao.novasDesbloqueadas,
      resumoConquistas: {
        desbloqueadasCount: sincronizacao.desbloqueadasCount,
        totalConquistas: sincronizacao.totalConquistas,
        estatisticas: sincronizacao.estatisticas
      }
    });
  });

  return router;
}

module.exports = createAtividadesRoutes;
