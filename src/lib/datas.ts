/**
 * Datas e horários como vêm do banco ("2026-12-14", "16:30:00"),
 * formatados em português. Tudo em UTC de propósito: uma data sem hora
 * não pode "voltar um dia" por causa do fuso do servidor ou do celular.
 */

function paraDate(data: string) {
  return new Date(`${data}T12:00:00Z`);
}

/** "2026-12-14" → "dom., 14 de dez." */
export function dataCurta(data: string) {
  return paraDate(data).toLocaleDateString("pt-BR", {
    timeZone: "UTC",
    weekday: "short",
    day: "numeric",
    month: "short",
  });
}

/** "2026-12-14" → "domingo, 14 de dezembro de 2026" */
export function dataLonga(data: string) {
  return paraDate(data).toLocaleDateString("pt-BR", {
    timeZone: "UTC",
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  });
}

/** "2026-12-14" → "14/12/2026" */
export function dataNumerica(data: string) {
  return paraDate(data).toLocaleDateString("pt-BR", { timeZone: "UTC" });
}

/** "16:30:00" → "16h30"; "16:00:00" → "16h" */
export function horario(h: string | null) {
  if (!h) return null;
  const [hora, minuto] = h.split(":");
  return minuto === "00" ? `${Number(hora)}h` : `${Number(hora)}h${minuto}`;
}

/** Data de hoje no Brasil, no formato do banco ("2026-12-08"). */
export function hojeNoBrasil() {
  return new Date().toLocaleDateString("en-CA", { timeZone: "America/Sao_Paulo" });
}
