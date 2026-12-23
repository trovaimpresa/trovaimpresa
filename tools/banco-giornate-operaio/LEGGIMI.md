# Banco dell'app dell'operaio: giornate, timbratura, spese (23 dic 2026)

App vera (`gestionale-operatore.html`) e pagina vera del capo, con un database finto CON MEMORIA
(`attrezzo.js`: si puo' togliere la rete, rallentarla, far fallire un salvataggio).

    CHROME=<chrome> node tools/banco-giornate-operaio/giornate.js
    CHROME=<chrome> node tools/banco-giornate-operaio/spese-e-mezza.js
    CHROME=<chrome> node tools/banco-giornate-operaio/freccia-foto-rete.js
    CHROME=<chrome> node tools/banco-giornate-operaio/avvisi.js [server]
    CHROME=<chrome> node tools/banco-giornate-operaio/password.js
    CHROME=<chrome> node tools/banco-giornate-operaio/cantiere.js [server]
    CHROME=<chrome> node tools/banco-giornate-operaio/non-lavoro.js [server]    (il database: non-lavoro.sql)
    CHROME=<chrome> node tools/banco-giornate-operaio/materiale.js [server]     (il database: materiale.sql, Postgres in locale)

Servono in /home/claude/lib: `playwright@1.63.0 @supabase/supabase-js jspdf@2.5.1`.
Le foto vanno in `/tmp/foto-giornate` (o in `FOTO=`).
