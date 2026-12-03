const express = require("express");
const Salvo = require("../models/Salvo");
const { Atividade } = require("../models/Atividade");
const { exigirAutenticacao } = require("../middleware/auth");

function listarRotinasUsuario(db, usuarioId) {
  const rotinas = db.prepare(`
    SELECT * FROM rotinas
    WHERE usuario_id = ?
    ORDER BY id DESC
  `).all(Number(usuarioId));

  const buscarItens = db.prepare(`
    SELECT ri.ordem, a.*
    FROM rotina_itens ri
    INNER JOIN atividades a ON a.id = ri.atividade_id
    WHERE ri.rotina_id = ?
    ORDER BY ri.ordem ASC, ri.id ASC
  `);

  return rotinas.map((rotina) => ({
    id: rotina.id,
    nome: rotina.nome,
    descricao: rotina.descricao,
    criadoEm: rotina.criado_em,
    atividades: buscarItens.all(rotina.id).map((row) => Atividade.fromRow(row).toJSON())
  }));
}

function createSalvosRoutes(db) {
  const router = express.Router();

  router.get("/salvos", exigirAutenticacao(db), (req, res) => {
    const favoritos = Salvo.listarAtividadesSalvas(db, req.usuario.id);
    const rotinas = listarRotinasUsuario(db, req.usuario.id);
    res.json({ favoritos, rotinas });
  });

  router.post("/salvos", exigirAutenticacao(db), (req, res) => {
    try {
      const { atividadeId } = req.body || {};
      if (!atividadeId) {
        return res.status(400).json({ error: "Informe a atividade para salvar." });
      }
      const salvo = new Salvo({ usuarioId: req.usuario.id, atividadeId });
      const criado = salvo.salvar(db);
      res.status(criado ? 201 : 200).json({
        message: criado ? "Atividade adicionada aos salvos!" : "Esta atividade já está nos seus salvos.",
        salvoId: salvo.id,
        jaExistia: !criado
      });
    } catch (error) {
      res.status(400).json({ error: error.message || "Erro ao salvar atividade." });
    }
  });

  router.delete("/salvos/:atividadeId", exigirAutenticacao(db), (req, res) => {
    const atividadeId = Number(req.params.atividadeId);
    const salvo = new Salvo({ usuarioId: req.usuario.id, atividadeId });
    const removido = salvo.remover(db);
    if (!removido) {
      return res.status(404).json({ error: "Item salvo não encontrado." });
    }
    res.json({ message: "Atividade removida dos salvos." });
  });

  router.post("/rotinas", exigirAutenticacao(db), (req, res) => {
    const { nome, descricao = "", atividadeIds = [] } = req.body || {};
    const nomeLimpo = String(nome || "").trim();
    if (nomeLimpo.length < 2) {
      return res.status(400).json({ error: "Informe um nome para a rotina (mínimo 2 caracteres)." });
    }

    const idsValidos = Array.isArray(atividadeIds)
      ? [...new Set(atividadeIds.map(Number).filter((id) => Number.isInteger(id) && id > 0))]
      : [];

    if (idsValidos.length === 0) {
      return res.status(400).json({ error: "Selecione pelo menos uma atividade para compor a rotina." });
    }

    for (const id of idsValidos) {
      if (!Atividade.buscarPorId(db, id)) {
        return res.status(400).json({ error: `Atividade #${id} inválida.` });
      }
    }

    const criarTx = db.transaction(() => {
      const info = db.prepare(`
        INSERT INTO rotinas (usuario_id, nome, descricao)
        VALUES (?, ?, ?)
      `).run(req.usuario.id, nomeLimpo, String(descricao || "").trim());

      const rotinaId = info.lastInsertRowid;
      const inserirItem = db.prepare(`
        INSERT INTO rotina_itens (rotina_id, atividade_id, ordem)
        VALUES (?, ?, ?)
      `);

      idsValidos.forEach((idAtiv, index) => {
        inserirItem.run(rotinaId, idAtiv, index + 1);
      });

      return rotinaId;
    });

    const novaId = criarTx();
    const rotinas = listarRotinasUsuario(db, req.usuario.id);
    const criada = rotinas.find((r) => r.id === novaId);
    res.status(201).json({
      message: "Rotina criada com sucesso!",
      rotina: criada
    });
  });

  router.delete("/rotinas/:id", exigirAutenticacao(db), (req, res) => {
    const id = Number(req.params.id);
    const info = db.prepare("DELETE FROM rotinas WHERE id = ? AND usuario_id = ?").run(id, req.usuario.id);
    if (info.changes === 0) {
      return res.status(404).json({ error: "Rotina não encontrada." });
    }
    res.json({ message: "Rotina excluída com sucesso." });
  });

  return router;
}

module.exports = createSalvosRoutes;
