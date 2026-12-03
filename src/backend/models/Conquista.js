const CATALOGO_CONQUISTAS = [
  {
    codigo: "primeiro_passo",
    icone: "🌱",
    titulo: "Primeiro passo",
    descricao: "Faça sua primeira pausa e comece a cuidar de você.",
    requisitoTexto: "Realize 1 pausa",
    meta: 1,
    obterProgresso: (stats) => stats.totalPausas
  },
  {
    codigo: "ritmo_constante",
    icone: "🌿",
    titulo: "Ritmo constante",
    descricao: "A constância transforma pequenos hábitos em grandes mudanças.",
    requisitoTexto: "Realize 3 pausas",
    meta: 3,
    obterProgresso: (stats) => stats.totalPausas
  },
  {
    codigo: "dez_pausas",
    icone: "🏅",
    titulo: "Dez pausas",
    descricao: "Você está fazendo do cuidado consigo uma prioridade.",
    requisitoTexto: "Realize 10 pausas",
    meta: 10,
    obterProgresso: (stats) => stats.totalPausas
  },
  {
    codigo: "uma_semana",
    icone: "🗓️",
    titulo: "Uma semana de cuidado",
    descricao: "Reserve um momento para você em sete dias diferentes.",
    requisitoTexto: "Faça pausas em 7 dias diferentes",
    meta: 7,
    obterProgresso: (stats) => stats.diasDistintos
  },
  {
    codigo: "corpo_movimento",
    icone: "🤸",
    titulo: "Corpo em movimento",
    descricao: "Experimente novas formas de alongar e movimentar o corpo.",
    requisitoTexto: "Experimente 5 exercícios diferentes",
    meta: 5,
    obterProgresso: (stats) => stats.exerciciosMovimentoDistintos
  }
];

class Conquista {
  #id;
  #usuarioId;
  #codigo;
  #titulo;
  #descricao;
  #dataConquista;
  #regra;

  constructor({ id = null, usuarioId, codigo, titulo, descricao, dataConquista = null, regra = null }) {
    this.#id = id;
    this.#usuarioId = Number(usuarioId);
    this.#codigo = codigo;
    this.#titulo = titulo;
    this.#descricao = descricao;
    this.#dataConquista = dataConquista;
    this.#regra = regra;
  }

  get id() { return this.#id; }
  get usuarioId() { return this.#usuarioId; }
  get codigo() { return this.#codigo; }
  get titulo() { return this.#titulo; }
  get descricao() { return this.#descricao; }
  get dataConquista() { return this.#dataConquista; }

  verificarProgresso(stats) {
    if (!this.#regra) return false;
    return this.#regra.obterProgresso(stats) >= this.#regra.meta;
  }

  static calcularEstatisticas(db, usuarioId) {
    const uid = Number(usuarioId);
    const totalPausas = db.prepare(
      "SELECT COUNT(*) AS total FROM historico_atividades WHERE usuario_id = ?"
    ).get(uid).total;

    const diasDistintos = db.prepare(
      "SELECT COUNT(DISTINCT date(concluido_em)) AS total FROM historico_atividades WHERE usuario_id = ?"
    ).get(uid).total;

    const exerciciosMovimentoDistintos = db.prepare(`
      SELECT COUNT(DISTINCT h.atividade_id) AS total
      FROM historico_atividades h
      LEFT JOIN atividades a ON a.id = h.atividade_id
      WHERE h.usuario_id = ?
        AND h.atividade_id IS NOT NULL
        AND (a.tipo IN ('tempo', 'repeticao') OR a.tipo IS NOT NULL)
    `).get(uid).total;

    const atividadesDistintas = db.prepare(
      "SELECT COUNT(DISTINCT atividade_id) AS total FROM historico_atividades WHERE usuario_id = ? AND atividade_id IS NOT NULL"
    ).get(uid).total;

    return {
      totalPausas,
      diasDistintos,
      exerciciosMovimentoDistintos,
      atividadesDistintas
    };
  }

  static sincronizarConquistasUsuario(db, usuarioId) {
    const uid = Number(usuarioId);
    const stats = Conquista.calcularEstatisticas(db, uid);

    const desbloqueadasRows = db.prepare(
      "SELECT * FROM conquistas WHERE usuario_id = ?"
    ).all(uid);
    const mapaDesbloqueadas = new Map(desbloqueadasRows.map((r) => [r.codigo, r]));

    const inserir = db.prepare(`
      INSERT OR IGNORE INTO conquistas (usuario_id, codigo, titulo, descricao)
      VALUES (?, ?, ?, ?)
    `);

    const novasDesbloqueadas = [];

    const lista = CATALOGO_CONQUISTAS.map((item) => {
      let registro = mapaDesbloqueadas.get(item.codigo);
      const instancia = new Conquista({
        id: registro?.id || null,
        usuarioId: uid,
        codigo: item.codigo,
        titulo: item.titulo,
        descricao: item.descricao,
        dataConquista: registro?.data_conquista || null,
        regra: item
      });

      const atingiu = instancia.verificarProgresso(stats);
      if (atingiu && !registro) {
        inserir.run(uid, item.codigo, item.titulo, item.descricao);
        registro = db.prepare(
          "SELECT * FROM conquistas WHERE usuario_id = ? AND codigo = ?"
        ).get(uid, item.codigo);
        novasDesbloqueadas.push({
          codigo: item.codigo,
          titulo: item.titulo,
          icone: item.icone
        });
      }

      const valorAtual = Math.min(item.meta, item.obterProgresso(stats));
      const desbloqueada = Boolean(registro);
      const percentual = desbloqueada
        ? 100
        : Math.min(100, Math.round((valorAtual / item.meta) * 100));

      return {
        id: registro?.id || null,
        codigo: item.codigo,
        icone: item.icone,
        titulo: item.titulo,
        descricao: item.descricao,
        requisitoTexto: item.requisitoTexto,
        atual: valorAtual,
        meta: item.meta,
        percentual,
        desbloqueada,
        dataConquista: registro?.data_conquista || null
      };
    });

    return {
      estatisticas: stats,
      desbloqueadasCount: lista.filter((c) => c.desbloqueada).length,
      totalConquistas: CATALOGO_CONQUISTAS.length,
      novasDesbloqueadas,
      conquistas: lista
    };
  }
}

Conquista.CATALOGO_CONQUISTAS = CATALOGO_CONQUISTAS;

module.exports = Conquista;
