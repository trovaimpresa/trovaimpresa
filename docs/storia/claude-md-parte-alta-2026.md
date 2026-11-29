# La vecchia parte alta di CLAUDE.md (regole, trappole tecniche 1-5, pannelli)

> Spostato da CLAUDE.md il 29 nov 2026 (sfoltimento). Titoli e date originali qui sotto, testo intatto.

# Memoria progetto — TrovaImpresa

> ⛔ **QUESTO FILE È STATO SFOLTITO IL 15 SETTEMBRE 2026.**
> Era arrivato a →1,25← MB e →23.832← righe: nessuna sessione riusciva a
> leggerlo tutto, e il 15 settembre è successo il danno vero — Claude non ha
> visto un'analisi già scritta due giorni prima e l'ha rifatta da capo.
> Il racconto giorno per giorno è finito in **`STORIA-2026.md`**: non si legge
> all'inizio, si cerca dentro con `grep` quando serve sapere PERCHÉ una cosa è
> fatta così. Qui restano **le regole**, **com'è fatto il sito**, **le trappole**
> e **le ultime due settimane**.

## ⛔ DOVE SONO I FILE — la prima cosa da fare in ogni sessione nuova

**La cartella del progetto è: `C:\Users\Utente\Downloads\trovaimpresa`**

- In Cowork si apre come `$HOME/mnt/trovaimpresa` (`device_list_dir`, `device_bash`,
  `device_stage_files`). Se non risulta collegata, si chiede l'accesso **a quella
  cartella lì**: non si va a cercare in giro per il computer di Alessio.
- Dentro, quello che serve sempre:
  `CLAUDE.md` (questa memoria) · `PROMPT-sessione-nuova.md` ·
  le pagine `.html` in cima (pannelli, gestionale, pagine città) ·
  `sql/` · `netlify/functions/` · `js/` · `css/` ·
  `tools/controllo-push.js` (da lanciare PRIMA di ogni blocco git) ·
  `tools/banco-gestionale.js` (dal 12 nov 2026: da lanciare dopo OGNI modifica al
  gestionale, app o noleggio — regola 25 di `docs/REGOLE-SEMPLICITA.md`) ·
  `prove-claude/` (rapporti e fogli di lavoro: **in `.gitignore`, non va online**).
- ⛔ Da qui NON si lancia nessun comando git, nemmeno in sola lettura.
- ⛔ **AGGIORNATO il 4 set 2026**: i banchi di prova adesso stanno **QUI**, in
  `prove-claude/banchi-fissi/` (che è nel `.gitignore`), in un posto fisso e senza
  date nel nome: `conti/` · `computo/` · `assistenza-ai/` · `pagine/` · `fascia/`,
  con i lanciatori `gira-conti.sh`, `gira-computo.sh`, `gira-assistenza-ai.sh`,
  `gira-pagine.sh`, `gira-fascia.sh`. Gli zip con la data dentro `prove-claude/`
  sono STORIA, non strumenti. La vecchia riga diceva che stavano nel contenitore
  di Claude, in `prove/`: non è più vero.
- `LAVORI-APERTI.md` (nella radice) è il **quaderno dei lavori a metà**: cosa è
  iniziato e non finito, cosa manca, cosa deve decidere Alex. Si legge all'inizio
  di ogni sessione e si aggiorna alla fine. È protetto online da una regola 404 in
  `netlify.toml`.
## Come lavoriamo (IMPORTANTE)
- Modalità **Cowork**: Claude modifica i file direttamente nella cartella. Non servono prompt per Claude Code.
- **Il `git push` lo fa Alex** dal suo Git Bash. Claude NON deve tentare il push dal proprio ambiente: fallisce sempre.
- Motivo: nell'ambiente di Claude la cartella `.git` è vista tramite un mount con cache "congelata", che mostra un `index.lock` **fantasma** già rimosso lato Windows. Non è un problema reale sul PC di Alex — i suoi push funzionano regolarmente.
- ⛔ **NESSUN COMANDO GIT DALLA CARTELLA COLLEGATA, NEMMENO IN SOLA LETTURA.**
  Il 9 agosto 2026 Claude ha lanciato un innocuo `git status --short` per vedere
  cosa restava da committare: quel comando ha **creato** `.git/index.lock` e non
  è riuscito a rimuoverlo, perché dal ponte non si possono cancellare file.
  Il lucchetto è rimasto e ha bloccato ogni `git add`/`git commit` di Alex per
  ore — i suoi push dicevano "Everything up-to-date" perché i commit non erano
  mai avvenuti. **Tre tornate di lavoro sono rimaste fuori senza che si vedesse.**
  Quindi: niente `git status`, `git log`, `git diff` — niente. Per sapere cosa è
  cambiato, si guardano i file. Se il lucchetto si ripresenta, l'unico che può
  toglierlo è Alex: `rm -f .git/index.lock` da Git Bash.
- Quindi: dopo aver modificato i file, dare **subito** ad Alex il blocco pronto da incollare (`git add ... / git commit -m "..." / git push`), senza tentativi a vuoto. Ad Alex di norma non serve `rm -f .git/index.lock`.
- Deploy: **ogni push su `main` pubblica** (→15← crediti Netlify l'uno). Il
  cancello `#pubblica` messo la mattina del 16 novembre 2026 è stato TOLTO lo
  stesso giorno su richiesta di Alex («mi da fastidio»): non rimetterlo senza
  che lo chieda lui. Resta la regola di buon senso: lavori raggruppati, un push
  a fine lavoro, e si pubblica quando Alex dice «pubblica».

### ⛔ REGOLA FISSA: PRIMA DI COSTRUIRE, CHIEDERE SE SERVE (15/8/2026)

**Prima di scrivere una riga di una funzione nuova, chiedere ad Alessio se gli
serve.** Non «come la vuoi»: **se la vuole**.

La domanda da fargli è una sola:
**un'impresa smetterebbe di pagare TrovaImpresa se questa cosa non ci fosse?**
Se la risposta è no, la funzione va in fondo alla lista, e glielo si dice
**prima**, non dopo aver consegnato.

E se il lavoro è un foglio, una stampa o una schermata, prima di consegnarlo:
**questo lo porteresti in riunione?** Se la risposta è no, non è finito.

⚠️ Nasce dal 15 agosto 2026: una serata intera su un «Report completo» che era
la fotocopia del Riepilogo — stesse card, stesse posizioni — e che nessun
iscritto aveva chiesto. Costruito, provato, sabotato, messo online e tolto la
sera stessa. La misura giusta stava già nel messaggio di Alessio («un foglio da
portare in riunione o dal commercialista») e non è stata usata: sono state
controllate per ore le cifre, e mai la frase che diceva a cosa doveva servire.

⚠️ E attenzione a un altro inciampo della stessa giornata: quando Alessio dice
**«usa le stesse funzioni»**, sta parlando dei **CONTI** — vuole che i numeri
non si scollino fra due schermate. **Non sta dicendo come deve essere fatto il
disegno.** Prendere quella regola come una regola sull'aspetto è esattamente
quello che ha prodotto la fotocopia.

### ⛔ REGOLA FISSA DI ALESSIO SULLE FINESTRE (8/8/2026 — non sgarrare mai più)
**MAI usare `openSheet()` (la finestrella piccola) per form o schede nuove.**
Alessio la ODIA. Qualsiasi form o scheda nuova va fatta con **`openSheetGrande()`
a due colonne** (`sh-cols` / `sh-col` / `sh-b` / `sh-tit`), come Dati azienda,
la scheda cliente e la scheda fornitore. Vale per TUTTI i gestionali.
Sbagliato due volte coi Fornitori (form fornitore, poi form fattura): alla terza
volta è un problema serio di fiducia. Prima di consegnare un form nuovo,
controllare SEMPRE con `grep openSheet(` che non ce ne siano di piccoli.

### ⛔ REGOLA FISSA SUL TONO DEL SITO PUBBLICO (8/8/2026 — non sgarrare mai più)
**1. Il sito non parla di Alessio. Mai.** Niente racconto personale, niente foto, niente
"mi chiamo", niente storia dei 25 anni in prima persona, niente "progetto portato avanti
da solo" / "appena nato" (fa sembrare tutto piccolo e in difficoltà). Il nome di Alessio
resta SOLO nel footer, dove serve per legge. Prima di scrivere qualsiasi testo che parla
di lui o della sua attività: **chiederglielo**, mai scriverlo di iniziativa.

**2. Il sito parla di cosa riceve l'impresa**: più visibilità e più contatti nella sua zona.
Anche la pagina "Chi siamo" deve rispondere a "cosa ci guadagno io impresa", non a "chi sei tu".

**3. Le imprese non cercano niente — è TrovaImpresa che offre.** Sono già al lavoro: il sito
arriva e dà loro **una vetrina in più**, gratis, senza che l'abbiano chiesta. Un'impresa che
"cerca lavoro" è un'impresa che non ne ha: è triste e la sminuisce davanti al cliente.
- ✅ Giusto: "ti diamo", "ti regaliamo", "i clienti della tua zona ti trovano", "la tua
  vetrina sempre online", "sei tu che scegli", "prendi anche questa".
- ⛔ Vietato: "cerchi lavoro", "trova lavoro", "hai bisogno di clienti", "riempi l'agenda",
  "aiutiamo le imprese in difficoltà", e ogni frase che metta l'impresa in posizione di chi
  chiede invece che di chi viene cercato.
- Coerente coi 3 mesi di Premium: sono un **regalo**, non uno sconto per convincerle.

**Errore fatto l'8 agosto 2026**: scritta una "Chi siamo" in prima persona con la storia dei
25 anni di cantiere e lo spazio foto. Bocciata due volte. Non riproporlo in nessuna forma.
## Preferenze di Alex
- Rispondere **in italiano**, in modo semplice e pratico, conciso.
- Soluzioni pronte da copiare/incollare, poca teoria.
- Alex è **solo founder e sviluppatore** (HTML/CSS/JS, Supabase, Netlify). Email: pintoalessio@icloud.com.
## Stile email di Alex (per le mail agli iscritti)
- Tono **caldo, personale, in prima persona singolare** ("ho deciso di attivare", "sarei lieto", "Resto a disposizione").
- Apertura: "Gentile [Nome]," poi "grazie per esserti iscritto a TrovaImpresa.com".
- Spesso include un **regalo/incentivo**: Piano Premium 3 mesi gratis.
- Sottolinea **visibilità** e **contatto con potenziali clienti**.
- Chiusura fissa: "Un cordiale saluto, Il Team di TrovaImpresa.com".
- Mittente: info@trovaimpresa.com. Colori brand: blu #0066ff, blu scuro #0a2a4d, viola Premium #7b1fa2.
- Template pronto: `email-completa-profilo.html` (versione HTML impaginata).
## Stack e ambiente
- Repo GitHub `trovaimpresa/trovaimpresa`, branch `main`.
- Netlify: `NODE_VERSION = "22"` in `netlify.toml`.
- `@supabase/supabase-js` **bloccato a 2.39.8** in package.json: le versioni più recenti richiedono Node 22 / WebSocket nativo e rompono le Netlify Functions con l'errore "native WebSocket not found". Non sbloccare il `^`.
- Supabase project: `nacvrsgkyfavykxjxszu`.
## TRAPPOLE NOTE (leggere prima di scrivere codice)

### 1. Gli id sono UUID: negli `onclick` vanno SEMPRE fra apici
Le tabelle usano id **UUID**, non interi. Scrivere l'id in un handler inline senza apici
produce JavaScript non valido e **il pulsante muore in silenzio**:

```js
// SBAGLIATO -> onclick="elimina(4a3f9b2c-58cc-4372-a567-0e02b2c3d479)"
//              "0e02b2c3d479" non e' un numero valido -> Uncaught SyntaxError
'<button onclick="elimina(' + x.id + ')">'
`<button onclick="elimina(${x.id})">`

// GIUSTO
'<button onclick="elimina(\'' + x.id + '\')">'
`<button onclick="elimina('${x.id}')">`
```

Sintomo: `Uncaught SyntaxError: Invalid or unexpected token` a `nomepagina:1`, e il clic non fa
nulla. Corretto in `admin.html` (11 pulsanti) a luglio 2026. Meglio ancora: `data-id` +
un solo event listener sul contenitore, come in `le-mie-inserzioni.html`.

Corollario: **mai `parseInt()` su un id**. Su un UUID che inizia per "4" restituisce 4 e
manda tutto fuori strada. Confrontare sempre con `String(a) === String(b)`.

### 2. Scritture admin: mai con la chiave anon
`imprese` ha RLS con scrittura riservata al proprietario (`user_id = auth.uid()`, ruolo
`authenticated`). Il pannello admin usa la chiave **anon senza sessione**: PostgREST non
restituisce errore quando RLS blocca una UPDATE, aggiorna **zero righe** e risponde OK.
Risultato: pulsanti che sembrano funzionare e non scrivono niente.

Tutte le scritture admin passano da `netlify/functions/admin-dati.js` (verifica password
lato server, scrive con `service_role`) tramite l'helper `adminWrite()` in `admin.html`.
La function restituisce `count` = righe toccate: se e' 0 il pannello avvisa.
Tabelle in whitelist: `feedback_clienti, segnalazioni, subappalti, imprese, preventivi, lead_imprese`.

⛔ **19 SETTEMBRE 2026 — VALE ANCHE IN LETTURA, NON SOLO IN SCRITTURA.**
La sola regola di SELECT su `imprese` e':
`imprese_select_propria` -> `(user_id = auth.uid()) OR sono_il_fondatore()`,
e `sono_il_fondatore()` e' vera **solo per `pintoalessio@icloud.com`**.
Quindi il pannello admin, che leggeva con `sb.from('imprese')` (chiave
pubblica), faceva vedere:
- **1 impresa** se in Chrome c'era collegato un altro account di Alex —
  ed e' successo davvero: il 18 set si e' registrato con
  `pintoalessio@hotmail.it` per provare la porta del gestionale;
- **0 imprese** dopo aver svuotato i cookie, perche' per gli ospiti di
  SELECT non ce n'e' nessuna.
Adesso c'e' l'helper **`adminLista(tabella)`** in `admin.html`, gemello di
`adminWrite()`: passa da `admin-dati` con la password e legge con
`service_role`. Lo usano `caricaImprese()` e i nomi delle imprese nella
tabella della pubblicita'.
⚠️ **Regola generale: nel pannello admin nessuna lettura con `sb.from(...)`
su tabelle protette.** Se una casella dice un numero piccolo e strano
invece di un errore, e' quasi sempre questo.

### 3. Verificare che una scrittura sia andata a buon fine
Aggiungere sempre `.select('id')` a UPDATE e DELETE e controllare che tornino righe.
Senza, una scrittura bloccata da RLS e' indistinguibile da una riuscita.

### 4. ⛔ NON DIRE CHE UNA FUNZIONE NON ESISTE FINCHE' NON HAI TUTTI I FILE
**19 settembre 2026, l'errore piu' grosso della giornata.**
Claude ha cercato `compApriFile()` dentro `/mnt/user-data/uploads/trovaimpresa/js/`,
dove aveva portato **12 file su 24**, non l'ha trovata, e ha concluso che il
pulsante «Carica qui il computo del geometra» fosse morto. L'ha detto ad Alex
**due volte** e l'ha scritto nella pagina che vende.

La funzione c'era dal 18 agosto, in **`js/gest-computo-pdf.js`** — uno dei 12
file non portati — e fa **piu'** di quella che Claude stava per scrivere: legge
Excel, CSV **e PDF** (con `pdf.js`, righe «Sommano», e riconosce le scansioni).
Anche `compPrezziDaPrezzario()` c'era, nello stesso file.

E la copia scritta per «riparare» avrebbe fatto un danno vero: due
`const COMP_IMP_MAX` nello stesso spazio globale = **SyntaxError**, e
`gest-computo-pdf.js` non sarebbe partito affatto. Via tutti i PDF del computo.

**La regola, da qui in avanti:**
1. La pagina del gestionale carica **24 file js**. L'elenco vero si prende cosi':
   `grep -o '<script[^>]*src="/js/[a-z0-9-]*\.js"' gestionale-app.html`
2. Prima di dire «non esiste», si portano **tutti**, e si controlla che ci siano.
3. Per trovare i pulsanti morti si guarda che ogni `if(a==="...")return X();`
   abbia la sua `X` definita — **su tutti i file caricati**. Fatto cosi' il
   19 settembre su **→153← pulsanti: zero morti.**
4. Una funzione definita due volte in file diversi non da' errore (vince
   l'ultimo caricato), ma **due `const` con lo stesso nome fanno saltare il
   secondo file intero**.

### 5. ⛔ DOPO OGNI `device_commit_files`, RICONTROLLARE CON L'md5
Regola di Alex, e il 19 settembre e' servita due volte: `device_commit_files`
ha risposto **`written`** rimandando poi la **versione vecchia** del file.
Si riconosce dalla misura in byte che non cambia.
**Cura:** ricopiare il file sotto un **nome nuovo** in `/mnt/user-data/outputs/`
(es. `gestionale-v2.html`) e rifare il commit da li'. Con lo stesso nome di
prima continua a rimandare quello vecchio.
Il controllo si fa sempre: `device_stage_files` + `md5sum`, e i due md5 devono
combaciare. Senza, si pubblica la versione di prima senza accorgersene.
## Pannelli
- 5 pannelli: `pannello-impresa`, `pannello-artigiano`, `pannello-professionisti`, `pannello-negozio` (le 4 categorie business) + `pannello-candidato`.
- Modal "Genera preventivo con AI": stile `.modal-ai` a tutta pagina (fullscreen), header chiaro. Funzione AI (generaConAI/generaTestoPreventivo/calcolaPrezzo) uniforme su tutti i 4 pannelli.
- Badge numero preventivi non risposti sulla card "Richiesta di preventivo": presente su **tutti e 4** i pannelli, negozio compreso (verificato luglio 2026 — la vecchia nota "negozio ancora senza" era superata).

