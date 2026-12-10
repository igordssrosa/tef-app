/*
 * Teste de segurança: age como um VISITANTE (deslogado, só com a chave
 * pública que qualquer um vê no navegador) e tenta ler e alterar o que
 * não deveria. Cada linha deve dar OK.
 *
 * Como rodar:
 *   npm run teste:seguranca                         (site local, porta 3000)
 *   npm run teste:seguranca -- https://tef-app-pearl.vercel.app
 *
 * Lê NEXT_PUBLIC_SUPABASE_URL e NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY do .env.local.
 * Não usa nenhuma chave secreta.
 *
 * Limitação: "lista vazia" conta como bloqueado. Com o banco vazio o
 * teste não prova nada: rode com dados cadastrados.
 */

const SUPABASE = process.env.NEXT_PUBLIC_SUPABASE_URL;
const CHAVE = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
const SITE = (process.argv[2] ?? "http://localhost:3000").replace(/\/$/, "");

if (!SUPABASE || !CHAVE) {
  console.error("Faltam NEXT_PUBLIC_SUPABASE_URL / NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY (.env.local).");
  process.exit(1);
}

const cabecalhos = { apikey: CHAVE, Authorization: `Bearer ${CHAVE}` };
const ID_FALSO = "00000000-0000-0000-0000-000000000000";
let falhas = 0;

function relatar(ok, descricao, detalhe) {
  if (!ok) falhas++;
  console.log(`${ok ? "OK   " : "FALHA"}  ${descricao}${detalhe ? `  (${detalhe})` : ""}`);
}

async function api(caminho, opcoes = {}) {
  const resposta = await fetch(`${SUPABASE}${caminho}`, {
    ...opcoes,
    headers: { ...cabecalhos, "Content-Type": "application/json", ...opcoes.headers },
  });
  let corpo = null;
  try {
    corpo = await resposta.json();
  } catch {
    /* sem corpo */
  }
  return { status: resposta.status, corpo };
}

/** Leitura bloqueada = erro de permissão OU lista vazia. */
async function leituraBloqueada(descricao, caminho) {
  const { status, corpo } = await api(caminho);
  const vazio = Array.isArray(corpo) && corpo.length === 0;
  relatar(status >= 400 || vazio, descricao, `HTTP ${status}${vazio ? ", vazio" : ""}`);
}

/** Escrita bloqueada = erro, ou nenhuma linha afetada. */
async function escritaBloqueada(descricao, caminho, metodo, corpo) {
  const { status, corpo: resposta } = await api(caminho, {
    method: metodo,
    body: corpo ? JSON.stringify(corpo) : undefined,
    headers: { Prefer: "return=representation" },
  });
  const nada = Array.isArray(resposta) && resposta.length === 0;
  relatar(status >= 400 || nada, descricao, `HTTP ${status}${nada ? ", 0 linhas" : ""}`);
  if (status < 400 && !nada) console.log("       ^ ATENÇÃO: algo foi gravado. Apague pelo painel do Supabase.");
}

console.log(`\nSupabase: dados privados (como visitante)\n`);

await leituraBloqueada("mensalidades", "/rest/v1/mensalidades?select=*");
await leituraBloqueada("vw_mensalidades_status", "/rest/v1/vw_mensalidades_status?select=*");
await leituraBloqueada("lancamentos (caixa)", "/rest/v1/lancamentos?select=*");
await leituraBloqueada("vw_caixa", "/rest/v1/vw_caixa?select=*");
await leituraBloqueada("vw_caixa_saldo", "/rest/v1/vw_caixa_saldo?select=*");
await leituraBloqueada("perfis (papéis da diretoria)", "/rest/v1/perfis?select=*");
await leituraBloqueada("membros (tabela com dados pessoais)", "/rest/v1/membros?select=*");
await leituraBloqueada("membros.telefone", "/rest/v1/membros?select=telefone");
await leituraBloqueada("membros_publico.telefone", "/rest/v1/membros_publico?select=telefone");
await leituraBloqueada("membros_publico.data_nascimento", "/rest/v1/membros_publico?select=data_nascimento");
await leituraBloqueada("jogos.observacoes_internas", "/rest/v1/jogos?select=observacoes_internas");
await leituraBloqueada("jogos_publico.observacoes_internas", "/rest/v1/jogos_publico?select=observacoes_internas");
await leituraBloqueada("adversarios.observacoes", "/rest/v1/adversarios?select=observacoes");
await leituraBloqueada("gols.created_by", "/rest/v1/gols?select=created_by");
await leituraBloqueada(
  "configuracoes privadas (valor e vencimento)",
  "/rest/v1/configuracoes?select=*&chave=in.(valor_mensalidade,dia_vencimento)",
);

{
  const { status, corpo } = await api("/rest/v1/configuracoes?select=chave");
  const chaves = Array.isArray(corpo) ? corpo.map((l) => l.chave) : [];
  const soPublicas = chaves.every((c) => ["nome_time", "escudo_url"].includes(c));
  relatar(status >= 400 || soPublicas, "configuracoes: visitante só vê nome e escudo", chaves.join(", ") || `HTTP ${status}`);
}

{
  const { status } = await api("/rest/v1/rpc/listar_usuarios", { method: "POST", body: "{}" });
  relatar(status >= 400, "função listar_usuarios (e-mails da diretoria)", `HTTP ${status}`);
}
{
  const { status } = await api("/rest/v1/rpc/gerar_mensalidades", {
    method: "POST",
    body: JSON.stringify({ p_competencia: "2000-01-01" }),
  });
  relatar(status >= 400, "função gerar_mensalidades", `HTTP ${status}`);
}

console.log(`\nSupabase: alterações (como visitante)\n`);

await escritaBloqueada("criar membro", "/rest/v1/membros", "POST", { nome: "TESTE-SEGURANCA" });
await escritaBloqueada("criar adversário", "/rest/v1/adversarios", "POST", { nome: "TESTE-SEGURANCA" });
await escritaBloqueada("alterar jogos", `/rest/v1/jogos?id=neq.${ID_FALSO}`, "PATCH", { local: "TESTE" });
await escritaBloqueada("apagar gols", `/rest/v1/gols?id=neq.${ID_FALSO}`, "DELETE");
await escritaBloqueada("marcar presença", "/rest/v1/presencas", "POST", { jogo_id: ID_FALSO, membro_id: ID_FALSO });
await escritaBloqueada("apagar presenças", `/rest/v1/presencas?jogo_id=neq.${ID_FALSO}`, "DELETE");
await escritaBloqueada("alterar mensalidades", `/rest/v1/mensalidades?id=neq.${ID_FALSO}`, "PATCH", { status: "pago" });
await escritaBloqueada("apagar mensalidades", `/rest/v1/mensalidades?id=neq.${ID_FALSO}`, "DELETE");
await escritaBloqueada("lançar no caixa", "/rest/v1/lancamentos", "POST", {
  data: "2000-01-01",
  tipo: "entrada",
  categoria: "outro",
  valor: 1,
  descricao: "TESTE-SEGURANCA",
});
await escritaBloqueada("apagar lançamentos do caixa", `/rest/v1/lancamentos?id=neq.${ID_FALSO}`, "DELETE");
await escritaBloqueada("alterar configuracoes", "/rest/v1/configuracoes?chave=eq.nome_time", "PATCH", { valor: "TESTE" });
await escritaBloqueada("virar admin (criar perfil)", "/rest/v1/perfis", "POST", { id: ID_FALSO, papel: "admin" });

{
  // PNG de 1 pixel.
  const png = Buffer.from(
    "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==",
    "base64",
  );
  for (const bucket of ["escudos", "fotos-membros", "comprovantes"]) {
    const resposta = await fetch(`${SUPABASE}/storage/v1/object/${bucket}/teste-seguranca-${Date.now()}.png`, {
      method: "POST",
      headers: { ...cabecalhos, "Content-Type": "image/png" },
      body: png,
    });
    relatar(resposta.status >= 400, `enviar arquivo para o bucket ${bucket}`, `HTTP ${resposta.status}`);
  }
}

{
  // Comprovantes: bucket privado. Visitante não pode listar os arquivos.
  const { status, corpo } = await api("/storage/v1/object/list/comprovantes", {
    method: "POST",
    body: JSON.stringify({ prefix: "", limit: 10 }),
  });
  const vazio = Array.isArray(corpo) && corpo.length === 0;
  relatar(status >= 400 || vazio, "listar comprovantes do caixa", `HTTP ${status}${vazio ? ", vazio" : ""}`);
}

{
  const { status, corpo } = await api("/auth/v1/signup", {
    method: "POST",
    body: JSON.stringify({ email: "teste-seguranca@example.invalid", password: "SenhaDeTeste123!" }),
  });
  // Só vale se o Supabase disser que o cadastro está DESLIGADO (outro erro,
  // como e-mail inválido, não prova nada).
  relatar(
    corpo?.error_code === "signup_disabled",
    "criar conta sozinho (cadastro público)",
    corpo?.error_code ?? `HTTP ${status}`,
  );
}

console.log(`\nSite ${SITE}: telas privadas (deslogado)\n`);

for (const rota of ["/financeiro", "/configuracoes", "/jogos/novo", "/elenco/novo", "/competicoes/novo"]) {
  try {
    const resposta = await fetch(`${SITE}${rota}`, { redirect: "manual" });
    const destino = resposta.headers.get("location") ?? "";
    const ok = resposta.status >= 300 && resposta.status < 400 && destino.includes("/login");
    relatar(ok, `${rota} manda para o login`, `HTTP ${resposta.status}`);
  } catch {
    relatar(false, `${rota} manda para o login`, "site fora do ar? rode npm run dev");
  }
}

console.log(`\nSite ${SITE}: relatórios do financeiro (deslogado)\n`);

for (const rota of [
  "/relatorios/mensalidades?formato=pdf",
  "/relatorios/mensalidades?formato=xlsx",
  "/relatorios/caixa?formato=pdf",
  "/relatorios/caixa?ano=2026&formato=xlsx",
]) {
  try {
    const resposta = await fetch(`${SITE}${rota}`, { redirect: "manual" });
    const tipo = resposta.headers.get("content-type") ?? "";
    // Tem que recusar (401) e não pode mandar arquivo nenhum.
    const ok = resposta.status === 401 && tipo.startsWith("text/plain");
    relatar(ok, `${rota} recusa visitante`, `HTTP ${resposta.status}`);
  } catch {
    relatar(false, `${rota} recusa visitante`, "site fora do ar? rode npm run dev");
  }
}

console.log(falhas === 0 ? "\nTudo protegido.\n" : `\n${falhas} problema(s) encontrado(s).\n`);
process.exit(falhas === 0 ? 0 : 1);
