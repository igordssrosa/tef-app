# Central da Diretoria — TEF Futebol Clube

Plano de desenvolvimento, executado **uma fase por vez**.

---

## 1. Visão geral

Sistema web (com uso principal no celular) para a diretoria do TEF Futebol Clube gerenciar:

- **Jogos**: amistosos e jogos oficiais, placar e quem fez os gols
- **Competições**: campeonatos/torneios que o time disputou ou disputa
- **Estatísticas do time**: vitórias, empates, derrotas, gols marcados e sofridos, saldo, aproveitamento
- **Elenco**: jogadores e diretores com foto; ao clicar, mostra o perfil e os gols do jogador
- **Financeiro**: controle de mensalidades (quem pagou, quem está devendo)
- **Área pública**: qualquer pessoa (sem login) vê jogos, competições, elenco e estatísticas, **só leitura**
- **Área da diretoria**: com e-mail e senha, a diretoria edita tudo e é a única que vê o **financeiro**

Estatística individual = **apenas gols** (decisão do clube).

---

## 2. Stack

| Camada | Tecnologia |
|---|---|
| Front + back | **Next.js** (App Router) + **TypeScript** |
| UI | **Tailwind CSS** + **shadcn/ui**, ícones **lucide-react** |
| Páginas públicas | Renderizadas no servidor, com bom SEO e link compartilhável (prévia bonita no WhatsApp) |
| Banco | **Supabase** (PostgreSQL) |
| Login | **Supabase Auth** (e-mail e senha, sem cadastro público) |
| Fotos | **Supabase Storage** (buckets `fotos-membros` e `escudos`) |
| Gráficos | **Recharts** |
| Validação | **Zod** + **react-hook-form** |
| Deploy | **Vercel** |

Regras gerais:
- Interface em **português do Brasil**; código e tabelas em snake_case, sem acentos.
- **Mobile-first**: a diretoria vai usar no celular, à beira do campo.
- Segurança via **RLS** (Row Level Security) em todas as tabelas.
- Toda mudança de banco é feita por **migration** versionada (`supabase/migrations`).
- Nunca commitar `.env` / chaves.

---

## 3. Perfis de acesso

Só quem a diretoria cadastrar consegue entrar (sem tela de "criar conta").

| Papel | Pode |
|---|---|
| visitante (sem login) | Ver jogos, competições, elenco (dados públicos) e estatísticas. **Não vê nada do financeiro** nem dados pessoais |
| `admin` | Tudo + gerenciar usuários da diretoria e configurações |
| `diretor` | Ver tudo; criar/editar jogos, gols, competições, elenco |
| `tesoureiro` | O mesmo que diretor + editar o financeiro |

- Todos os papéis podem **ver** o financeiro; só `admin` e `tesoureiro` **editam**.
- O admin convida novos usuários por e-mail (Supabase Auth invite) e escolhe o papel.

### O que é público e o que é privado

| Dado | Visitante | Diretoria |
|---|---|---|
| Jogos, placares, gols, competições, adversários | ✅ ver | ✅ ver e editar |
| Estatísticas e artilharia | ✅ ver | ✅ ver |
| Elenco: nome, apelido, foto, posição, número, cargo na diretoria | ✅ ver | ✅ ver e editar |
| Elenco: telefone, data de nascimento, observações, isenção | ❌ | ✅ |
| Mensalidades e tudo do financeiro | ❌ | ✅ ver (editar: admin/tesoureiro) |
| Configurações e usuários | ❌ | ✅ admin |
| Observações internas dos jogos | ❌ | ✅ |

**Como garantir isso no banco (não só esconder na tela):**
- RLS com política `select` liberada para o papel `anon` em: `jogos`, `gols`, `competicoes`, `adversarios`.
- A tabela `membros` **não** é liberada para `anon`. O público lê pela view **`membros_publico`** (só id, nome, apelido, foto_url, eh_jogador, eh_diretor, cargo_diretoria, posicao, numero_camisa, ativo).
- `jogos.observacoes` vira `observacoes_internas` e fica fora do que o público consulta (view `jogos_publico` ou selecionar colunas explicitamente no lado público).
- `mensalidades`, `configuracoes` privadas e `perfis`: **nenhuma** política para `anon`, só para `authenticated`.
- Escrita (`insert/update/delete`) em qualquer tabela: só `authenticated` com papel adequado.
- Testar: abrir o site deslogado e tentar consultar `mensalidades` pela API do Supabase com a chave pública. Tem que voltar vazio/erro.

---

## 4. Modelo de dados

```sql
-- Usuários que fazem login (ligados ao auth.users do Supabase)
perfis (
  id uuid primary key references auth.users on delete cascade,
  membro_id uuid references membros null,       -- liga o login a uma pessoa do elenco (opcional)
  papel text not null check (papel in ('admin','diretor','tesoureiro')),
  created_at timestamptz default now()
)

-- Jogadores e diretores (uma pessoa pode ser os dois)
membros (
  id uuid primary key default gen_random_uuid(),
  nome text not null,
  apelido text,                                  -- nome de exibição ("Pelézinho")
  foto_url text,
  eh_jogador boolean default true,
  eh_diretor boolean default false,
  cargo_diretoria text,                          -- "Presidente", "Tesoureiro"...
  posicao text check (posicao in ('goleiro','zagueiro','lateral','volante','meia','atacante')),
  numero_camisa int,
  data_nascimento date,
  telefone text,
  data_entrada date,
  ativo boolean default true,                    -- inativo some das listas, mas mantém histórico
  isento_mensalidade boolean default false,
  observacoes text,
  created_at timestamptz default now(),
  updated_at timestamptz default now()
)

adversarios (
  id uuid primary key default gen_random_uuid(),
  nome text not null unique,
  escudo_url text,
  cidade text,
  observacoes text
)

competicoes (
  id uuid primary key default gen_random_uuid(),
  nome text not null,                            -- "Copa Várzea 2026"
  temporada int not null,                        -- ano
  tipo text check (tipo in ('liga','copa','torneio','festival')),
  organizador text,
  data_inicio date,
  data_fim date,
  status text default 'em_andamento' check (status in ('proxima','em_andamento','finalizada')),
  colocacao_final text,                          -- "Campeão", "Vice", "Quartas de final"
  observacoes text
)

jogos (
  id uuid primary key default gen_random_uuid(),
  data date not null,
  horario time,
  local text,
  mando text check (mando in ('casa','fora','neutro')),
  adversario_id uuid not null references adversarios,
  tipo text not null check (tipo in ('amistoso','oficial')),
  competicao_id uuid references competicoes,     -- obrigatório quando tipo = 'oficial'
  fase text,                                     -- "Rodada 3", "Semifinal"
  status text not null default 'agendado'
    check (status in ('agendado','realizado','cancelado','wo_vitoria','wo_derrota')),
  gols_pro int,                                  -- placar do tempo normal
  gols_contra int,
  penaltis_pro int,                              -- só se teve disputa de pênaltis
  penaltis_contra int,
  observacoes_internas text,                     -- só a diretoria vê
  created_by uuid references auth.users,
  created_at timestamptz default now(),
  check (tipo = 'amistoso' or competicao_id is not null)
)

gols (
  id uuid primary key default gen_random_uuid(),
  jogo_id uuid not null references jogos on delete cascade,
  membro_id uuid references membros,             -- null = gol contra a favor do TEF
  tipo text default 'normal'
    check (tipo in ('normal','penalti','falta','contra_a_favor')),
  minuto int,
  created_at timestamptz default now(),
  check ((tipo = 'contra_a_favor') = (membro_id is null))
)

mensalidades (
  id uuid primary key default gen_random_uuid(),
  membro_id uuid not null references membros,
  competencia date not null,                     -- sempre o dia 1 do mês (2026-12-01)
  valor numeric(10,2) not null,
  status text not null default 'pendente' check (status in ('pendente','pago','isento')),
  data_pagamento date,
  forma_pagamento text check (forma_pagamento in ('pix','dinheiro','outro')),
  registrado_por uuid references auth.users,
  observacao text,
  unique (membro_id, competencia)
)

configuracoes (
  chave text primary key,                        -- 'valor_mensalidade', 'dia_vencimento', 'nome_time', 'escudo_url'
  valor text
)
```

### Regras de negócio

- **Resultado** é calculado, não salvo: vitória se `gols_pro > gols_contra` ou `wo_vitoria`; derrota se `gols_pro < gols_contra` ou `wo_derrota`; senão empate.
- **Pênaltis**: o jogo conta como **empate** nas estatísticas (placar do tempo normal); a disputa aparece só como informação ("venceu nos pênaltis 4x3").
- **W.O.**: conta como vitória/derrota, mas **não** soma gols (configurável depois).
- Estatísticas usam **apenas jogos com status realizado ou W.O.**; agendados e cancelados ficam de fora.
- **Consistência de gols**: o número de gols lançados no jogo não pode passar de `gols_pro`. Se for menor, mostrar aviso "faltam X gols sem autor" (não bloquear).
- **Membro inativo** sai das listas e do financeiro, mas o histórico de gols é mantido. Nunca apagar membro com gols: só desativar.
- **Mensalidade**: botão "Gerar mensalidades do mês" cria um registro para cada jogador ativo (isentos já entram como `isento`) usando o valor padrão de `configuracoes`.

### Views SQL (estatísticas no banco)

- `vw_jogos_resultado`: jogos + coluna `resultado` (V/E/D) + nome do adversário e da competição
- `vw_estatisticas_time`: por temporada / tipo / competição → jogos, V, E, D, GP, GC, saldo, aproveitamento %
- `vw_artilharia`: gols por membro, com filtros de temporada e competição
- `vw_mensalidades_status`: situação de cada membro no mês + total em aberto

Aproveitamento = `(V*3 + E) / (jogos*3) * 100`.

---

## 5. Telas

| Rota | Conteúdo |
|---|---|
**Públicas** (sem login, só leitura): `/`, `/jogos`, `/jogos/[id]`, `/competicoes`, `/competicoes/[id]`, `/elenco`, `/elenco/[id]`, `/estatisticas`.
**Privadas** (middleware exige login): `/financeiro`, `/configuracoes` e todas as telas de criar/editar (`/novo`, `/editar`).
Nas páginas públicas, os botões de editar, a súmula +1 e os dados pessoais **só aparecem para quem está logado**. Botão discreto "Área da diretoria" no rodapé/menu leva ao login.

| Rota | Conteúdo |
|---|---|
| `/login` | E-mail + senha, "esqueci minha senha" |
| `/` (Início) | Escudo, próximo jogo, último resultado, resumo da temporada (V-E-D, GP, GC), top 5 artilheiros. **Logado** vê também quantos estão devendo no mês |
| `/jogos` | Lista com filtros (temporada, amistoso/oficial, competição, resultado); badge colorido V/E/D |
| `/jogos/novo` e `/jogos/[id]/editar` | Formulário do jogo (adversário com busca + "cadastrar novo" na hora) |
| `/jogos/[id]` | Detalhe + **súmula de gols**: lista do elenco com botão **+1** por jogador e opção "gol contra a favor" |
| `/competicoes` | Lista por temporada, com status e colocação final |
| `/competicoes/[id]` | Jogos da competição, campanha (V-E-D, GP, GC), artilheiros da competição |
| `/elenco` | Grade de cards com foto; abas Jogadores / Diretoria / Inativos; busca |
| `/elenco/novo` e `/elenco/[id]/editar` | Cadastro com upload de foto (cortar quadrado, comprimir) |
| `/elenco/[id]` | Perfil: foto, dados públicos, **total de gols**, gols por temporada, **lista dos jogos em que marcou** (com link pro jogo). **Logado** vê também telefone, nascimento e situação da mensalidade |
| `/estatisticas` | Filtros (temporada, tipo, competição); cards V/E/D/GP/GC/saldo/aproveitamento; gráfico de resultados por mês; artilharia; maior goleada aplicada e sofrida; maior sequência invicta; retrospecto contra cada adversário |
| `/financeiro` | Mês selecionável; lista de membros com status; **marcar como pago com um toque** (escolhe forma de pagamento); totais arrecadado / pendente; histórico por membro |
| `/configuracoes` | (admin) usuários da diretoria e papéis, valor da mensalidade, dia de vencimento, nome e escudo do time |

Layout: barra de navegação inferior no celular (Início, Jogos, Elenco, Estatísticas, Mais) e menu lateral no desktop. Cores e escudo do TEF.

---

## 6. Fases de desenvolvimento

Cada fase termina com: funcionando no navegador, testado no celular, commit no git.

### Fase 0: Setup
- Criar projeto Next.js + TypeScript + Tailwind + shadcn/ui
- Criar projeto no Supabase, configurar `.env.local` e o cliente Supabase (`@supabase/ssr`)
- Inicializar git + repositório no GitHub
- Conectar à Vercel e fazer o primeiro deploy (página em branco)

### Fase 1: Login e estrutura
- Tabela `perfis` + RLS
- Tela de login, logout, recuperação de senha
- Middleware protegendo **só as rotas privadas** (`/financeiro`, `/configuracoes`, telas de criar/editar)
- Helper `useSessao()` / `getSessao()` para mostrar ou esconder botões de edição
- Layout com navegação (mobile e desktop) + link "Área da diretoria"
- Criar manualmente o primeiro usuário `admin`

### Fase 2: Elenco
- Tabela `membros` + view `membros_publico` + bucket `fotos-membros` (leitura pública) + RLS
- CRUD completo com upload de foto
- Grade de cards com abas e busca
- Página de perfil (sem gols ainda)

### Fase 3: Competições, adversários e jogos
- Tabelas `adversarios`, `competicoes`, `jogos` + RLS
- CRUD de competições e jogos
- Cadastro rápido de adversário dentro do formulário do jogo
- Lista de jogos com filtros e badges de resultado

### Fase 4: Súmula de gols
- Tabela `gols` + RLS
- Tela de detalhe do jogo com botões +1 / −1 por jogador
- Aviso de gols sem autor
- Perfil do jogador passa a mostrar total de gols e os jogos em que marcou

### Fase 5: Estatísticas
- Views SQL da seção 4
- Página `/estatisticas` com filtros, cards, gráficos e artilharia
- Página da competição com campanha
- Dashboard inicial (`/`)

### Fase 6: Financeiro
- Tabelas `mensalidades` e `configuracoes` + RLS (edição só admin/tesoureiro)
- Gerar mensalidades do mês
- Marcar pago com um toque, totais e histórico
- Situação da mensalidade no perfil do membro e no dashboard

### Fase 7: Admin e acabamento
- `/configuracoes`: convidar usuários, definir papéis, valor da mensalidade
- Instalar como app no celular (PWA: manifest + ícone com o escudo)
- Estados vazios, loading, mensagens de erro amigáveis
- **Teste de segurança**: navegar deslogado e confirmar que financeiro, dados pessoais e edição estão inacessíveis (na tela **e** na API)
- Script de **seed com dados fictícios** (para demo/portfólio)
- README com prints, stack e como rodar

### Ideias para depois (fora do MVP)
- Caixa do time (entradas e saídas: campo, bola, uniforme, arbitragem)
- Presença por jogo ("quem jogou"), sem estatística, só registro
- Gerador de artes para Instagram (dia de jogo, resultado)
- Cards de jogador estilo FIFA
- Retrospectiva do ano estilo "Wrapped"
- Súmula por áudio com IA (fala o jogo e a IA lança os gols)
- Exportar relatórios em PDF/Excel
