const express = require("express");
const Usuario = require("../models/Usuario");
const {
  criarSessao,
  encerrarSessao,
  autenticarOpcional,
  exigirAutenticacao
} = require("../middleware/auth");

function createAuthRoutes(db) {
  const router = express.Router();

  router.get("/auth/me", autenticarOpcional(db), (req, res) => {
    if (!req.usuario) {
      return res.json({ autenticado: false, usuario: null });
    }
    res.json({ autenticado: true, usuario: req.usuario.toJSON() });
  });

  router.post("/auth/register", (req, res) => {
    try {
      const { nome, email, senha, confirmarSenha } = req.body || {};
      if (confirmarSenha !== undefined && senha !== confirmarSenha) {
        return res.status(400).json({ error: "As senhas informadas não coincidem." });
      }

      const usuario = new Usuario({ nome, email });
      usuario.cadastrar(db, senha);

      const token = criarSessao(db, res, usuario.id);
      res.status(201).json({
        message: "Conta criada com sucesso!",
        token,
        usuario: usuario.toJSON()
      });
    } catch (error) {
      res.status(400).json({ error: error.message || "Não foi possível criar a conta." });
    }
  });

  router.post("/auth/login", (req, res) => {
    const { email, senha } = req.body || {};
    if (!email || !senha) {
      return res.status(400).json({ error: "Informe seu e-mail e sua senha." });
    }

    const usuario = Usuario.autenticar(db, email, senha);
    if (!usuario) {
      return res.status(401).json({ error: "E-mail ou senha incorretos." });
    }

    const token = criarSessao(db, res, usuario.id);
    res.json({
      message: "Login realizado com sucesso!",
      token,
      usuario: usuario.toJSON()
    });
  });

  router.post("/auth/logout", (req, res) => {
    encerrarSessao(db, req, res);
    res.json({ message: "Sessão encerrada com sucesso." });
  });

  router.post("/auth/reset-password", (req, res) => {
    try {
      const { email, novaSenha, confirmarSenha } = req.body || {};
      if (!email || !novaSenha) {
        return res.status(400).json({ error: "Informe o e-mail cadastrado e a nova senha." });
      }
      if (confirmarSenha !== undefined && novaSenha !== confirmarSenha) {
        return res.status(400).json({ error: "A confirmação da nova senha não confere." });
      }

      const usuario = Usuario.buscarPorEmail(db, email);
      if (!usuario) {
        return res.status(404).json({ error: "Nenhuma conta encontrada com este e-mail." });
      }

      usuario.alterarSenha(db, novaSenha);
      res.json({ message: "Senha redefinida com sucesso! Você já pode entrar." });
    } catch (error) {
      res.status(400).json({ error: error.message || "Erro ao redefinir a senha." });
    }
  });

  router.put("/conta", exigirAutenticacao(db), (req, res) => {
    try {
      const { nome, email, fotoPerfil, senhaAtual, novaSenha } = req.body || {};
      const usuario = req.usuario;

      if (nome !== undefined && nome !== usuario.nome) {
        usuario.alterarNome(db, nome);
      }
      if (email !== undefined && String(email).trim().toLowerCase() !== usuario.email) {
        usuario.alterarEmail(db, email);
      }
      if (fotoPerfil !== undefined && fotoPerfil !== usuario.fotoPerfil) {
        usuario.alterarFoto(db, fotoPerfil);
      }
      if (novaSenha) {
        if (!senhaAtual || !Usuario.verificarSenha(senhaAtual, usuario.senhaHash)) {
          return res.status(400).json({ error: "A senha atual informada está incorreta." });
        }
        usuario.alterarSenha(db, novaSenha);
      }

      res.json({
        message: "Dados da conta atualizados com sucesso!",
        usuario: usuario.toJSON()
      });
    } catch (error) {
      res.status(400).json({ error: error.message || "Não foi possível atualizar a conta." });
    }
  });

  router.put("/conta/preferencias", exigirAutenticacao(db), (req, res) => {
    try {
      const preferencias = req.usuario.alterarPreferencias(db, req.body || {});
      res.json({
        message: "Preferências salvas na sua conta.",
        preferencias
      });
    } catch (error) {
      res.status(400).json({ error: error.message || "Não foi possível salvar preferências." });
    }
  });

  return router;
}

module.exports = createAuthRoutes;
