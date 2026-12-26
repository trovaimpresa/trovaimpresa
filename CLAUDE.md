# Memoria progetto — TrovaImpresa

> ⛔ **SFOLTITO IL 29 NOVEMBRE 2026** (era →4.963← righe: ogni chat nuova si
> riempiva prima di cominciare). Qui sta SOLO quello che serve sempre.
> La storia (perché una cosa è fatta così, giorno per giorno) sta in
> **`docs/storia/`** e in **`STORIA-2026.md`**: non si legge all'inizio, si cerca
> con `grep` quando serve. L'**INDICE** in fondo dice dove sta ogni argomento.
> ⛔ Regola per chi scrive qui: niente diario. Il racconto di una sessione va in
> `docs/storia/<argomento>.md`; qui si aggiunge al massimo UNA riga
> (una trappola nuova o una regola nuova). Tenerlo sotto le →400← righe.

TrovaImpresa (trovaimpresa.com): marketplace italiano che collega clienti con
imprese edili, artigiani, professionisti tecnici e negozi in →106← città, più un
**gestionale** gratuito con AI (si pagano i pacchetti di crediti/messaggi).
Fondatore e unico sviluppatore: Alessio Pinto («Alex»), non tecnico di
formazione, legge con fatica → risposte corte, passi numerati, numeri tra →←.

---

## 1. Come si comincia una sessione

1. **Clone in nuvola** (è qui che si lavora e da qui si pubblica):
   `add_repo` → `trovaimpresa/trovaimpresa` con accesso **push**, poi
   `git clone --depth 1 https://github.com/trovaimpresa/trovaimpresa /home/claude/trovaimpresa`
   (timeout lungo, ~10 min). Se `/home/claude/trovaimpresa` è occupato da un'altra
   sessione → clonare in `/home/claude/ti-push`. Se `add_repo` con push viene
   rifiutato: si lavora in un clone pubblico e si chiede ad Alex il permesso
   («pubblica»), poi si riprova.
2. **Leggere** `LAVORI-APERTI.md` (corto: solo i lavori aperti).
3. **I banchi di prova anche dal telefono** (dal 19 dic 2026): stanno nel repo
   PRIVATO `trovaimpresa/trovaimpresa-prove`. `add_repo` (push), clone in
   `/home/claude/trovaimpresa-prove`, poi
   `cp -r /home/claude/trovaimpresa-prove/prove-claude /home/claude/trovaimpresa/`.
   Se un banco cambia, si aggiorna anche lì. Niente chiavi segrete in quel repo.
   **La cartella di Alex** sul suo PC: `C:\Users\Utente\Downloads\trovaimpresa`
   (in Cowork `$HOME/mnt/trovaimpresa`). Serve per i banchi in `prove-claude/`
   (in `.gitignore`: NON c'è nel clone) e per allinearla dopo il push.
   ⛔ Se non è collegata si chiede l'accesso a QUELLA cartella, non si cerca in giro.
4. **Il modello**: Sonnet 5.5 per lavori ripetitivi e codice semplice, Opus 5.5
   per i difficili; se Claude si impunta, si ferma e dice di passare a Fable
   (skill `scegli-modello`).
5. Un lavoro = una chat. A lavoro finito: prompt per la chat dopo (skill
   `prompt-a-catena`), in un blocco di codice, con dentro la regola intera.

## 2. Come si prova (prima di dire «fatto»)

- **Banco del gestionale** (nel repo): `node tools/banco-gestionale.js app`
  (~8 min) dopo OGNI modifica a gestionale, app operaio o noleggio. Deve dire
  ZERO difetti (o le stesse rosse di prima, dette ad Alex).
- **Banchi fissi** (solo nella cartella di Alex, `prove-claude/banchi-fissi/`):
  `gira-conti.sh` · `gira-computo.sh` · `gira-assistenza-ai.sh` ·
  `gira-pagine.sh` · `gira-fascia.sh`. Gli zip con la data in `prove-claude/`
  sono storia, non strumenti.
- **Foto prima di toccare i file** per tutto ciò che si vede: computer (1920 e
  1440) E telefono (375), con il finto Supabase
  (`prove-claude/banchi-fissi/computo/finto-impresa.js`) e
  `prove-claude/attrezzi/anteprima.js`:
  `node anteprima.js <sito> gestionale-app.html 1920 1080 out.png "<codice>"`.
  PDF veri: `attrezzi/anteprima-pdf.js` (jsPDF da `/home/claude/lib`).
  I file veri si toccano solo dopo l'ok di Alex sulla foto.
- **Prova sulla pagina vera** prima del push: rimettere le funzioni nuove con
  `fn.toString()` + sostituzione (`sb` è `const`).
- **Collaudo dal vivo DOPO il push** su trovaimpresa.com (computer e 375 px).
  ⛔ Niente «non provato dal vivo» per pigrizia: le prove si fanno davvero.
  Dati di prova creati sul database vero → cancellati a fine prova.
- Il microfono nel browser dell'app è bloccato: la voce si prova con
  `window.gestParla(testo)`; la voce vera la prova Alex dal telefono.
- Misure di velocità in Chrome vero, mai nel browser dentro l'app.
- Skill di controllo: `collaudo-obbligatorio`, `conti-tornano`,
  `assistenza-ai-e-computo`, `pagine-nel-browser`, `grafica-uguale`.

## 3. Come si pubblica

1. `git fetch` prima di tutto: altre sessioni pubblicano in parallelo.
   Rebase sull'ultimo `origin/main` (solo i propri commit).
2. `node tools/controllo-push.js` PRIMA del commit (ferma i file rotti; il
   16 ott ha fermato un push che avrebbe rotto Netlify).
3. **Il push lo fa Claude** dal clone in nuvola, solo dopo che Alex ha scritto
   **«pubblica»** (senza, il sistema rifiuta). Lavori raggruppati, pochi push.
   Push da clone poco profondo: `git -c push.negotiate=true push origin main`.
4. **Ogni push su `main` pubblica e costa →15← crediti Netlify.** Un push con
   solo `.md`, `docs/`, `.sql`, `.gitignore` NON va in build (riga `ignore` in
   `netlify.toml`): non costa crediti.
   Il cancello `#pubblica` nel messaggio fu tolto il 16 nov: non rimetterlo.
5. Dopo il push: controllare su Netlify che la pubblicazione sia **riuscita**,
   poi collaudo sul sito vero, poi «fatto» (con i numeri del commit tra →←).
6. **Allineare la cartella di Alex**: `device_request_delete_permission` sulla
   cartella, poi `git fetch`, `git update-ref refs/heads/main origin/main`,
   `git read-tree origin/main`, `git checkout origin/main -- <file cambiati>`.
   ⛔ Nella sua cartella i file sono CRLF, il repo LF: mai `git add -A` da lì.
   ⛔ Mai git «di lettura» (`status`, `log`) dal ponte senza permesso di
   cancellazione: crea `.git/index.lock` che poi blocca i commit di Alex.
7. Tornare indietro: col numero del commit, mai `HEAD~1`.

## 4. Regole fisse (non si sgarra)

- **Prima di costruire, chiedere se serve**: «un'impresa smetterebbe di pagare
  se questa cosa non ci fosse?». E per fogli/stampe: «lo porteresti in riunione?».
- **Prima di costruire, guardare se c'è già** (in TUTTI i file js) e prima di
  riaprire una decisione cercare se è già scritta (memoria, `docs/storia/`).
- **Finestre**: mai `openSheet()` piccola per form o schede nuove → sempre
  `openSheetGrande()` a due colonne (`sh-cols`/`sh-col`/`sh-b`/`sh-tit`).
  Controllo: `grep openSheet(`.
- **Domande e avvisi**: mai `confirm()`/`alert()` nel gestionale → `await
  tiChiedi(testo,{si,no,rosso})`, `tiAvviso()`, `tiSpunta()` (`js/ti-finestra.js`).
  ⛔ `gconfirm()` restituisce una Promise: sempre `await`, dentro `async`.
- **Tono del sito pubblico**: il sito non parla di Alessio (nome solo nel footer).
  Parla di cosa riceve l'impresa. Le imprese non «cercano lavoro»: è
  TrovaImpresa che regala una vetrina. Vietato: «cerchi lavoro», «hai bisogno
  di clienti», «riempi l'agenda», «imprese in difficoltà».
- Nei testi firmati da Alex **mai «faccio il muratore»**.
- **Grafica**: grande e ben visibile (schermo 1920), stessa misura di loghi e
  pubblicità su tutte le pagine, allineati alla stessa colonna; niente testo
  sotto i →13← px (meglio 14). Si misura, non si va a occhio. Copiare da una
  pagina che esiste (skill `stessa-forma`, `grafica-uguale`).
- **Niente spiegazioni addosso** a cose che si capiscono da sole.
- **Elenchi**: in cima sempre le ULTIME cose salvate.
- **Il colore sta solo dove c'è anche la parola** (rosso = c'è da fare).
- **Le modifiche al gestionale valgono per tutti i gestionali**: impresa,
  artigiano, studio tecnico (e noleggio/negozio dove serve) — replicare.
- **L'AI non scrive mai nel database**: riempie il modulo, salva l'utente.
- **Il testo del prezzario/computo non è nostro**: non si riscrive.
- **I prezzi delle guide sono quelli veri di Alex**, mai inventati (skill `guide-prezzi`).
- **Non riempire pagine con imprese prese da fuori**; niente pagine vuote
  mestiere+città (dal 4 nov esistono solo quelle con imprese).
- Decisioni ferme di Alex (non riproporre): niente commenti fra imprese in
  Galleria; clienti doppi NON si uniscono; Riepilogo coi suoi 16 riquadri;
  niente collaudo dal vivo del pagamento Stripe (commissioni buttate).
- Una cosa chiusa si toglie da `LAVORI-APERTI.md` lo stesso giorno.

## 5. Dove sta cosa

**Repo** `trovaimpresa/trovaimpresa`, branch `main` · Netlify (sito trovaimpresa.com,
`NODE_VERSION = "22"` in `netlify.toml`) · Supabase progetto `nacvrsgkyfavykxjxszu`.
⛔ `@supabase/supabase-js` **bloccato a 2.39.8** (le nuove rompono le functions:
«native WebSocket not found»). Non sbloccare.

- **Pagine**: ~→680← `.html` nella radice. Le principali: `index.html` ·
  `gestionale-app.html` (gestionale impresa/artigiano/studio: la faccia la
  decide il ruolo, `?vedi=impresa|professionista`) · `gestionale-noleggio.html` ·
  `gestionale-operatore.html` (app dell'operaio/collaboratore) ·
  `gestionale.html` (pagina che vende il gestionale, indirizzo `/gestionale`) ·
  `pannello-impresa|artigiano|professionisti|negozio|candidato.html` ·
  `profilo-impresa.html` (scheda pubblica) · `admin.html` · `preventivo-cliente.html`
  (link «Invia al cliente») · `lavoro-edilizia.html` · pagine `gestionale-<mestiere>.html` (SEO).
- **`js/`** (~→220← file): il gestionale ne carica tanti. L'elenco vero:
  `grep -o '<script[^>]*src="/js/[a-z0-9-]*\.js"' gestionale-app.html`.
  Pezzi chiave: `ti-finestra.js` (caricato per primo) · `gest-chat.js` (chat AI) ·
  `ai-integrazione.js` (`AI.*`) · `gest-computo*.js` · `gest-fatture.js` (al primo uso; i conti sempre carichi in `gest-fatture-conti.js`) ·
  `gest-giornate.js` (`giorGruppi`: cos'è una giornata, in un posto solo) ·
  `gest-riepilogo.js` · `gest-assistente.js` · `gest-voce.js`/`gest-parla.js` ·
  `gest-ai-moduli.js` (caselle rosse/verdi) · `gate-gestionale.js` (cancello).
- **`netlify/functions/`** (~→116←): `chat-gestionale.mjs` (Chat con AI) ·
  `ai-claude.js` · `ai-cliente.mjs` · `ai-pratica` · `ai-orienta` ·
  `admin-dati.js` (scritture e letture admin con service_role) ·
  `stripe-webhook-abbonamenti.js` · `stripe-webhook-pubblicita` ·
  `riepilogo-lunedi.js` · `promemoria-mattina.js` · `chat-avviso.js`.
- **`supabase/functions/`**: `ai-generate` · `ai-cantiere` · `ai-capitolato` ·
  `ai-correggi` · `ai-didascalia` · `ai-fattura` (deploy con l'MCP Supabase).
- **`sql/`** migrazioni scritte (vanno ESEGUITE: un file non eseguito non conta) ·
  **`tools/`** banchi e attrezzi · **`docs/`** guide, `REGOLE-SEMPLICITA.md`,
  `COLLAUDO-SEMPLICITA.md` · **`docs/storia/`** la storia.
- **Chiavi — SOLO dove stanno, mai i valori in un file**:
  - Netlify → Environment variables: `SUPABASE_URL`, `SUPABASE_SERVICE_KEY` /
    `SUPABASE_SERVICE_ROLE(_KEY)`, `SUPABASE_ANON_KEY`, `RESEND_API_KEY`,
    `ANTHROPIC_API_KEY` (chiave «gestionale-max-sempre», crediti del piano Max),
    `STRIPE_SECRET_KEY`, `STRIPE_WEBHOOK_SECRET_ABBONAMENTI|PUBBLICITA`,
    `OPENAPI_SDI_*`, `OPENAPI_FIRMA_*`, `OPENAPI_COMPANY_*`, `META_*`,
    `ADMIN_USER`/`ADMIN_PASS`/`ADMIN_EMAIL`, `AI_ORIENTA_*`.
  - Supabase → Edge Functions → Secrets: `ANTHROPIC_API_KEY` («supabase-max-sempre»).
  - Console Anthropic: organizzazione «Alex's Individual Org», ricarica automatica.
- **Account**: il fondatore entra con `info@trovaimpresa.com` (stesso account di
  prima); l'account di PROVA è `prova.capo.impresa@trovaimpresa.com` (`pintoalessio@hotmail.it` non esiste più). `sono_il_fondatore()`
  è vera solo per il fondatore. Imprese finte «PROVA …» e
  `prova.operaio@trovaimpresa.com` (codice PROVA1): restano, decise da Alex.
- **Email** (Resend): mittente `info@trovaimpresa.com`, tetto giornaliero → le
  mail a tutti si mandano la mattina presto. Tono: caldo, prima persona,
  «Gentile [Nome],» … «Un cordiale saluto, Il Team di TrovaImpresa.com».
- **Modelli AI**: `claude-sonnet-5-5` (chat, controllo) e `claude-haiku-5-5`
  (lavori piccoli). Sonnet 5.5: niente temperature/top_p/prefill. Haiku 5.5:
  `output_config:{effort:'low'}`, niente `thinking`, `max_tokens` doppio.
  Costi in `ai_usage_log.cost_eur`.
- **Colori**: blu `#0066ff`, blu scuro `#0a2a4d`, viola `#7b1fa2`
  (stile completo nella memoria «design-system»).

## 6. Trappole ⛔ (una riga ciascuna — il racconto in `docs/storia/trappole-e-lezioni.md`)

**Codice**
- Gli id sono **UUID**: negli `onclick` sempre fra apici (`elimina('${x.id}')`), meglio `data-id`. Mai `parseInt()` su un id: `String(a)===String(b)`.
- **Netlify inserisce `js/blu-scuro.js` in tutte le pagine** (Snippet injection, non si vede nel repo) e lui carica `js/barra-unica.js`: per provare la barra in locale aggiungerlo a mano alle pagine. Cambiando la barra si alza il `?v=` (pagine e `blu-scuro.js`). Per sapere se è telefono o computer si usa `matchMedia`, mai `innerWidth` (se la pagina esce di lato `innerWidth` cresce: i tablet prendevano la barra del computer, 26 dic). Misura: `python3 tools/misura-lato.py <indirizzo/> <pagine> 320,375,768,1040,1440` (`taglio` = barra tagliata ai lati: succede col `padding` sia su `html` sia su `body`, va SOLO sul `body`, 26 dic).
- Due `const` con lo stesso nome in due file js → **il secondo file salta intero** (SyntaxError). Una funzione doppia invece vince l'ultima, in silenzio.
- **Non dire «non esiste / manca» finché non hai cercato in TUTTI i file js** (19 set: `compApriFile` c'era in `gest-computo-pdf.js`; 17 nov: l'acconto ricevuto c'era).
- Nel gestionale ogni `<section>` è una SEZIONE (nascosta se non `.active`): un riquadro nuovo si fa con `<div>`.
- `js/gest-dettato.js` mette il microfono in ogni textarea: dove non serve `data-no-dettato`.
- `window._gc` (client del cancello) e `ruoloUtente` arrivano DOPO l'avvio: chi legge o disegna all'avvio deve riprovare/ridisegnare.
- Un `data-action` nuovo: controllare che il suo `if(a==="...")` esista, e provarlo **cliccandolo**, non leggendolo.
- `event.stopPropagation()` su un contenitore uccide i clic dei pulsanti dentro.
- Pulsanti in alto di una scheda: legarli alla scheda APERTA ORA (bug «promemoria della volta prima»).
- Ogni testo scritto dall'utente che va a schermo passa dall'escape **prima** di decorarlo.
- Niente tag veri dentro i commenti HTML/JS (il commento si chiude da solo).
- Emoji: col selettore di variante (`⚒️`, `🖼️`); le emoji le disegna Windows → quadratini.
- `type="number"` non protegge i soldi; i numeri col punto delle migliaia («1.500,50») vanno letti apposta.
- **Soldi**: l'importo di riga si arrotonda a 2 decimali PRIMA di sommare; si somma quello che si stampa; la formula sta in un posto solo.
- **Guadagno di un lavoro** (19 dic 2026): sta in DUE posti, il browser (`margineLavoro` + `caricaManodopera` in `js/gest-ore-spese.js`) e Emilia (`chat_guadagno_lavori` su Supabase). Si cambiano insieme e si prova con `node tools/banco-guadagno-lavori.mjs` (poi il suo `.sql` su Supabase: deve dire BANCO OK).
- Una regola o una frase che sta in più posti si sistema in TUTTI (contarli con `grep`, togliendo i commenti).
- Il codice già morto prima non si tocca; una funzione si toglie solo se il nome non compare più da nessuna parte.
- CSS: `:not(#id)` pesa come un id; `css/mobile.css` con `max-width:100%` rompe i fumetti Leaflet.
- **Cache lunga (13 dic 2026)**: i file js del gestionale (i `<script>` di `gestionale-app.html` + i `PEZZI` di `gest-comune.js`, tranne `app-invito.js`) stanno un anno sui telefoni. Il loro `?v=` è l'impronta del contenuto: **non si scrive a mano** → `node tools/versioni-js.js` prima del commit (lo rifà anche Netlify a ogni pubblicazione; scrive pure `_headers`). Un file js nuovo caricato con un nome calcolato (`"/js/"+x`) NON può stare in quell'elenco.
- **Un posto solo per l'aspetto** (24 dic 2026): copertina, logo, colore, scritte si cambiano SOLO in «Modifica la tua pagina»; i 3 pannelli li copiano (`js/pannelli-personalizza.js`), «Personalizza pannello» non esiste più. `sitoFormaFoto` (`js/sito-web-comune.js`) dà alla fascia la forma della foto su computer e telefono (tetto 640/345 px, niente bordi: Alex non li vuole).
- **«Modifica la tua pagina»** (`crea-profilo.html`, `js/crea-profilo.js`, vetrina dei pannelli, anteprima): dopo ogni cambio `node tools/banco-modifica-pagina.js` (~5 min, 220 prove). Prezzi e video si disegnano nella scheda con `mostraPrezziImpresa`/`mostraVideoLavori` (`profilo-impresa.html`), usate anche dall'anteprima.
- **Emilia (pannelli e sito)**: dopo ogni cambio a `ai-claude.js` (supporto), `ai-orienta.js`, `lib/emilia-manuale.js`, `lib/emilia-dati.js` si rifà il banco `tools/banco-emilia/` (100 domande, LEGGIMI.md). Un `[portami:x]` nuovo va in DUE posti: `EM_POSTI` di `js/pannelli-ai.js` e l'elenco in `ai-claude.js`.
- **Emilia del gestionale**: dopo ogni cambio a `chat-gestionale.mjs` (istruzioni, manuale, attrezzi) si rifà il banco `tools/banco-emilia-gestionale/` (100 domande, LEGGIMI.md) e si LEGGONO le risposte.
- **Emilia dell'app operai**: dopo ogni cambio a `emilia-operaio.mjs` si rifà il banco `tools/banco-emilia-operaio/` (100 domande, LEGGIMI.md) e si LEGGONO le risposte.
- **Emilia segretaria («Chiedi all'AI», lettere)**: dopo ogni cambio a `ai-cantiere` (`domanda_fisco`, `spiega_lettera`, REGOLE) o a `fiContesto` in `js/gest-fisco-ai.js` si rifà il banco `tools/banco-emilia-segretaria/` (100 domande, LEGGIMI.md) e si LEGGONO le risposte.
- **Controllo di Emilia del lunedì** (21 dic 2026): 30 domande fisse ogni lunedì (gestionale, app operai, segretaria), email ad Alex SOLO se peggiora (`tools/controllo-emilia/LEGGIMI.md`). `globalThis.__EMILIA_FINTO_SB` in `chat-gestionale.mjs`/`emilia-operaio.mjs` serve solo lì: non toglierlo.
- **App operaio senza rete** (23 dic 2026): `sw-operaio.js` tiene pagina e file sul telefono; un js nuovo va messo nella pagina, un dato nuovo che serve all'avvio in `opFotografa()` (`js/op-senza-rete.js`). Banco `tools/banco-giornate-operaio/freccia-foto-rete.js`.
- **«Cantiere»** (23 dic 2026): lavori da fare mandati alla squadra, `gest_compiti` + `gest_foto.compito_id`; capo `js/gest-cantiere.js`, operaio `js/op-cantiere.js` (solo funzioni del database, mai la tabella), avviso delle 19 `avviso-domani.js`. Banco `tools/banco-giornate-operaio/cantiere.js`.
- **La Squadra è di tutta l'azienda** (28 nov 2026): mai filtrare `gest_operatori` per `mestiere_id` in lettura (23 dic: Scadenze, Riepilogo ed Emilia lo facevano ancora e una visita medica scaduta non usciva). Banchi `tools/banco-squadra-azienda.mjs` + `banco-squadra-scadenze.js`; conti e risposte di Emilia: `banco-emilia-preventivo-conti.mjs`.
- **«Manca materiale»** (23 dic 2026): `gest_materiale_manca`; operaio `js/op-materiale.js` (solo funzioni del database, mai la tabella), capo `js/gest-materiale.js` (linguetta «Materiale», non allo studio), le righe si dividono in `js/materiale-righe.js`. Banco `tools/banco-giornate-operaio/materiale.js` + `materiale.sql`.
- **«Come ieri»** (23 dic 2026): `js/op-come-ieri.js`, solo app operaio (il capo ha il suo in Giornate). Banco `tools/banco-giornate-operaio/come-ieri.js`.
- **«Non lavoro»** (23 dic 2026): ferie, permesso, malattia in `gest_non_lavoro`, MAI in `gest_giornate_proposte` (non conta come giornata); operaio `js/op-non-lavoro.js` (solo funzioni del database), capo `js/gest-non-lavoro.js` (in Giornate). Banco `tools/banco-giornate-operaio/non-lavoro.js` + `.sql`.
- **Tre tasti sulle richieste dei clienti** (24 dic 2026): «Rispondi · Ci ho parlato · Non posso», colonna `esito` in `preventivi` e `incarichi_richieste`, la scrive SOLO `richiesta-esito.js`; disegno in `js/richieste-esito.js` (3 pannelli) e `dsEsito` (gestionale). Chi conta le richieste «senza risposta» guarda `risposta_at` E `esito`. `preventivi_safe` si rifà sempre `with (security_invoker = true)`. Banco `tools/banco-richieste-esito.js`.
- **Modulo del cliente a 4 domande** (24 dic 2026, `profilo-impresa.html`): i passi li fa `js/richiesta-passi.js`, i controlli stanno SOLO in `controllaRichiesta(pre)`; colonna `contatto` (telefono/whatsapp/email) in `preventivi` e `incarichi_richieste`; chi sceglie email non dà il numero (`telefono` = ''). Banco `tools/banco-richiesta-passi.js`. La stessa domanda sta in `sito.html` (`comeHtml`, tasti `m-contatto`), banco `tools/banco-contatto-moduli.js`; `professionisti.html` non ha più un modulo suo: `?incarico=<id>` apre la scheda.
- **«Manda anche a questa»** (24 dic 2026, `richiesta.html`): la copia la fa SOLO `richiesta-manda-anche.js` (colonna `mandata_da` = id della prima, al massimo 3 altre); chi proporre lo decide `alternative()` in `lib/giro-richieste.js` col mestiere giusto (`lib/mestieri-simili.js`: un mestiere nuovo nei moduli va anche lì). Da un'impresa di prova escono solo prove; dal sito Studio Web mai nessuna. Banco `tools/banco-manda-anche.js`.
- **Codice segreto del cliente** (24 dic 2026, `token_cliente`: apre la sua pagina): dal browser non si legge in `preventivi` né in `incarichi_richieste`, quindi lì mai `select('*')`; una colonna NUOVA va aperta con `grant select (colonna) … to authenticated`. Il link va solo all'email della richiesta, che dal browser non si cambia. Banchi `tools/banco-codice-segreto.py` + `banco-chat-avviso.js`.
- **Messaggi fra cliente e impresa** (26 dic 2026): il primo messaggio dell'impresa nella conversazione di una richiesta scrive `risposta_at` (trigger `chat_segna_risposta`): chi conta le richieste senza risposta guarda `risposta_at`, mai solo `risposta`. I messaggi si vedono dentro la richiesta con `js/richiesta-messaggi.js` (funzione `richiesta_messaggi`, li segna letti). Quelli scritti nella pausa di 30 minuti li avvisa `chat-avviso-ritardo.js` ogni 10 minuti. Banchi `tools/banco-chat-avviso.js` + `banco-chat-avviso-ritardo.js`.
- **L'appuntamento fra impresa e cliente** (26 dic 2026): colonna `appuntamento` (jsonb) in `preventivi` e `incarichi_richieste`, la scrive SOLO `appuntamento.js` (l'impresa propone, il cliente dice «Va bene»: mai confermare aprendo un link); promemoria `appuntamenti-promemoria.js`; disegno unico lato impresa `js/appuntamento.js` (3 pannelli, gestionale), lato cliente `richiesta.html`. «Ancora in ballo» è scritto in TRE posti: `vivo()` in `lib/appuntamenti.js` e in `js/appuntamento.js`, `appuntamento_vivo()` nel database. Con l'appuntamento `data_preferita` non conta più. I giorni sono testo, mai `new Date(giorno)`. Banchi `node tools/banco-appuntamento.js` (anche `--sabotaggi`) + `tools/banco-appuntamento.sql`.
- **Il cliente registrato e la sua rubrica** (26 dic 2026): account con `tipo: 'cliente'` → riga in `clienti`, MAI in `imprese` (trigger `trg_niente_clienti`); pannello `pannello-cliente.html` + `js/pannello-cliente.js`, solo funzioni `cliente_*` del database. Chi cerca la scheda di un account e non la trova guarda anche `clienti` (login, conferma, entra). Il numero esce solo con `imprese.numero_in_rubrica` (riga in `js/home-riquadri.js`). Il volto nell'app iPhone lo chiede la pagina (ponte `tiVolto`), su Android serve una versione nuova dell'app. Banchi: `tools/banco-clienti-rubrica.sql` e `tools/banco-pannello-cliente.py`.
- **«Clienti» nel pannello admin** (26 dic 2026): `js/admin-clienti.js` + `admin-clienti.js` + funzione SQL `admin_clienti()` (solo service_role, solo i conti, mai cosa c'è in casa). L'invito parte SOLO col pulsante, una volta per email (`avvisi_clienti.invitato_il`), mai a chi non ha confermato o è un'impresa; porta a `/iscriviti-cliente#invito=<token>`. Una lettura admin nuova va in DUE elenchi: `ADMIN_LETTURE` (`admin.html`) e `FUNZIONI` (`admin-apertura.js`), se no svuota la memoria del pannello. L'account da cliente di Alex ha `clienti.del_fondatore`: si vede con «Sei tu», non si conta. Banco `tools/banco-admin-clienti.py`.
- **Invito al pannello nella pagina della richiesta** (26 dic 2026, `richiesta.html`): solo a chi non ha un account (`email_ha_account()`, solo service_role; nel dubbio niente). Email, città e nome li dà `richiesta-pagina.js` (POST `a:'pannello'`) al tocco e passano da `sessionStorage` (`ti_da_richiesta`): il codice segreto MAI in un altro indirizzo. Banco `tools/banco-manda-anche.js`.
- **Riquadro «Non hai trovato quello che ti interessa?»** (26 dic 2026, `js/avvisi-clienti.js`, ricerche e pagine mestiere+città): scritte diverse per chi è già dentro come cliente (`clienteDentro()`, legge l'accesso salvato nel browser); titolo e bottone sono scritti anche in `ai-orienta.js` e `lib/emilia-manuale.js`: si cambiano insieme. Banco `python3 tools/banco-avvisi-riquadro.py`.
- **Il colore dei clienti e delle imprese** (26 dic 2026): clienti = verde `#1a7a48`, imprese = mattone `#b5432a`, scritte bianche; menu in `js/menu-aree.js` (il `?v=` si alza in `cookie-banner.js`); «Accedi» è la prima voce di tutti e due i menu, quello in alto non c'è più (resta solo dove i due menu mancano); provare anche SCORRENDO: `js/barra-stretta.js` stringe la barra e i due menu devono restare, pagine `/area-clienti` e `/area-imprese`. Banco `python3 tools/banco-menu-aree.py <indirizzo/> <pagine>`.
- **«La mia casa»** (26 dic 2026, voce del pannello del cliente): `js/pannello-cliente-casa.js`, caricato PRIMA di `pannello-cliente.js`; tabelle `cliente_casa`/`cliente_scadenze`/`cliente_lavori` chiuse, solo funzioni `cliente_*` (`sql/2026-12-26-cliente-casa.sql`). Mai «Libretto Casa» (marchio di altri). I tempi delle scadenze non si inventano: li mette il cliente. Avvisi: `casa-avvisi.js` (30, 7, 1 giorno prima), telefono con la colonna `gest_avvisi_sera.casa`. Banchi: `tools/banco-cliente-casa.sql` e `tools/banco-pannello-cliente.py` (base locale `tools/banco-pannello-cliente-base.sql`).
- **I documenti in «La mia casa»** (26 dic 2026): stanno in `cliente_scadenze` con `documento` e `di_chi`, li scrive SOLO `cliente_documento_salva` (`sql/2026-12-26-cliente-documenti.sql`); solo la data, mai numero (5 cifre = rifiutato) né foto; avviso anche 90 giorni prima; «Rinnovato» al posto di «Fatto». Banchi: gli stessi di «La mia casa».
- **«Le tue scadenze» nei 3 pannelli** (26 dic 2026, anche professionisti): un file solo, `js/pannelli-scadenze.js`; il riquadro `#pan-scad` sta nelle pagine, `data-per="studio"` cambia le parole (allo studio niente pacchetto delle 5). «La mia casa» alle imprese NON si fa (deciso il 26 dic). Banco `python3 tools/banco-pannelli-scadenze.py` (anche `--sabotaggi`).
- **«Condominio» in «La mia casa»** (26 dic 2026, piccolo condominio senza amministratore, 2-8 proprietari): `js/pannello-cliente-condominio.js` (caricato PRIMA di `pannello-cliente-casa.js`), tabelle `cliente_condominio*` chiuse, solo funzioni `cliente_condominio_*` (`sql/2026-12-26-cliente-condominio.sql`). Soldi in centesimi, si divide SOLO in `parti()`; le parti restano scritte nella spesa (cambiare i millesimi non tocca il passato). Dei vicini solo il nome. Regole di legge: art. 1123, 1124, 1129 c.c. Niente verbali, assemblee, tasse. Banchi `tools/banco-cliente-condominio.sql` + `tools/banco-pannello-cliente.py`.
- **«Foto e PDF» in «La mia casa»** (26 dic 2026): deposito privato `casa-cliente`, tabella `cliente_file` chiusa, solo funzioni `cliente_file_*` (prepara → carica → fatto; `sql/2026-12-26-cliente-file.sql`). Limiti 100 file, 100 MB, 10 MB a file. Per togliere: prima i file dal deposito, poi la riga. `elimina-account.js` svuota la cartella PRIMA dell'account; gli orfani li pulisce `casa-avvisi.js`. Mai documenti d'identità. Banchi: `tools/banco-cliente-file.sql` e `tools/banco-pannello-cliente.py`.
- **«Cosa fai»: marche e lavori particolari** (26 dic 2026, linguetta `#fare` di «Modifica la tua pagina»): `imprese.sa_fare` = `{marche:{caldaie:['Vaillant'],clima:['*']},lavori:[…]}` (`'*'` = tutte), anche in `imprese_pubbliche` e `scheda_impresa`; liste e chiavi SOLO in `js/sa-fare.js` (una chiave usata non si rinomina), si legge sempre con `SaFare.leggi`. Professionisti: solo lavori. Mai scrivere «centro assistenza autorizzato». Banchi `tools/banco-modifica-pagina.js` + `tools/banco-sa-fare.sql`.
- **Emilia guarda la foto** (26 dic 2026, pannello del cliente, `#emilia`): `js/pannello-cliente-emilia.js` (caricato PRIMA di `pannello-cliente.js`) + `emilia-consiglia.mjs` posto `pannello` (solo clienti entrati, 15 foto al giorno, Haiku, costo in `ai_usage_log` = `emilia_foto_cliente`). Mestieri, voci e frasi di pericolo SOLO in `js/emilia-mestieri.js` (un mestiere nuovo va anche lì); si vedono TUTTI quelli del mestiere dal più vicino (`cliente_cerca`), marca e lavoro (`sa_fare`) portano solo in cima; nella home resta la regola dei profili completi. La foto non si salva; «Scrivi» la allega al modulo (`js/emilia-richiesta.js`, vale anche per la home). Banchi `node tools/banco-emilia-foto.mjs` (anche `--sabotaggi`) + `tools/banco-pannello-cliente.py`.
- **La provincia in `/capitolato`** (26 dic 2026): obbligatoria SOLO per l'ente pubblico (il prezzario serve solo lì), «se vuoi» per casa privata e condominio; nel gestionale e nei pannelli (`js/capitolato-impresa.js`) resta obbligatoria per tutti. Banco `node tools/banco-capitolato-imprese.mjs`.
- **Un mestiere nuovo per gli artigiani** (26 dic 2026, «Riparazione elettrodomestici»): stesso testo, lettera per lettera, in `registrazione-artigiano.html`, `modifica-profilo.html` (due volte), `cerca-artigiani.html`, `js/ricerca-problema.js` (tre elenchi), `profilo-impresa.html` (`#prev-categoria`), `emilia-star.mjs`, `emilia-consiglia.mjs` (elenco + `SETTORI`), `lib/mestieri-simili.js`, `js/sa-fare.js`, manuale di Emilia. Niente pagine città finché non ci sono imprese.
- **«Cosa vuoi fare?»** (24 dic 2026, `js/gest-casa.js`): prima schermata del gestionale (4 pulsanti, «Tutto il resto» che legge il menu vero) e preventivo a 4 domande; la apre `enterPanel`, chi ha un reparto solo salta l'elenco dei reparti, `body.casa-su` nasconde menu e sezione. Dopo ogni cambio `node tools/banco-casa.js` (~4 min).
- **I pulsanti in alto di preventivo, fattura e lavoro** (25 dic 2026): chi li apre senza passare dalla scheda dell'elenco usa `ctApriPrev`/`ctApriFatt`/`lavoroApri` (mai `prevForm(riga)` a mano): sono loro a metterli (`azElencoPronto` + `azDaParte` in `js/gest-schede-clienti.js`).
- **Finestre sul telefono** (25 dic 2026): con lo zoom .88 `100vh`/`100dvh` valgono l'88% dello schermo → l'altezza di una finestra è `100%` della cornice (`#overlay`, in `css/gestionale-stile.css`), mai `vh`. La tastiera non copre «Salva»: in fondo a `js/ti-finestra.js` (una cornice nuova va aggiunta a `QUALI`).
- **Il database può rispondere prima che la pagina abbia caricato tutti i js** (24 dic 2026): `enterPanel` chiamava `renderAll`/`RENDER_TAB` non ancora arrivati e si rompeva a metà. Ora aspetta `DOMContentLoaded`; ogni ingresso automatico passa da lì. Banco `tools/banco-ingresso-lento.js`.
- **Una cosa nuova nell'app operaio** si dice anche alle due Emilie (`emilia-operaio.mjs` e `MANUALE_GESTIONALE` + `STUDIO_MANUALE` in `chat-gestionale.mjs`); una linguetta nuova va anche in `VAI` di `js/gest-chat.js`. «Cantiere» e «Materiale» Emilia li legge con `lavori_della_squadra`; ferie e malattie no, apposta.
- Netlify taglia una function a **→30← s** (504): lavori lunghi a pezzi (es. prezzi AI a 20 righe) o background.

**Database (Supabase)**
- RLS: una UPDATE/DELETE bloccata risponde OK con **zero righe** → sempre `.select('id')` e controllare che tornino righe.
- **Admin**: mai `sb.from(...)` con la chiave pubblica su tabelle protette, né in scrittura né in lettura → `adminWrite()` / `adminLista()` (passano da `admin-dati.js`). Numero piccolo e strano = quasi sempre questo.
- `js/fondatore.js` (`PROVE`) vede solo le tabelle leggibili: una tabella chiusa apposta va tolta da `PROVE`, mai aperta.
- «Butta per sempre» usa `sb.raw`, se no il Cestino se la riprende. Cancellare una riga ≠ cancellare i suoi file nel deposito: toglierli insieme.
- Cestino: chi va nel Cestino porta con sé le sue scadenze aperte (e torna con loro).
- `gest_azienda`: `az.telefono` non esiste; `az.indirizzo` è solo la via.
- Un `alter table` può aggiungere più colonne: il lettore dei file sql deve vederle tutte.

**Pubblicazione, Google, email**
- Crediti Netlify: ogni push costa; non far partire build inutili (già rotto una volta il 15 set).
- «Google non ci trova» → prima cosa `grep robots <pagina>` e `noindex`. Una pagina in `noindex` nella sitemap non serve a niente. Le sitemap si mandano dal menu «Sitemap».
- Prima di prendere un indirizzo nuovo, cercarlo in `netlify.toml` (può essere già un redirect).
- **`/q/<id>` è STAMPATO sui cartelloni dei cantieri** (22 dic 2026, `js/adesivo-cantiere.js`): non togliere mai quel redirect. Dopo un cambio: `tools/banco-adesivo.js` + `tools/leggi-codice.py`.
- `emailRedirectTo` non viene usato: il modello della mail di conferma su Supabase punta a mano a `conferma.html`.
- **Colori dei siti** (25 dic 2026): 48 in `SITO_COLORI` (copia in `sito-immagine.mjs`); valgono in Studio Web e in «Modifica la tua pagina»; se ne vedono pochi, poi «Vedi tutti i colori» (`sitoColoriInFila`). «Vetro liquido» anche nella scheda: `personalizzazione.scheda.bordi`, `body.sn-vetro` in `css/scheda-nuova.css`.
- **«Salva le modifiche» in ogni parte di «Il tuo sito web»** (25 dic 2026): `salvaParte()` in `js/sito-web-pannello.js`; salva come quello in fondo ma non porta mai al pagamento.
- **«Vetro liquido» nei siti Studio Web** (25 dic 2026): terza scelta di «Lo stile» nel questionario (`aspetto.bordi = 'vetro'`), CSS `body.vetro` e `mettiVetro()` in `sito.html`; colori solo da `--c1`/`--c2`; `backdrop-filter` SOLO su menu e testata (sulle card il telefono rallenta). Con la trasparenza di Windows spenta (`prefers-reduced-transparency`: il PC di Alex) il vetro deve restare vetro, mai bianco pieno.
- **Email di ogni mese a chi ha Studio Web** (23 dic 2026): `sito-email-mese.js`, parte SOLO con `sito_impostazioni.email_mese_sito` = `accesa`; i conti sono gli stessi di `mio_sito_statistiche()` (si cambiano insieme). Banco `tools/banco-sito-email-mese.js`.
- **Voto di una recensione** (23 dic 2026): `feedback_clienti.stelle` e `imprese.num_recensioni` sono SEMPRE vuote/zero: il voto è la media delle 4 colonne `stelle_*` (`sitoVoto` in `js/sito-web-comune.js` e `sito_pubblico()`), il numero si conta. Banco `tools/banco-sito-recensioni.py`.
- «Scrivi a tutti» (Resend) manda a gruppi, non a una persona sola; la quota Resend finisce davvero.
- Una promessa scritta su una pagina («30 giorni gratis», «giro la richiesta ad altre imprese») è un collaudo da fare: se nessuna funzione lo fa, è una bugia.

**Prove e ponte con il PC di Alex**
- Una prova che si autoassolve è peggio di nessuna: il banco va fatto girare senza sabotaggi, poi coi sabotaggi; un sabotaggio non accusato va capito. L'ancora del sabotaggio deve essere unica.
- Il finto Supabase deve applicare i filtri, se no prova righe vere che non ci sono.
- I banchi provano il codice, non la pagina: la consegna è finita dopo la prova sulla pagina vera.
- Dopo `device_commit_files` ricontrollare con `md5sum` (a volte rimanda la versione vecchia → ricopiare con un nome nuovo).
- Chi copia il sito in una cartella di lavoro copia TUTTI i file js, non una parte.
- Playwright in Python (sync): `time.sleep` blocca le risposte finte (`page.route`) → si aspetta con `page.wait_for_timeout`.
- Segnaposto nelle sostituzioni: caratteri che nel base64 non esistono (`@@UNO@@`).

## 7. Mappe «chi parla con chi» (corte — intere in `docs/storia/mappe-chi-parla-con-chi.md`)

**Imprese e artigiani** (menu, 16 dic: Riepilogo · **Emilia segretaria** (linguette
Fa da sola · Farsi pagare · Le tue tasse · Quanto ti resta · Chiedi all'AI = ex
Segretaria + Contabilità) · **Emilia assistenza** (la chat: se non sa, prende in carico → supporto_messaggi, la risposta torna in chat; «Chiedi una funzione» e «Assistenza diretta» tolte dal menu) · **Preventivi** (linguette Preventivi · Richieste dal sito ·
Computo · Capitolato) · **Lavori** (linguette Lavori · Cantiere · Materiale · Acconti) · Fatture · Clienti ·
Calendario · Chat con AI · Squadra e agenda · Mezzi e attrezzature · Prezzario ·
Scadenze e promemoria · Giornate · Carte · Fornitori · Report · Galleria · Mappa · Cestino.
Gruppi di linguette in `js/gest-studio-unite.js` (`gruppi()`, 13 dic 2026))
- Il **Lavoro** è il centro: cliente, preventivo («Accettato → crea lavoro»),
  fattura (voci del preventivo, acconti a dedurre), computo e acconti, giornate
  e ore (margine), fornitori, mezzi, carte, acquisti, galleria, mappa.
- Richieste dal sito → Preventivo → Lavoro → Fattura → Report/Tasse/Assistente.
- Computo prezzato → «Fai il preventivo»; Prezzario → «Prendi dal prezzario».
- Giornate scrive, Agenda legge (stesse righe di `gest_ore`); app operaio →
  «Manda al titolare» → «Da approvare».
- Mezzi ↔ Carte (pieno) ↔ Report; scadenze di mezzi/fornitori/persone →
  Scadenzario, Calendario, email del mattino.
- Tasse conta solo le fatture **pagate** di tutti i reparti (voluto).
- Chat con AI legge e apre tutto, non scrive; vede solo il reparto aperto, TRANNE i soldi di tutti i reparti insieme (`soldi_tutti_i_reparti` → `chat_soldi_tutti()`, 19 dic 2026; banco `tools/banco-soldi-tutti.mjs`). Cestino unico per tutte le voci.
- Aperti: dal Lavoro non si vede il Computo (✗).

**Studio tecnico** (unite con le linguette: «Collaboratori e agenda»,
«Preventivi» (con Computo e Capitolato), «Pratiche» (con SAL), «Emilia: soldi e carte»,
«Scadenze e promemoria»)
- La **Pratica** è il centro: cliente, preventivo/parcella, computo e SAL,
  fattura (con cassa, spese della pratica), scadenze di legge, sopralluoghi,
  collaboratori, galleria, mappa.
- Allo studio il SAL lo certifica il direttore lavori: **niente fattura dell'acconto**.
- IVA studio: 22% sempre, cassa prima dell'IVA, ritenuta 20% solo con clienti
  aziende/condomini/professionisti. Il contributo cassa non è un incasso.
- ✗ voluti: Report ↔ Tasse (Tasse conta solo le pagate); Assistente ↔ Scadenze
  (conteggi diversi apposta).
- Voci che restano sole (deciso): Strumenti, Fornitori, Report, Galleria, Mappa,
  Clienti, Calendario, Prezzario, Cestino, Assistente, Chat.

---

## 8. INDICE — dove sta la storia di ogni argomento

Cercare con: `grep -n "parola" docs/storia/*.md STORIA-2026.md`

| Argomento | File |
|---|---|
| Regole e trappole tecniche 1-5 vecchie, pannelli, stile email (testo intero) | `docs/storia/claude-md-parte-alta-2026.md` |
| Com'è fatto il sito: preventivi, piani, gestionale Studio/imprese/Negozio, registrazione, pubblicità, ricerca, SEO (lug-ago) | `docs/storia/sito-schede.md` |
| Tutte le trappole e lezioni per intero (ago-set): banchi, sabotaggi, spezzare `gestionale-app.html`, CSS, caricamenti | `docs/storia/trappole-e-lezioni.md` |
| Settembre 2026: 1.802 pagine città, campagna «la tua pagina», porta del gestionale, crediti Netlify, `/gestionale`, 30 giorni di prova, Tasse e fisco tappe 1-4, semplificare | `docs/storia/settembre-2026.md` |
| 1 ott – 16 nov: gestionale gratis, grafica stile C, capitolato, fatture fornitori, «Invia al cliente», Assistente, video tutorial, firma SMS Openapi, anti-truffa, revisione del 10 nov, AI dei prezzi nel computo | `docs/storia/ottobre-novembre-2026.md` |
| «Una voce per volta» (17-26 nov): ogni voce del gestionale impresa/artigiano e studio, voci unite, tappe 1-3 | `docs/storia/gestionale-una-voce-per-volta.md` |
| Mappe «chi parla con chi» intere | `docs/storia/mappe-chi-parla-con-chi.md` |
| Giro nuovo (sessioni 1-11, 26-28 nov), giro delle richieste, pubblicità in abbonamento/Stripe, AI su Sonnet/Haiku 5.5 e chiavi (29 nov) | `docs/storia/gestionale-giro-nuovo.md` |
| Il vecchio quaderno dei lavori (tutte le voci fino al 29 nov) | `docs/storia/lavori-aperti-storia.md` |
| Il racconto giorno per giorno fino al 15 set 2026 | `STORIA-2026.md` |
| Regole di semplicità del gestionale e collaudo riga per riga | `docs/REGOLE-SEMPLICITA.md`, `docs/COLLAUDO-SEMPLICITA.md` |
| Il vecchio `PROMPT-sessione-nuova.md` (5 set) | `docs/storia/prompt-sessione-nuova-5set.md` |
| Un commento nei js dice «vedi CLAUDE.md» → è un capitolo vecchio: cercarlo con grep | `docs/storia/*.md` |
| Fatture allo SDI, firma, commercialista | `docs/storia/ottobre-novembre-2026.md`, `docs/da-confermare-al-commercialista.md` |
