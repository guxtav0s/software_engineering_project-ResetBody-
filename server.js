const express = require("express");
const webpush = require("web-push");
const path = require("path");
require("dotenv").config();

const defaultDb = require("./database/database");
const Pomodoro = require("./src/backend/models/Pomodoro");
const createAuthRoutes = require("./src/backend/routes/authRoutes");
const createAtividadesRoutes = require("./src/backend/routes/atividadesRoutes");
const createSalvosRoutes = require("./src/backend/routes/salvosRoutes");
const createConquistasRoutes = require("./src/backend/routes/conquistasRoutes");

function resolveVapidKeys() {
  let publicKey = process.env.VAPID_PUBLIC_KEY;
  let privateKey = process.env.VAPID_PRIVATE_KEY;
  const subject = process.env.VAPID_SUBJECT || "mailto:admin@resetbody.local";
  let ephemeral = false;

  if (!publicKey || !privateKey) {
    const generated = webpush.generateVAPIDKeys();
    publicKey = generated.publicKey;
    privateKey = generated.privateKey;
    ephemeral = true;
  }

  webpush.setVapidDetails(subject, publicKey, privateKey);
  return { publicKey, privateKey, subject, ephemeral };
}

function createApp(db = defaultDb) {
  const app = express();
  const vapid = resolveVapidKeys();

  app.use((req, res, next) => {
    const origin = req.headers.origin;
    if (origin && /^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/i.test(origin)) {
      res.setHeader("Access-Control-Allow-Origin", origin);
      res.setHeader("Vary", "Origin");
      res.setHeader("Access-Control-Allow-Credentials", "true");
      res.setHeader("Access-Control-Allow-Methods", "GET,POST,PUT,DELETE,OPTIONS");
      res.setHeader("Access-Control-Allow-Headers", "Content-Type, Authorization");
    }
    if (req.method === "OPTIONS") {
      return res.sendStatus(204);
    }
    next();
  });

  app.use(express.json({ limit: "512kb" }));
  app.use(express.text({ type: "text/plain", limit: "32kb" }));
  app.use(express.static(path.join(__dirname, "src")));
  app.use("/src", express.static(path.join(__dirname, "src")));

  // Assinaturas e agendamentos Web Push em memória
  const schedules = new Map();
  const subscriptions = new Map();

  function cancelSchedule(endpoint) {
    const current = schedules.get(endpoint);
    if (current?.timeout) clearTimeout(current.timeout);
    schedules.delete(endpoint);
  }

  function scheduleNext(endpoint, phase, delayMs, workMinutes, breakMinutes) {
    cancelSchedule(endpoint);
    const timeout = setTimeout(async () => {
      const subscription = subscriptions.get(endpoint);
      if (!subscription) return cancelSchedule(endpoint);
      const isWork = phase === "work";
      const payload = JSON.stringify({
        title: isWork ? "Hora de descansar!" : "Hora de voltar ao foco!",
        body: isWork
          ? "Seu período de trabalho terminou. Aproveite a pausa para se alongar!"
          : "Seu período de descanso terminou. Um novo ciclo de trabalho começou.",
        tag: "resetbody-pomodoro",
        url: "/pages/pomodoro.html"
      });
      try {
        await webpush.sendNotification(subscription, payload);
      } catch (error) {
        if (error.statusCode === 404 || error.statusCode === 410) {
          subscriptions.delete(endpoint);
          return cancelSchedule(endpoint);
        }
        console.error("Falha ao enviar Web Push:", error.message);
      }
      const nextPhase = isWork ? "break" : "work";
      const nextMinutes = isWork ? breakMinutes : workMinutes;
      scheduleNext(endpoint, nextPhase, nextMinutes * 60 * 1000, workMinutes, breakMinutes);
    }, Math.max(1000, delayMs));
    timeout.unref?.();
    schedules.set(endpoint, {
      timeout,
      phase,
      endAt: Date.now() + Math.max(1000, delayMs),
      workMinutes,
      breakMinutes
    });
  }

  function parseBodyObject(req) {
    if (typeof req.body === "string") {
      try { return JSON.parse(req.body); } catch (_) { return {}; }
    }
    return req.body || {};
  }

  // Rotas de Web Push
  app.get("/api/push/public-key", (_req, res) => {
    res.json({ publicKey: vapid.publicKey, ephemeral: vapid.ephemeral });
  });

  app.post("/api/push/subscribe", (req, res) => {
    const subscription = parseBodyObject(req);
    if (!subscription?.endpoint || !subscription?.keys?.p256dh || !subscription?.keys?.auth) {
      return res.status(400).json({ error: "Assinatura inválida." });
    }
    subscriptions.set(subscription.endpoint, subscription);
    res.status(201).json({ message: "Dispositivo inscrito para receber notificações." });
  });

  app.post("/api/push/schedule", (req, res) => {
    const { subscription, phase, endAt, workMinutes, breakMinutes } = parseBodyObject(req);
    try {
      const modeloPomodoro = new Pomodoro();
      modeloPomodoro.personalizarIntervalo(workMinutes, breakMinutes);
    } catch (err) {
      return res.status(400).json({ error: err.message });
    }

    if (
      !subscription?.endpoint ||
      !subscriptions.has(subscription.endpoint) ||
      !["work", "break"].includes(phase) ||
      !Number.isFinite(endAt)
    ) {
      return res.status(400).json({ error: "Dados de agendamento inválidos ou dispositivo não inscrito." });
    }

    scheduleNext(subscription.endpoint, phase, endAt - Date.now(), workMinutes, breakMinutes);
    res.json({ message: "Notificação agendada." });
  });

  app.post("/api/push/cancel", (req, res) => {
    const { endpoint } = parseBodyObject(req);
    if (endpoint) cancelSchedule(endpoint);
    res.json({ message: "Agendamento cancelado." });
  });

  app.post("/api/push/unsubscribe", (req, res) => {
    const { endpoint } = parseBodyObject(req);
    if (endpoint) {
      cancelSchedule(endpoint);
      subscriptions.delete(endpoint);
    }
    res.json({ message: "Inscrição removida." });
  });

  // Rotas REST principais
  app.use("/api", createAuthRoutes(db));
  app.use("/api", createAtividadesRoutes(db));
  app.use("/api", createSalvosRoutes(db));
  app.use("/api", createConquistasRoutes(db));
  app.use("/api", (_req, res) => {
    res.status(404).json({ error: "Endpoint da API não encontrado." });
  });

  app.get("/", (_req, res) => res.redirect("/pages/index.html"));

  app.locals.vapid = vapid;
  app.locals.cancelAllSchedules = () => {
    for (const endpoint of schedules.keys()) cancelSchedule(endpoint);
  };

  return app;
}

if (require.main === module) {
  const PORT = process.env.PORT || 3000;
  const app = createApp(defaultDb);
  if (app.locals.vapid.ephemeral) {
    console.warn(
      "[Aviso] VAPID_PUBLIC_KEY/VAPID_PRIVATE_KEY não definidas no .env. Chaves temporárias foram geradas para esta sessão (use 'npm run vapid' para gerar chaves fixas)."
    );
  }
  app.listen(PORT, () => {
    console.log(`ResetBody disponível em http://localhost:${PORT}`);
  });
}

module.exports = { createApp };
