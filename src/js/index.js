// ============================================================================
// Página Sortear: contador de intervalo, preferências e sorteio de atividades
// ============================================================================
const intervaloModal = document.getElementById("intervaloModal");
const openBtnInt = document.getElementById("openIntervaloModal");
const cancelBtnInt = document.getElementById("cancelarIntervalo");
const saveBtnInt = document.getElementById("salvarIntervalo");
const duracaoInput = document.getElementById("duracaoPausa");
const contador = document.getElementById("contador");
const timerStatus = document.getElementById("timerStatus");
const sortearAgoraBtn = document.getElementById("sortearAgoraBtn");
const notificationsButton = document.getElementById("ativarNotificacoesSortear");
const notificationStatus = document.getElementById("notificationStatus");

const preferenciasModal = document.getElementById("preferenciasModal");
const openBtnPref = document.getElementById("openPreferenciasModal");
const closeBtnPref = document.getElementById("closePref");
const cancelarPrefBtn = document.getElementById("cancelarPrefBtn");
const salvarPrefBtn = document.getElementById("salvarPrefBtn");
const prefSomCheckbox = document.getElementById("prefSomAtivo");
const prefResumoAtividades = document.getElementById("prefResumoAtividades");

const SORTEAR_NOTIFICATIONS_KEY = "resetbody_sortear_notifications_enabled_v2";
localStorage.removeItem("resetbody_sortear_notifications_enabled_v1");

let usuarioAtual = null;
let catalogoAtividades = [];
let ultimaAtividadeSorteadaId = null;

const prefsIniciais = window.ResetBody.obterPreferenciasLocais();
let timerInterval = null;
let timerState = {
  durationMinutes: prefsIniciais.intervaloMinutos || 15,
  remainingMs: (prefsIniciais.intervaloMinutos || 15) * 60 * 1000,
  endAt: null,
  status: "idle" // idle, running, paused ou finished
};

function formatarTempo(milliseconds) {
  const totalSeconds = Math.max(0, Math.ceil(milliseconds / 1000));
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  return `${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")}`;
}

function atualizarInterfaceTimer() {
  contador.textContent = formatarTempo(timerState.remainingMs);

  if (timerState.status === "running") {
    timerStatus.textContent = "Contagem em andamento · clique no círculo para pausar.";
    contador.setAttribute("aria-label", "Pausar contador");
    contador.title = "Clique para pausar";
  } else if (timerState.status === "paused") {
    timerStatus.textContent = "Contagem pausada · clique no círculo para continuar.";
    contador.setAttribute("aria-label", "Retomar contador");
    contador.title = "Clique para continuar";
  } else if (timerState.status === "finished") {
    timerStatus.textContent = "Hora da pausa! Veja a atividade sorteada ou clique para reiniciar.";
    contador.setAttribute("aria-label", "Iniciar novo intervalo");
    contador.title = "Clique para reiniciar";
  } else {
    timerStatus.textContent = "Contagem pronta · clique no círculo para começar o lembrete.";
    contador.setAttribute("aria-label", "Iniciar contador");
    contador.title = "Clique para iniciar";
  }
}

function pararAtualizacao() {
  if (timerInterval !== null) {
    clearInterval(timerInterval);
    timerInterval = null;
  }
}

async function notificarFimDoIntervalo(atividade) {
  const ativadoNoResetBody = localStorage.getItem(SORTEAR_NOTIFICATIONS_KEY) === "true";
  if (!ativadoNoResetBody || !("Notification" in window) || Notification.permission !== "granted") return;

  const titulo = atividade ? `Hora da pausa: ${atividade.nome}` : "Intervalo concluído!";
  const corpo = atividade
    ? atividade.descricao
    : "Sua pausa começou! Faça um alongamento rápido.";

  try {
    if ("serviceWorker" in navigator) {
      const registration = await navigator.serviceWorker.ready;
      await registration.showNotification(titulo, {
        body: corpo,
        icon: "/assets/foto_perfil.png",
        badge: "/assets/estrela.svg",
        tag: "resetbody-sortear-intervalo",
        renotify: true,
        data: { url: "/pages/index.html" }
      });
    } else {
      new Notification(titulo, { body: corpo });
    }
  } catch (error) {
    console.warn("Não foi possível exibir a notificação do intervalo.", error);
  }
}

async function buscarAtividadeSorteada(excluirId = ultimaAtividadeSorteadaId) {
  const prefs = window.ResetBody.obterPreferenciasLocais();
  const params = new URLSearchParams();
  if (prefs.tipos?.length) {
    params.set("tipos", prefs.tipos.join(","));
  }
  if (excluirId) {
    params.set("excluirId", String(excluirId));
  }
  const data = await window.ResetBody.apiFetch(`/api/atividades/sortear?${params.toString()}`);
  if (data.atividade) {
    ultimaAtividadeSorteadaId = data.atividade.id;
  }
  return data.atividade;
}

async function realizarSorteioEAbrirModal(origem = "sortear", dispararNotificacao = false) {
  try {
    const atividade = await buscarAtividadeSorteada();
    if (!atividade) {
      window.ResetBody.mostrarToast("Nenhuma atividade encontrada para o sorteio.", "erro");
      return;
    }
    if (dispararNotificacao) {
      notificarFimDoIntervalo(atividade);
    }
    window.ResetBody.abrirModalExecucaoAtividade(atividade, {
      origem,
      aoSortearOutra: (idAtual) => buscarAtividadeSorteada(idAtual)
    });
  } catch (error) {
    window.ResetBody.mostrarToast(error.message || "Erro ao sortear atividade.", "erro");
  }
}

async function finalizarTimer() {
  pararAtualizacao();
  timerState.remainingMs = 0;
  timerState.endAt = null;
  timerState.status = "finished";
  atualizarInterfaceTimer();
  window.ResetBody.tocarSinalSonoro();
  await realizarSorteioEAbrirModal("sortear", true);
}

function atualizarContagem() {
  if (timerState.status !== "running" || !timerState.endAt) return;
  timerState.remainingMs = Math.max(0, timerState.endAt - Date.now());
  if (timerState.remainingMs <= 0) {
    finalizarTimer();
    return;
  }
  atualizarInterfaceTimer();
}

function iniciarTimer() {
  pararAtualizacao();
  if (timerState.remainingMs <= 0) {
    timerState.remainingMs = timerState.durationMinutes * 60 * 1000;
  }
  timerState.status = "running";
  timerState.endAt = Date.now() + timerState.remainingMs;
  atualizarInterfaceTimer();
  timerInterval = setInterval(atualizarContagem, 250);
}

function pausarTimer() {
  if (timerState.status !== "running") return;
  timerState.remainingMs = Math.max(0, timerState.endAt - Date.now());
  timerState.endAt = null;
  timerState.status = "paused";
  pararAtualizacao();
  atualizarInterfaceTimer();
}

function aplicarIntervaloPreferido(minutos) {
  timerState = {
    durationMinutes: minutos,
    remainingMs: minutos * 60 * 1000,
    endAt: null,
    status: "idle"
  };
  duracaoInput.value = String(minutos);
  atualizarInterfaceTimer();
}

openBtnInt.addEventListener("click", () => {
  duracaoInput.value = String(timerState.durationMinutes);
  intervaloModal.showModal();
});

cancelBtnInt.addEventListener("click", () => {
  intervaloModal.close();
});

saveBtnInt.addEventListener("click", async (event) => {
  event.preventDefault();
  const minutos = Number(duracaoInput.value);

  if (!Number.isInteger(minutos) || minutos < 1 || minutos > 60) {
    duracaoInput.setCustomValidity("Informe um intervalo entre 1 e 60 minutos.");
    duracaoInput.reportValidity();
    duracaoInput.setCustomValidity("");
    return;
  }

  const novasPrefs = window.ResetBody.salvarPreferenciasLocais({ intervaloMinutos: minutos });
  aplicarIntervaloPreferido(minutos);
  intervaloModal.close();

  if (usuarioAtual) {
    try {
      await window.ResetBody.apiFetch("/api/conta/preferencias", {
        method: "PUT",
        body: novasPrefs
      });
    } catch (_) {}
  }
  window.ResetBody.mostrarToast(`Intervalo ajustado para ${minutos} min.`);
});

contador.addEventListener("click", () => {
  if (timerState.status === "running") {
    pausarTimer();
  } else {
    iniciarTimer();
  }
});

sortearAgoraBtn.addEventListener("click", () => {
  realizarSorteioEAbrirModal("sortear", false);
});

// ============================================================================
// Notificações na página Sortear
// ============================================================================
function atualizarEstadoBotaoNotificacoes() {
  if (!notificationsButton || !notificationStatus) return;

  const ativadoNoResetBody = localStorage.getItem(SORTEAR_NOTIFICATIONS_KEY) === "true";
  const permissaoConcedida = "Notification" in window && Notification.permission === "granted";
  const ativado = ativadoNoResetBody && permissaoConcedida;

  notificationsButton.textContent = ativado ? "Notificações ativadas" : "Ativar notificações";
  notificationsButton.disabled = ativado;

  if (ativado) {
    notificationStatus.textContent = "Você receberá um aviso com a atividade sorteada quando o intervalo terminar.";
  } else if (!("Notification" in window)) {
    notificationStatus.textContent = "Este navegador não oferece suporte a notificações.";
    notificationsButton.disabled = true;
  } else if (Notification.permission === "denied") {
    notificationStatus.textContent = "As notificações estão bloqueadas no navegador. Libere-as nas configurações do site.";
  } else if (Notification.permission === "granted") {
    notificationStatus.textContent = "Clique em Ativar notificações para habilitar os alertas neste projeto.";
  } else {
    notificationStatus.textContent = "Ative as notificações para receber o sorteio ao fim do intervalo.";
  }
}

if (notificationsButton) {
  notificationsButton.addEventListener("click", async () => {
    if (!("Notification" in window)) {
      atualizarEstadoBotaoNotificacoes();
      return;
    }

    try {
      if ("serviceWorker" in navigator) {
        await navigator.serviceWorker.register("/service-worker.js", { scope: "/" });
      }
      const perm = Notification.permission === "default"
        ? await Notification.requestPermission()
        : Notification.permission;

      if (perm !== "granted") {
        localStorage.removeItem(SORTEAR_NOTIFICATIONS_KEY);
        atualizarEstadoBotaoNotificacoes();
        return;
      }

      let exibiuConfirmacao = false;
      if ("serviceWorker" in navigator) {
        const registration = await navigator.serviceWorker.ready;
        if (registration.active) {
          await registration.showNotification("Notificações ativadas", {
            body: "O ResetBody avisará quando seu intervalo terminar.",
            icon: "/assets/foto_perfil.png",
            tag: "resetbody-sortear-ativado",
            data: { url: "/pages/index.html" }
          });
          exibiuConfirmacao = true;
        }
      }
      if (!exibiuConfirmacao) {
        new Notification("Notificações ativadas", {
          body: "O ResetBody avisará quando seu intervalo terminar."
        });
      }

      localStorage.setItem(SORTEAR_NOTIFICATIONS_KEY, "true");
      atualizarEstadoBotaoNotificacoes();
    } catch (error) {
      localStorage.removeItem(SORTEAR_NOTIFICATIONS_KEY);
      atualizarEstadoBotaoNotificacoes();
      notificationStatus.textContent = "Não foi possível ativar. Acesse pelo servidor Node.js em localhost.";
      console.warn("Falha ao ativar notificações na página Sortear.", error);
    }
  });

  atualizarEstadoBotaoNotificacoes();
}

// ============================================================================
// Modal Preferências (categorias do banco + alerta sonoro)
// ============================================================================
function obterCheckboxesPreferencia() {
  return [...document.querySelectorAll('input[name="tipoPreferencia"]')];
}

function atualizarDestaquePreferencias() {
  const selecionados = [];
  obterCheckboxesPreferencia().forEach((cb) => {
    const label = cb.closest(".pref-radio");
    if (label) label.classList.toggle("selecionado", cb.checked);
    if (cb.checked) selecionados.push(cb.value);
  });

  if (catalogoAtividades.length > 0 && prefResumoAtividades) {
    const compativeis = catalogoAtividades.filter((a) => selecionados.includes(a.tipo)).length;
    prefResumoAtividades.textContent = selecionados.length === 0
      ? "Selecione pelo menos uma categoria de atividade."
      : `${compativeis} atividades disponíveis com os filtros escolhidos.`;
  }
}

function sincronizarFormularioPreferencias() {
  const prefs = window.ResetBody.obterPreferenciasLocais();
  obterCheckboxesPreferencia().forEach((cb) => {
    cb.checked = prefs.tipos.includes(cb.value);
  });
  if (prefSomCheckbox) {
    prefSomCheckbox.checked = Boolean(prefs.somAtivo);
  }
  atualizarDestaquePreferencias();
}

obterCheckboxesPreferencia().forEach((cb) => {
  cb.addEventListener("change", atualizarDestaquePreferencias);
});

openBtnPref.addEventListener("click", () => {
  sincronizarFormularioPreferencias();
  preferenciasModal.showModal();
});

closeBtnPref.addEventListener("click", () => preferenciasModal.close());
cancelarPrefBtn.addEventListener("click", () => preferenciasModal.close());

salvarPrefBtn.addEventListener("click", async () => {
  const tiposSelecionados = obterCheckboxesPreferencia()
    .filter((cb) => cb.checked)
    .map((cb) => cb.value);

  if (tiposSelecionados.length === 0) {
    window.ResetBody.mostrarToast("Escolha ao menos um tipo de atividade.", "aviso");
    return;
  }

  const novasPrefs = window.ResetBody.salvarPreferenciasLocais({
    tipos: tiposSelecionados,
    somAtivo: Boolean(prefSomCheckbox?.checked)
  });

  if (usuarioAtual) {
    try {
      await window.ResetBody.apiFetch("/api/conta/preferencias", {
        method: "PUT",
        body: novasPrefs
      });
    } catch (_) {}
  }

  preferenciasModal.close();
  window.ResetBody.mostrarToast("Preferências atualizadas!");
});

// Inicialização da página
(async function init() {
  aplicarIntervaloPreferido(prefsIniciais.intervaloMinutos || 15);
  usuarioAtual = await window.ResetBody.carregarSessao();
  if (usuarioAtual?.preferencias?.intervaloMinutos && timerState.status === "idle") {
    aplicarIntervaloPreferido(usuarioAtual.preferencias.intervaloMinutos);
  }
  try {
    const res = await window.ResetBody.apiFetch("/api/atividades");
    catalogoAtividades = res.atividades || [];
  } catch (_) {}
})();
