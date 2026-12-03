const { Atividade } = require("./Atividade");

class Salvo {
  #id;
  #usuarioId;
  #atividadeId;

  constructor({ id = null, usuarioId, atividadeId }) {
    this.#id = id;
    this.#usuarioId = Number(usuarioId);
    this.#atividadeId = Number(atividadeId);
  }

  get id() { return this.#id; }
  get usuarioId() { return this.#usuarioId; }
  get atividadeId() { return this.#atividadeId; }

  salvar(db) {
    const atividade = Atividade.buscarPorId(db, this.#atividadeId);
    if (!atividade) {
      throw new Error("Atividade não encontrada.");
    }
    const existente = db.prepare(
      "SELECT id FROM salvos WHERE usuario_id = ? AND atividade_id = ?"
    ).get(this.#usuarioId, this.#atividadeId);

    if (existente) {
      this.#id = existente.id;
      return false;
    }

    const info = db.prepare(
      "INSERT INTO salvos (usuario_id, atividade_id) VALUES (?, ?)"
    ).run(this.#usuarioId, this.#atividadeId);
    this.#id = Number(info.lastInsertRowid);
    return true;
  }

  remover(db) {
    let info;
    if (this.#id) {
      info = db.prepare("DELETE FROM salvos WHERE id = ? AND usuario_id = ?").run(this.#id, this.#usuarioId);
    } else {
      info = db.prepare("DELETE FROM salvos WHERE usuario_id = ? AND atividade_id = ?").run(this.#usuarioId, this.#atividadeId);
    }
    return info.changes > 0;
  }

  static listarAtividadesSalvas(db, usuarioId) {
    const rows = db.prepare(`
      SELECT s.id AS salvo_id, s.criado_em AS salvo_em, a.*
      FROM salvos s
      INNER JOIN atividades a ON a.id = s.atividade_id
      WHERE s.usuario_id = ?
      ORDER BY s.id DESC
    `).all(Number(usuarioId));

    return rows.map((row) => ({
      salvoId: row.salvo_id,
      salvoEm: row.salvo_em,
      atividade: Atividade.fromRow(row).toJSON()
    }));
  }
}

module.exports = Salvo;
