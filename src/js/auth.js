(() => {
  const loginForm = document.getElementById("loginForm");
  const registerForm = document.getElementById("registerForm");
  const feedbackEl = document.getElementById("authFeedback");

  function exibirFeedback(el, texto, sucesso = false) {
    if (!el) return;
    el.textContent = texto;
    el.hidden = false;
    el.classList.toggle("sucesso", sucesso);
  }

  function destinoRedirecionamento() {
    const params = new URLSearchParams(window.location.search);
    const redirect = params.get("redirect");
    if (redirect && /^[a-zA-Z0-9_-]+\.html$/.test(redirect)) {
      return redirect;
    }
    return "index.html";
  }

  if (loginForm) {
    loginForm.addEventListener("submit", async (e) => {
      e.preventDefault();
      const email = document.getElementById("email").value.trim();
      const senha = document.getElementById("senha").value;
      const submitBtn = document.getElementById("loginSubmitBtn");

      if (!email || !senha) {
        exibirFeedback(feedbackEl, "Preencha seu e-mail e sua senha.");
        return;
      }

      submitBtn.disabled = true;
      try {
        const res = await window.ResetBody.apiFetch("/api/auth/login", {
          method: "POST",
          body: { email, senha }
        });
        window.ResetBody.salvarToken(res.token);
        exibirFeedback(feedbackEl, "Login efetuado! Redirecionando...", true);
        setTimeout(() => {
          window.location.href = destinoRedirecionamento();
        }, 450);
      } catch (err) {
        exibirFeedback(feedbackEl, err.message || "Falha ao entrar.");
        submitBtn.disabled = false;
      }
    });

    const resetModal = document.getElementById("resetPasswordModal");
    const openResetBtn = document.getElementById("openResetModal");
    const closeResetBtn = document.getElementById("closeResetModal");
    const cancelResetBtn = document.getElementById("cancelResetBtn");
    const resetForm = document.getElementById("resetPasswordForm");
    const resetFeedback = document.getElementById("resetFeedback");

    if (openResetBtn && resetModal) {
      openResetBtn.addEventListener("click", () => {
        resetFeedback.hidden = true;
        const emailAtual = document.getElementById("email").value.trim();
        if (emailAtual) {
          document.getElementById("resetEmail").value = emailAtual;
        }
        resetModal.showModal();
      });
      closeResetBtn.addEventListener("click", () => resetModal.close());
      cancelResetBtn.addEventListener("click", () => resetModal.close());

      resetForm.addEventListener("submit", async (e) => {
        e.preventDefault();
        const email = document.getElementById("resetEmail").value.trim();
        const novaSenha = document.getElementById("resetNovaSenha").value;
        const confirmarSenha = document.getElementById("resetConfirmarSenha").value;

        if (novaSenha !== confirmarSenha) {
          exibirFeedback(resetFeedback, "As senhas informadas não conferem.");
          return;
        }

        try {
          const res = await window.ResetBody.apiFetch("/api/auth/reset-password", {
            method: "POST",
            body: { email, novaSenha, confirmarSenha }
          });
          exibirFeedback(resetFeedback, res.message, true);
          document.getElementById("email").value = email;
          setTimeout(() => {
            resetModal.close();
            exibirFeedback(feedbackEl, "Senha atualizada! Faça login com a nova senha.", true);
          }, 900);
        } catch (err) {
          exibirFeedback(resetFeedback, err.message);
        }
      });
    }
  }

  if (registerForm) {
    registerForm.addEventListener("submit", async (e) => {
      e.preventDefault();
      const nome = document.getElementById("nome").value.trim();
      const email = document.getElementById("email").value.trim();
      const senha = document.getElementById("senha").value;
      const confirmarSenha = document.getElementById("confirmar-senha").value;
      const submitBtn = document.getElementById("registerSubmitBtn");

      if (!nome || !email || !senha || !confirmarSenha) {
        exibirFeedback(feedbackEl, "Preencha todos os campos para criar sua conta.");
        return;
      }
      if (senha !== confirmarSenha) {
        exibirFeedback(feedbackEl, "A confirmação de senha não confere.");
        return;
      }

      submitBtn.disabled = true;
      try {
        const res = await window.ResetBody.apiFetch("/api/auth/register", {
          method: "POST",
          body: { nome, email, senha, confirmarSenha }
        });
        window.ResetBody.salvarToken(res.token);
        exibirFeedback(feedbackEl, "Conta criada com sucesso! Redirecionando...", true);
        setTimeout(() => {
          window.location.href = destinoRedirecionamento();
        }, 500);
      } catch (err) {
        exibirFeedback(feedbackEl, err.message || "Erro ao criar conta.");
        submitBtn.disabled = false;
      }
    });
  }
})();
