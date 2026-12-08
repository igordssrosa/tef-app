import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { ehRotaPrivada } from "@/lib/rotas";

/**
 * Roda a cada requisição:
 * 1. Renova a sessão do Supabase (cookies de login).
 * 2. Rotas privadas sem login → manda para /login?next=<rota>.
 * 3. Quem já está logado e abre /login → manda para o início.
 *
 * Atenção: isto é só a primeira barreira. Cada página/ação privada checa a
 * sessão de novo no servidor, e o banco protege os dados com RLS.
 */
export async function updateSession(request: NextRequest) {
  let response = NextResponse.next({ request });

  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!,
    {
      cookies: {
        getAll() {
          return request.cookies.getAll();
        },
        setAll(cookiesToSet, headers) {
          cookiesToSet.forEach(({ name, value }) =>
            request.cookies.set(name, value),
          );
          response = NextResponse.next({ request });
          cookiesToSet.forEach(({ name, value, options }) =>
            response.cookies.set(name, value, options),
          );
          Object.entries(headers ?? {}).forEach(([key, value]) =>
            response.headers.set(key, value),
          );
        },
      },
    },
  );

  // Não coloque código entre createServerClient e getClaims():
  // é aqui que o token expirado é renovado.
  const { data } = await supabase.auth.getClaims();
  const logado = Boolean(data?.claims);

  const { pathname, search } = request.nextUrl;

  if (!logado && ehRotaPrivada(pathname)) {
    const url = request.nextUrl.clone();
    url.pathname = "/login";
    url.search = `?next=${encodeURIComponent(pathname + search)}`;
    return redirecionarMantendoCookies(url, response);
  }

  if (logado && pathname === "/login") {
    const url = request.nextUrl.clone();
    url.pathname = "/";
    url.search = "";
    return redirecionarMantendoCookies(url, response);
  }

  return response;
}

/** Redireciona sem perder os cookies de sessão que acabaram de ser renovados. */
function redirecionarMantendoCookies(url: URL, origem: NextResponse) {
  const redirect = NextResponse.redirect(url);
  origem.cookies.getAll().forEach((cookie) => redirect.cookies.set(cookie));
  return redirect;
}
