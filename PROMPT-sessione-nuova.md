# Sessione nuova su TrovaImpresa — come si parte

1. Leggi `CLAUDE.md` (è corto: come si clona, si prova, si pubblica, le regole,
   le trappole, l'indice della storia) e `LAVORI-APERTI.md` (solo i lavori aperti).
2. Clona in nuvola come dice CLAUDE.md, sezione 1 (`add_repo` con push →
   `/home/claude/trovaimpresa`, o `/home/claude/ti-push` se è occupato).
3. Per il PERCHÉ di una cosa: `grep -n "parola" docs/storia/*.md STORIA-2026.md`.
   Non leggere i file della storia interi.
4. A fine lavoro: il racconto va in `docs/storia/<argomento>.md`, NON in fondo a
   CLAUDE.md (lì al massimo una riga: una trappola o una regola nuova).
   Le voci chiuse escono da `LAVORI-APERTI.md`.
5. Prompt per la chat dopo (skill `prompt-a-catena`), con dentro la regola intera.
