# Far trovare a Google i siti delle imprese — guida a clic (6 dic 2026)

Cosa fa il sito da solo: ogni sito acceso ha `robots.txt` e `sitemap.xml`
(scritti da `netlify/edge-functions/sito-host.js`), e c'e' l'elenco unico
`https://trovaimpresa.com/sitemap-siti.xml` (scritto dalla funzione SQL `sito_elenco()`).
Google, da solo, impiega settimane. Questa guida lo fa muovere subito.
I nomi dei pulsanti di Google possono cambiare un poco: cerca quello che somiglia.

## PARTE A — Un sito STAR (esempio: admintrovaimpresa.it)
Si fa una volta per ogni Star. Serve l'accesso ad Aruba (il .it e' li').

1. Apri https://search.google.com/search-console e entra con info@trovaimpresa.com.
2. In alto a sinistra clicca il nome della proprieta' → **Aggiungi proprieta'**.
3. Nella casella grande a SINISTRA («Dominio») scrivi `admintrovaimpresa.it` → **Continua**.
4. Compare una riga lunga che inizia con `google-site-verification=`. Clicca **Copia**.
5. Apri Aruba → Domini → il dominio → **Gestione DNS** → **Aggiungi record**.
6. Tipo **TXT**, nome/host **@** (o lascia vuoto), valore = quello copiato → **Salva**.
7. Torna su Google, clicca **Verifica**. Se dice «non ancora», aspetta 10 minuti e riprova.
   Deve comparire «Proprieta' verificata».
8. Menu a sinistra → **Sitemap**. Nella casella scrivi `https://www.admintrovaimpresa.it/sitemap.xml` → **Invia**.
   Deve comparire «Operazione riuscita».
9. In alto, nella barra di ricerca, incolla `https://www.admintrovaimpresa.it/` → Invio →
   **Richiedi indicizzazione**. Aspetta 1-2 minuti.

Dopo 2-7 giorni scrivi su Google `site:www.admintrovaimpresa.it`: deve comparire il sito.
Se non compare dopo 2 settimane, dimmelo.

## PARTE B — Tutti i siti BASE (nome.trovaimpresa.com), una volta sola
**B1. Mettere il Worker nuovo** (cosi' ogni Base ha il suo robots.txt e sitemap.xml)
1. Apri https://dash.cloudflare.com → **Workers e Pages** → `trovaimpresa-sottodomini`.
2. **Modifica codice**. Seleziona TUTTO (Ctrl+A) e incolla il codice che trovi in
   `docs/cloudflare-sottodomini.md` (blocco grigio, e' gia' quello nuovo).
3. **Distribuisci**. Deve dire «distribuito».
4. Prova: apri `https://NOME.trovaimpresa.com/robots.txt` (con un nome vero): deve
   scrivere `Sitemap: https://NOME.trovaimpresa.com/sitemap.xml` (non l'elenco lungo della home).

**B2. Dire a Google dell'elenco unico**
1. Search Console → **Aggiungi proprieta'** → casella «Dominio» → `trovaimpresa.com` → **Continua**.
   (Se c'e' gia' la proprieta' trovaimpresa.com in modalita' «Dominio», salta al punto 4.)
2. Copia la riga `google-site-verification=…`.
3. Cloudflare → `trovaimpresa.com` → **DNS** → **Aggiungi record** → TIPO TXT, nome `@`,
   valore = la riga → Salva. Torna su Google → **Verifica**.
4. Menu **Sitemap** → scrivi `sitemap-siti.xml` → **Invia**.
5. Questa proprieta' «Dominio» copre anche tutti i sottodomini: non serve aggiungerli uno per uno.

## Cosa dire a un'impresa Star
«Il tuo sito e' gia' pronto per Google. Per averlo piu' veloce posso aggiungerlo io:
mi serve solo che il dominio sia nel mio Aruba.» (Il .it e' registrato a mano da noi, quindi la Parte A la facciamo noi.)
