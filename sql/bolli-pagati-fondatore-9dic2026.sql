-- 9 dic 2026 — «L'ho pagato» del bollo si fa dalla contabilita' sito
-- (gestionale-sito.html, voce «F24 e bollo»), non piu' dal pannello admin.
-- La pagina gira col login del fondatore: gli si apre la tabella bolli_pagati.
grant select, insert, update, delete on table public.bolli_pagati to authenticated;
drop policy if exists bolli_pagati_fondatore on public.bolli_pagati;
create policy bolli_pagati_fondatore on public.bolli_pagati
  for all to authenticated
  using (public.sono_il_fondatore())
  with check (public.sono_il_fondatore());
