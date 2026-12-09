import "server-only";
import { cacheLife, cacheTag } from "next/cache";
import { createPublicClient } from "@/lib/supabase/publico";
import { createClient } from "@/lib/supabase/server";
import { NOME_PADRAO, type AjustesClube, type Clube, type Usuario } from "./tipos";

/** Tag de cache do nome/escudo: salvar em Configurações chama updateTag(TAG_CLUBE). */
export const TAG_CLUBE = "clube";

/**
 * Nome e escudo do time, iguais para todo mundo (em cache).
 * Se o banco falhar, o site continua de pé com o nome padrão.
 */
export async function lerClube(): Promise<Clube> {
  "use cache";
  cacheTag(TAG_CLUBE);
  cacheLife("days");

  const { data, error } = await createPublicClient()
    .from("configuracoes")
    .select("chave, valor")
    .in("chave", ["nome_time", "escudo_url"]);
  if (error) {
    console.error("[clube] erro ao ler nome/escudo:", error.code, error.message);
    cacheLife("minutes"); // falha passageira não fica dias no cache
    return { nome: NOME_PADRAO, escudoUrl: null };
  }
  const valor = (chave: string) => data.find((l) => l.chave === chave)?.valor || null;
  // Só aceita imagem do bucket "escudos" deste projeto (qualquer outro
  // endereço quebraria o next/image e o ícone do app).
  const prefixo = `${process.env.NEXT_PUBLIC_SUPABASE_URL}/storage/v1/object/public/escudos/`;
  const escudo = valor("escudo_url");
  return {
    nome: valor("nome_time") ?? NOME_PADRAO,
    escudoUrl: escudo?.startsWith(prefixo) ? escudo : null,
  };
}

/** Todos os ajustes, lidos com a sessão (o RLS só entrega para a diretoria). */
export async function lerAjustes(): Promise<AjustesClube> {
  const supabase = await createClient();
  const { data, error } = await supabase.from("configuracoes").select("chave, valor");
  if (error) {
    console.error("[clube] erro ao ler configurações:", error.code, error.message);
    throw new Error("Não foi possível carregar as configurações.");
  }
  const valor = (chave: string) => data.find((l) => l.chave === chave)?.valor || null;
  const numero = (chave: string) => {
    const n = Number(valor(chave));
    return valor(chave) !== null && Number.isFinite(n) ? n : null;
  };
  return {
    nome: valor("nome_time") ?? NOME_PADRAO,
    escudoUrl: valor("escudo_url"),
    valorMensalidade: numero("valor_mensalidade"),
    diaVencimento: numero("dia_vencimento"),
  };
}

/** Usuários da diretoria com e-mail (a função no banco confere se é admin). */
export async function listarUsuarios(): Promise<Usuario[]> {
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("listar_usuarios");
  if (error) {
    console.error("[clube] erro ao listar usuários:", error.code, error.message);
    throw new Error("Não foi possível carregar os usuários.");
  }
  return data as Usuario[];
}
