import "server-only";
import type { ComponentProps } from "react";
import { Document, Image, Page, StyleSheet, Text, View, renderToBuffer } from "@react-pdf/renderer";
import { cacheLife, cacheTag } from "next/cache";
import { TAG_CLUBE, lerClube } from "@/lib/clube/dados";
import { gerarIcone } from "@/lib/clube/icone";
import { dataNumerica } from "@/lib/datas";
import { formatarReais } from "@/lib/financeiro/tipos";
import type { Celula, Coluna, Relatorio, Tabela } from "./modelo";

/*
 * Relatório → PDF (A4 em pé), com o escudo e as cores do TEF.
 *
 * O gerador de PDF só aceita PNG e JPG. O escudo enviado em Configurações
 * pode ser WebP, então usamos o ícone do app (PNG gerado na hora a partir
 * do escudo, o mesmo de /icon/192).
 */

const AZUL = "#1157af";
const ESCURO = "#111b1e";
const CINZA = "#5b6470";
const LISTRA = "#f1f5fb";

const s = StyleSheet.create({
  pagina: { padding: 32, paddingBottom: 48, fontSize: 9, color: ESCURO, fontFamily: "Helvetica" },
  topo: { flexDirection: "row", alignItems: "center", gap: 12, marginBottom: 16 },
  escudo: { width: 44, height: 44, borderRadius: 6 },
  escudoTexto: {
    backgroundColor: AZUL,
    color: "#ffffff",
    fontFamily: "Helvetica-Bold",
    fontSize: 13,
    alignItems: "center",
    justifyContent: "center",
  },
  clube: { fontSize: 9, color: CINZA },
  titulo: { fontSize: 18, fontFamily: "Helvetica-Bold", color: AZUL },
  subtitulo: { fontSize: 10, color: ESCURO, marginTop: 2 },
  resumo: { flexDirection: "row", flexWrap: "wrap", gap: 6, marginBottom: 16 },
  caixaResumo: { borderWidth: 1, borderColor: "#d5dbe3", borderRadius: 4, padding: 6, minWidth: 80 },
  rotuloResumo: { fontSize: 7, color: CINZA, textTransform: "uppercase" },
  valorResumo: { fontSize: 11, fontFamily: "Helvetica-Bold", marginTop: 2 },
  tituloTabela: { fontSize: 11, fontFamily: "Helvetica-Bold", marginBottom: 4, marginTop: 4 },
  tabela: { marginBottom: 14 },
  linha: { flexDirection: "row", borderBottomWidth: 0.5, borderBottomColor: "#d5dbe3" },
  cabecalho: { flexDirection: "row", backgroundColor: AZUL, color: "#ffffff", fontFamily: "Helvetica-Bold" },
  total: { flexDirection: "row", fontFamily: "Helvetica-Bold", borderTopWidth: 1, borderTopColor: ESCURO },
  celula: { paddingVertical: 4, paddingHorizontal: 4 },
  vazio: { color: CINZA, fontStyle: "italic", padding: 6 },
  rodape: {
    position: "absolute",
    bottom: 20,
    left: 32,
    right: 32,
    flexDirection: "row",
    justifyContent: "space-between",
    fontSize: 7,
    color: CINZA,
  },
});

/** Valor da célula como texto (moeda, data e porcentagem no jeito brasileiro). */
function texto(valor: Celula, coluna: Coluna): string {
  if (valor === null || valor === "") return "";
  if (typeof valor === "number") {
    if (coluna.tipo === "moeda") return formatarReais(valor);
    if (coluna.tipo === "percentual") return `${valor.toLocaleString("pt-BR")}%`;
    return valor.toLocaleString("pt-BR");
  }
  if (coluna.tipo === "data" && /^\d{4}-\d{2}-\d{2}$/.test(valor)) return dataNumerica(valor);
  return valor;
}

/** Números à direita; texto à esquerda. */
function alinhamento(coluna: Coluna) {
  return coluna.tipo === "texto" ? "left" : coluna.tipo === "data" ? "center" : "right";
}

function Linha({ valores, colunas, estilo }: { valores: Celula[]; colunas: Coluna[]; estilo: ComponentProps<typeof View>["style"] }) {
  return (
    <View style={estilo} wrap={false}>
      {colunas.map((c, i) => (
        <Text key={i} style={[s.celula, { flex: c.largura, textAlign: alinhamento(c) }]}>
          {texto(valores[i], c)}
        </Text>
      ))}
    </View>
  );
}

function TabelaPdf({ tabela }: { tabela: Tabela }) {
  return (
    <View style={s.tabela}>
      <Text style={s.tituloTabela} minPresenceAhead={60}>
        {tabela.titulo}
      </Text>
      {/* minPresenceAhead: o cabeçalho não fica sozinho no fim da página */}
      <View style={s.cabecalho} wrap={false} minPresenceAhead={20}>
        {tabela.colunas.map((c, i) => (
          <Text key={i} style={[s.celula, { flex: c.largura, textAlign: alinhamento(c) }]}>
            {c.titulo}
          </Text>
        ))}
      </View>
      {tabela.linhas.length === 0 && <Text style={s.vazio}>{tabela.vazio}</Text>}
      {tabela.linhas.map((l, i) => (
        <Linha
          key={i}
          valores={l}
          colunas={tabela.colunas}
          estilo={i % 2 ? [s.linha, { backgroundColor: LISTRA }] : s.linha}
        />
      ))}
      {tabela.total && <Linha valores={tabela.total} colunas={tabela.colunas} estilo={s.total} />}
    </View>
  );
}

/** "10/12/2026 às 14h30" no horário de Brasília. */
function agora() {
  const d = new Date();
  const data = d.toLocaleDateString("pt-BR", { timeZone: "America/Sao_Paulo" });
  const hora = d
    .toLocaleTimeString("pt-BR", { timeZone: "America/Sao_Paulo", hour: "2-digit", minute: "2-digit" })
    .replace(":", "h");
  return `${data} às ${hora}`;
}

/**
 * Escudo em PNG, gerado uma vez e guardado em cache (muda só quando o
 * escudo é trocado em Configurações). Se der erro, o PDF sai sem escudo.
 */
async function escudoPng(): Promise<Uint8Array | null> {
  "use cache";
  cacheTag(TAG_CLUBE);
  cacheLife("days");
  try {
    const icone = await gerarIcone(192);
    if (!icone.ok) throw new Error(`HTTP ${icone.status}`);
    return new Uint8Array(await icone.arrayBuffer());
  } catch (erro) {
    console.error("[relatorios] escudo do PDF indisponível:", erro);
    cacheLife("minutes"); // falha passageira não fica dias no cache
    return null;
  }
}

export async function gerarPdf(rel: Relatorio): Promise<Buffer> {
  const [clube, png] = await Promise.all([lerClube(), escudoPng()]);
  const geradoEm = agora();

  return renderToBuffer(
    <Document title={`${rel.titulo} - ${rel.subtitulo}`} author={clube.nome} creator="Central da Diretoria">
      <Page size="A4" style={s.pagina}>
        <View style={s.topo}>
          {png ? (
            // eslint-disable-next-line jsx-a11y/alt-text -- Image do PDF não tem "alt"
            <Image src={{ data: Buffer.from(png), format: "png" }} style={s.escudo} />
          ) : (
            <View style={[s.escudo, s.escudoTexto]}>
              <Text>TEF</Text>
            </View>
          )}
          <View>
            <Text style={s.clube}>{clube.nome}</Text>
            <Text style={s.titulo}>{rel.titulo}</Text>
            <Text style={s.subtitulo}>{rel.subtitulo}</Text>
          </View>
        </View>

        {rel.resumo.length > 0 && (
          <View style={s.resumo}>
            {rel.resumo.map((r) => (
              <View key={r.rotulo} style={s.caixaResumo}>
                <Text style={s.rotuloResumo}>{r.rotulo}</Text>
                <Text style={s.valorResumo}>{r.valor}</Text>
              </View>
            ))}
          </View>
        )}

        {rel.tabelas.map((t) => (
          <TabelaPdf key={t.titulo} tabela={t} />
        ))}

        <View style={s.rodape} fixed>
          <Text>Gerado em {geradoEm}</Text>
          <Text render={({ pageNumber, totalPages }) => `Página ${pageNumber} de ${totalPages}`} />
        </View>
      </Page>
    </Document>,
  );
}
