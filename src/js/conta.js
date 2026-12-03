(() => {
  const titleEl = document.getElementById("account-title");
  const emailEl = document.getElementById("accountEmail");
  const avatarImg = document.getElementById("accountAvatarImg");
  const loggedActions = document.getElementById("loggedActions");
  const guestActions = document.getElementById("guestActions");
  const accountNote = document.getElementById("accountNote");

  const openEditarBtn = document.getElementById("openEditarContaBtn");
  const logoutBtn = document.getElementById("logoutBtn");
  const editarModal = document.getElementById("editarContaModal");
  const closeEditarBtn = document.getElementById("closeEditarContaBtn");
  const cancelarEditarBtn = document.getElementById("cancelarEditarContaBtn");
  const editarForm = document.getElementById("editarContaForm");
  const contaFeedback = document.getElementById("contaFeedback");

  const editNome = document.getElementById("editNome");
  const editEmail = document.getElementById("editEmail");
  const editSenhaAtual = document.getElementById("editSenhaAtual");
  const editNovaSenha = document.getElementById("editNovaSenha");
  const uploadAvatarInput = document.getElementById("uploadAvatarInput");
  const avatarPresetBtns = [...document.querySelectorAll(".avatar-option")];

  let usuarioAtual = null;
  let fotoSelecionada = "/assets/foto_perfil.png";

  function renderPerfil(usuario) {
    usuarioAtual = usuario;
    if (!usuario) {
      titleEl.textContent = "Visitante";
      emailEl.textContent = "Entre na sua conta para sincronizar favoritos, preferências e conquistas.";
      avatarImg.src = window.ResetBody.resolverMidia("/assets/foto_perfil.png");
      loggedActions.hidden = true;
      guestActions.hidden = false;
      accountNote.textContent = "Sua conta é gratuita e leva menos de um minuto para criar.";
      return;
    }

    titleEl.textContent = usuario.nome;
    emailEl.textContent = usuario.email;
    avatarImg.src = window.ResetBody.resolverMidia(usuario.fotoPerfil || "/assets/foto_perfil.png");
    fotoSelecionada = usuario.fotoPerfil || "/assets/foto_perfil.png";
    loggedActions.hidden = false;
    guestActions.hidden = true;
    accountNote.textContent = "Mantenha seus dados sempre atualizados.";
  }

  function atualizarSelecaoPresets() {
    avatarPresetBtns.forEach((btn) => {
      btn.classList.toggle("selecionado", btn.dataset.avatar === fotoSelecionada);
    });
  }

  avatarPresetBtns.forEach((btn) => {
    btn.addEventListener("click", () => {
      fotoSelecionada = btn.dataset.avatar;
      uploadAvatarInput.value = "";
      atualizarSelecaoPresets();
    });
  });

  uploadAvatarInput.addEventListener("change", () => {
    const file = uploadAvatarInput.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const canvas = document.createElement("canvas");
        const size = 180;
        canvas.width = size;
        canvas.height = size;
        const ctx = canvas.getContext("2d");
        const minSide = Math.min(img.width, img.height);
        const sx = (img.width - minSide) / 2;
        const sy = (img.height - minSide) / 2;
        ctx.drawImage(img, sx, sy, minSide, minSide, 0, 0, size, size);
        fotoSelecionada = canvas.toDataURL("image/jpeg", 0.82);
        atualizarSelecaoPresets();
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  });

  openEditarBtn.addEventListener("click", () => {
    if (!usuarioAtual) return;
    contaFeedback.hidden = true;
    editNome.value = usuarioAtual.nome;
    editEmail.value = usuarioAtual.email;
    editSenhaAtual.value = "";
    editNovaSenha.value = "";
    fotoSelecionada = usuarioAtual.fotoPerfil || "/assets/foto_perfil.png";
    uploadAvatarInput.value = "";
    atualizarSelecaoPresets();
    editarModal.showModal();
  });

  closeEditarBtn.addEventListener("click", () => editarModal.close());
  cancelarEditarBtn.addEventListener("click", () => editarModal.close());

  editarForm.addEventListener("submit", async (e) => {
    e.preventDefault();
    contaFeedback.hidden = true;

    const payload = {
      nome: editNome.value.trim(),
      email: editEmail.value.trim(),
      fotoPerfil: fotoSelecionada
    };

    if (editNovaSenha.value) {
      payload.senhaAtual = editSenhaAtual.value;
      payload.novaSenha = editNovaSenha.value;
    }

    try {
      const res = await window.ResetBody.apiFetch("/api/conta", {
        method: "PUT",
        body: payload
      });
      renderPerfil(res.usuario);
      editarModal.close();
      window.ResetBody.mostrarToast("Dados da conta atualizados com sucesso!");
    } catch (err) {
      contaFeedback.textContent = err.message || "Não foi possível salvar as alterações.";
      contaFeedback.hidden = false;
    }
  });

  logoutBtn.addEventListener("click", async () => {
    try {
      await window.ResetBody.apiFetch("/api/auth/logout", { method: "POST" });
    } catch (_) {}
    window.ResetBody.salvarToken("");
    renderPerfil(null);
    window.ResetBody.mostrarToast("Você saiu da sua conta.");
  });

  (async function init() {
    const usuario = await window.ResetBody.carregarSessao();
    renderPerfil(usuario);
  })();
})();
