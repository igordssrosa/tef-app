import { Cake, CalendarCheck, MessageCircle, NotebookPen, Wallet } from "lucide-react";
import { buscarMembroCompleto } from "@/lib/membros/dados";

/**
 * Dados pessoais do membro. Só é renderizado dentro de <SoDiretoria>,
 * e o banco (RLS) só entrega esses campos para a diretoria logada.
 */
export async function DadosPessoais({ id }: { id: string }) {
  const membro = await buscarMembroCompleto(id);
  if (!membro) return null;

  const idade = calcularIdade(membro.data_nascimento);
  const linkWhatsapp = linkDoWhatsapp(membro.telefone);

  return (
    <section className="flex flex-col gap-3 rounded-xl border bg-card p-4">
      <h2 className="text-sm font-semibold text-muted-foreground">
        Dados da diretoria
      </h2>
      <dl className="grid gap-3 text-sm sm:grid-cols-2">
        <Item icone={MessageCircle} rotulo="Telefone">
          {membro.telefone ? (
            linkWhatsapp ? (
              <a href={linkWhatsapp} target="_blank" rel="noopener noreferrer" className="text-primary underline-offset-4 hover:underline">
                {membro.telefone}
              </a>
            ) : (
              membro.telefone
            )
          ) : (
            "—"
          )}
        </Item>
        <Item icone={Cake} rotulo="Nascimento">
          {membro.data_nascimento
            ? `${formatarData(membro.data_nascimento)}${idade !== null ? ` (${idade} anos)` : ""}`
            : "—"}
        </Item>
        <Item icone={CalendarCheck} rotulo="No TEF desde">
          {membro.data_entrada ? formatarData(membro.data_entrada) : "—"}
        </Item>
        <Item icone={Wallet} rotulo="Mensalidade">
          {membro.isento_mensalidade ? "Isento" : "Paga mensalidade"}
        </Item>
      </dl>
      {membro.observacoes && (
        <div className="flex gap-2 border-t pt-3 text-sm">
          <NotebookPen className="mt-0.5 size-4 shrink-0 text-muted-foreground" />
          <p className="whitespace-pre-line">{membro.observacoes}</p>
        </div>
      )}
    </section>
  );
}

function Item({
  icone: Icone,
  rotulo,
  children,
}: {
  icone: typeof Cake;
  rotulo: string;
  children: React.ReactNode;
}) {
  return (
    <div className="flex gap-2">
      <Icone className="mt-0.5 size-4 shrink-0 text-muted-foreground" />
      <div>
        <dt className="text-xs text-muted-foreground">{rotulo}</dt>
        <dd>{children}</dd>
      </div>
    </div>
  );
}

/** "2000-05-31" → "31/05/2000" (sem passar por fuso horário). */
function formatarData(iso: string) {
  const [ano, mes, dia] = iso.split("-");
  return `${dia}/${mes}/${ano}`;
}

function calcularIdade(iso: string | null) {
  if (!iso) return null;
  const [ano, mes, dia] = iso.split("-").map(Number);
  const hoje = new Date();
  let idade = hoje.getFullYear() - ano;
  const fezAniversario =
    hoje.getMonth() + 1 > mes ||
    (hoje.getMonth() + 1 === mes && hoje.getDate() >= dia);
  if (!fezAniversario) idade--;
  return idade >= 0 && idade < 120 ? idade : null;
}

/** Telefone brasileiro → link do WhatsApp (adiciona o 55 se faltar). */
function linkDoWhatsapp(telefone: string | null) {
  const digitos = telefone?.replace(/\D/g, "") ?? "";
  if (digitos.length === 10 || digitos.length === 11) return `https://wa.me/55${digitos}`;
  if (digitos.length >= 12) return `https://wa.me/${digitos}`;
  return null;
}
