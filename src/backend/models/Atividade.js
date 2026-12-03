/**
 * Superclasse abstrata Atividade e especializações (Alongamento, PausaAtiva, Hidratacao)
 * Conforme especificação UML de Encapsulamento e Herança do ResetBody.
 */
class Atividade {
  #id;
  #foto;
  #nome;
  #descricao;
  #tipo;

  constructor({ id = null, foto = "", imagem = "", nome, descricao, tipo }) {
    if (new.target === Atividade) {
      throw new Error("Atividade é uma classe abstrata e não pode ser instanciada diretamente.");
    }
    if (!nome || !descricao) {
      throw new Error("Nome e descrição são obrigatórios para criar uma atividade.");
    }
    this.#id = id;
    this.#foto = foto || imagem || "";
    this.#nome = nome;
    this.#descricao = descricao;
    this.#tipo = tipo;
  }

  get id() { return this.#id; }
  get foto() { return this.#foto; }
  get imagem() { return this.#foto; }
  get nome() { return this.#nome; }
  get descricao() { return this.#descricao; }
  get tipo() { return this.#tipo; }

  getDetalhes() {
    return `${this.#nome}: ${this.#descricao}`;
  }

  toJSON() {
    return {
      id: this.#id,
      nome: this.#nome,
      descricao: this.#descricao,
      foto: this.#foto,
      imagem: this.#foto,
      tipo: this.#tipo,
      categoria: this.constructor.name,
      detalhes: this.getDetalhes()
    };
  }

  static fromRow(row) {
    if (!row) return null;
    if (row.tipo === "tempo") {
      return new Alongamento({
        id: row.id,
        foto: row.imagem || row.foto,
        nome: row.nome,
        descricao: row.descricao,
        duracao: row.duracao
      });
    }
    if (row.tipo === "repeticao") {
      return new PausaAtiva({
        id: row.id,
        foto: row.imagem || row.foto,
        nome: row.nome,
        descricao: row.descricao,
        repeticoes: row.repeticoes,
        tempoSegundos: row.duracao || row.repeticoes * 3
      });
    }
    return new Hidratacao({
      id: row.id,
      foto: row.imagem || row.foto,
      nome: row.nome,
      descricao: row.descricao
    });
  }

  static listarTodas(db, filtros = {}) {
    const condicoes = [];
    const params = [];

    if (Array.isArray(filtros.tipos) && filtros.tipos.length > 0) {
      const validos = filtros.tipos.filter((t) => ["tempo", "repeticao", "hidratacao"].includes(t));
      if (validos.length > 0) {
        condicoes.push(`tipo IN (${validos.map(() => "?").join(", ")})`);
        params.push(...validos);
      }
    }

    if (Array.isArray(filtros.ids) && filtros.ids.length > 0) {
      const idsValidos = filtros.ids.map(Number).filter((n) => Number.isInteger(n) && n > 0);
      if (idsValidos.length > 0) {
        condicoes.push(`id IN (${idsValidos.map(() => "?").join(", ")})`);
        params.push(...idsValidos);
      }
    }

    const where = condicoes.length > 0 ? `WHERE ${condicoes.join(" AND ")}` : "";
    const rows = db.prepare(`SELECT * FROM atividades ${where} ORDER BY id ASC`).all(...params);
    return rows.map((row) => Atividade.fromRow(row));
  }

  static buscarPorId(db, id) {
    const row = db.prepare("SELECT * FROM atividades WHERE id = ?").get(Number(id));
    return Atividade.fromRow(row);
  }

  static sortear(db, filtros = {}) {
    let candidatas = Atividade.listarTodas(db, filtros);
    if (candidatas.length === 0) {
      candidatas = Atividade.listarTodas(db);
    }
    if (candidatas.length === 0) return null;

    if (filtros.excluirId && candidatas.length > 1) {
      const semAnterior = candidatas.filter((a) => a.id !== Number(filtros.excluirId));
      if (semAnterior.length > 0) candidatas = semAnterior;
    }

    const indice = Math.floor(Math.random() * candidatas.length);
    return candidatas[indice];
  }
}

class Alongamento extends Atividade {
  #duracao;

  constructor({ id, foto, nome, descricao, duracao = 30 }) {
    super({ id, foto, nome, descricao, tipo: "tempo" });
    this.#duracao = Number(duracao) || 30;
  }

  get duracao() { return this.#duracao; }
  get tempoSegundos() { return this.#duracao; }

  getDetalhes() {
    return `${this.nome} (${this.#duracao}s) — ${this.descricao}`;
  }

  toJSON() {
    return {
      ...super.toJSON(),
      duracao: this.#duracao,
      repeticoes: null
    };
  }
}

class PausaAtiva extends Atividade {
  #tempoSegundos;
  #repeticoes;

  constructor({ id, foto, nome, descricao, tempoSegundos = 30, repeticoes = 10 }) {
    super({ id, foto, nome, descricao, tipo: "repeticao" });
    this.#tempoSegundos = Number(tempoSegundos) || 30;
    this.#repeticoes = Number(repeticoes) || 10;
  }

  get tempoSegundos() { return this.#tempoSegundos; }
  get repeticoes() { return this.#repeticoes; }

  cronometrar() {
    return {
      tempoSegundos: this.#tempoSegundos,
      repeticoes: this.#repeticoes,
      instrucao: `Realize ${this.#repeticoes} repetições (cerca de ${this.#tempoSegundos}s).`
    };
  }

  getDetalhes() {
    return `${this.nome} (${this.#repeticoes} repetições) — ${this.descricao}`;
  }

  toJSON() {
    return {
      ...super.toJSON(),
      duracao: null,
      tempoSegundos: this.#tempoSegundos,
      repeticoes: this.#repeticoes
    };
  }
}

class Hidratacao extends Atividade {
  constructor({ id, foto, nome, descricao }) {
    super({ id, foto, nome, descricao, tipo: "hidratacao" });
  }

  getDetalhes() {
    return `${this.nome} (Hidratação) — ${this.descricao}`;
  }

  toJSON() {
    return {
      ...super.toJSON(),
      duracao: null,
      repeticoes: null
    };
  }
}

module.exports = {
  Atividade,
  Alongamento,
  PausaAtiva,
  Hidratacao
};
