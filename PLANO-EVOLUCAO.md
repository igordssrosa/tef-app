# Plano de evolução: TEF Futebol Clube

Continuação do `PLANO-TEF.md` (fases 0 a 7, concluídas). Aqui entram as
"Ideias para depois" e o tema claro/escuro, divididos em fases pequenas.

> **Plano encerrado em 10/12/2026, na Fase 11.** O app está completo para o uso da
> diretoria. As fases 12 a 14 **não serão feitas**: ficaram registradas no fim deste
> arquivo só como ideias, caso um dia o time queira retomar.

As regras de trabalho continuam as mesmas: **uma fase por vez**, plano aprovado antes
de codar, migration comentada em português, RLS e `grant` em toda tabela nova,
teste no celular e commit ao final de cada fase.

---

## Fases e situação

| Fase | Tema | Situação |
|---|---|---|
| 8 | Tema claro e escuro | ✅ concluída |
| 9 | Presença por jogo | ✅ concluída |
| 10 | Caixa do time | ✅ concluída |
| 11 | Exportar relatórios (PDF e Excel) | ✅ concluída |
| 12 | Artes para Instagram | ❌ não será feita |
| 13 | Card do jogador | ❌ não será feita |
| 14 | Retrospectiva do ano | ❌ não será feita |

- **Tema primeiro**: mexe no visual de tudo. Fazer antes evita refazer as telas novas.
- **Presença cedo**: é simples e alimenta o card do jogador e a retrospectiva.

---

## Fase 8: Tema claro e escuro

**Objetivo:** escolher entre **Claro**, **Escuro** e **Automático** (segue o celular).

O que já existe: `globals.css` já tem as cores do modo escuro (`.dark`, padrão do
shadcn). Falta o seletor e revisar o que tem cor fixa.

- Seletor em três opções no bloco da conta (menu lateral e "Mais"), visível também
  para visitante.
- Escolha salva no aparelho (`localStorage`). Sem banco: é preferência do aparelho, não
  da pessoa.
- Script pequeno no `<head>` aplica o tema **antes** da página aparecer (sem "piscar"
  branco ao abrir no escuro).
- `theme-color` do navegador e da barra do celular acompanha o tema.
- Revisar cores fixas: mensagens de sucesso (`text-green-800`), badges V/E/D, gráfico
  do Recharts (cores das barras e do texto dos eixos), escudo provisório, cards do
  financeiro.
- Conferir contraste do azul `#1157af` sobre o fundo escuro; se ficar fraco, usar um
  azul mais claro só no modo escuro.

**Sem migration.**

**Concluída.** Padrão para quem nunca escolheu: **Automático**. Cores com significado
ficam em variáveis do `globals.css` (`--vitoria`, `--empate`, `--derrota`, `--sucesso`,
`--aviso`, `--destaque`), cada uma com versão clara e escura: usar `text-vitoria`,
`bg-aviso/10` etc. em vez de cores fixas do Tailwind. Lógica em `lib/tema.ts`.

---

## Fase 9: Presença por jogo

**Objetivo:** registrar **quem jogou** cada partida. É só registro, sem nota nem
estatística de desempenho.

**Migration `0011_presencas.sql`**
- Tabela `presencas` (`jogo_id` → jogos, cascade; `membro_id` → membros;
  `unique (jogo_id, membro_id)`).
- Trigger: presença só em jogo `realizado` (como os gols).
- Regra: **quem marcou gol entra na presença automaticamente** (trigger no insert de
  `gols`). Não dá para tirar a presença de quem tem gol no jogo.
- RLS: leitura pública, diretoria marca e desmarca.
- `grant select ... to anon, authenticated` e `grant insert, delete ... to authenticated`.

**Telas**
- `/jogos/[id]`: aba "Quem jogou". A diretoria vê a lista do elenco ativo com caixinhas
  (marcar todos, um toque por jogador). O visitante vê a lista de nomes.
- Perfil `/elenco/[id]`: "Jogos disputados" (total e por temporada).
- Contador na súmula: "14 jogaram · 3 gols".

**Concluída.** Decisão: o perfil mostra jogos disputados, gols, **assistências** e média
de gols por jogo. A assistência entrou nesta fase: campo opcional em cada gol normal
(`gols.assistencia_id`), com ranking em Estatísticas, Competição e Início (view
`vw_assistencias`). Quem faz gol ou dá assistência entra na presença sozinho. Diretoria
usa abas "Súmula" e "Quem jogou" na página do jogo.

---

## Fase 10: Caixa do time

**Objetivo:** controlar **entradas e saídas** além das mensalidades: campo, bola,
uniforme, arbitragem, festa, patrocínio etc.

**Migration `0014_caixa.sql`**
- Tabela `lancamentos` (`data`, `tipo` ∈ entrada/saida, `categoria` ∈ campo, arbitragem,
  material, uniforme, confraternizacao, patrocinio, doacao, outro; `valor > 0`,
  `descricao`, `jogo_id` opcional, `registrado_por` gravado pelo banco como nas
  mensalidades).
- View `vw_caixa` (`security_invoker`): junta os lançamentos com as **mensalidades
  pagas** (entram como entrada, categoria "mensalidade") sem duplicar dado.
- Saldo calculado, nunca salvo (mesma ideia do resultado dos jogos).
- RLS: **nada para visitante**; diretoria vê; admin e tesoureiro lançam, editam e apagam.
- Comprovante (foto do recibo) opcional: bucket privado `comprovantes`, lido só pela
  diretoria com link temporário (signed URL).

**Telas**
- `/financeiro` ganha abas: **Mensalidades** (o que já existe) e **Caixa**.
- Caixa: saldo atual em destaque, entradas e saídas do mês, lista de lançamentos,
  botão "+ Lançamento" (valor, tipo, categoria, data, descrição, foto opcional).
- Gráfico do mês por categoria (para onde foi o dinheiro).
- Card do Início (só logado) passa a mostrar o saldo do caixa.
- No detalhe do jogo, a diretoria vê os gastos ligados àquele jogo (campo, juiz).

**Concluída.** Migration `0014_caixa.sql` (a 0012 e a 0013 foram usadas na Fase 9).
Decisões: **sem saldo inicial** (o caixa começa do zero); **comprovante com foto entrou**
(bucket privado, foto reduzida no celular, link temporário de 1 hora). O "gráfico" por
categoria virou barras em CSS ("Para onde foi o dinheiro"). A aba fica no endereço
(`/financeiro?mes=2026-12&aba=caixa`). Também entrou **excluir mensalidade** (admin e
tesoureiro), para apagar cobranças por engano ou de jogador de teste.

---

## Fase 11: Exportar relatórios (PDF e Excel)

**Objetivo:** baixar relatórios para mandar no grupo ou guardar.

| Relatório | PDF | Excel | Quem pode |
|---|---|---|---|
| Mensalidades do mês (quem pagou, quem deve) | ✅ | ✅ | diretoria |
| Caixa do mês ou do ano (entradas, saídas, saldo) | ✅ | ✅ | diretoria |
| Jogos e resultados da temporada | ✅ | ✅ | todos |
| Artilharia da temporada | ✅ | ✅ | todos |

- Gerados **no servidor** por Route Handlers (`/relatorios/...`). Os privados conferem a
  sessão e leem com o RLS, como as telas.
- Excel: biblioteca `exceljs` (colunas com formato de moeda e data).
- PDF: `@react-pdf/renderer` (layout em componentes, com o escudo e as cores do TEF).
- Botão "Baixar" em cada tela (Financeiro, Caixa, Jogos, Estatísticas), respeitando os
  filtros que estão na tela.
- No celular: "Compartilhar" (manda o arquivo direto para o WhatsApp) quando o aparelho
  permitir.

**Sem migration.**

**Concluída.** Um modelo único de relatório (`lib/relatorios/modelo.ts`) vira PDF ou
Excel, então os dois formatos mostram sempre os mesmos dados. Rotas:
`/relatorios/mensalidades?mes=`, `/relatorios/caixa?mes=` ou `?ano=`,
`/relatorios/jogos` e `/relatorios/artilharia` (com os filtros da tela), sempre com
`&formato=pdf|xlsx`. As do financeiro devolvem 401 para visitante (testado no
`teste:seguranca`). O PDF usa o ícone do app (PNG) como escudo, porque o gerador não lê
WebP. No Excel há uma aba "Resumo" e uma aba por tabela, com data e moeda como valores de
verdade. Decisões: o caixa tem relatório do **mês e do ano**; o de mensalidades traz uma
segunda tabela, "Quem ainda não pagou", para mandar no grupo.

---

# Ajuste: novo visual e escudo dos adversários (10/12/2026)

Pedido depois do fim do plano. Visual "minimalista e elegante" em todo o app, em quatro
etapas (um commit cada): base, menus e Início; Jogos e Competições; Elenco (só lista),
perfil e Estatísticas; Financeiro, Configurações, formulários, login e telas de erro.
Fonte Inter Tight, fundo neutro, azul só no principal, números grandes em traço fino,
listas com divisórias em vez de cartões.

Junto veio o **escudo dos adversários** (migration `0015_escudos_adversarios.sql`, bucket
`escudos-adversarios`): tela `/adversarios` com retrospecto, criar e editar com foto do
escudo; o escudo aparece em jogos, placar e listas (iniciais quando não tem imagem).

**Concluído.**

---

# Ideias não implementadas

Decisão de 10/12/2026: o app ficou completo na Fase 11. O que segue é só registro das
ideias planejadas, **sem previsão de ser feito**. Se um dia for retomado, vale a mesma
regra: uma fase por vez, com plano aprovado antes.

## Ideia: Artes para Instagram (era a Fase 12)

**Objetivo:** gerar imagens prontas para postar, com a cara do TEF.

**Modelos**
- **Dia de jogo**: adversário, data, hora, local, competição/fase, escudos dos dois times.
- **Resultado**: placar, autores dos gols, competição; pênaltis quando houver.
- **Artilharia**: top 5 da temporada ou da competição.
- **Campanha da competição**: V/E/D, gols, colocação.

**Como**
- Mesma técnica do ícone do app (`ImageResponse` do Next): a arte é montada no servidor
  com os dados do banco. Sem editor de imagem.
- Dois formatos: **post** 1080×1350 e **story** 1080×1920.
- Fonte e cores do TEF; escudo do adversário quando houver (upload do escudo do
  adversário entra aqui: bucket `escudos`, liberado para a diretoria).
- Tela de prévia com "Baixar" e "Compartilhar" (abre o Instagram e o WhatsApp no celular).
- Botões nos lugares naturais: detalhe do jogo ("Gerar arte"), estatísticas,
  competição.
- Só dados públicos: qualquer um poderia gerar, mas o botão aparece só para a diretoria.

**Sem migration** (só a policy de upload do escudo do adversário).

**Decisão em aberto:** quer enviar uma **foto de fundo** (ex.: foto do time) para as
artes, ou fica só com o fundo nas cores do clube?

---

## Ideia: Card do jogador (era a Fase 13)

**Objetivo:** um card colecionável por jogador, para o perfil e para compartilhar.

- Visual **próprio do TEF**, inspirado nas cartas de jogador dos games de futebol,
  **sem** usar nome, logo ou layout de marca registrada (ex.: FIFA/EA). Precisa ser
  original.
- Mostra: foto, apelido, número, posição, escudo, temporada e números reais: **gols,
  jogos, média de gols, títulos** (competições com colocação "Campeão" em que jogou).
- **Sem notas inventadas** (ritmo, chute, passe): o app não mede isso, e nota inventada
  gera discussão no grupo. A "nota" do card pode ser gols ou jogos.
- Destaque visual por conquista (ex.: borda dourada para o artilheiro da temporada).
- Gerado com o mesmo motor das artes para Instagram (imagem para baixar e compartilhar) e mostrado no
  perfil `/elenco/[id]`.

**Sem migration.**

---

## Ideia: Retrospectiva do ano (era a Fase 14)

**Objetivo:** um resumo da temporada em telas que passam como stories, para encerrar o
ano.

**Telas (exemplos)**
1. "2026 do TEF": jogos, vitórias, empates, derrotas, aproveitamento.
2. Gols marcados e sofridos; maior goleada.
3. Artilheiro do ano e o top 3.
4. Mais presente (presença da Fase 9) e o jogador que mais marcou contra um mesmo adversário.
5. Mês mais forte e maior sequência invicta.
6. Competições do ano e colocações.
7. **Só para a diretoria:** quanto entrou e saiu no caixa e a adimplência das
   mensalidades.

**Como**
- Rota pública `/retrospectiva/2026` (sem a parte do caixa para visitante).
- Telas em sequência com toque para avançar (estilo stories), pensadas para o celular.
- Cada tela pode virar imagem para compartilhar (motor das artes para Instagram).
- Prévia bonita no WhatsApp (Open Graph) ao mandar o link no grupo.
- Nome próprio ("Retrospectiva TEF"), sem usar marca de terceiros (ex.: "Wrapped").
- Contas puras em `lib/estatisticas`, como as atuais; sem tabela nova.

**Sem migration.**

---

## Outras ideias soltas

- Notificações no celular (lembrete do jogo, mensalidade atrasada).
- Confirmação de presença **antes** do jogo ("vou / não vou").
- Página pública de cada adversário com o histórico de confrontos.
- Modo offline para a súmula (campo sem sinal).
