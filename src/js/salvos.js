(() => {
  const guestCard = document.getElementById("salvosGuestCard");
  const authArea = document.getElementById("salvosAuthenticatedArea");
  const topActions = document.getElementById("salvosTopActions");

  const countFavoritos = document.getElementById("countFavoritos");
  const countRotinas = document.getElementById("countRotinas");
  const listaFavoritos = document.getElementById("listaFavoritos");
  const listaRotinas = document.getElementById("listaRotinas");
  const tabBtns = [...document.querySelectorAll(".salvos-tab")];
  const panelFavoritos = document.getElementById("tabPanelFavoritos");
  const panelRotinas = document.getElementById("tabPanelRotinas");

  const novaRotinaModal = document.getElementById("novaRotinaModal");
  const openNovaRotinaBtn = document.getElementById("openNovaRotinaBtn");
  const closeNovaRotinaBtn = document.getElementById("closeNovaRotinaBtn");
  const cancelarRotinaBtn = document.getElementById("cancelarRotinaBtn");
  const novaRotinaForm = document.getElementById("novaRotinaForm");
  const rotinaCheckboxes = document.getElementById("rotinaAtividadesCheckboxes");

  const catalogoModal = document.getElementById("catalogoModal");
  const openCatalogoBtn = document.getElementById("openCatalogoBtn");
  const closeCatalogoBtn = document.getElementById("closeCatalogoBtn");
  const catalogoLista = document.getElementById("catalogoLista");

  let favoritos = [];
  let rotinas = [];
  let catalogo = [];

  function alternarAba(aba) {
    tabBtns.forEach((btn) => {
      const ativa = btn.dataset.tab === aba;
      btn.classList.toggle("ativa", ativa);
      btn.setAttribute("aria-selected", String(ativa));
    });
    panelFavoritos.hidden = aba !== "favoritos";
    panelRotinas.hidden = aba !== "rotinas";
  }

  tabBtns.forEach((btn) => {
    btn.addEventListener("click", () => alternarAba(btn.dataset.tab));
  });

  function renderFavoritos() {
    countFavoritos.textContent = String(favoritos.length);
    listaFavoritos.innerHTML = "";

    if (favoritos.length === 0) {
      listaFavoritos.innerHTML = `
        <div class="salvos-empty-card full-span">
          <h3>Você ainda não salvou atividades</h3>
          <p>Sorteie uma prática na página inicial ou clique em "+ adicionar favorito" para escolher no catálogo.</p>
        </div>
      `;
      return;
    }

    favoritos.forEach(({ atividade }) => {
      const card = document.createElement("article");
      card.className = "salvo-card";
      card.innerHTML = `
        <img src="${window.ResetBody.resolverMidia(atividade.imagem)}" alt="${atividade.nome}" class="salvo-img" />
        <div class="salvo-info">
          <span class="salvo-tag">${window.ResetBody.rotuloTipo(atividade.tipo)}</span>
          <h3>${atividade.nome}</h3>
          <p>${atividade.descricao}</p>
          <div class="salvo-card-actions">
            <button type="button" class="rb-btn-primario btn-praticar">▶ Praticar</button>
            <button type="button" class="rb-btn-secundario btn-remover">Remover</button>
          </div>
        </div>
      `;

      card.querySelector(".btn-praticar").addEventListener("click", () => {
        window.ResetBody.abrirModalExecucaoAtividade(
          { ...atividade, salva: true },
          {
            origem: "salvos",
            permitirSortearOutra: false,
            aoAlterarFavorito: () => recarregarDados()
          }
        );
      });

      card.querySelector(".btn-remover").addEventListener("click", async () => {
        try {
          await window.ResetBody.apiFetch(`/api/salvos/${atividade.id}`, { method: "DELETE" });
          window.ResetBody.mostrarToast("Atividade removida dos favoritos.");
          await recarregarDados();
        } catch (err) {
          window.ResetBody.mostrarToast(err.message, "erro");
        }
      });

      listaFavoritos.appendChild(card);
    });
  }

  function iniciarSequenciaRotina(rotina) {
    if (!rotina.atividades?.length) return;
    let indice = 0;

    function abrirAtual() {
      const atual = rotina.atividades[indice];
      window.ResetBody.abrirModalExecucaoAtividade(atual, {
        origem: "rotina",
        permitirSortearOutra: false,
        aoConcluir: () => {
          indice += 1;
          if (indice < rotina.atividades.length) {
            setTimeout(abrirAtual, 300);
          } else {
            window.ResetBody.mostrarToast(`Rotina "${rotina.nome}" finalizada! Parabéns!`);
          }
        }
      });
    }

    abrirAtual();
  }

  function renderRotinas() {
    countRotinas.textContent = String(rotinas.length);
    listaRotinas.innerHTML = "";

    if (rotinas.length === 0) {
      listaRotinas.innerHTML = `
        <div class="salvos-empty-card full-span">
          <h3>Nenhuma rotina criada ainda</h3>
          <p>Clique em "+ nova rotina" no topo para combinar alongamentos, pausas ativas e hidratação em sequência.</p>
        </div>
      `;
      return;
    }

    rotinas.forEach((rotina) => {
      const card = document.createElement("article");
      card.className = "rotina-card";
      const chips = rotina.atividades
        .map((a, idx) => `<li class="rotina-step"><span>${idx + 1}.</span> ${a.nome}</li>`)
        .join("");

      card.innerHTML = `
        <div class="rotina-card-top">
          <div>
            <h3>${rotina.nome}</h3>
            ${rotina.descricao ? `<p class="rotina-desc">${rotina.descricao}</p>` : ""}
          </div>
          <span class="salvo-tag">${rotina.atividades.length} etapas</span>
        </div>
        <ul class="rotina-steps">${chips}</ul>
        <div class="salvo-card-actions">
          <button type="button" class="rb-btn-primario btn-iniciar-rotina">▶ Iniciar rotina</button>
          <button type="button" class="rb-btn-secundario btn-excluir-rotina">Excluir</button>
        </div>
      `;

      card.querySelector(".btn-iniciar-rotina").addEventListener("click", () => {
        iniciarSequenciaRotina(rotina);
      });

      card.querySelector(".btn-excluir-rotina").addEventListener("click", async () => {
        try {
          await window.ResetBody.apiFetch(`/api/rotinas/${rotina.id}`, { method: "DELETE" });
          window.ResetBody.mostrarToast("Rotina excluída.");
          await recarregarDados();
        } catch (err) {
          window.ResetBody.mostrarToast(err.message, "erro");
        }
      });

      listaRotinas.appendChild(card);
    });
  }

  async function recarregarDados() {
    const [resSalvos, resCat] = await Promise.all([
      window.ResetBody.apiFetch("/api/salvos"),
      window.ResetBody.apiFetch("/api/atividades")
    ]);
    favoritos = resSalvos.favoritos || [];
    rotinas = resSalvos.rotinas || [];
    catalogo = resCat.atividades || [];
    renderFavoritos();
    renderRotinas();
  }

  openNovaRotinaBtn.addEventListener("click", () => {
    document.getElementById("rotinaNome").value = "";
    document.getElementById("rotinaDescricao").value = "";
    rotinaCheckboxes.innerHTML = catalogo.map((ativ) => `
      <label class="rotina-check-item">
        <input type="checkbox" value="${ativ.id}" />
        <div>
          <strong>${ativ.nome}</strong>
          <small>${window.ResetBody.rotuloTipo(ativ.tipo)}</small>
        </div>
      </label>
    `).join("");
    novaRotinaModal.showModal();
  });

  closeNovaRotinaBtn.addEventListener("click", () => novaRotinaModal.close());
  cancelarRotinaBtn.addEventListener("click", () => novaRotinaModal.close());

  novaRotinaForm.addEventListener("submit", async (e) => {
    e.preventDefault();
    const nome = document.getElementById("rotinaNome").value.trim();
    const descricao = document.getElementById("rotinaDescricao").value.trim();
    const atividadeIds = [...rotinaCheckboxes.querySelectorAll("input:checked")].map((i) => Number(i.value));

    try {
      await window.ResetBody.apiFetch("/api/rotinas", {
        method: "POST",
        body: { nome, descricao, atividadeIds }
      });
      novaRotinaModal.close();
      window.ResetBody.mostrarToast("Nova rotina criada!");
      await recarregarDados();
      alternarAba("rotinas");
    } catch (err) {
      window.ResetBody.mostrarToast(err.message, "erro");
    }
  });

  openCatalogoBtn.addEventListener("click", () => {
    catalogoLista.innerHTML = "";
    catalogo.forEach((ativ) => {
      const row = document.createElement("div");
      row.className = "rotina-check-item catalogo-row";
      row.innerHTML = `
        <div>
          <strong>${ativ.nome}</strong>
          <small>${ativ.descricao}</small>
        </div>
        <button type="button" class="rb-btn-mini ${ativ.salva ? "ativo" : ""}">
          ${ativ.salva ? "★ Salva" : "+ Favoritar"}
        </button>
      `;
      const btn = row.querySelector("button");
      btn.addEventListener("click", async () => {
        try {
          if (ativ.salva) {
            await window.ResetBody.apiFetch(`/api/salvos/${ativ.id}`, { method: "DELETE" });
            ativ.salva = false;
          } else {
            await window.ResetBody.apiFetch("/api/salvos", {
              method: "POST",
              body: { atividadeId: ativ.id }
            });
            ativ.salva = true;
          }
          btn.textContent = ativ.salva ? "★ Salva" : "+ Favoritar";
          btn.classList.toggle("ativo", ativ.salva);
          await recarregarDados();
        } catch (err) {
          window.ResetBody.mostrarToast(err.message, "erro");
        }
      });
      catalogoLista.appendChild(row);
    });
    catalogoModal.showModal();
  });

  closeCatalogoBtn.addEventListener("click", () => catalogoModal.close());

  (async function init() {
    const usuario = await window.ResetBody.carregarSessao();
    if (!usuario) {
      guestCard.hidden = false;
      authArea.hidden = true;
      topActions.hidden = true;
      return;
    }
    guestCard.hidden = true;
    authArea.hidden = false;
    topActions.hidden = false;
    await recarregarDados();
  })();
})();
