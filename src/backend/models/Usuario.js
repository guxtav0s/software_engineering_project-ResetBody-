const crypto = require("crypto");
const Conquista = require("./Conquista");

class Usuario {
  #id;
  #nome;
  #email;
  #senhaHash;
  #fotoPerfil;
  #preferencias;

  constructor({
    id = null,
    nome,
    email,
    senhaHash = "",
    fotoPerfil = "/assets/foto_perfil.png",
    preferencias = null
  }) {
    this.#id = id;
    this.#nome = String(nome || "").trim();
    this.#email = String(email || "").trim().toLowerCase();
    this.#senhaHash = senhaHash;
    this.#fotoPerfil = fotoPerfil || "/assets/foto_perfil.png";
    this.#preferencias = preferencias || {
      tipos: ["tempo", "repeticao", "hidratacao"],
      intervaloMinutos: 15,
      somAtivo: true
    };
  }

  get id() { return this.#id; }
  get nome() { return this.#nome; }
  get email() { return this.#email; }
  get senhaHash() { return this.#senhaHash; }
  get fotoPerfil() { return this.#fotoPerfil; }
  get preferencias() { return this.#preferencias; }

  static hashSenha(senha) {
    const salt = crypto.randomBytes(16).toString("hex");
    const derived = crypto.scryptSync(String(senha), salt, 64).toString("hex");
    return `${salt}:${derived}`;
  }

  static verificarSenha(senha, hashArmazenado) {
    if (!hashArmazenado || !hashArmazenado.includes(":")) return false;
    const [salt, keyHex] = hashArmazenado.split(":");
    const keyBuffer = Buffer.from(keyHex, "hex");
    const derivedBuffer = crypto.scryptSync(String(senha), salt, 64);
    if (keyBuffer.length !== derivedBuffer.length) return false;
    return crypto.timingSafeEqual(keyBuffer, derivedBuffer);
  }

  static fromRow(row) {
    if (!row) return null;
    let preferencias = null;
    if (row.preferencias_json) {
      try {
        preferencias = JSON.parse(row.preferencias_json);
      } catch (_) {
        preferencias = null;
      }
    }
    return new Usuario({
      id: row.id,
      nome: row.nome,
      email: row.email,
      senhaHash: row.senha_hash,
      fotoPerfil: row.foto_perfil,
      preferencias
    });
  }

  static buscarPorId(db, id) {
    const row = db.prepare("SELECT * FROM usuarios WHERE id = ?").get(Number(id));
    return Usuario.fromRow(row);
  }

  static buscarPorEmail(db, email) {
    const limpo = String(email || "").trim().toLowerCase();
    const row = db.prepare("SELECT * FROM usuarios WHERE email = ?").get(limpo);
    return Usuario.fromRow(row);
  }

  static autenticar(db, email, senha) {
    const usuario = Usuario.buscarPorEmail(db, email);
    if (!usuario) return null;
    if (!Usuario.verificarSenha(senha, usuario.senhaHash)) return null;
    return usuario;
  }

  cadastrar(db, senhaTextoPlano) {
    if (!this.#nome || this.#nome.length < 2) {
      throw new Error("Informe um nome válido (mínimo de 2 caracteres).");
    }
    if (!this.#email || !/^[^\s@]+@[^\s@]+$/.test(this.#email)) {
      throw new Error("Informe um endereço de e-mail válido.");
    }
    if (senhaTextoPlano !== undefined) {
      if (String(senhaTextoPlano).length < 4) {
        throw new Error("A senha deve ter pelo menos 4 caracteres.");
      }
      this.#senhaHash = Usuario.hashSenha(senhaTextoPlano);
    }
    if (!this.#senhaHash) {
      throw new Error("Senha obrigatória para cadastro.");
    }

    const existente = Usuario.buscarPorEmail(db, this.#email);
    if (existente) {
      throw new Error("Este e-mail já está cadastrado.");
    }

    const result = db.prepare(`
      INSERT INTO usuarios (nome, email, senha_hash, foto_perfil, preferencias_json)
      VALUES (?, ?, ?, ?, ?)
    `).run(
      this.#nome,
      this.#email,
      this.#senhaHash,
      this.#fotoPerfil,
      JSON.stringify(this.#preferencias)
    );

    this.#id = Number(result.lastInsertRowid);
    return true;
  }

  alterarNome(db, novo) {
    const limpo = String(novo || "").trim();
    if (limpo.length < 2) {
      throw new Error("O nome deve ter pelo menos 2 caracteres.");
    }
    db.prepare("UPDATE usuarios SET nome = ? WHERE id = ?").run(limpo, this.#id);
    this.#nome = limpo;
  }

  alterarEmail(db, novo) {
    const limpo = String(novo || "").trim().toLowerCase();
    if (!/^[^\s@]+@[^\s@]+$/.test(limpo)) {
      throw new Error("Informe um e-mail válido.");
    }
    const existente = Usuario.buscarPorEmail(db, limpo);
    if (existente && existente.id !== this.#id) {
      throw new Error("Este e-mail já está em uso por outra conta.");
    }
    db.prepare("UPDATE usuarios SET email = ? WHERE id = ?").run(limpo, this.#id);
    this.#email = limpo;
  }

  alterarSenha(db, nova) {
    if (!nova || String(nova).length < 4) {
      throw new Error("A nova senha deve ter pelo menos 4 caracteres.");
    }
    const novoHash = Usuario.hashSenha(nova);
    db.prepare("UPDATE usuarios SET senha_hash = ? WHERE id = ?").run(novoHash, this.#id);
    this.#senhaHash = novoHash;
  }

  alterarFoto(db, foto) {
    const caminho = String(foto || "").trim();
    if (!caminho) {
      throw new Error("Caminho ou imagem de perfil inválida.");
    }
    if (caminho.length > 250000) {
      throw new Error("A imagem escolhida é muito grande (máximo de ~180 KB).");
    }
    db.prepare("UPDATE usuarios SET foto_perfil = ? WHERE id = ?").run(caminho, this.#id);
    this.#fotoPerfil = caminho;
  }

  alterarPreferencias(db, novasPreferencias) {
    const tiposPermitidos = ["tempo", "repeticao", "hidratacao"];
    const tipos = Array.isArray(novasPreferencias?.tipos)
      ? novasPreferencias.tipos.filter((t) => tiposPermitidos.includes(t))
      : this.#preferencias.tipos;

    const intervalo = Number(novasPreferencias?.intervaloMinutos);
    const prefsAtualizadas = {
      tipos: tipos.length > 0 ? tipos : tiposPermitidos,
      intervaloMinutos: Number.isInteger(intervalo) && intervalo >= 1 && intervalo <= 60
        ? intervalo
        : (this.#preferencias.intervaloMinutos || 15),
      somAtivo: novasPreferencias?.somAtivo !== undefined
        ? Boolean(novasPreferencias.somAtivo)
        : Boolean(this.#preferencias.somAtivo)
    };

    db.prepare("UPDATE usuarios SET preferencias_json = ? WHERE id = ?").run(
      JSON.stringify(prefsAtualizadas),
      this.#id
    );
    this.#preferencias = prefsAtualizadas;
    return prefsAtualizadas;
  }

  verConquistas(db) {
    return Conquista.sincronizarConquistasUsuario(db, this.#id);
  }

  toJSON() {
    return {
      id: this.#id,
      nome: this.#nome,
      email: this.#email,
      fotoPerfil: this.#fotoPerfil,
      preferencias: this.#preferencias
    };
  }
}

module.exports = Usuario;
