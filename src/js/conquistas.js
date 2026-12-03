(() => {
  const contadorEl = document.getElementById("contadorConquistas");
  const resumoTexto = document.getElementById("resumoTexto");
  const statsBar = document.getElementById("statsBar");
  const statPausas = document.getElementById("statPausas");
  const statDias = document.getElementById("statDias");
  const statExercicios = document.getElementById("statExercicios");
  const grade = document.getElementById("gradeConquistas");
  const historicoSection = document.getElementById("historicoSection");
  const historicoLista = document.getElementById("historicoLista");
  const observacao = document.getElementById("conquistasObservacao");

  function formatarDataHora(iso) {
    if (!iso) return "";
    const d = new Date(iso.includes("T") ? iso : `${iso.replace(" ", "T")}Z`);
    if (Number.isNaN(d.getTime())) return iso;
    return d.toLocaleDateString("pt-BR", {
      day: "2-digit",
      month: "2-digit",
      year: "numeric"
    });
  }

  function renderConquistas(dados) {
    contadorEl.textContent = `${dados.desbloqueadasCount} de ${dados.totalConquistas}`;

    if (dados.autenticado) {
      statsBar.hidden = false;
      statPausas.textContent = String(dados.estatisticas.totalPausas || 0);
      statDias.textContent = String(dados.estatisticas.diasDistintos || 0);
      statExercicios.textContent = String(dados.estatisticas.exerciciosMovimentoDistintos || 0);
      resumoTexto.textContent = dados.desbloqueadasCount > 0
        ? "Continue realizando pequenas pausas ao longo da semana para conquistar todas as medalhas!"
        : "Conclua uma atividade sorteada ou um ciclo Pomodoro para desbloquear sua primeira conquista.";
      observacao.innerHTML = "";
    } else {
      statsBar.hidden = true;
      resumoTexto.textContent = "Entre na sua conta para registrar suas pausas automaticamente e desbloquear conquistas.";
      observacao.innerHTML = `Você está navegando como visitante. <a href="login.html?redirect=conquistas.html"><strong>Entre na sua conta</strong></a> ou <a href="createAcc.html?redirect=conquistas.html"><strong>cadastre-se</strong></a> para salvar seu progresso.`;
    }

    grade.innerHTML = "";
    (dados.conquistas || []).forEach((item) => {
      const article = document.createElement("article");
      article.className = `conquista ${item.desbloqueada ? "desbloqueada" : ""}`;
      const statusTexto = item.desbloqueada ? "Desbloqueada ✓" : "Bloqueada";
      const rodape = item.desbloqueada && item.dataConquista
        ? `${item.requisitoTexto} · Conquistada em ${formatarDataHora(item.dataConquista)}`
        : `${item.requisitoTexto} (${item.atual}/${item.meta})`;

      article.innerHTML = `
        <div class="icone-conquista">${item.icone}</div>
        <div class="detalhes">
          <div class="titulo-conquista">
            <h2>${item.titulo}</h2>
            <span class="status ${item.desbloqueada ? "status-ativa" : ""}">${statusTexto}</span>
          </div>
          <p>${item.descricao}</p>
          <div class="progresso"><span style="width: ${item.percentual}%"></span></div>
          <small>${rodape}</small>
        </div>
      `;
      grade.appendChild(article);
    });

    if (dados.autenticado && Array.isArray(dados.historicoRecente) && dados.historicoRecente.length > 0) {
      historicoSection.hidden = false;
      historicoLista.innerHTML = dados.historicoRecente.map((h) => {
        const nome = h.atividade_nome || "Ciclo Pomodoro concluído";
        return `<li><strong>${nome}</strong><span>${formatarDataHora(h.concluido_em)}</span></li>`;
      }).join("");
    } else {
      historicoSection.hidden = true;
    }
  }

  (async function init() {
    await window.ResetBody.carregarSessao();
    try {
      const dados = await window.ResetBody.apiFetch("/api/conquistas");
      renderConquistas(dados);
    } catch (err) {
      observacao.textContent = err.message || "Não foi possível carregar as conquistas.";
    }
  })();
})();
