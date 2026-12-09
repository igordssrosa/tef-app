export { cn } from "cn"

/** Evita mandar ao banco um id que nem é UUID (o Postgres daria erro). */
export function ehUuid(id: string) {
  return /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id)
}

/** Ignora acentos e maiúsculas em buscas ("joao" acha "João"). */
export function normalizarTexto(texto: string) {
  return texto.normalize("NFD").replace(/\p{Diacritic}/gu, "").toLowerCase().trim()
}

/**
 * Gera um UUID v4 no navegador. Não usa crypto.randomUUID(): ele só existe
 * em endereço seguro (HTTPS ou localhost) e falha no celular testando pela
 * rede (http://192.168.x.x). crypto.getRandomValues funciona em qualquer um.
 */
export function novoUuid() {
  const b = crypto.getRandomValues(new Uint8Array(16))
  b[6] = (b[6] & 0x0f) | 0x40 // versão 4
  b[8] = (b[8] & 0x3f) | 0x80 // variante
  const h = Array.from(b, (x) => x.toString(16).padStart(2, "0")).join("")
  return `${h.slice(0, 8)}-${h.slice(8, 12)}-${h.slice(12, 16)}-${h.slice(16, 20)}-${h.slice(20)}`
}
