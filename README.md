# 🧘 ResetBody

Aplicação web voltada para incentivar **pausas regulares**, **alongamentos**, **hidratação** e ciclos **Pomodoro**, promovendo bem-estar físico e mental durante o uso prolongado de computadores ou celulares.

---

## 📁 Estrutura de Pastas

```
resetbody/
├── database/
│   ├── database.js           # Conexão SQLite (node:sqlite / better-sqlite3), schema e seed inicial
│   └── atividades.db         # Banco de dados local SQLite
├── docs/                     # Especificação de modelagem e diagramas UML (Casos de Uso, Herança, Encapsulamento)
├── src/
│   ├── assets/               # Ícones SVG e avatar padrão
│   ├── images/               # Ilustrações das 9 atividades (alongamento, repetição, hidratação)
│   ├── css/                  # Folhas de estilo responsivas por página e navegação global
│   ├── js/                   # Scripts do frontend (common, index, pomodoro, auth, conta, salvos, conquistas)
│   ├── pages/                # Páginas HTML (index, pomodoro, salvos, conquistas, conta, login, createAcc)
│   ├── backend/
│   │   ├── middleware/       # Middleware de sessão e autenticação (Bearer + Cookie HttpOnly)
│   │   ├── models/           # Classes POO (Atividade, Alongamento, PausaAtiva, Hidratacao, Usuario, Salvo, Conquista, Pomodoro)
│   │   └── routes/           # Rotas REST (auth, conta, atividades, salvos/rotinas, conquistas)
│   ├── manifest.json         # Web App Manifest (PWA)
│   └── service-worker.js     # Service Worker para notificações e Web Push
├── tests/
│   ├── app.test.js           # Testes unitários POO e de integração da API (Node Test Runner)
│   └── teste.py              # Testes de integridade de estrutura e banco SQLite (Python unittest)
├── .env.example              # Modelo de variáveis de ambiente
├── package.json              # Scripts e dependências Node.js
└── server.js                 # Servidor Express + agendamento Web Push
```

---

## ✨ Funcionalidades Implementadas (Casos de Uso)

- **UC001 — Sortear Atividade:** Sorteio polimórfico integrado ao SQLite com modal interativo (cronômetro regressivo para alongamentos, contador de repetições para pausas ativas e lembretes de hidratação).
- **UC002 — Iniciar Pomodoro / Temporizador:** Ciclos alternados de trabalho e descanso sincronizados mesmo ao trocar de página ou manter a aba em segundo plano, com atalho de alongamento durante o descanso.
- **UC003 — Personalizar Intervalo:** Configuração de minutos tanto no contador de pausas (`1` a `60` min) quanto no ciclo Pomodoro (`1` a `180` min de foco / `1` a `60` min de descanso).
- **UC004 — Cadastrar-se / Fazer Login:** Cadastro com nome, e-mail e senha criptografada (`crypto.scrypt`), login com sessão persistente, logout e redefinição de senha.
- **UC005 & UC006 — Salvar Favoritos e Gerenciar Rotinas:** Favoritar exercícios diretamente do sorteio ou do catálogo, além de criar e executar rotinas personalizadas em sequência.
- **UC007 — Gerenciar Conta:** Atualização de nome, e-mail, foto/avatar de perfil (opções prontas ou upload redimensionado) e alteração de senha.
- **UC008 — Visualizar Conquistas e Estatísticas:** Registro automático de histórico de pausas e desbloqueio dinâmico das 5 medalhas com barras de progresso.
- **UC009 — Alterar Preferências:** Filtro por categorias de atividades (`tempo`, `repeticao`, `hidratacao`) e ativação/desativação de alerta sonoro suave, sincronizados com a conta do usuário.

---

## 🚀 Tecnologias

- **Frontend:** HTML5, CSS3 responsivo, JavaScript (ES6+), Web Audio API, Service Worker e Web App Manifest (PWA)
- **Backend:** Node.js (22.5+ / 24+) + Express
- **Banco de Dados:** SQLite (`node:sqlite` nativo com fallback automático para `better-sqlite3`)
- **Segurança & Notificações:** Hash de senhas com `crypto.scrypt` + `web-push` (VAPID)

---

## ⚙️ Como Executar

1. Instale as dependências na raiz do projeto:
   ```bash
   npm install
   ```
2. *(Opcional)* Para manter chaves Web Push fixas entre reinicializações do servidor:
   ```bash
   npm run vapid
   ```
   Copie `.env.example` para `.env` e preencha `VAPID_PUBLIC_KEY` e `VAPID_PRIVATE_KEY` (caso não configure o `.env`, o servidor gera chaves temporárias automaticamente para desenvolvimento local).
3. Inicie o servidor:
   ```bash
   npm start
   ```
4. Acesse no navegador: `http://localhost:3000`

---

## 🧪 Como Executar os Testes

```bash
npm test
python tests/teste.py
```

---

## 📜 Licença

MIT License — Copyright (c) 2026 Pedro
