-- 30 nov 2026 — «Scrivi alle imprese»: il testo con le parole magiche
-- ([NOME], [CITTA]...) di un messaggio mandato a più imprese.
-- `messaggio` è il testo già riempito per quell'impresa; `modello` è quello
-- scritto da Alex, così «Modifica» a tutte rifà il testo di ognuna.
alter table public.supporto_messaggi add column if not exists modello text;
