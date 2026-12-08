export { cn } from "cn"

/** Evita mandar ao banco um id que nem é UUID (o Postgres daria erro). */
export function ehUuid(id: string) {
  return /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id)
}

/** Ignora acentos e maiúsculas em buscas ("joao" acha "João"). */
export function normalizarTexto(texto: string) {
  return texto.normalize("NFD").replace(/\p{Diacritic}/gu, "").toLowerCase().trim()
}
