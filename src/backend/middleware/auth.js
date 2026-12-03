const crypto = require("crypto");
const Usuario = require("../models/Usuario");

const COOKIE_NAME = "resetbody_session";
const DURACAO_SESSAO_MS = 7 * 24 * 60 * 60 * 1000; // 7 dias

function parseCookies(cookieHeader = "") {
  const result = {};
  if (!cookieHeader) return result;
  for (const part of cookieHeader.split(";")) {
    const idx = part.indexOf("=");
    if (idx === -1) continue;
    const key = part.slice(0, idx).trim();
    const val = part.slice(idx + 1).trim();
    try {
      result[key] = decodeURIComponent(val);
    } catch (_) {
      result[key] = val;
    }
  }
  return result;
}

function extrairToken(req) {
  const authHeader = req.headers.authorization || "";
  if (authHeader.toLowerCase().startsWith("bearer ")) {
    return authHeader.slice(7).trim();
  }
  const cookies = parseCookies(req.headers.cookie);
  return cookies[COOKIE_NAME] || null;
}

function criarSessao(db, res, usuarioId) {
  const token = crypto.randomBytes(32).toString("hex");
  const expiraEm = Date.now() + DURACAO_SESSAO_MS;

  db.prepare("DELETE FROM sessoes WHERE expira_em <= ?").run(Date.now());
  db.prepare(`
    INSERT INTO sessoes (token, usuario_id, expira_em)
    VALUES (?, ?, ?)
  `).run(token, Number(usuarioId), expiraEm);

  res.setHeader(
    "Set-Cookie",
    `${COOKIE_NAME}=${encodeURIComponent(token)}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${Math.floor(DURACAO_SESSAO_MS / 1000)}`
  );
  return token;
}

function encerrarSessao(db, req, res) {
  const token = extrairToken(req);
  if (token) {
    db.prepare("DELETE FROM sessoes WHERE token = ?").run(token);
  }
  res.setHeader(
    "Set-Cookie",
    `${COOKIE_NAME}=; Path=/; HttpOnly; SameSite=Lax; Max-Age=0`
  );
}

function autenticarOpcional(db) {
  return (req, _res, next) => {
    req.usuario = null;
    const token = extrairToken(req);
    if (!token) return next();

    const sessao = db.prepare("SELECT * FROM sessoes WHERE token = ?").get(token);
    if (!sessao || sessao.expira_em <= Date.now()) {
      if (sessao) {
        db.prepare("DELETE FROM sessoes WHERE token = ?").run(token);
      }
      return next();
    }

    const usuario = Usuario.buscarPorId(db, sessao.usuario_id);
    if (usuario) {
      req.usuario = usuario;
    }
    next();
  };
}

function exigirAutenticacao(db) {
  const opcional = autenticarOpcional(db);
  return (req, res, next) => {
    opcional(req, res, () => {
      if (!req.usuario) {
        return res.status(401).json({
          error: "Autenticação necessária. Faça login para acessar este recurso."
        });
      }
      next();
    });
  };
}

module.exports = {
  COOKIE_NAME,
  extrairToken,
  criarSessao,
  encerrarSessao,
  autenticarOpcional,
  exigirAutenticacao
};
