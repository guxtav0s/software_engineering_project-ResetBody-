const express = require("express");
const Conquista = require("../models/Conquista");
const { autenticarOpcional } = require("../middleware/auth");

function createConquistasRoutes(db) {
  const router = express.Router();

  router.get("/conquistas", autenticarOpcional(db), (req, res) => {
    if (!req.usuario) {
      return res.json({
        autenticado: false,
        desbloqueadasCount: 0,
        totalConquistas: Conquista.CATALOGO_CONQUISTAS.length,
        estatisticas: {
          totalPausas: 0,
          diasDistintos: 0,
          exerciciosMovimentoDistintos: 0,
          atividadesDistintas: 0
        },
        conquistas: Conquista.CATALOGO_CONQUISTAS.map((item) => ({
          id: null,
          codigo: item.codigo,
          icone: item.icone,
          titulo: item.titulo,
          descricao: item.descricao,
          requisitoTexto: item.requisitoTexto,
          atual: 0,
          meta: item.meta,
          percentual: 0,
          desbloqueada: false,
          dataConquista: null
        })),
        historicoRecente: []
      });
    }

    const resultado = req.usuario.verConquistas(db);
    const historicoRecente = db.prepare(`
      SELECT h.id, h.origem, h.concluido_em, a.nome AS atividade_nome, a.tipo AS atividade_tipo
      FROM historico_atividades h
      LEFT JOIN atividades a ON a.id = h.atividade_id
      WHERE h.usuario_id = ?
      ORDER BY h.id DESC
      LIMIT 10
    `).all(req.usuario.id);

    res.json({
      autenticado: true,
      ...resultado,
      historicoRecente
    });
  });

  return router;
}

module.exports = createConquistasRoutes;
