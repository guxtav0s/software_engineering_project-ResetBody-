(() => {
  const TOKEN_KEY = "resetbody_auth_token_v1";
  const PREFS_KEY = "resetbody_preferencias_v1";
  const LOCAL_DB_KEY = "resetbody_local_db_v1";

  const ATIVIDADES_PADRAO = [
    {
      id: 1,
      nome: "Alongamento de pescoço",
      descricao: "Incline a cabeça lentamente para cada lado, mantendo os ombros relaxados por 30 segundos.",
      imagem: "/images/alongamento_pescoco.png",
      foto: "/images/alongamento_pescoco.png",
      tipo: "tempo",
      duracao: 30,
      repeticoes: null
    },
    {
      id: 2,
      nome: "Alongamento de ombros",
      descricao: "Cruze um braço à frente do peito e segure suavemente com a outra mão, alternando os lados.",
      imagem: "/images/alongamento_ombros.png",
      foto: "/images/alongamento_ombros.png",
      tipo: "tempo",
      duracao: 30,
      repeticoes: null
    },
    {
      id: 3,
      nome: "Alongamento na parede",
      descricao: "Apoie as mãos na parede e incline o tronco à frente para aliviar as costas e abrir o peitoral.",
      imagem: "/images/alongamento_parede.png",
      foto: "/images/alongamento_parede.png",
      tipo: "tempo",
      duracao: 45,
      repeticoes: null
    },
    {
      id: 4,
      nome: "Rotação de ombros",
      descricao: "Faça movimentos circulares amplos e lentos com os ombros para aliviar a tensão cervical.",
      imagem: "/images/repeticao_rotacao_ombros.png",
      foto: "/images/repeticao_rotacao_ombros.png",
      tipo: "repeticao",
      duracao: null,
      repeticoes: 10
    },
    {
      id: 5,
      nome: "Agachamento leve",
      descricao: "Afaste os pés na largura dos ombros e flexione os joelhos suavemente mantendo a coluna alinhada.",
      imagem: "/images/repeticao_agachamento.png",
      foto: "/images/repeticao_agachamento.png",
      tipo: "repeticao",
      duracao: null,
      repeticoes: 10
    },
    {
      id: 6,
      nome: "Elevação de braços",
      descricao: "Inspire profundamente elevando os dois braços acima da cabeça e expire ao descer devagar.",
      imagem: "/images/repeticao_bracos.png",
      foto: "/images/repeticao_bracos.png",
      tipo: "repeticao",
      duracao: null,
      repeticoes: 12
    },
    {
      id: 7,
      nome: "Beber água",
      descricao: "Faça uma pausa tranquila e beba um copo de água para manter o corpo hidratado.",
      imagem: "/images/hidratacao_copo.png",
      foto: "/images/hidratacao_copo.png",
      tipo: "hidratacao",
      duracao: null,
      repeticoes: null
    },
    {
      id: 8,
      nome: "Reabastecer a garrafa",
      descricao: "Levante-se da cadeira, caminhe até o filtro, encha sua garrafa e beba alguns goles.",
      imagem: "/images/hidratacao_garrafa.png",
      foto: "/images/hidratacao_garrafa.png",
      tipo: "hidratacao",
      duracao: null,
      repeticoes: null
    },
    {
      id: 9,
      nome: "Pausa de hidratação",
      descricao: "Beba cerca de 200 ml de água fresca no seu squeeze para renovar o foco e a disposição.",
      imagem: "/images/hidratacao_squeeze.png",
      foto: "/images/hidratacao_squeeze.png",
      tipo: "hidratacao",
      duracao: null,
      repeticoes: null
    }
  ];

  const CATALOGO_CONQUISTAS_LOCAL = [
    { codigo: "primeiro_passo", icone: "🌱", titulo: "Primeiro passo", descricao: "Faça sua primeira pausa e comece a cuidar de você.", requisitoTexto: "Realize 1 pausa", meta: 1, metrica: "totalPausas" },
    { codigo: "ritmo_constante", icone: "🌿", titulo: "Ritmo constante", descricao: "A constância transforma pequenos hábitos em grandes mudanças.", requisitoTexto: "Realize 3 pausas", meta: 3, metrica: "totalPausas" },
    { codigo: "dez_pausas", icone: "🏅", titulo: "Dez pausas", descricao: "Você está fazendo do cuidado consigo uma prioridade.", requisitoTexto: "Realize 10 pausas", meta: 10, metrica: "totalPausas" },
    { codigo: "uma_semana", icone: "🗓️", titulo: "Uma semana de cuidado", descricao: "Reserve um momento para você em sete dias diferentes.", requisitoTexto: "Faça pausas em 7 dias diferentes", meta: 7, metrica: "diasDistintos" },
    { codigo: "corpo_movimento", icone: "🤸", titulo: "Corpo em movimento", descricao: "Experimente novas formas de alongar e movimentar o corpo.", requisitoTexto: "Experimente 5 exercícios diferentes", meta: 5, metrica: "exerciciosMovimentoDistintos" }
  ];

  function resolverMidia(caminho) {
    if (!caminho) return "../assets/foto_perfil.png";
    if (caminho.startsWith("data:") || /^https?:\/\//i.test(caminho) || caminho.startsWith("../")) {
      return caminho;
    }
    if (caminho.startsWith("/assets/") || caminho.startsWith("/images/")) {
      return `..${caminho}`;
    }
    return caminho;
  }

  function obterToken() {
    return localStorage.getItem(TOKEN_KEY) || "";
  }

  function salvarToken(token) {
    if (token) {
      localStorage.setItem(TOKEN_KEY, token);
    } else {
      localStorage.removeItem(TOKEN_KEY);
    }
  }

  function obterPreferenciasLocais() {
    try {
      const salvas = JSON.parse(localStorage.getItem(PREFS_KEY));
      if (salvas && Array.isArray(salvas.tipos) && salvas.tipos.length > 0) {
        return {
          tipos: salvas.tipos,
          intervaloMinutos: Number(salvas.intervaloMinutos) || 15,
          somAtivo: salvas.somAtivo !== undefined ? Boolean(salvas.somAtivo) : true
        };
      }
    } catch (_) {}
    return {
      tipos: ["tempo", "repeticao", "hidratacao"],
      intervaloMinutos: 15,
      somAtivo: true
    };
  }

  function salvarPreferenciasLocais(prefs) {
    const atual = obterPreferenciasLocais();
    const mescladas = { ...atual, ...prefs };
    localStorage.setItem(PREFS_KEY, JSON.stringify(mescladas));
    return mescladas;
  }

  // ==========================================================================
  // Fallback Local (localStorage) caso aberto via Live Server / file:// sem Node
  // ==========================================================================
  function carregarBancoLocal() {
    try {
      const raw = JSON.parse(localStorage.getItem(LOCAL_DB_KEY));
      if (raw && Array.isArray(raw.usuarios)) return raw;
    } catch (_) {}
    return {
      seqUsuario: 1,
      seqRotina: 1,
      usuarios: [],
      sessoes: {},
      salvos: [],
      rotinas: [],
      historico: [],
      conquistas: []
    };
  }

  function salvarBancoLocal(db) {
    localStorage.setItem(LOCAL_DB_KEY, JSON.stringify(db));
  }

  function hashSimplesLocal(senha) {
    let h1 = 0xdeadbeef ^ senha.length;
    let h2 = 0x41c6ce57 ^ senha.length;
    for (let i = 0; i < senha.length; i++) {
      const ch = senha.charCodeAt(i);
      h1 = Math.imul(h1 ^ ch, 2654435761);
      h2 = Math.imul(h2 ^ ch, 1597334677);
    }
    h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^ Math.imul(h2 ^ (h2 >>> 13), 3266489909);
    h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^ Math.imul(h1 ^ (h1 >>> 13), 3266489909);
    return `local:${(h2 >>> 0).toString(16).padStart(8, "0")}${(h1 >>> 0).toString(16).padStart(8, "0")}`;
  }

  function erroHttp(mensagem, status = 400) {
    const err = new Error(mensagem);
    err.status = status;
    return err;
  }

  function usuarioPublicoLocal(u) {
    return {
      id: u.id,
      nome: u.nome,
      email: u.email,
      fotoPerfil: u.fotoPerfil || "/assets/foto_perfil.png",
      preferencias: u.preferencias || obterPreferenciasLocais()
    };
  }

  function sincronizarConquistasLocais(db, usuarioId) {
    const hist = db.historico.filter((h) => h.usuarioId === usuarioId);
    const stats = {
      totalPausas: hist.length,
      diasDistintos: new Set(hist.map((h) => h.concluidoEm.slice(0, 10))).size,
      exerciciosMovimentoDistintos: new Set(hist.filter((h) => h.atividadeId).map((h) => h.atividadeId)).size,
      atividadesDistintas: new Set(hist.filter((h) => h.atividadeId).map((h) => h.atividadeId)).size
    };

    const novasDesbloqueadas = [];
    const conquistas = CATALOGO_CONQUISTAS_LOCAL.map((c) => {
      let reg = db.conquistas.find((x) => x.usuarioId === usuarioId && x.codigo === c.codigo);
      const val = stats[c.metrica] || 0;
      if (val >= c.meta && !reg) {
        reg = {
          id: db.conquistas.length + 1,
          usuarioId,
          codigo: c.codigo,
          titulo: c.titulo,
          descricao: c.descricao,
          dataConquista: new Date().toISOString()
        };
        db.conquistas.push(reg);
        novasDesbloqueadas.push({ codigo: c.codigo, titulo: c.titulo, icone: c.icone });
      }
      const atual = Math.min(c.meta, val);
      const desbloqueada = Boolean(reg);
      return {
        id: reg?.id || null,
        codigo: c.codigo,
        icone: c.icone,
        titulo: c.titulo,
        descricao: c.descricao,
        requisitoTexto: c.requisitoTexto,
        atual,
        meta: c.meta,
        percentual: desbloqueada ? 100 : Math.min(100, Math.round((atual / c.meta) * 100)),
        desbloqueada,
        dataConquista: reg?.dataConquista || null
      };
    });

    return {
      estatisticas: stats,
      desbloqueadasCount: conquistas.filter((c) => c.desbloqueada).length,
      totalConquistas: CATALOGO_CONQUISTAS_LOCAL.length,
      novasDesbloqueadas,
      conquistas
    };
  }

  function executarApiLocal(rawUrl, method, bodyObj) {
    const parsed = new URL(rawUrl, "http://resetbody.local");
    const pathname = parsed.pathname;
    const query = parsed.searchParams;
    const db = carregarBancoLocal();
    const token = obterToken();
    const uid = token ? db.sessoes[token] : null;
    const usuarioLogado = uid ? db.usuarios.find((u) => u.id === uid) || null : null;

    const exigirAuth = () => {
      if (!usuarioLogado) throw erroHttp("Autenticação necessária. Faça login para acessar este recurso.", 401);
      return usuarioLogado;
    };

    if (pathname === "/api/auth/me" && method === "GET") {
      return { autenticado: Boolean(usuarioLogado), usuario: usuarioLogado ? usuarioPublicoLocal(usuarioLogado) : null };
    }

    if (pathname === "/api/auth/register" && method === "POST") {
      const nome = String(bodyObj?.nome || "").trim();
      const email = String(bodyObj?.email || "").trim().toLowerCase();
      const senha = String(bodyObj?.senha || "");
      const confirmar = bodyObj?.confirmarSenha;

      if (nome.length < 2) throw erroHttp("Informe um nome válido (mínimo de 2 caracteres).");
      if (!/^[^\s@]+@[^\s@]+$/.test(email)) throw erroHttp("Informe um endereço de e-mail válido.");
      if (senha.length < 4) throw erroHttp("A senha deve ter pelo menos 4 caracteres.");
      if (confirmar !== undefined && senha !== confirmar) throw erroHttp("As senhas informadas não coincidem.");
      if (db.usuarios.some((u) => u.email === email)) throw erroHttp("Este e-mail já está cadastrado.");

      const novo = {
        id: db.seqUsuario++,
        nome,
        email,
        senhaHash: hashSimplesLocal(senha),
        fotoPerfil: "/assets/foto_perfil.png",
        preferencias: obterPreferenciasLocais()
      };
      db.usuarios.push(novo);
      const novoToken = `local_${Date.now()}_${Math.random().toString(36).slice(2)}`;
      db.sessoes[novoToken] = novo.id;
      salvarBancoLocal(db);
      return { message: "Conta criada com sucesso!", token: novoToken, usuario: usuarioPublicoLocal(novo) };
    }

    if (pathname === "/api/auth/login" && method === "POST") {
      const email = String(bodyObj?.email || "").trim().toLowerCase();
      const senha = String(bodyObj?.senha || "");
      const encontrado = db.usuarios.find((u) => u.email === email && u.senhaHash === hashSimplesLocal(senha));
      if (!encontrado) throw erroHttp("E-mail ou senha incorretos.", 401);
      const novoToken = `local_${Date.now()}_${Math.random().toString(36).slice(2)}`;
      db.sessoes[novoToken] = encontrado.id;
      salvarBancoLocal(db);
      return { message: "Login realizado com sucesso!", token: novoToken, usuario: usuarioPublicoLocal(encontrado) };
    }

    if (pathname === "/api/auth/logout" && method === "POST") {
      if (token && db.sessoes[token]) {
        delete db.sessoes[token];
        salvarBancoLocal(db);
      }
      return { message: "Sessão encerrada com sucesso." };
    }

    if (pathname === "/api/auth/reset-password" && method === "POST") {
      const email = String(bodyObj?.email || "").trim().toLowerCase();
      const novaSenha = String(bodyObj?.novaSenha || "");
      const confirmar = bodyObj?.confirmarSenha;
      if (!email || novaSenha.length < 4) throw erroHttp("A nova senha deve ter pelo menos 4 caracteres.");
      if (confirmar !== undefined && novaSenha !== confirmar) throw erroHttp("A confirmação da nova senha não confere.");
      const u = db.usuarios.find((item) => item.email === email);
      if (!u) throw erroHttp("Nenhuma conta encontrada com este e-mail.", 404);
      u.senhaHash = hashSimplesLocal(novaSenha);
      salvarBancoLocal(db);
      return { message: "Senha redefinida com sucesso! Você já pode entrar." };
    }

    if (pathname === "/api/conta" && method === "PUT") {
      const u = exigirAuth();
      if (bodyObj?.nome !== undefined) {
        const n = String(bodyObj.nome).trim();
        if (n.length < 2) throw erroHttp("O nome deve ter pelo menos 2 caracteres.");
        u.nome = n;
      }
      if (bodyObj?.email !== undefined) {
        const em = String(bodyObj.email).trim().toLowerCase();
        if (!/^[^\s@]+@[^\s@]+$/.test(em)) throw erroHttp("Informe um e-mail válido.");
        if (db.usuarios.some((other) => other.email === em && other.id !== u.id)) {
          throw erroHttp("Este e-mail já está em uso por outra conta.");
        }
        u.email = em;
      }
      if (bodyObj?.fotoPerfil) u.fotoPerfil = String(bodyObj.fotoPerfil);
      if (bodyObj?.novaSenha) {
        if (!bodyObj.senhaAtual || hashSimplesLocal(String(bodyObj.senhaAtual)) !== u.senhaHash) {
          throw erroHttp("A senha atual informada está incorreta.");
        }
        if (String(bodyObj.novaSenha).length < 4) throw erroHttp("A nova senha deve ter pelo menos 4 caracteres.");
        u.senhaHash = hashSimplesLocal(String(bodyObj.novaSenha));
      }
      salvarBancoLocal(db);
      return { message: "Dados da conta atualizados com sucesso!", usuario: usuarioPublicoLocal(u) };
    }

    if (pathname === "/api/conta/preferencias" && method === "PUT") {
      const u = exigirAuth();
      u.preferencias = salvarPreferenciasLocais(bodyObj || {});
      salvarBancoLocal(db);
      return { message: "Preferências salvas na sua conta.", preferencias: u.preferencias };
    }

    if (pathname === "/api/atividades" && method === "GET") {
      const salvosSet = new Set(
        usuarioLogado ? db.salvos.filter((s) => s.usuarioId === usuarioLogado.id).map((s) => s.atividadeId) : []
      );
      return {
        atividades: ATIVIDADES_PADRAO.map((a) => ({ ...a, salva: salvosSet.has(a.id) }))
      };
    }

    if (pathname === "/api/atividades/sortear" && method === "GET") {
      const tiposParam = query.get("tipos");
      const excluirId = Number(query.get("excluirId") || 0);
      const tipos = tiposParam ? tiposParam.split(",").filter(Boolean) : ["tempo", "repeticao", "hidratacao"];
      let lista = ATIVIDADES_PADRAO.filter((a) => tipos.includes(a.tipo));
      if (lista.length === 0) lista = [...ATIVIDADES_PADRAO];
      if (excluirId && lista.length > 1) {
        lista = lista.filter((a) => a.id !== excluirId);
      }
      const sorteada = lista[Math.floor(Math.random() * lista.length)];
      const salva = usuarioLogado
        ? db.salvos.some((s) => s.usuarioId === usuarioLogado.id && s.atividadeId === sorteada.id)
        : false;
      return { atividade: { ...sorteada, salva } };
    }

    if (pathname === "/api/atividades/concluir" && method === "POST") {
      if (!usuarioLogado) {
        return {
          registrado: false,
          visitante: true,
          message: "Pausa concluída! Entre na sua conta para acumular histórico e conquistas."
        };
      }
      db.historico.push({
        id: db.historico.length + 1,
        usuarioId: usuarioLogado.id,
        atividadeId: bodyObj?.atividadeId ? Number(bodyObj.atividadeId) : null,
        origem: bodyObj?.origem || "sortear",
        concluidoEm: new Date().toISOString()
      });
      const sinc = sincronizarConquistasLocais(db, usuarioLogado.id);
      salvarBancoLocal(db);
      return {
        registrado: true,
        message: "Atividade concluída e registrada com sucesso!",
        novasConquistas: sinc.novasDesbloqueadas,
        resumoConquistas: {
          desbloqueadasCount: sinc.desbloqueadasCount,
          totalConquistas: sinc.totalConquistas,
          estatisticas: sinc.estatisticas
        }
      };
    }

    if (pathname === "/api/salvos" && method === "GET") {
      const u = exigirAuth();
      const favoritos = db.salvos
        .filter((s) => s.usuarioId === u.id)
        .reverse()
        .map((s) => ({
          salvoId: s.id,
          salvoEm: s.criadoEm,
          atividade: { ...ATIVIDADES_PADRAO.find((a) => a.id === s.atividadeId), salva: true }
        }))
        .filter((item) => item.atividade?.id);

      const rotinas = db.rotinas
        .filter((r) => r.usuarioId === u.id)
        .reverse()
        .map((r) => ({
          id: r.id,
          nome: r.nome,
          descricao: r.descricao,
          criadoEm: r.criadoEm,
          atividades: r.atividadeIds
            .map((id) => ATIVIDADES_PADRAO.find((a) => a.id === id))
            .filter(Boolean)
        }));

      return { favoritos, rotinas };
    }

    if (pathname === "/api/salvos" && method === "POST") {
      const u = exigirAuth();
      const atividadeId = Number(bodyObj?.atividadeId);
      if (!ATIVIDADES_PADRAO.some((a) => a.id === atividadeId)) throw erroHttp("Atividade não encontrada.");
      const ja = db.salvos.find((s) => s.usuarioId === u.id && s.atividadeId === atividadeId);
      if (!ja) {
        db.salvos.push({
          id: db.salvos.length + 1,
          usuarioId: u.id,
          atividadeId,
          criadoEm: new Date().toISOString()
        });
        salvarBancoLocal(db);
      }
      return { message: "Atividade adicionada aos salvos!", jaExistia: Boolean(ja) };
    }

    if (pathname.startsWith("/api/salvos/") && method === "DELETE") {
      const u = exigirAuth();
      const atividadeId = Number(pathname.split("/").pop());
      db.salvos = db.salvos.filter((s) => !(s.usuarioId === u.id && s.atividadeId === atividadeId));
      salvarBancoLocal(db);
      return { message: "Atividade removida dos salvos." };
    }

    if (pathname === "/api/rotinas" && method === "POST") {
      const u = exigirAuth();
      const nome = String(bodyObj?.nome || "").trim();
      const descricao = String(bodyObj?.descricao || "").trim();
      const ids = Array.isArray(bodyObj?.atividadeIds) ? bodyObj.atividadeIds.map(Number).filter(Boolean) : [];
      if (nome.length < 2) throw erroHttp("Informe um nome para a rotina (mínimo 2 caracteres).");
      if (ids.length === 0) throw erroHttp("Selecione pelo menos uma atividade para compor a rotina.");
      const nova = {
        id: db.seqRotina++,
        usuarioId: u.id,
        nome,
        descricao,
        atividadeIds: ids,
        criadoEm: new Date().toISOString()
      };
      db.rotinas.push(nova);
      salvarBancoLocal(db);
      return { message: "Rotina criada com sucesso!", rotina: nova };
    }

    if (pathname.startsWith("/api/rotinas/") && method === "DELETE") {
      const u = exigirAuth();
      const id = Number(pathname.split("/").pop());
      db.rotinas = db.rotinas.filter((r) => !(r.usuarioId === u.id && r.id === id));
      salvarBancoLocal(db);
      return { message: "Rotina excluída com sucesso." };
    }

    if (pathname === "/api/conquistas" && method === "GET") {
      if (!usuarioLogado) {
        return {
          autenticado: false,
          desbloqueadasCount: 0,
          totalConquistas: CATALOGO_CONQUISTAS_LOCAL.length,
          estatisticas: { totalPausas: 0, diasDistintos: 0, exerciciosMovimentoDistintos: 0, atividadesDistintas: 0 },
          conquistas: CATALOGO_CONQUISTAS_LOCAL.map((c) => ({
            id: null,
            codigo: c.codigo,
            icone: c.icone,
            titulo: c.titulo,
            descricao: c.descricao,
            requisitoTexto: c.requisitoTexto,
            atual: 0,
            meta: c.meta,
            percentual: 0,
            desbloqueada: false,
            dataConquista: null
          })),
          historicoRecente: []
        };
      }
      const sinc = sincronizarConquistasLocais(db, usuarioLogado.id);
      salvarBancoLocal(db);
      const historicoRecente = db.historico
        .filter((h) => h.usuarioId === usuarioLogado.id)
        .slice(-10)
        .reverse()
        .map((h) => {
          const ativ = ATIVIDADES_PADRAO.find((a) => a.id === h.atividadeId);
          return {
            id: h.id,
            origem: h.origem,
            concluido_em: h.concluidoEm,
            atividade_nome: ativ ? ativ.nome : "Ciclo Pomodoro concluído"
          };
        });
      return { autenticado: true, ...sinc, historicoRecente };
    }

    throw erroHttp("Recurso indisponível no modo offline.", 404);
  }

  // ==========================================================================
  // Cliente HTTP com detecção automática de servidor (Express :3000 / Local)
  // ==========================================================================
  async function tentarRequisicaoHttp(fullUrl, method, headers, serializedBody, crossOrigin = false) {
    const response = await fetch(fullUrl, {
      method,
      headers,
      body: serializedBody,
      credentials: crossOrigin ? "include" : "same-origin"
    });
    const contentType = response.headers.get("content-type") || "";
    const isJson = contentType.includes("application/json");

    // Se o servidor estático (ex.: Live Server ou instância antiga do Express) não possui a rota JSON
    if (!isJson && !response.ok) {
      const indisponivel = new Error("API_JSON_INDISPONIVEL");
      indisponivel.apiIndisponivel = true;
      throw indisponivel;
    }

    let data = {};
    try {
      data = await response.json();
    } catch (_) {
      if (!response.ok) {
        const indisponivel = new Error("API_JSON_INDISPONIVEL");
        indisponivel.apiIndisponivel = true;
        throw indisponivel;
      }
    }

    if (!response.ok) {
      const err = new Error(data.error || "Não foi possível concluir a solicitação.");
      err.status = response.status;
      err.data = data;
      throw err;
    }

    return data;
  }

  async function apiFetch(url, options = {}) {
    const method = (options.method || "GET").toUpperCase();
    const headers = { ...(options.headers || {}) };
    const token = obterToken();
    if (token && !headers.Authorization && !token.startsWith("local_")) {
      headers.Authorization = `Bearer ${token}`;
    }

    const rawBody = options.body;
    let bodyObj = null;
    let serializedBody = undefined;

    if (rawBody !== undefined && rawBody !== null) {
      if (typeof rawBody === "object" && !(rawBody instanceof FormData)) {
        bodyObj = rawBody;
        headers["Content-Type"] = "application/json";
        serializedBody = JSON.stringify(rawBody);
      } else {
        serializedBody = rawBody;
        if (typeof rawBody === "string") {
          try { bodyObj = JSON.parse(rawBody); } catch (_) {}
        }
      }
    }

    // 1. Se aberto via http/https, tenta na própria origem primeiro
    if (window.location.protocol === "http:" || window.location.protocol === "https:") {
      try {
        return await tentarRequisicaoHttp(url, method, headers, serializedBody, false);
      } catch (err) {
        if (!err.apiIndisponivel && !(err instanceof TypeError)) {
          throw err; // Erro real retornado pelo backend (ex.: e-mail já cadastrado, senha inválida)
        }
      }

      // 2. Se aberto em outra porta (ex.: Live Server :5500), tenta o backend Node em localhost:3000
      if (window.location.port !== "3000" && url.startsWith("/")) {
        try {
          return await tentarRequisicaoHttp(`http://localhost:3000${url}`, method, headers, serializedBody, true);
        } catch (err) {
          if (!err.apiIndisponivel && !(err instanceof TypeError)) {
            throw err;
          }
        }
      }
    }

    // 3. Fallback local transparente (funciona em file://, Live Server sem Node ou servidor antigo)
    return executarApiLocal(url, method, bodyObj);
  }

  function tocarSinalSonoro() {
    const prefs = obterPreferenciasLocais();
    if (!prefs.somAtivo) return;
    try {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return;
      const ctx = new AudioCtx();
      const notas = [523.25, 659.25];
      notas.forEach((freq, idx) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = "sine";
        osc.frequency.value = freq;
        const start = ctx.currentTime + idx * 0.18;
        gain.gain.setValueAtTime(0.001, start);
        gain.gain.exponentialRampToValueAtTime(0.14, start + 0.04);
        gain.gain.exponentialRampToValueAtTime(0.0001, start + 0.55);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(start);
        osc.stop(start + 0.6);
      });
    } catch (_) {}
  }

  function mostrarToast(mensagem, tipo = "sucesso") {
    let container = document.getElementById("rbToastContainer");
    if (!container) {
      container = document.createElement("div");
      container.id = "rbToastContainer";
      container.className = "rb-toast-container";
      container.setAttribute("aria-live", "polite");
      document.body.appendChild(container);
    }
    const toast = document.createElement("div");
    toast.className = `rb-toast rb-toast-${tipo}`;
    toast.textContent = mensagem;
    container.appendChild(toast);

    setTimeout(() => {
      toast.classList.add("rb-toast-saindo");
      setTimeout(() => toast.remove(), 300);
    }, 3800);
  }

  async function carregarSessao() {
    try {
      const data = await apiFetch("/api/auth/me");
      if (!data.autenticado) {
        salvarToken("");
      } else if (data.usuario?.preferencias) {
        salvarPreferenciasLocais(data.usuario.preferencias);
      }
      atualizarNavegacaoUsuario(data.autenticado ? data.usuario : null);
      return data.autenticado ? data.usuario : null;
    } catch (_) {
      atualizarNavegacaoUsuario(null);
      return null;
    }
  }

  function atualizarNavegacaoUsuario(usuario) {
    const navDireita = document.querySelector("nav .nav-direita");
    if (!navDireita) return;

    const linkConta = navDireita.querySelector('a[href="conta.html"]');
    const imgAvatar = navDireita.querySelector(".conta img");

    if (usuario) {
      if (imgAvatar && usuario.fotoPerfil) {
        imgAvatar.src = resolverMidia(usuario.fotoPerfil);
        imgAvatar.alt = `Foto de ${usuario.nome}`;
      }
      if (linkConta) {
        linkConta.title = `Minha conta (${usuario.nome})`;
      }
      const btnEntrar = navDireita.querySelector(".rb-nav-login");
      if (btnEntrar) btnEntrar.remove();
    } else {
      if (linkConta) {
        linkConta.title = "Entrar ou criar conta";
      }
      if (!navDireita.querySelector(".rb-nav-login") && !location.pathname.endsWith("login.html")) {
        const a = document.createElement("a");
        a.href = "login.html";
        a.className = "rb-nav-login";
        a.textContent = "Entrar";
        navDireita.insertBefore(a, linkConta || null);
      }
    }
  }

  function rotuloTipo(tipo) {
    if (tipo === "tempo") return "Alongamento guiado";
    if (tipo === "repeticao") return "Pausa ativa · Repetições";
    return "Hidratação";
  }

  function garantirModalAtividade() {
    let modal = document.getElementById("rbAtividadeModal");
    if (modal) return modal;

    modal = document.createElement("dialog");
    modal.id = "rbAtividadeModal";
    modal.className = "rb-atividade-modal";
    modal.innerHTML = `
      <div class="rb-ativ-header">
        <span class="rb-ativ-badge" id="rbAtivBadge">Alongamento</span>
        <button type="button" class="rb-ativ-close" id="rbAtivClose" aria-label="Fechar">&times;</button>
      </div>
      <div class="rb-ativ-body">
        <div class="rb-ativ-img-wrap">
          <img id="rbAtivImg" src="" alt="" />
        </div>
        <h3 id="rbAtivNome"></h3>
        <p class="rb-ativ-desc" id="rbAtivDesc"></p>
        <div class="rb-ativ-interacao" id="rbAtivInteracao"></div>
      </div>
      <div class="rb-ativ-actions">
        <button type="button" class="rb-btn-secundario" id="rbAtivFavoritar">☆ Salvar</button>
        <button type="button" class="rb-btn-secundario" id="rbAtivOutra">🎲 Sortear outra</button>
        <button type="button" class="rb-btn-primario" id="rbAtivConcluir">✓ Concluir pausa</button>
      </div>
    `;
    document.body.appendChild(modal);
    return modal;
  }

  let execInterval = null;
  function limparExecInterval() {
    if (execInterval !== null) {
      clearInterval(execInterval);
      execInterval = null;
    }
  }

  function abrirModalExecucaoAtividade(atividadeInicial, opcoes = {}) {
    const modal = garantirModalAtividade();
    let atividade = { ...atividadeInicial };
    const origem = opcoes.origem || "sortear";
    const permitirSortearOutra = opcoes.permitirSortearOutra !== false;

    const badge = modal.querySelector("#rbAtivBadge");
    const img = modal.querySelector("#rbAtivImg");
    const nome = modal.querySelector("#rbAtivNome");
    const desc = modal.querySelector("#rbAtivDesc");
    const interacao = modal.querySelector("#rbAtivInteracao");
    const btnFav = modal.querySelector("#rbAtivFavoritar");
    const btnOutra = modal.querySelector("#rbAtivOutra");
    const btnConcluir = modal.querySelector("#rbAtivConcluir");
    const btnClose = modal.querySelector("#rbAtivClose");

    function renderizarConteudo() {
      limparExecInterval();
      badge.textContent = rotuloTipo(atividade.tipo);
      img.src = resolverMidia(atividade.imagem || atividade.foto || "/assets/running.svg");
      img.alt = atividade.nome;
      nome.textContent = atividade.nome;
      desc.textContent = atividade.descricao;

      btnFav.textContent = atividade.salva ? "★ Salva nos favoritos" : "☆ Salvar nos favoritos";
      btnFav.classList.toggle("ativo", Boolean(atividade.salva));
      btnOutra.style.display = permitirSortearOutra ? "" : "none";

      interacao.innerHTML = "";
      if (atividade.tipo === "tempo") {
        let restante = Number(atividade.duracao) || 30;
        let rodando = false;
        interacao.innerHTML = `
          <div class="rb-exec-box">
            <span class="rb-exec-contador" id="rbExecClock">00:${String(restante).padStart(2, "0")}</span>
            <button type="button" class="rb-btn-mini" id="rbExecStart">Iniciar ${restante}s</button>
          </div>
        `;
        const clockEl = interacao.querySelector("#rbExecClock");
        const startEl = interacao.querySelector("#rbExecStart");
        startEl.addEventListener("click", () => {
          if (rodando) {
            limparExecInterval();
            rodando = false;
            startEl.textContent = "Continuar";
            return;
          }
          if (restante <= 0) restante = Number(atividade.duracao) || 30;
          rodando = true;
          startEl.textContent = "Pausar";
          execInterval = setInterval(() => {
            restante = Math.max(0, restante - 1);
            const m = String(Math.floor(restante / 60)).padStart(2, "0");
            const s = String(restante % 60).padStart(2, "0");
            clockEl.textContent = `${m}:${s}`;
            if (restante <= 0) {
              limparExecInterval();
              rodando = false;
              startEl.textContent = "Repetir tempo";
              tocarSinalSonoro();
            }
          }, 1000);
        });
      } else if (atividade.tipo === "repeticao") {
        const meta = Number(atividade.repeticoes) || 10;
        let feitas = 0;
        interacao.innerHTML = `
          <div class="rb-exec-box">
            <span class="rb-exec-contador" id="rbExecReps">0 / ${meta} repetições</span>
            <button type="button" class="rb-btn-mini" id="rbExecAddRep">+1 repetição</button>
          </div>
        `;
        const repsEl = interacao.querySelector("#rbExecReps");
        const addEl = interacao.querySelector("#rbExecAddRep");
        addEl.addEventListener("click", () => {
          feitas = Math.min(meta, feitas + 1);
          repsEl.textContent = `${feitas} / ${meta} repetições`;
          if (feitas === meta) {
            addEl.textContent = "Série completa!";
            addEl.disabled = true;
            tocarSinalSonoro();
          }
        });
      } else {
        interacao.innerHTML = `
          <div class="rb-exec-box rb-exec-agua">
            <span>💧 Beba água com calma e respire fundo antes de voltar.</span>
          </div>
        `;
      }
    }

    btnClose.onclick = () => {
      limparExecInterval();
      modal.close();
    };

    modal.onclose = () => limparExecInterval();

    btnFav.onclick = async () => {
      try {
        if (atividade.salva) {
          await apiFetch(`/api/salvos/${atividade.id}`, { method: "DELETE" });
          atividade.salva = false;
          mostrarToast("Removida dos seus favoritos.");
        } else {
          await apiFetch("/api/salvos", {
            method: "POST",
            body: { atividadeId: atividade.id }
          });
          atividade.salva = true;
          mostrarToast("Atividade guardada em Salvos!");
        }
        btnFav.textContent = atividade.salva ? "★ Salva nos favoritos" : "☆ Salvar nos favoritos";
        btnFav.classList.toggle("ativo", Boolean(atividade.salva));
        if (typeof opcoes.aoAlterarFavorito === "function") {
          opcoes.aoAlterarFavorito(atividade);
        }
      } catch (err) {
        if (err.status === 401) {
          mostrarToast("Faça login para guardar suas atividades favoritas.", "aviso");
          setTimeout(() => { window.location.href = "login.html"; }, 1100);
        } else {
          mostrarToast(err.message, "erro");
        }
      }
    };

    btnOutra.onclick = async () => {
      if (typeof opcoes.aoSortearOutra === "function") {
        const nova = await opcoes.aoSortearOutra(atividade.id);
        if (nova) {
          atividade = { ...nova };
          renderizarConteudo();
        }
        return;
      }
      try {
        const prefs = obterPreferenciasLocais();
        const params = new URLSearchParams({
          tipos: prefs.tipos.join(","),
          excluirId: String(atividade.id)
        });
        const res = await apiFetch(`/api/atividades/sortear?${params.toString()}`);
        atividade = res.atividade;
        renderizarConteudo();
      } catch (err) {
        mostrarToast(err.message, "erro");
      }
    };

    btnConcluir.onclick = async () => {
      limparExecInterval();
      try {
        const res = await apiFetch("/api/atividades/concluir", {
          method: "POST",
          body: { atividadeId: atividade.id, origem }
        });
        modal.close();
        if (res.novasConquistas?.length) {
          for (const c of res.novasConquistas) {
            mostrarToast(`Nova conquista desbloqueada: ${c.icone} ${c.titulo}!`);
          }
        } else {
          mostrarToast(res.message || "Pausa concluída!");
        }
        if (typeof opcoes.aoConcluir === "function") {
          opcoes.aoConcluir(atividade, res);
        }
      } catch (err) {
        mostrarToast(err.message, "erro");
      }
    };

    renderizarConteudo();
    if (!modal.open) {
      modal.showModal();
    }
  }

  window.ResetBody = {
    resolverMidia,
    obterToken,
    salvarToken,
    obterPreferenciasLocais,
    salvarPreferenciasLocais,
    apiFetch,
    tocarSinalSonoro,
    mostrarToast,
    carregarSessao,
    rotuloTipo,
    abrirModalExecucaoAtividade
  };
})();
