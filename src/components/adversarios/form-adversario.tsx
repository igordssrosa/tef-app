"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Loader2 } from "lucide-react";
import { salvarAdversario } from "@/app/adversarios/actions";
import type { Adversario } from "@/lib/jogos/tipos";
import { Mensagem } from "@/components/mensagem";
import { Campo, classeCampo } from "@/components/form/campos";
import { SeletorFoto, type FotoEscolhida } from "@/components/membros/seletor-foto";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

/** Criar (sem `adversario`) ou editar um adversário, com escudo. */
export function FormAdversario({ adversario }: { adversario?: Adversario }) {
  const router = useRouter();
  const [nome, setNome] = useState(adversario?.nome ?? "");
  const [cidade, setCidade] = useState(adversario?.cidade ?? "");
  const [escudo, setEscudo] = useState<FotoEscolhida>({ tipo: "manter" });
  const [erro, setErro] = useState<string>();
  const [salvando, iniciar] = useTransition();

  function salvar(e: React.FormEvent) {
    e.preventDefault();
    setErro(undefined);
    if (!nome.trim()) {
      setErro("Informe o nome do time.");
      return;
    }
    const fd = new FormData();
    fd.set("dados", JSON.stringify({ nome: nome.trim(), cidade: cidade.trim() }));
    if (escudo.tipo === "nova") fd.set("escudo", escudo.arquivo);
    if (escudo.tipo === "remover") fd.set("remover_escudo", "1");

    iniciar(async () => {
      const resultado = await salvarAdversario(adversario?.id ?? null, fd);
      if ("erro" in resultado) {
        setErro(resultado.erro);
        return;
      }
      router.push("/adversarios");
    });
  }

  return (
    <form onSubmit={salvar} className="flex flex-col gap-5">
      <div className="flex flex-col gap-2">
        <Label>Escudo</Label>
        <SeletorFoto
          variante="escudo"
          urlAtual={adversario?.escudo_url ?? null}
          nome={nome}
          onChange={setEscudo}
        />
      </div>

      <Campo id="adversario-nome" rotulo="Nome do time">
        <Input
          id="adversario-nome"
          value={nome}
          onChange={(e) => setNome(e.target.value)}
          maxLength={60}
          autoComplete="off"
          className={classeCampo}
        />
      </Campo>

      <Campo id="adversario-cidade" rotulo="Cidade (opcional)">
        <Input
          id="adversario-cidade"
          value={cidade}
          onChange={(e) => setCidade(e.target.value)}
          maxLength={60}
          className={classeCampo}
        />
      </Campo>

      <Mensagem erro={erro} />

      <div className="flex gap-2">
        <Button
          variant="outline"
          className="h-11 flex-1"
          nativeButton={false}
          render={<Link href="/adversarios" />}
        >
          Cancelar
        </Button>
        <Button type="submit" className="h-11 flex-1" disabled={salvando}>
          {salvando && <Loader2 className="animate-spin" />}
          Salvar
        </Button>
      </div>
    </form>
  );
}
