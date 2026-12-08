# Central da Diretoria — TEF Futebol Clube

App web (mobile-first) para a diretoria do TEF FC: jogos, competições, elenco, estatísticas e mensalidades.
Especificação: [`PLANO-TEF.md`](./PLANO-TEF.md).

## Rodar localmente

```bash
npm install
cp .env.example .env.local   # preencha com a URL e a publishable key do Supabase
npm run dev                  # http://localhost:3000
```

Stack: Next.js 16 · TypeScript · Tailwind · shadcn/ui · Supabase · Vercel.
