-- =====================================================================
-- SEED: dados FICTÍCIOS para demonstração / portfólio
-- =====================================================================
-- ATENÇÃO: NÃO rode no banco de produção do TEF.
--
-- Use num projeto Supabase SEPARADO (de demo), depois de aplicar todas
-- as migrations (0001 a 0010). Rode inteiro no SQL Editor.
--
-- Trava de segurança: se o banco já tiver qualquer membro ou jogo, o
-- script para com erro e não grava nada.
--
-- Todos os nomes, apelidos e telefones abaixo são inventados.
-- =====================================================================

begin;   -- tudo ou nada: se der erro no meio, nada fica gravado

do $$
begin
  if exists (select 1 from public.membros) or exists (select 1 from public.jogos) then
    raise exception 'Este banco já tem dados. O seed só roda num projeto Supabase VAZIO (de demonstração).';
  end if;
end;
$$;


-- ---------------------------------------------------------------------
-- 1. Elenco (16 jogadores + 2 só da diretoria)
-- ---------------------------------------------------------------------
insert into public.membros
  (nome, apelido, eh_jogador, eh_diretor, cargo_diretoria, posicao, numero_camisa,
   data_nascimento, telefone, data_entrada, isento_mensalidade, ativo)
values
  ('Carlos Eduardo Mota',     'Cadu',      true,  true,  'Presidente', 'goleiro',  1,  '1988-03-14', '(11) 90000-0001', '2019-02-01', true,  true),
  ('Rafael Antunes',          'Rafinha',   true,  false, null,         'goleiro',  12, '1995-07-22', '(11) 90000-0002', '2022-05-10', false, true),
  ('Bruno Siqueira',          'Bruninho',  true,  false, null,         'zagueiro', 3,  '1992-11-02', '(11) 90000-0003', '2019-02-01', false, true),
  ('Diego Fontana',           'Fontana',   true,  false, null,         'zagueiro', 4,  '1990-01-30', '(11) 90000-0004', '2020-03-15', false, true),
  ('Marcos Vinícius Lopes',   'Marquinhos',true,  false, null,         'lateral',  2,  '1997-06-18', '(11) 90000-0005', '2021-01-20', false, true),
  ('Thiago Rezende',          'Thiaguinho',true,  false, null,         'lateral',  6,  '1999-09-09', '(11) 90000-0006', '2023-02-11', false, true),
  ('Felipe Andrade',          'Pipe',      true,  true,  'Tesoureiro', 'volante',  5,  '1991-04-27', '(11) 90000-0007', '2019-02-01', false, true),
  ('Gustavo Pereira',         'Guga',      true,  false, null,         'volante',  8,  '1996-12-12', '(11) 90000-0008', '2021-08-01', false, true),
  ('Lucas Medeiros',          'Luquinha',  true,  false, null,         'meia',     10, '1998-02-05', '(11) 90000-0009', '2020-03-15', false, true),
  ('André Carvalho',          'Dedé',      true,  false, null,         'meia',     7,  '1994-08-19', '(11) 90000-0010', '2022-01-08', false, true),
  ('João Pedro Ramos',        'JP',        true,  false, null,         'meia',     11, '2001-05-30', '(11) 90000-0011', '2024-02-03', false, true),
  ('Rodrigo Nunes',           'Digão',     true,  false, null,         'atacante', 9,  '1993-10-10', '(11) 90000-0012', '2019-02-01', false, true),
  ('Vinícius Batista',        'Vini',      true,  false, null,         'atacante', 99, '2000-03-03', '(11) 90000-0013', '2023-06-17', false, true),
  ('Paulo Henrique Costa',    'PH',        true,  false, null,         'atacante', 17, '1997-01-25', '(11) 90000-0014', '2022-09-12', false, true),
  ('Leandro Farias',          'Leleco',    true,  false, null,         'zagueiro', 13, '1989-07-07', '(11) 90000-0015', '2019-02-01', false, false), -- inativo
  ('Mateus Oliveira',         'Matheuzinho',true, false, null,         'meia',     20, '2002-11-21', '(11) 90000-0016', '2025-03-01', false, true),
  ('Sérgio Almeida',          'Serginho',  false, true,  'Diretor de futebol', null, null, '1975-05-05', '(11) 90000-0017', '2019-02-01', false, true),
  ('Roberto Dias',            'Betão',     false, true,  'Vice-presidente',    null, null, '1970-09-15', '(11) 90000-0018', '2019-02-01', false, true);


-- ---------------------------------------------------------------------
-- 2. Adversários e competições
-- ---------------------------------------------------------------------
insert into public.adversarios (nome, cidade) values
  ('Unidos da Vila',      'São Paulo'),
  ('Real Várzea',         'Guarulhos'),
  ('Estrela do Norte FC', 'São Paulo'),
  ('Juventude Leste',     'São Paulo'),
  ('Ponte Seca EC',       'Osasco'),
  ('Atlético Jardim',     'Santo André');

insert into public.competicoes
  (nome, temporada, tipo, organizador, data_inicio, data_fim, status, colocacao_final)
values
  ('Copa da Várzea 2025',            2025, 'copa',  'Liga Amadora Fictícia', '2025-08-01', '2025-11-30', 'finalizada',  'Vice-campeão'),
  ('Liga Amadora Zona Norte 2026',   2026, 'liga',  'Liga Amadora Fictícia', '2026-03-01', null,         'em_andamento', null),
  ('Festival de Inverno 2026',       2026, 'festival', null,                 '2026-07-12', '2026-07-12', 'finalizada',  'Campeão');


-- ---------------------------------------------------------------------
-- 3. Jogos
-- ---------------------------------------------------------------------
-- Os ids são buscados pelo nome (adversário / competição).
insert into public.jogos
  (data, horario, local, mando, adversario_id, tipo, competicao_id, fase, status,
   gols_pro, gols_contra, penaltis_pro, penaltis_contra)
select
  j.data::date, j.horario::time, j.local, j.mando,
  (select id from public.adversarios a where a.nome = j.adversario),
  j.tipo,
  (select id from public.competicoes c where c.nome = j.competicao),
  j.fase, j.status, j.gols_pro, j.gols_contra, j.pen_pro, j.pen_contra
from (values
  -- data,        hora,   local,                mando,    adversário,            tipo,       competição,                     fase,          status,       GP,   GC,   pen P, pen C
  ('2025-08-10', '09:00', 'Campo do Parque',    'casa',   'Unidos da Vila',      'oficial',  'Copa da Várzea 2025',          'Grupo A',     'realizado',  3,    1,    null::int, null::int),
  ('2025-08-24', '09:00', 'Arena Guarulhos',    'fora',   'Real Várzea',         'oficial',  'Copa da Várzea 2025',          'Grupo A',     'realizado',  2,    2,    null, null),
  ('2025-09-07', '10:00', 'Campo do Parque',    'casa',   'Estrela do Norte FC', 'oficial',  'Copa da Várzea 2025',          'Grupo A',     'wo_vitoria', null, null, null, null),
  ('2025-10-05', '09:00', 'Campo do Parque',    'casa',   'Juventude Leste',     'oficial',  'Copa da Várzea 2025',          'Quartas',     'realizado',  1,    1,    4,    3),
  ('2025-11-02', '09:00', 'Estádio Municipal',  'neutro', 'Ponte Seca EC',       'oficial',  'Copa da Várzea 2025',          'Semifinal',   'realizado',  2,    0,    null, null),
  ('2025-11-30', '10:00', 'Estádio Municipal',  'neutro', 'Atlético Jardim',     'oficial',  'Copa da Várzea 2025',          'Final',       'realizado',  1,    2,    null, null),
  ('2025-12-14', '09:00', 'Campo do Parque',    'casa',   'Real Várzea',         'amistoso', null,                           null,          'realizado',  5,    2,    null, null),
  ('2026-02-08', '09:00', 'Campo do Bairro',    'fora',   'Juventude Leste',     'amistoso', null,                           null,          'cancelado',  null, null, null, null),
  ('2026-03-08', '09:00', 'Campo do Parque',    'casa',   'Unidos da Vila',      'oficial',  'Liga Amadora Zona Norte 2026', 'Rodada 1',    'realizado',  2,    1,    null, null),
  ('2026-03-22', '09:00', 'Campo da Estrela',   'fora',   'Estrela do Norte FC', 'oficial',  'Liga Amadora Zona Norte 2026', 'Rodada 2',    'realizado',  0,    1,    null, null),
  ('2026-04-12', '09:00', 'Campo do Parque',    'casa',   'Ponte Seca EC',       'oficial',  'Liga Amadora Zona Norte 2026', 'Rodada 3',    'realizado',  4,    0,    null, null),
  ('2026-05-03', '09:00', 'Arena Guarulhos',    'fora',   'Real Várzea',         'oficial',  'Liga Amadora Zona Norte 2026', 'Rodada 4',    'wo_derrota', null, null, null, null),
  ('2026-07-12', '14:00', 'Clube de Campo',     'neutro', 'Atlético Jardim',     'oficial',  'Festival de Inverno 2026',     'Final',       'realizado',  3,    2,    null, null),
  ('2026-11-15', '09:00', 'Campo do Parque',    'casa',   'Juventude Leste',     'oficial',  'Liga Amadora Zona Norte 2026', 'Rodada 9',    'realizado',  2,    2,    null, null),
  ('2026-12-20', '09:00', 'Campo do Parque',    'casa',   'Atlético Jardim',     'oficial',  'Liga Amadora Zona Norte 2026', 'Rodada 10',   'agendado',   null, null, null, null),
  ('2027-01-10', '09:00', 'Campo do Bairro',    'fora',   'Unidos da Vila',      'amistoso', null,                           null,          'agendado',   null, null, null, null)
) as j(data, horario, local, mando, adversario, tipo, competicao, fase, status,
       gols_pro, gols_contra, pen_pro, pen_contra);


-- ---------------------------------------------------------------------
-- 4. Gols (a súmula)
-- ---------------------------------------------------------------------
-- Jogo identificado pela data; autor pelo apelido. Em alguns jogos ficam
-- gols "sem autor" de propósito (o app avisa "faltam X gols").
-- O trigger da Fase 4 confere: só jogo realizado e no máximo gols_pro.
-- O gatilho "gols_validar" exige alguém da diretoria logado, e no SQL
-- Editor ninguém está logado. Por isso ele fica desligado SÓ durante este
-- insert (os dados abaixo já respeitam as regras) e é religado logo depois.
alter table public.gols disable trigger gols_validar;

insert into public.gols (jogo_id, membro_id, tipo, minuto)
select
  (select id from public.jogos jg where jg.data = g.data::date),
  (select id from public.membros m where m.apelido = g.apelido),
  g.tipo,
  g.minuto
from (values
  ('2025-08-10', 'Digão',      'normal',  12),
  ('2025-08-10', 'Digão',      'normal',  40),
  ('2025-08-10', 'Luquinha',   'falta',   65),
  ('2025-08-24', 'Vini',       'normal',  20),
  ('2025-08-24', 'Digão',      'penalti', 78),
  ('2025-10-05', 'Dedé',       'normal',  55),
  ('2025-11-02', 'Digão',      'normal',  33),
  ('2025-11-02', null,         'contra_a_favor', 71),
  ('2025-11-30', 'Luquinha',   'normal',  88),
  ('2025-12-14', 'PH',         'normal',  5),
  ('2025-12-14', 'PH',         'normal',  18),
  ('2025-12-14', 'Vini',       'normal',  44),
  ('2025-12-14', 'Guga',       'normal',  60),   -- 4 de 5: falta 1 sem autor
  ('2026-03-08', 'Digão',      'normal',  25),
  ('2026-03-08', 'JP',         'normal',  80),
  ('2026-04-12', 'Vini',       'normal',  9),
  ('2026-04-12', 'Vini',       'normal',  37),
  ('2026-04-12', 'Fontana',    'normal',  52),
  ('2026-04-12', 'Luquinha',   'penalti', 70),
  ('2026-07-12', 'Matheuzinho','normal',  15),
  ('2026-07-12', 'Digão',      'normal',  48),
  ('2026-07-12', 'Dedé',       'falta',   59),
  ('2026-11-15', 'Vini',       'normal',  30)    -- 1 de 2: falta 1 sem autor
) as g(data, apelido, tipo, minuto)
order by g.data, g.minuto;

alter table public.gols enable trigger gols_validar;


-- ---------------------------------------------------------------------
-- 5. Mensalidades (outubro a dezembro de 2026)
-- ---------------------------------------------------------------------
-- Um registro por jogador ativo e por mês; isentos entram como "isento".
-- Outubro e novembro quase todos pagos; dezembro com pendentes.
insert into public.mensalidades
  (membro_id, competencia, valor, status, data_pagamento, forma_pagamento)
select
  x.membro_id,
  x.competencia,
  20.00,
  x.status,
  -- A regra do banco: pago tem data e forma; pendente e isento não têm.
  case when x.status = 'pago' then x.competencia + 5 end,
  case when x.status = 'pago' then (case when x.numero_camisa % 3 = 0 then 'dinheiro' else 'pix' end) end
from (
  select
    m.id as membro_id,
    m.numero_camisa,
    mes.competencia,
    case
      when m.isento_mensalidade then 'isento'
      when mes.competencia < '2026-12-01' and m.apelido <> 'JP' then 'pago'
      when m.apelido in ('Cadu', 'Pipe', 'Digão', 'Luquinha', 'Vini', 'Guga') then 'pago'
      else 'pendente'
    end as status
  from public.membros m
  cross join (values ('2026-10-01'::date), ('2026-11-01'::date), ('2026-12-01'::date)) as mes(competencia)
  where m.eh_jogador and m.ativo
) as x;

commit;
