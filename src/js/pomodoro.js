(() => {
  const STORAGE_KEY = "resetbody_pomodoro_v2";
  const clock = document.getElementById("pomodoroClock");
  const phaseLabel = document.getElementById("phaseLabel");
  const status = document.getElementById("pomodoroStatus");
  const startPauseBtn = document.getElementById("startPauseBtn");
  const resetBtn = document.getElementById("resetBtn");
  const breakStretchBtn = document.getElementById("breakStretchBtn");
  const saveSettingsBtn = document.getElementById("saveSettingsBtn");
  const workInput = document.getElementById("workMinutes");
  const breakInput = document.getElementById("breakMinutes");
  const enableNotificationsBtn = document.getElementById("enableNotificationsBtn");
  const pushStatus = document.getElementById("pushStatus");
  const PUSH_SUBSCRIPTION_KEY = "resetbody_push_subscription_v1";
  let pushSubscription = null;

  let intervalId = null;
  let state = {
    workMinutes: 25,
    breakMinutes: 5,
    phase: "work",
    remainingMs: 25 * 60 * 1000,
    endAt: null,
    running: false
  };

  const formatTime = (ms) => {
    const seconds = Math.max(0, Math.ceil(ms / 1000));
    return `${String(Math.floor(seconds / 60)).padStart(2, "0")}:${String(seconds % 60).padStart(2, "0")}`;
  };
  const phaseDuration = (phase = state.phase) =>
    (phase === "work" ? state.workMinutes : state.breakMinutes) * 60000;

  function persist() {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  }

  function render() {
    clock.textContent = formatTime(state.remainingMs);
    phaseLabel.textContent = state.phase === "work" ? "Tempo de trabalho" : "Tempo de descanso";
    startPauseBtn.textContent = state.running ? "Pausar" : "Continuar";
    if (!state.running && state.remainingMs === phaseDuration()) {
      startPauseBtn.textContent = "Iniciar";
    }
    if (breakStretchBtn) {
      breakStretchBtn.hidden = state.phase !== "break";
    }
    status.textContent = state.running
      ? (state.phase === "work" ? "Concentre-se na sua atividade." : "Aproveite o descanso para respirar e se alongar!")
      : "Contagem pronta ou pausada. Você pode iniciar/continuar quando quiser.";
    document.title = `${formatTime(state.remainingMs)} · ${state.phase === "work" ? "Trabalho" : "Descanso"} | ResetBody`;
  }

  function stopTicker() {
    if (intervalId !== null) {
      clearInterval(intervalId);
      intervalId = null;
    }
  }

  function startTicker(rescheduleServer = true) {
    stopTicker();
    state.running = true;
    state.endAt = Date.now() + state.remainingMs;
    persist();
    render();
    intervalId = setInterval(tick, 250);
    if (rescheduleServer) {
      schedulePushNotification();
    }
  }

  async function registrarCicloConcluido() {
    try {
      const res = await window.ResetBody.apiFetch("/api/atividades/concluir", {
        method: "POST",
        body: { atividadeId: null, origem: "pomodoro" }
      });
      if (res.novasConquistas?.length) {
        for (const c of res.novasConquistas) {
          window.ResetBody.mostrarToast(`Nova conquista desbloqueada: ${c.icone} ${c.titulo}!`);
        }
      }
    } catch (_) {}
  }

  function switchPhase(silent = false) {
    const concluiuTrabalho = state.phase === "work";
    state.phase = concluiuTrabalho ? "break" : "work";
    state.remainingMs = phaseDuration();
    state.endAt = Date.now() + state.remainingMs;
    if (!silent) {
      window.ResetBody.tocarSinalSonoro();
      if (concluiuTrabalho) {
        registrarCicloConcluido();
      }
      status.textContent = state.phase === "break"
        ? "Trabalho concluído! Seu descanso começou."
        : "Descanso concluído! Um novo período de trabalho começou.";
      schedulePushNotification();
    }
  }

  function sincronizarTempoDecorrido(silent = false) {
    if (!state.running || !state.endAt) return;
    let now = Date.now();
    let transicoes = 0;

    while (state.running && state.endAt <= now && transicoes < 50) {
      const overrun = now - state.endAt;
      switchPhase(true);
      transicoes++;
      const duracaoFase = phaseDuration();
      if (overrun >= duracaoFase) {
        state.endAt = now - (overrun - duracaoFase);
      } else {
        state.remainingMs = duracaoFase - overrun;
        state.endAt = now + state.remainingMs;
        break;
      }
    }

    if (transicoes > 0 && !silent) {
      window.ResetBody.tocarSinalSonoro();
      if (state.phase === "break") registrarCicloConcluido();
      schedulePushNotification();
    }

    state.remainingMs = Math.max(0, state.endAt - Date.now());
  }

  function tick() {
    if (!state.running || !state.endAt) return;
    sincronizarTempoDecorrido(false);
    persist();
    render();
  }

  function pause() {
    if (!state.running) return;
    state.remainingMs = Math.max(0, state.endAt - Date.now());
    state.running = false;
    state.endAt = null;
    stopTicker();
    cancelPushSchedule();
    persist();
    render();
  }

  function reset() {
    stopTicker();
    cancelPushSchedule();
    state.phase = "work";
    state.remainingMs = phaseDuration("work");
    state.endAt = null;
    state.running = false;
    persist();
    render();
  }

  function validMinutes(input, min, max) {
    const value = Number(input.value);
    if (!Number.isInteger(value) || value < min || value > max) {
      input.setCustomValidity(`Informe um valor entre ${min} e ${max} minutos.`);
      input.reportValidity();
      input.setCustomValidity("");
      return null;
    }
    return value;
  }

  function urlBase64ToUint8Array(base64String) {
    const padding = "=".repeat((4 - (base64String.length % 4)) % 4);
    const base64 = (base64String + padding).replace(/-/g, "+").replace(/_/g, "/");
    const raw = atob(base64);
    return Uint8Array.from([...raw].map((char) => char.charCodeAt(0)));
  }

  async function registerServiceWorker() {
    if (!("serviceWorker" in navigator) || !("PushManager" in window)) {
      throw new Error("Este navegador não oferece suporte a Web Push.");
    }
    return navigator.serviceWorker.register("/service-worker.js");
  }

  async function ativarNotificacoes() {
    try {
      if (!("Notification" in window)) throw new Error("Este navegador não oferece suporte a notificações.");
      const permission = await Notification.requestPermission();
      if (permission !== "granted") throw new Error("Permissão de notificação não concedida.");
      const registration = await registerServiceWorker();
      const keyResponse = await fetch("/api/push/public-key");
      if (!keyResponse.ok) throw new Error("Não foi possível obter a chave do servidor.");
      const { publicKey } = await keyResponse.json();
      let subscription = await registration.pushManager.getSubscription();
      if (!subscription) {
        subscription = await registration.pushManager.subscribe({
          userVisibleOnly: true,
          applicationServerKey: urlBase64ToUint8Array(publicKey)
        });
      }
      const response = await fetch("/api/push/subscribe", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(subscription)
      });
      if (!response.ok) throw new Error("O servidor não conseguiu registrar este dispositivo.");
      pushSubscription = subscription;
      localStorage.setItem(PUSH_SUBSCRIPTION_KEY, JSON.stringify(subscription));
      pushStatus.textContent = "Notificações ativadas. Você será avisado ao fim de cada etapa, mesmo em segundo plano.";
      enableNotificationsBtn.textContent = "Notificações ativadas";
      enableNotificationsBtn.disabled = true;
      if (state.running) schedulePushNotification();
    } catch (error) {
      pushStatus.textContent = error.message || "Não foi possível ativar as notificações.";
    }
  }

  async function recuperarInscricaoPush() {
    try {
      const saved = JSON.parse(localStorage.getItem(PUSH_SUBSCRIPTION_KEY));
      if (!saved?.endpoint) return;
      pushSubscription = saved;
      const registration = await registerServiceWorker();
      const current = await registration.pushManager.getSubscription();
      if (current) {
        pushSubscription = current;
        await fetch("/api/push/subscribe", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(current)
        });
        pushStatus.textContent = "Notificações ativadas. Você será avisado ao fim de cada etapa.";
        enableNotificationsBtn.textContent = "Notificações ativadas";
        enableNotificationsBtn.disabled = true;
        if (state.running) schedulePushNotification();
      }
    } catch (error) {
      console.warn("Não foi possível recuperar a inscrição de notificações.", error);
    }
  }

  async function schedulePushNotification() {
    if (!pushSubscription || !state.running || !state.endAt) return;
    try {
      await fetch("/api/push/schedule", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          subscription: pushSubscription,
          phase: state.phase,
          endAt: state.endAt,
          workMinutes: state.workMinutes,
          breakMinutes: state.breakMinutes
        })
      });
    } catch (error) {
      console.warn("Não foi possível agendar a notificação Web Push.", error);
    }
  }

  async function cancelPushSchedule() {
    if (!pushSubscription) return;
    const body = JSON.stringify({ endpoint: pushSubscription.endpoint });
    try {
      await fetch("/api/push/cancel", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body,
        keepalive: true
      });
    } catch (error) {
      console.warn("Não foi possível cancelar o aviso agendado.", error);
    }
  }

  enableNotificationsBtn.addEventListener("click", ativarNotificacoes);
  startPauseBtn.addEventListener("click", () => (state.running ? pause() : startTicker(true)));
  resetBtn.addEventListener("click", reset);

  if (breakStretchBtn) {
    breakStretchBtn.addEventListener("click", async () => {
      try {
        const prefs = window.ResetBody.obterPreferenciasLocais();
        const res = await window.ResetBody.apiFetch(
          `/api/atividades/sortear?tipos=${encodeURIComponent(prefs.tipos.join(","))}`
        );
        if (res.atividade) {
          window.ResetBody.abrirModalExecucaoAtividade(res.atividade, { origem: "pomodoro" });
        }
      } catch (err) {
        window.ResetBody.mostrarToast(err.message, "erro");
      }
    });
  }

  saveSettingsBtn.addEventListener("click", () => {
    const work = validMinutes(workInput, 1, 180);
    if (work === null) return;
    const rest = validMinutes(breakInput, 1, 60);
    if (rest === null) return;
    state.workMinutes = work;
    state.breakMinutes = rest;
    reset();
    status.textContent = "Tempos salvos. O ciclo está pronto para começar.";
    window.ResetBody.mostrarToast("Tempos do Pomodoro atualizados!");
    persist();
  });

  // Restaura configurações e mantém ciclos em andamento mesmo ao alternar de página/aba
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY));
    if (
      saved &&
      Number.isInteger(saved.workMinutes) && saved.workMinutes >= 1 && saved.workMinutes <= 180 &&
      Number.isInteger(saved.breakMinutes) && saved.breakMinutes >= 1 && saved.breakMinutes <= 60 &&
      ["work", "break"].includes(saved.phase)
    ) {
      state = { ...state, ...saved };
      workInput.value = state.workMinutes;
      breakInput.value = state.breakMinutes;

      if (state.running && Number.isFinite(state.endAt)) {
        sincronizarTempoDecorrido(true);
        intervalId = setInterval(tick, 250);
      } else {
        state.running = false;
        state.endAt = null;
        if (!Number.isFinite(state.remainingMs) || state.remainingMs <= 0) {
          state.remainingMs = phaseDuration();
        }
      }
      persist();
    }
  } catch (error) {
    console.warn("Não foi possível recuperar o estado do Pomodoro.", error);
  }

  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState === "visible" && state.running) {
      sincronizarTempoDecorrido(false);
      persist();
      render();
    }
  });

  window.ResetBody.carregarSessao();
  recuperarInscricaoPush();
  render();
})();
