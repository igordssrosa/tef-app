<div align="center">

# ⚽ Central da Diretoria — TEF Futebol Clube

**Aplicação web *mobile-first* para a diretoria de um time amador gerenciar jogos, competições, elenco, estatísticas e finanças — com uma vitrine pública para os torcedores.**

[![Demo](https://img.shields.io/badge/demo-online-1157af?style=for-the-badge&logo=vercel&logoColor=white)](https://tef-app-pearl.vercel.app)

![Next.js](https://img.shields.io/badge/Next.js_16-111b1e?style=flat-square&logo=nextdotjs&logoColor=white)
![React](https://img.shields.io/badge/React_19-1157af?style=flat-square&logo=react&logoColor=white)
![TypeScript](https://img.shields.io/badge/TypeScript-3178c6?style=flat-square&logo=typescript&logoColor=white)
![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS_4-0ea5e9?style=flat-square&logo=tailwindcss&logoColor=white)
![Supabase](https://img.shields.io/badge/Supabase-3ecf8e?style=flat-square&logo=supabase&logoColor=white)
![PostgreSQL](https://img.shields.io/badge/PostgreSQL-336791?style=flat-square&logo=postgresql&logoColor=white)
![Vercel](https://img.shields.io/badge/Vercel-000000?style=flat-square&logo=vercel&logoColor=white)

[**Ver o site no ar →**](https://tef-app-pearl.vercel.app)

</div>

---

## 📖 Sobre o projeto

O **TEF FC** é um time de futebol amador cuja diretoria controlava tudo em planilhas e grupos de WhatsApp: placares, artilharia, quem pagou a mensalidade, quanto tem no caixa. Este projeto substitui essa bagunça por um único app, pensado para ser usado **no celular, à beira do campo**.

O sistema tem duas faces:

- **Área pública** — qualquer pessoa vê jogos, resultados, competições, elenco, artilharia e estatísticas (com prévia bonita ao compartilhar no WhatsApp).
- **Área da diretoria** — acesso por convite, com perfis de permissão, onde se lança a súmula dos jogos, controla o elenco e gerencia mensalidades e o caixa do time.

> A segurança é garantida **no banco de dados** (Row Level Security), não apenas escondendo botões na tela.

## ✨ Funcionalidades

### Para o público
- 📅 **Jogos e resultados** com filtros por temporada, tipo, competição e resultado
- 🏆 **Competições** com campanha, classificação final e artilheiros
- 👕 **Elenco** com foto, posição e número da camisa
- 📊 **Estatísticas** do time: aproveitamento, goleadas, sequência invicta, retrospecto e gráfico de V/E/D por mês
- 🥅 **Artilharia e assistências** com empate na posição
- 🛡️ **Adversários** com escudo e retrospecto de confrontos

### Para a diretoria
- ⚽ **Súmula de gols** com um toque (+1), tipo do gol, minuto e assistência
- ✅ **Presença** de quem jogou, com regras de consistência no banco
- 👤 **Gestão do elenco** com foto recortada e otimizada no navegador, dados pessoais protegidos
- 💰 **Mensalidades**: geração mensal automática, pagamento com um toque (Pix/Dinheiro/Outro), isenções e atrasos calculados
- 🧾 **Caixa do time**: entradas, saídas por categoria, comprovantes (foto) e saldo em tempo real
- 📄 **Relatórios em PDF e Excel** de mensalidades, caixa, jogos e artilharia, com compartilhamento nativo no celular
- 🔐 **Administração**: convite de usuários, papéis, senha provisória e configurações do clube
- 🌗 **Tema claro/escuro/automático** e **PWA** instalável na tela inicial

## 🔑 Perfis de acesso

| Papel | O que pode |
|---|---|
| **Visitante** | Ver jogos, competições, elenco (dados públicos) e estatísticas |
| **Diretor** | Tudo do visitante + financeiro (leitura) + criar/editar jogos, gols, competições e elenco |
| **Tesoureiro** | Tudo do diretor + editar financeiro |
| **Admin** | Tudo + gerenciar usuários e configurações |

Não existe cadastro público: só entra quem o admin convidar.

## 🧱 Stack

| Camada | Tecnologias |
|---|---|
| **Front-end** | Next.js 16 (App Router, `cacheComponents`), React 19, TypeScript, Tailwind CSS 4, shadcn/ui (Base UI), lucide-react |
| **Formulários** | react-hook-form + Zod |
| **Gráficos** | Recharts |
| **Relatórios** | `@react-pdf/renderer` (PDF) e `exceljs` (Excel) |
| **Back-end** | Supabase: PostgreSQL, Auth (e-mail/senha), Storage, Row Level Security |
| **Sessão** | `@supabase/ssr` com `proxy.ts` do Next.js 16 |
| **Deploy** | Vercel (deploy contínuo a cada push na `main`) |

## 🏗️ Decisões de arquitetura

- **Segurança em camadas.** RLS em todas as tabelas, `grant` explícito por tabela/coluna, e checagem de sessão e papel em cada Server Action — o proxy sozinho não é considerado suficiente.
- **Regras de negócio no banco.** Triggers e `CHECK`s garantem integridade: gol só em jogo realizado, total de gols ≤ placar, presença consistente com a súmula, mensalidade paga exige data e forma de pagamento.
- **Dados derivados, nunca duplicados.** O resultado (V/E/D), o aproveitamento, o saldo do caixa e a situação "atrasado" são **calculados** em views SQL, evitando inconsistência.
- **Público x privado por *views*.** Dados sensíveis (telefone, nascimento, financeiro) ficam fora da API pública; o visitante lê apenas `membros_publico` e `jogos_publico`.
- **Cache granular.** Leitura pública em cache com `"use cache"` e tags (`jogos`, `membros`, `clube`), invalidadas por `updateTag` nas Server Actions. O financeiro **nunca** usa cache.
- **Migrations versionadas e comentadas.** Todo o schema vive em [`supabase/migrations/`](supabase/migrations) (15 migrations, em português), incluindo policies e grants.
- **Chave secreta só no servidor.** A `service_role`/secret key é usada exclusivamente em `server-only`, após validar que o usuário é admin.
- **Teste de segurança automatizado.** O script `teste:seguranca` percorre a API como visitante e confirma que nada privado vaza.

## 🗂️ Estrutura

```
src/
├── app/                # Rotas (App Router): jogos, elenco, competições, financeiro, relatórios…
├── components/         # UI (shadcn), formulários, escudo, financeiro, navegação
├── lib/
│   ├── supabase/       # Clientes: browser, server, público (cache), admin e proxy
│   ├── estatisticas/   # Contas puras (artilharia, retrospecto, sequências…)
│   └── relatorios/     # Modelo único → PDF e Excel
└── proxy.ts            # Renovação de sessão e proteção de rotas privadas
supabase/
├── migrations/         # Schema, RLS, triggers e views, em ordem
└── seed.sql            # Dados fictícios para um projeto de demonstração
scripts/
└── teste-seguranca.mjs # Verifica que um visitante não acessa dados privados
```

## 🚀 Rodando localmente

**Pré-requisitos:** Node.js 20+ e um projeto no [Supabase](https://supabase.com).

```bash
# 1. Clone e instale
git clone https://github.com/igordssrosa/tef-app.git
cd tef-app
npm install

# 2. Configure as variáveis de ambiente
cp .env.example .env.local
# preencha com as chaves do seu projeto Supabase

# 3. Aplique as migrations (em ordem) no SQL Editor do Supabase
#    supabase/migrations/0001_*.sql … 0015_*.sql
#    (opcional) supabase/seed.sql para dados fictícios de demonstração

# 4. Suba o servidor
npm run dev
```

Acesse **http://localhost:3000**.

### Variáveis de ambiente

| Variável | Descrição |
|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | URL base do projeto Supabase |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | Chave pública (`sb_publishable_...`) |
| `SUPABASE_SECRET_KEY` | Chave secreta (`sb_secret_...`) — **somente servidor** |
| `SITE_URL` | Endereço público do site (usado no link de convite) |

### Scripts

| Comando | O que faz |
|---|---|
| `npm run dev` | Servidor de desenvolvimento |
| `npm run build` | Build de produção |
| `npm run lint` | Análise estática com ESLint |
| `npm run teste:seguranca` | Testa a API como visitante e confirma que dados privados não vazam |

## 🧑‍💻 Autor

[@igordssrosa](https://github.com/igordssrosa)

---

<div align="center">
Feito com ⚽ e ☕ para o TEF Futebol Clube
</div>
