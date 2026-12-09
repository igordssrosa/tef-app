"use client";

import { useState, useTransition } from "react";
import { Loader2, Save, Trash2, UserPlus } from "lucide-react";
import type { Papel } from "@/lib/sessao";
import { DESCRICAO_PAPEL, PAPEIS, ROTULO_PAPEL, type Usuario } from "@/lib/clube/tipos";
import { alterarUsuario, criarUsuario, removerUsuario } from "./actions";
import { chamarAcao } from "./chamar-acao";
import { Campo, Secao, classeCampo, classeSelect } from "@/components/form/campos";
import { Mensagem } from "@/components/mensagem";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  AlertDialog,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";

type OpcaoMembro = { id: string; nome: string };

/** Usuários da diretoria: quem tem login, com qual papel. Só admin vê. */
export function Usuarios({
  usuarios,
  membros,
  meuId,
}: {
  usuarios: Usuario[];
  membros: OpcaoMembro[];
  meuId: string;
}) {
  return (
    <Secao titulo="Usuários da diretoria" dica={`${usuarios.length}`}>
      <ul className="flex flex-col divide-y">
        {usuarios.map((u) => (
          // key com papel/membro: depois de salvar, o item volta "limpo".
          <ItemUsuario
            key={`${u.id}-${u.papel}-${u.membro_id}`}
            usuario={u}
            membros={membros}
            souEu={u.id === meuId}
          />
        ))}
      </ul>
      <NovoUsuario membros={membros} />
    </Secao>
  );
}

function SeletorMembro({
  id,
  valor,
  membros,
  onChange,
  disabled,
}: {
  id: string;
  valor: string;
  membros: OpcaoMembro[];
  onChange: (v: string) => void;
  disabled?: boolean;
}) {
  return (
    <select
      id={id}
      className={classeSelect}
      value={valor}
      onChange={(e) => onChange(e.target.value)}
      disabled={disabled}
    >
      <option value="">Nenhum</option>
      {membros.map((m) => (
        <option key={m.id} value={m.id}>
          {m.nome}
        </option>
      ))}
    </select>
  );
}

function SeletorPapel({
  id,
  valor,
  onChange,
  disabled,
}: {
  id: string;
  valor: Papel;
  onChange: (v: Papel) => void;
  disabled?: boolean;
}) {
  return (
    <select
      id={id}
      className={classeSelect}
      value={valor}
      onChange={(e) => onChange(e.target.value as Papel)}
      disabled={disabled}
    >
      {PAPEIS.map((p) => (
        <option key={p} value={p}>
          {ROTULO_PAPEL[p]}
        </option>
      ))}
    </select>
  );
}

function ItemUsuario({
  usuario,
  membros,
  souEu,
}: {
  usuario: Usuario;
  membros: OpcaoMembro[];
  souEu: boolean;
}) {
  const [papel, setPapel] = useState<Papel>(usuario.papel);
  const [membroId, setMembroId] = useState(usuario.membro_id ?? "");
  const [pendente, iniciar] = useTransition();
  const [resultado, setResultado] = useState<{ erro?: string; ok?: string }>({});
  const [confirmar, setConfirmar] = useState(false);

  const mudou = papel !== usuario.papel || membroId !== (usuario.membro_id ?? "");
  // Se o membro ligado ficou inativo, ele não está na lista: mostra mesmo assim.
  const opcoes =
    usuario.membro_id && !membros.some((m) => m.id === usuario.membro_id)
      ? [...membros, { id: usuario.membro_id, nome: usuario.membro_nome ?? "Membro inativo" }]
      : membros;

  function salvar() {
    setResultado({});
    iniciar(async () => {
      setResultado(await chamarAcao(() => alterarUsuario({ id: usuario.id, papel, membroId })));
    });
  }

  function remover() {
    setResultado({});
    iniciar(async () => {
      setResultado(await chamarAcao(() => removerUsuario(usuario.id)));
      setConfirmar(false);
    });
  }

  return (
    <li className="flex flex-col gap-3 py-4 first:pt-0">
      <div className="flex flex-wrap items-center gap-2">
        <span className="min-w-0 break-all font-medium">{usuario.email}</span>
        {souEu && <Badge variant="secondary">você</Badge>}
        {!usuario.ultimo_acesso && <Badge variant="outline">convite pendente</Badge>}
      </div>

      <div className="grid grid-cols-2 gap-3">
        <Campo id={`papel-${usuario.id}`} rotulo="Papel">
          <SeletorPapel
            id={`papel-${usuario.id}`}
            valor={papel}
            onChange={setPapel}
            disabled={souEu || pendente}
          />
        </Campo>
        <Campo id={`membro-${usuario.id}`} rotulo="Pessoa do elenco">
          <SeletorMembro
            id={`membro-${usuario.id}`}
            valor={membroId}
            membros={opcoes}
            onChange={setMembroId}
            disabled={souEu || pendente}
          />
        </Campo>
      </div>

      {souEu ? (
        <p className="text-xs text-muted-foreground">
          Você não pode mudar o próprio papel nem se remover. Outro admin pode.
        </p>
      ) : (
        <div className="flex flex-wrap items-center gap-2">
          {mudou && (
            <Button className="h-11" onClick={salvar} disabled={pendente}>
              {pendente ? <Loader2 className="animate-spin" /> : <Save />}
              Salvar
            </Button>
          )}
          <AlertDialog open={confirmar} onOpenChange={setConfirmar}>
            <AlertDialogTrigger
              render={<Button variant="ghost" className="text-destructive" disabled={pendente} />}
            >
              <Trash2 />
              Remover acesso
            </AlertDialogTrigger>
            <AlertDialogContent>
              <AlertDialogHeader>
                <AlertDialogTitle>Remover o acesso de {usuario.email}?</AlertDialogTitle>
                <AlertDialogDescription>
                  A pessoa não consegue mais entrar no app. Jogos, gols e pagamentos que ela
                  registrou continuam salvos.
                </AlertDialogDescription>
              </AlertDialogHeader>
              <AlertDialogFooter>
                <AlertDialogCancel disabled={pendente}>Cancelar</AlertDialogCancel>
                <Button variant="destructive" onClick={remover} disabled={pendente}>
                  {pendente && <Loader2 className="animate-spin" />}
                  Remover
                </Button>
              </AlertDialogFooter>
            </AlertDialogContent>
          </AlertDialog>
        </div>
      )}
      <Mensagem erro={resultado.erro} ok={resultado.ok} />
    </li>
  );
}

function NovoUsuario({ membros }: { membros: OpcaoMembro[] }) {
  const [aberto, setAberto] = useState(false);
  const [email, setEmail] = useState("");
  const [papel, setPapel] = useState<Papel>("diretor");
  const [membroId, setMembroId] = useState("");
  const [senha, setSenha] = useState("");
  const [pendente, iniciar] = useTransition();
  const [resultado, setResultado] = useState<{ erro?: string; ok?: string }>({});

  function criar(e: React.FormEvent) {
    e.preventDefault();
    setResultado({});
    iniciar(async () => {
      const r = await chamarAcao(() => criarUsuario({ email, papel, membroId, senha }));
      setResultado(r);
      if (r.ok) {
        setEmail("");
        setSenha("");
        setMembroId("");
        setPapel("diretor");
      }
    });
  }

  if (!aberto) {
    return (
      <div className="flex flex-col gap-2 border-t pt-4">
        <Mensagem erro={resultado.erro} ok={resultado.ok} />
        <Button variant="outline" className="h-11" onClick={() => setAberto(true)}>
          <UserPlus />
          Dar acesso a alguém
        </Button>
      </div>
    );
  }

  return (
    <form onSubmit={criar} className="flex flex-col gap-4 border-t pt-4">
      <h3 className="font-semibold">Novo acesso</h3>
      <Campo id="novo-email" rotulo="E-mail">
        <Input
          id="novo-email"
          type="email"
          inputMode="email"
          autoComplete="off"
          className={classeCampo}
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          required
        />
      </Campo>
      <div className="grid grid-cols-2 gap-3">
        <Campo id="novo-papel" rotulo="Papel" dica={DESCRICAO_PAPEL[papel]}>
          <SeletorPapel id="novo-papel" valor={papel} onChange={setPapel} />
        </Campo>
        <Campo id="novo-membro" rotulo="Pessoa do elenco" dica="Opcional">
          <SeletorMembro
            id="novo-membro"
            valor={membroId}
            membros={membros}
            onChange={setMembroId}
          />
        </Campo>
      </div>
      <Campo
        id="novo-senha"
        rotulo="Senha provisória (opcional)"
        dica="Vazia: a pessoa recebe um convite por e-mail. Preenchida: o login já fica pronto e você passa a senha para ela (que pode trocar depois em “Trocar senha”)."
      >
        <Input
          id="novo-senha"
          type="text"
          autoComplete="off"
          className={classeCampo}
          value={senha}
          onChange={(e) => setSenha(e.target.value)}
          minLength={8}
        />
      </Campo>
      <Mensagem erro={resultado.erro} ok={resultado.ok} />
      <div className="flex gap-2">
        <Button type="submit" className="h-11" disabled={pendente}>
          {pendente ? <Loader2 className="animate-spin" /> : <UserPlus />}
          {senha ? "Criar acesso" : "Enviar convite"}
        </Button>
        <Button
          type="button"
          variant="ghost"
          className="h-11"
          onClick={() => {
            setAberto(false);
            setResultado({});
          }}
          disabled={pendente}
        >
          Cancelar
        </Button>
      </div>
    </form>
  );
}
