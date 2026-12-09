-- 9 dic 2026 — Pannello admin, voce «Marche da bollo».
-- Le fatture di Alex (info@trovaimpresa.com) con il bollo da 2 € e, per ogni
-- trimestre, se il bollo e' gia' stato pagato con l'F24.
-- Si legge e si scrive SOLO da admin-avvisi.js col service role.
create table if not exists public.bolli_pagati (
  anno int not null,
  trimestre int not null check (trimestre between 1 and 4),
  pagato_il timestamptz not null default now(),
  primary key (anno, trimestre)
);
alter table public.bolli_pagati enable row level security;   -- nessuna policy: solo service role

create or replace function public.admin_bolli()
returns jsonb language sql stable security definer
set search_path to 'public', 'pg_catalog'
as $$
  select jsonb_build_object(
    'fatture', coalesce((
      select jsonb_agg(jsonb_build_object(
               'anno', extract(year from f.data)::int,
               'trimestre', extract(quarter from f.data)::int,
               'numero', f.numero, 'data', f.data, 'cliente', f.cli_nome,
               'bollo', f.bollo, 'sdi', f.sdi_stato)
             order by f.data desc, f.numero desc)
        from public.gest_fatture f
        join auth.users u on u.id = f.user_id
       where lower(u.email) = 'info@trovaimpresa.com'
         and coalesce(f.bollo, 0) > 0
         and f.eliminato_il is null
         and f.numero is not null
         and coalesce(f.tipo, 'fattura') <> 'nota_credito'), '[]'::jsonb),
    'pagati', coalesce((select jsonb_agg(jsonb_build_object('anno', anno, 'trimestre', trimestre, 'pagato_il', pagato_il))
                          from public.bolli_pagati), '[]'::jsonb));
$$;
revoke all on function public.admin_bolli() from public, anon, authenticated;
grant execute on function public.admin_bolli() to service_role;
revoke all on table public.bolli_pagati from anon, authenticated;
