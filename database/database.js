const path = require("path");

function openSqliteConnection(targetPath) {
  // Prioriza o módulo nativo node:sqlite (Node 22.5+ / Node 24+), evitando compilação C++ (node-gyp) no Windows.
  try {
    const { DatabaseSync } = require("node:sqlite");
    const raw = new DatabaseSync(targetPath);

    return {
      exec: (sql) => raw.exec(sql),
      pragma: (statement) => raw.exec(`PRAGMA ${statement}`),
      close: () => raw.close(),
      prepare: (sql) => {
        const stmt = raw.prepare(sql);
        return {
          run: (...args) => {
            const res = stmt.run(...args);
            return {
              changes: Number(res.changes),
              lastInsertRowid: Number(res.lastInsertRowid)
            };
          },
          get: (...args) => {
            const row = stmt.get(...args);
            return row ? { ...row } : undefined;
          },
          all: (...args) => stmt.all(...args).map((r) => ({ ...r }))
        };
      },
      transaction: (fn) => (...args) => {
        raw.exec("BEGIN");
        try {
          const result = fn(...args);
          raw.exec("COMMIT");
          return result;
        } catch (err) {
          try { raw.exec("ROLLBACK"); } catch (_) {}
          throw err;
        }
      }
    };
  } catch (nativeErr) {
    const Database = require("better-sqlite3");
    return new Database(targetPath);
  }
}

const ATIVIDADES_INICIAIS = [
  {
    nome: "Alongamento de pescoço",
    descricao: "Incline a cabeça lentamente para cada lado, mantendo os ombros relaxados por 30 segundos.",
    imagem: "/images/alongamento_pescoco.png",
    tipo: "tempo",
    duracao: 30,
    repeticoes: null
  },
  {
    nome: "Alongamento de ombros",
    descricao: "Cruze um braço à frente do peito e segure suavemente com a outra mão, alternando os lados.",
    imagem: "/images/alongamento_ombros.png",
    tipo: "tempo",
    duracao: 30,
    repeticoes: null
  },
  {
    nome: "Alongamento na parede",
    descricao: "Apoie as mãos na parede e incline o tronco à frente para aliviar as costas e abrir o peitoral.",
    imagem: "/images/alongamento_parede.png",
    tipo: "tempo",
    duracao: 45,
    repeticoes: null
  },
  {
    nome: "Rotação de ombros",
    descricao: "Faça movimentos circulares amplos e lentos com os ombros para aliviar a tensão cervical.",
    imagem: "/images/repeticao_rotacao_ombros.png",
    tipo: "repeticao",
    duracao: null,
    repeticoes: 10
  },
  {
    nome: "Agachamento leve",
    descricao: "Afaste os pés na largura dos ombros e flexione os joelhos suavemente mantendo a coluna alinhada.",
    imagem: "/images/repeticao_agachamento.png",
    tipo: "repeticao",
    duracao: null,
    repeticoes: 10
  },
  {
    nome: "Elevação de braços",
    descricao: "Inspire profundamente elevando os dois braços acima da cabeça e expire ao descer devagar.",
    imagem: "/images/repeticao_bracos.png",
    tipo: "repeticao",
    duracao: null,
    repeticoes: 12
  },
  {
    nome: "Beber água",
    descricao: "Faça uma pausa tranquila e beba um copo de água para manter o corpo hidratado.",
    imagem: "/images/hidratacao_copo.png",
    tipo: "hidratacao",
    duracao: null,
    repeticoes: null
  },
  {
    nome: "Reabastecer a garrafa",
    descricao: "Levante-se da cadeira, caminhe até o filtro, encha sua garrafa e beba alguns goles.",
    imagem: "/images/hidratacao_garrafa.png",
    tipo: "hidratacao",
    duracao: null,
    repeticoes: null
  },
  {
    nome: "Pausa de hidratação",
    descricao: "Beba cerca de 200 ml de água fresca no seu squeeze para renovar o foco e a disposição.",
    imagem: "/images/hidratacao_squeeze.png",
    tipo: "hidratacao",
    duracao: null,
    repeticoes: null
  }
];

function initSchemaAndSeed(instance) {
  instance.pragma("foreign_keys = ON");

  instance.exec(`
    CREATE TABLE IF NOT EXISTS atividades (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      nome TEXT NOT NULL,
      descricao TEXT NOT NULL,
      imagem TEXT,
      tipo TEXT NOT NULL CHECK (
        tipo IN ('tempo', 'repeticao', 'hidratacao')
      ),
      duracao INTEGER,
      repeticoes INTEGER,
      CHECK (
        (tipo = 'tempo'
          AND duracao IS NOT NULL
          AND duracao > 0
          AND repeticoes IS NULL)
        OR
        (tipo = 'repeticao'
          AND repeticoes IS NOT NULL
          AND repeticoes > 0
          AND duracao IS NULL)
        OR
        (tipo = 'hidratacao'
          AND duracao IS NULL
          AND repeticoes IS NULL)
      )
    );

    CREATE TABLE IF NOT EXISTS usuarios (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      nome TEXT NOT NULL,
      email TEXT NOT NULL UNIQUE COLLATE NOCASE,
      senha_hash TEXT NOT NULL,
      foto_perfil TEXT NOT NULL DEFAULT '/assets/foto_perfil.png',
      preferencias_json TEXT DEFAULT NULL,
      criado_em TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS sessoes (
      token TEXT PRIMARY KEY,
      usuario_id INTEGER NOT NULL,
      expira_em INTEGER NOT NULL,
      criado_em TEXT NOT NULL DEFAULT (datetime('now')),
      FOREIGN KEY (usuario_id) REFERENCES usuarios(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS salvos (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      usuario_id INTEGER NOT NULL,
      atividade_id INTEGER NOT NULL,
      criado_em TEXT NOT NULL DEFAULT (datetime('now')),
      UNIQUE (usuario_id, atividade_id),
      FOREIGN KEY (usuario_id) REFERENCES usuarios(id) ON DELETE CASCADE,
      FOREIGN KEY (atividade_id) REFERENCES atividades(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS rotinas (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      usuario_id INTEGER NOT NULL,
      nome TEXT NOT NULL,
      descricao TEXT NOT NULL DEFAULT '',
      criado_em TEXT NOT NULL DEFAULT (datetime('now')),
      FOREIGN KEY (usuario_id) REFERENCES usuarios(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS rotina_itens (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      rotina_id INTEGER NOT NULL,
      atividade_id INTEGER NOT NULL,
      ordem INTEGER NOT NULL DEFAULT 0,
      UNIQUE (rotina_id, atividade_id),
      FOREIGN KEY (rotina_id) REFERENCES rotinas(id) ON DELETE CASCADE,
      FOREIGN KEY (atividade_id) REFERENCES atividades(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS historico_atividades (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      usuario_id INTEGER NOT NULL,
      atividade_id INTEGER,
      origem TEXT NOT NULL DEFAULT 'sortear' CHECK (
        origem IN ('sortear', 'pomodoro', 'rotina', 'salvos')
      ),
      concluido_em TEXT NOT NULL DEFAULT (datetime('now')),
      FOREIGN KEY (usuario_id) REFERENCES usuarios(id) ON DELETE CASCADE,
      FOREIGN KEY (atividade_id) REFERENCES atividades(id) ON DELETE SET NULL
    );

    CREATE TABLE IF NOT EXISTS conquistas (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      usuario_id INTEGER NOT NULL,
      codigo TEXT NOT NULL,
      titulo TEXT NOT NULL,
      descricao TEXT NOT NULL,
      data_conquista TEXT NOT NULL DEFAULT (datetime('now')),
      UNIQUE (usuario_id, codigo),
      FOREIGN KEY (usuario_id) REFERENCES usuarios(id) ON DELETE CASCADE
    );
  `);

  const findByImage = instance.prepare("SELECT id FROM atividades WHERE imagem = ?");
  const insertAtividade = instance.prepare(`
    INSERT INTO atividades (nome, descricao, imagem, tipo, duracao, repeticoes)
    VALUES (@nome, @descricao, @imagem, @tipo, @duracao, @repeticoes)
  `);

  const seedTx = instance.transaction((items) => {
    for (const item of items) {
      const existing = findByImage.get(item.imagem);
      if (!existing) {
        insertAtividade.run(item);
      }
    }
  });

  seedTx(ATIVIDADES_INICIAIS);
  return instance;
}

function createDatabase(customPath) {
  const targetPath = customPath || process.env.DB_PATH || path.join(__dirname, "atividades.db");
  const instance = openSqliteConnection(targetPath);
  return initSchemaAndSeed(instance);
}

const db = createDatabase();
db.createDatabase = createDatabase;
db.ATIVIDADES_INICIAIS = ATIVIDADES_INICIAIS;

module.exports = db;
