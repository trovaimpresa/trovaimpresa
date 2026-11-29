# Settembre 2026 — il diario per intero

> Spostato da CLAUDE.md il 29 nov 2026 (sfoltimento). Titoli e date originali qui sotto, testo intatto.

# LE ULTIME DUE SETTIMANE — per intero

# 12 SETTEMBRE 2026 — DA 340 A 1.802 PAGINE, LA CAMPAGNA, E LE FOTO

Sessione lunga, →7← push. Partita da una domanda di Alex («mi posiziono meglio su
Google?») e finita su tre cose diverse: le pagine mestiere+città su tutta Italia,
la prima campagna email vera, e la foto che l'impresa può scegliere.

## LA REGOLA NUOVA DI ALEX (sostituisce «modifica solo quello che chiedo»)

> «facciamo di tutto per favore anche se non te lo chiedo, perché se non lo
> chiedo è perché non lo so come si fa, non perché non lo voglio fare»

Quindi Claude porta a termine il lavoro **per intero** — i pezzi necessari, i
controlli, le parti che Alex non sa di dover chiedere — senza aspettare il
permesso pezzo per pezzo, restando dentro il lavoro in corso.

⚠️ **Resta in piedi la regola del 5 set**: per qualunque cosa che si vede a
schermo, prima l'anteprima in foto (computer E telefono), i file veri si toccano
solo dopo il suo ok.

## DA 20 A TUTTE E 106 LE CITTÀ

**La prova che ha fatto decidere.** Simulato il link che ogni iscritto vero
avrebbe ricevuto nella mail. Su →102← iscritti: solo →46← ricevevano la pagina
del proprio mestiere, →3← la pagina città, e →53← — più della metà — solo la
vetrina, perché la loro città non era fra le →20←. I professionisti stavano
peggio di tutti: geometra a Sassari, geometra a Matera, architetto a La Spezia,
nessuna delle tre coperta. Dopo il lavoro: →86← con la pagina giusta, →11← con
la pagina città, →5← con la sola vetrina.

**Le 106 città sono i capoluoghi di provincia**, e c'è già una
`imprese-<slug>.html` per ognuno. Non servono pagine di provincia separate: le
pagine mestiere pescano per città **O provincia**, quindi Portici finisce dentro
`muratore-napoli`. Le province sono coperte attraverso il capoluogo.

**Controllato prima di generare**: tutti e →106← i file città hanno il riquadro
`settore-locale`, e tutti e →106← i paragrafi sono DIVERSI fra loro (da →577← a
→1.168← caratteri, media →726←). Quindi le →1.802← pagine non sono gemelle.

**Totale**: →1.802← pagine = →17← voci × →106← città. Testo visibile medio
→12.160← caratteri. Titoli e H1 tutti diversi, zero doppioni, zero link rotti.

### Tre script nuovi, che chiudono tre buchi
- `aggiorna-categorie-citta.js` — riscrive la griglia «Categorie disponibili a X»
  in TUTTE le pagine città (→12← artigiani + →6← tecnici verso le pagine vere).
  Ha toccato →87← pagine, →19← erano già a posto. Ogni pagina città regala →17←
  link interni: →1.802← link, nessuno rotto. **Senza questo le pagine nuove
  nascevano orfane**, e una pagina orfana Google la ignora anche se sta in sitemap
- `sincronizza-citta.js` — RISOLVE il problema delle tre copie dell'elenco città.
  Legge solo da `genera-mestiere-citta.js` e riscrive l'elenco dentro
  `netlify/functions/invia-annuncio.js` e `js/condividi-vetrina.js`. Era proprio
  quel disallineamento a far ricevere il link sbagliato a →53← iscritti
- `aggiorna-citta-guide.js` PATCHATO — ora prende solo le prime →20← città
  (`MAX = 20`): →106← pulsanti in fondo a ogni guida sarebbero un muro illeggibile

### La regola che dorme: 6 in evidenza + tutti gli altri
Sopra le →12← imprese la pagina si divide in due: «In evidenza» →6← cartellini
grandi ai Premium (`IN_EVIDENZA`) e «Tutti gli altri a <città>» un elenco
compatto fino a →60← nomi (`MAX_ELENCO`), free compresi. Sotto le →12← non cambia
NIENTE. Verificato: →0← pagine su →1.802← si dividono oggi.

**La giostra** (`ordina()`): quando i Premium sono più di →6←, il punto di
partenza gira ogni settimana e gira diverso su ogni pagina (seme = numero di
settimana + hash del nome file). Se no in una città con →40← Premium ne
pagherebbero →40← e se ne vedrebbero sempre gli stessi →6←. I free restano sotto
ordinati per voto: quello è merito, non turno.

**Il perché strategico**, detto ad Alex: oggi il Premium è un cartellino viola.
Con questa regola diventa «stai in cima con la foto, o stai in una riga di
elenco» — una differenza che si capisce in mezzo secondo, senza togliere niente
a nessuno e senza rompere la promessa «resta gratis».

## DIFETTI TROVATI E CHIUSI OGGI

1. **La provincia che non si chiama come il capoluogo** — il generatore pesca con
   `provincia ilike 'Monza%'`, quindi una ditta di Besana in Brianza sta DAVVERO
   dentro `muratore-monza`; ma email e pannello cercavano la provincia identica
   nell'elenco e mandavano alla scheda. Aggiunta `dallaProvincia()` in tutti e due
   i file. Sistemate «Monza e della Brianza», «Forlì-Cesena», «Massa-Carrara».
   Restano fuori «Verbano-Cusio-Ossola» e «Sud Sardegna»: quelle imprese non
   compaiono nemmeno nelle pagine, quindi il link alla scheda è corretto
2. **«Troppi destinatari in una volta (102). Il massimo è 100»** — `MAX_DESTINATARI`
   era il limite di Resend usato per sbaglio come tetto nostro. Ora la lista si
   spezza in gruppi da →100← (`PER_LOTTO`) con →600←ms di pausa; tetto nostro a
   →1000←. ⚠️ Se un gruppo fallisce a metà NON si dice «non è partita»: si dice
   quante sono partite e che non vanno rimandate
3. **I link non cliccabili nelle email** — uscivano come testo semplice. Funzione
   `cliccabili()` in `testoInHtml`: ogni indirizzo diventa un `<a href>` blu. Si
   linkifica DOPO `esc()` e la punteggiatura finale resta fuori dal link
4. **Il «37 persone» in `admin.html`** — numero scritto a mano e vecchio, tolto
5. **Il generatore si piantava zitto** — `impreseCitta()` chiamava Supabase SENZA
   scadenza: se la rete non risponde (non rifiuta: proprio non risponde) `fetch`
   in Node aspetta per sempre. Aggiunto `SCADENZA_MS = 8000` +
   `AbortSignal.timeout`. ⚠️ **REGOLA**: ogni chiamata di rete dentro uno script
   che Alex lancia a mano deve avere una scadenza — lui vede solo una finestra
   nera ferma e non sa se aspettare o fermare
6. **Nessun modo di scegliere la foto principale** — vedi sotto

## LA CAMPAGNA «LA TUA PAGINA È ONLINE»

Partita alle →11:28← UTC al gruppo «completi»: →98← inviate, →98← consegnate,
→0← rimbalzi, →0← spam. I →4← rimasti fuori (id →54, 55, 59, 60←, iscritti il
→22 lug←) non hanno mai scritto il nome dell'attività.

**Letta una mail VERA col connettore Resend** (al geometra di Livorno Ferraris):
`[PAGINA]` → `/elettricista-vercelli`, `[VETRINA]` → `/profilo-impresa?id=199`,
`[CITTA]` → «Livorno Ferraris». Quel link esisteva solo da quel giorno.
⚠️ **LEZIONE: dopo ogni campagna, leggere una mail vera dal connettore.** Il
difetto dei link non cliccabili non si vedeva né dal codice né dal pannello.

### ⛔ LA QUOTA RESEND È FINITA SUL SERIO (annulla il «falso allarme» dell'8 set)
Resend ha mandato «80%» e «100% of your daily quota» alle →13:28←. Misurato:
→103← email il 12 set. Piano FREE = →100←/giorno, →3.000←/mese.
Il rischio vero non è la campagna (è partita tutta): è che per il resto della
giornata **non parte più niente, comprese le conferme iscrizione**.
Prezzi verificati il 12 set: Free →0←$ (100/giorno) · Pro →20←$/mese (50.000/mese,
nessun tetto giornaliero) · Scale →90←$/mese.
[stated] Alex: «adesso non ho soldi per Resend, lo farò più avanti quando il sito
vive di soldi suoi». **Finché resta il piano free: mandare le campagne la mattina
presto**, così le conferme del pomeriggio passano.

### ⚠️ DUE POSTE DIVERSE, da non confondere
- **RESEND** manda le email AUTOMATICHE (conferme, benvenuto, campagne). È quella
  col tetto giornaliero
- **ARUBA** è la casella di Alex. Le risposte scritte a mano a un'impresa partono
  da lì e NON toccano il tetto di Resend
- ⛔ **«Scrivi a tutti» manda solo a GRUPPI, non a una persona sola.** Alex ha
  provato a rispondere a Lares da lì, ha premuto «Mandala solo a me», e la
  risposta è arrivata a lui. Per rispondere a UNA impresa: Aruba → Rispondi

## LE FOTO DEI LAVORI, E UN ERRORE DI CLAUDE

**La prima risposta vera alla campagna** (Lares Srls, Roma, id →95←, alle
→14:29←): «Grazie, sembra tutto a posto. Come posso aggiungere le foto, perché
trovo solo una e non è la migliore».

⛔ **ERRORE DI CLAUDE, il secondo in due giorni**: ha detto ad Alex che «le foto
dei lavori non si possono caricare». FALSO. Aveva cercato la colonna `foto_urls`,
che su questo progetto non si usa. Le foto stanno nella TABELLA `lavori_foto`
(id, owner_id, foto, titolo, descrizione, pubblico, created_at, ordine) e nel
bucket `foto-lavori`. Il pannello ce l'ha completo: carta «📷 Foto dei lavori» →
sezione `sec-foto-lavori`.
**LEZIONE: prima di dire «questa cosa non esiste», cercare il NOME GIUSTO. Un
grep a vuoto su un nome inventato non è una prova.** Si parte dalla pagina che la
cosa la MOSTRA (qui `profilo-impresa.html`, che legge `lavori_foto`) e si risale.

Numeri veri: `lavori_foto` ha →159← righe di →45← proprietari, →158← pubbliche.
Su →102← imprese, →53← hanno il logo. Lares ha →1← sola foto.

### ⭐ «METTI PER PRIMA» — fatto e pubblicato
Il buco vero c'era: la galleria ordinava per `created_at` e **nessuno poteva
decidere quale foto lo rappresenta**.
- Migrazione `lavori_foto_ordine_12set2026`: colonna `ordine integer not null
  default 0` + indice `(owner_id, ordine desc, created_at desc)`. Additiva: con
  tutte a →0← l'ordine resta quello di prima (verificato su un'impresa con →14←
  foto)
- Il pulsante scrive `max(ordine)+1` sulla foto scelta: passa davanti a tutte
  senza rinumerare le altre. Provato a secco in SQL senza scrivere niente
- Fatto nei →3← pannelli (impresa, artigiano, professionisti) + `profilo-impresa.html`.
  Il negozio resta fuori: lì la sezione non c'è
- ⚠️ **I DUE ORDINI DEVONO RESTARE UGUALI** (pannelli e scheda pubblica), se no
  l'impresa mette la stella e sulla scheda non cambia niente

## COSA SI È CAPITO SU GOOGLE (ragionamento con Alex, niente codice)

**Le tre porte**: (1) ti trovo? sitemap + link interni — aperta oggi; (2) vali la
pena? paragrafo locale, prezzi veri — lavorata; (3) sei meglio degli altri? —
quella dura.

**La verità sulla porta 3**: per «muratore roma» davanti ci sono ProntoPro,
Edilnet, Houzz, PagineGialle. Non si battono adesso. Ma «geometra sassari» non lo
presidia nessuno. **Non combattere per Roma: vinci le città piccole.**

**Le tre leve, in ordine di forza**: (1) i link da fuori — il più forte e il più
lento, e Alex ha già deciso che le testate locali si contattano più avanti;
(2) quello che solo lui può scrivere — è muratore da →25← anni, i concorrenti
hanno pagine scritte da chi non ha mai tenuto una cazzuola; (3) le ricerche
precise invece delle categorie.

⛔ **Detto ad Alex e da tenere fermo**: NON riempire le pagine con imprese prese
da elenchi pubblici senza che loro lo sappiano. Sono profili di gente che non ha
chiesto niente, in Italia con le ditte individuali sono guai veri, e butta via
l'unico vantaggio che ha (essere uno di loro).

## IL DATO CHE APRE TROVALAVORO

I **Subappalti** sono →6← annunci (uno il 12 set: LAKI COSTRUZIONI). **Nessuno
dei →6← aveva un account**: tutti hanno pubblicato senza registrarsi. E →3← di
quei →6← non sono iscritti al sito per niente.
Le **Offerte di lavoro** sono a →0←. La differenza è UNA RIGA di permesso:
`subappalti_insert_public` accetta `anon`, `offerte_insert_owner` pretende
`authenticated` + una riga in `imprese`.
⚠️ `offerte_lavoro` ha GIÀ le colonne `nome_azienda`, `email`, `telefono` e
`impresa_id` può restare vuoto: **il database è già pronto** per l'annuncio
anonimo.
E le query vere di Search Console («stipendio muratore italia», «stipendio
muratore 1 livello», «quanto prende un muratore») sono **lavoratori**, non
clienti: il pubblico di TrovaLavoro arriva già sul sito e oggi se ne va.

## NOTE DI METODO
- Da Cowork in nuvola **Supabase non si raggiunge** (`nacvrsgkyfavykxjxszu.supabase.co`
  fuori dall'allowlist): `node genera-mestiere-citta.js` usa sempre
  `dati-imprese.json`. Per dati freschi si rifà la scorta con l'MCP Supabase
- Da Cowork **`curl` verso trovaimpresa.com torna →000←** (bloccato dal proxy):
  per collaudare dal vivo si usa WebFetch, non curl
- Nei terminali Windows basta aver selezionato del testo col mouse e l'output si
  ferma: si preme Invio e riparte. Dirlo PRIMA di ipotizzare guasti
# 15 settembre 2026 — LA PORTA DEL GESTIONALE, E I CREDITI NETLIFY

Alex: «non voglio togliere il gestionale dal sito ma sdoppiarlo, venderlo sia sul
sito che su Google come gestionale puro». Poi, capito il meccanismo: «ok adesso
ho capito grazie facciamolo adesso».

## LA DOMANDA VERA: serve un secondo account?

No. È **la stessa registrazione con due facce**. Il parametro `?da=gestionale`
sull'indirizzo cambia quello che si vede, non quello che si crea:

| | dal sito | da `?da=gestionale` |
|---|---|---|
| caselle | →7← (nome, email, password, mestiere, regione, provincia, città) | →3← (nome, email, password) |
| titolo | «🏗️ Registrazione Impresa» | «Crea il tuo Gestionale» |
| sottotitolo | «Entra nella rete TrovaImpresa» | «Preventivi, fatture e cantieri in ordine» |
| vetrina | accesa | **spenta** |
| dopo la conferma | pannello | gestionale |

## IL DATABASE — migrazione `vetrina_attiva_15set2026` (già applicata)

`sql/vetrina-attiva.sql` nel repo racconta tutto. In breve:
- `imprese.vetrina_attiva boolean not null default true`
- `imprese_pubbliche` ha una terza condizione: `AND COALESCE(vetrina_attiva, true) = true`
- `crea_profilo_impresa()` legge il metadato con
  `(lower(coalesce(new.raw_user_meta_data->>'vetrina_attiva','')) <> 'false')`

⚠️ **NIENTE cast `::boolean`**: i metadati arrivano come testo e una stringa
storta farebbe saltare TUTTA la registrazione con un errore di conversione. Così
l'unico modo di nascere spenti è scrivere esattamente `'false'`; qualunque altro
valore — assente, vuoto, sbagliato — nasce ACCESO.

⚠️ **COALESCE e non `= true` secco** nella vista: se un giorno la colonna
tornasse null, la scheda deve restare VISIBILE. Il difetto che fa sparire le
schede è peggio di quello che ne mostra una di troppo.

Provato dentro transazioni annullate: →132← imprese, →103← visibili prima e
→103← dopo. Tre finti iscritti: gestionale → SPENTA, marketplace → ACCESA,
valore storto → ACCESA. Dopo il rollback: →0← finti rimasti.

**Provato anche dal vivo**: l'iscrizione vera di Alex (`pinto ristrutturazione`,
15 set ore 17:15) è nata con `vetrina_attiva = false` e metadato `'false'`.

## L'INTERRUTTORE NEI PANNELLI — senza, la porta era una gabbia

Chi nasce con la vetrina spenta non poteva più pubblicarsi. Blocco
«INTERRUTTORE DELLA SCHEDA PUBBLICA» in coda ai →3← pannelli (impresa,
artigiano, professionisti), dentro una funzione anonima, dopo il blocco grande:
non tocca una riga di quello che c'era.
- vetrina spenta → fascia rossa in cima + card «Scheda pubblica: spenta»
- vetrina accesa → solo la card «Scheda pubblica: accesa»
- l'interruttore va nei due sensi
- dopo l'accensione dice che servono **mestiere e città**, se no non lo trova
  nessuno lo stesso. Dirgli solo «fatto» sarebbe una bugia.

⚠️ La card si aggiunge in **CODA** alla griglia, non in testa: il foglio di
stile colora i bordi con `:nth-child(2)` e `:nth-child(3)`, e mettendola in testa
le carte che c'erano già cambiavano tutte colore.

RLS: non serve nessuna funzione nuova, `imprese_update_owner` permette già al
proprietario di scrivere la sua riga.

## ⛔ IL DIFETTO PIÙ IMPORTANTE DELLA GIORNATA: `emailRedirectTo` NON ESISTE

Il modulo mandava `emailRedirectTo: origin + '/login-impresa.html?redirect=gestionale'`.
**Quel valore non viene MAI usato.** Dall'8 settembre il modello della mail su
Supabase punta a mano a `https://trovaimpresa.com/conferma.html?token_hash=...`,
quindi `emailRedirectTo` viene buttato via.

Per questo chi si iscriveva dalla porta del gestionale atterrava sul sito.

**La decisione va presa in `conferma.html`**, guardando chi è: dopo `verifyOtp`
la funzione `adattaAlGestionale()` legge prima
`user_metadata.vetrina_attiva === 'false'`, poi `imprese.vetrina_attiva` come
rete di sicurezza. Se viene dal gestionale cambia titolo, testo e bottone
(«Apri il gestionale» → `/login-impresa.html?redirect=gestionale`).

LEZIONE: prima di aggiungere un parametro a `emailRedirectTo`, controllare cosa
c'è scritto nel modello della mail su Supabase. Se il modello ha un indirizzo
scritto a mano, `emailRedirectTo` è codice morto.

## ⛔ LA TRAPPOLA DEL FILE CHE NON ARRIVA — da ricordare sempre

Tre volte in una giornata `device_commit_files` ha risposto `written` ma sul PC
di Alex è arrivata la **versione precedente**. Git diceva
`nothing to commit, working tree clean` — ed era la verità, non un errore di git.

Causa: la cartella di transito (`/mnt/user-data/outputs/`) qualche volta serve
una copia vecchia quando il `cp` è appena avvenuto. Si è visto anche
dall'orologio del file, indietro di →9← minuti rispetto all'originale.

**REGOLA**: dopo ogni `device_commit_files`, rifare `device_stage_files` dello
stesso file e controllare la dimensione o cercare dentro la modifica. Se non
combacia, riscrivere in una cartella con un nome nuovo
(`/mnt/user-data/outputs/porta-<timestamp>/`) e ricommettere con `force`.
Sintomo tipico: «l'ho sistemato ma sul sito non cambia niente».

## ⛔ I CREDITI NETLIFY — ERA GIA' SCRITTO IL 13 SETTEMBRE, E L'HO ROTTA IO

⚠️ **Errore di metodo, da non ripetere.** Il 13 settembre questa analisi era
gia' stata fatta e messa in `LAVORI-APERTI.md` («DOVE FINISCONO I SOLDI DI
NETLIFY»), con la regola **un solo push a fine lavoro**. Il 15 settembre
Claude non l'ha cercata, ha rifatto la stessa analisi da capo e intanto ha
fatto fare ad Alex →5← push separati. La regola c'era: e' stata rotta.
**Prima di riaprire un tema — prezzi, piani, costi, struttura — si cerca in
`LAVORI-APERTI.md` e in `CLAUDE.md` se e' gia' deciso.**

⛔ **Il piano di Alex e' vecchio** (→$20←, →3.000← crediti) e **se lo cambia
non torna piu'**. Il Pro da' →5.000← crediti: non basterebbe comunque, e
costerebbe di piu'. **Non proporgli di cambiare piano.** La soluzione e'
una sola: pubblicare meno.

### I numeri del 15 settembre (confermano quelli del 13)

Misurato sul pannello di Alex (piano Pro, →3.000← crediti + una ricarica da
→3.000←, finiti tutti e due):

| voce | crediti |
|---|---|
| **Production deploys — →500←** | **7.500** |
| Bandwidth | 38,5 |
| Web requests — →153.664← | 30,7 |
| Compute | 8,3 |
| AI inference | 0 |
| **Totale** | **7.577,5** |

**→15← crediti a pubblicazione.** Il sito che gira, le visite, le funzioni,
l'email del mattino e la chat AI insieme fanno →77← crediti: niente.
Netlify **non conta il tempo** (una build dura →27← secondi), conta le volte.

→3.000← ÷ →15← = **→200← pubblicazioni al mese**, cioè ~→6← al giorno.
Alex ne aveva fatte →500←, →17← al giorno.

⛔ **REGOLA FISSA**: si prepara tutto il lavoro, si mandano le foto, si controlla
che i file siano arrivati davvero, e si dà **UN SOLO PUSH** alla fine. Mai un
push per ogni correzione. La ricarica di Alex arriva **dopo il →20← di ogni
mese**.

## ALTRI DIFETTI TROVATI E RIPARATI OGGI

1. **«Rimanda l'email»** non portava il `?redirect=gestionale` (nei →3← moduli e
   in `login-impresa.html`). Sistemato — anche se, vedi sopra, su quella strada
   `emailRedirectTo` conta poco.
2. **I pulsanti «Provalo» e «Comincia adesso» erano morti al secondo clic**:
   puntavano tutti e due a `#scegli`, e se l'indirizzo finisce già con `#scegli`
   il browser non si muove. Non è un errore: è come funzionano le ancore. Adesso
   il clic è gestito a mano in `prova-il-gestionale.html`, con lo sconto
   dell'altezza della barra appiccicata.
3. **Il modulo di registrazione si allargava per tutto lo schermo** mentre la
   testata blu restava stretta — su un monitor grande le caselle erano lunghe
   →1.800← px. Il `.container` da →680← px si chiude subito dopo la testata
   (c'è un `</div>` di troppo), quindi `.content` non era dentro niente. Invece
   di spostare i div si è dato a `.content` le stesse misure:
   `padding: 32px 24px; max-width: 680px; margin: 0 auto; box-sizing: border-box`.
   ⚠️ Il difetto c'era anche sulla registrazione NORMALE, non solo su quella del
   gestionale.
4. **«solo così il tuo profilo diventa attivo e i clienti possono trovarti»**:
   una bugia per chi arriva dal gestionale, che ha la vetrina spenta. Adesso la
   frase cambia.

## LA PAGINA DI VENDITA — `prova-il-gestionale.html`

- Le →3← porte sono salite **sopra** i prezzi (prima stavano a →1.211← px
  dall'alto: si vedeva il prezzo prima di come si comincia)
- Una parola sola su tutti e tre i pulsanti: **«Iscriviti»**
- I due piani hanno lo **stesso bordo**: prima quello con l'AI aveva bordo blu e
  sfondo sfumato e sembrava già scelto, l'altro uno scarto
- ⚠️ Togliendo «30 giorni gratis» dal pulsante arancione, quella promessa si
  legge solo dentro la pagina. Se le iscrizioni calano, è la prima cosa da
  rimettere

## GOOGLE — il gestionale è entrato nell'AI Overview

Cercando «gestionale trovaimpresa», l'AI Overview di Google scrive:
«Se stai cercando **Trova Impresa** (trovaimpresa.com), ti riferisci a un noto
**software gestionale in cloud specifico per imprese edili e artigiani**» — con
il prezzo giusto, →249← € all'anno, e →3← citazioni a trovaimpresa.com. Sotto,
primo e secondo risultato sono due pagine sue; nella colonna di lato c'è
**Odoo**. Le →27← pagine del 13 settembre stanno funzionando.

⚠️ **Il nome fa confusione**: l'AI Overview mette le mani avanti con «se invece
intendevi un sistema per cercare i dati legali di un'altra azienda…». *Trova
Impresa* suona come «trova i dati di un'impresa», tipo visura. Nelle pagine del
gestionale scrivere sempre **«gestionale per imprese edili»**, mai
«TrovaImpresa» da solo: al nome nudo Google non sa ancora attaccare il
significato giusto.

I «3 mesi in regalo» sono già spariti da tutte le pagine (controllate →12←):
resta solo in `termini-condizioni.html` come *«Promozione chiusa il 13 settembre
2026»*, e lì **deve restare** — chi l'ha avuta ce l'ha fino a scadenza.

## NOTE DI METODO (aggiunte oggi)

- **Da Cowork in nuvola trovaimpresa.com non si raggiunge nemmeno con Playwright**
  (proxy: `ERR_TUNNEL_CONNECTION_FAILED`). Per collaudare dal vivo si usa il
  browser sul PC di Alex (`Claude_Browser__javascript_tool` con `fetch`): legge
  le pagine pubblicate e non costa crediti Netlify.
- **Claude non crea account.** La prova finale di un'iscrizione — email vera,
  link di conferma, atterraggio — la fa Alex. Dirglielo sempre, invece di
  lasciar credere che sia stato collaudato tutto.
- **Ogni `execute_sql` dell'MCP Supabase è una transazione a sé**: un `begin;`
  non sopravvive alla chiamata dopo. Le prove con finti utenti vanno scritte
  **in una sola query**, e si controlla sempre dopo che non sia rimasto niente.


---

# IL 17 SETTEMBRE 2026 — IL `noindex` SULLA PORTA DEL GESTIONALE

Commit →bafd185←. →2← file: `prova-il-gestionale.html`, `sitemap-gestionale.xml`.

## Il fatto

La porta separata del gestionale, costruita il →15 settembre← (`?da=gestionale`,
`vetrina_attiva`, interruttore nei pannelli), non e' mai uscita su Google.
Il motivo era una riga sola dentro `prova-il-gestionale.html`:

    <meta name="robots" content="noindex,follow">

Unica pagina del sito con quel tag. Verificato a mano su `index.html`,
`prezzi.html`, `software-gestionale-imprese-edili.html`,
`gestionale-termoidraulici.html`: nessuna ce l'ha.

In piu': `canonical` con il `.html` finale (tutte le altre pagine senza), e la
pagina assente da tutte e →3← le sitemap.

## Cosa e' stato cambiato

| Prima | Dopo |
|---|---|
| `<meta name="robots" content="noindex,follow">` | riga tolta |
| `canonical …/prova-il-gestionale.html` | `canonical …/prova-il-gestionale` |
| `<title>Prova il gestionale — TrovaImpresa</title>` | `<title>Gestionale TrovaImpresa per l'edilizia — preventivi, fatture e cantieri</title>` |
| non in sitemap | prima riga di `sitemap-gestionale.xml`, `priority 1.0` |

Il titolo nuovo e' una scelta di Alex: vuole che cercando **«gestionale
trovaimpresa»** esca il prodotto, non un articolo del blog.
⚠️ Non contraddice la regola del →13 set← («nelle pagine scrivere sempre
*gestionale per imprese edili*, mai *TrovaImpresa* da solo»): qui il nome nudo
non c'e', c'e' *Gestionale TrovaImpresa **per l'edilizia***, che il significato
ce l'ha attaccato.

## Regole nuove, da non ridimenticare

- ⛔ **Sospetto «Google non ci trova» → prima cosa: `grep robots <pagina>`.**
  Prima delle sitemap, prima dei link interni, prima della home. →3← minuti.
- ⛔ **L'ordine e' push → Netlify Published → test in tempo reale → richiesta di
  indicizzazione.** Chiedere l'indicizzazione prima che il deploy sia online fa
  leggere a Google la versione vecchia e la richiesta viene RIFIUTATA.
- ⛔ **Le sitemap si mandano dal menu «Sitemap», non da «Controllo URL».**
  Da Controllo URL la richiesta viene accettata ma non serve a niente.
- ⛔ **Una pagina con `noindex` e `priority 1.0` nella sitemap non da' nessun
  avviso**: la sitemap tace e Google obbedisce al `noindex`.

## Metodo — l'errore piu' costoso della serata e' stato di Claude

Alex ha scritto **due volte** «forse non ci capiamo». Nel mezzo Claude ha
risposto per un'ora a domande che non erano quelle fatte: ha spiegato la home,
poi le descrizioni vecchie su Google, poi ha proposto un menu nuovo — mentre la
domanda era «perche' cercando il mio gestionale esce un blog».

**Regola: quando la risposta non combacia con la domanda, ci si ferma e si
chiede in una riga. Non si indovina una seconda volta.** Indovinare due volte
di fila costa piu' tempo di qualunque domanda.

Corollario gia' scritto altrove ma ignorato oggi: **prima di dire «non era mai
stato fatto», cercare nel quaderno.** Il lavoro del →15 settembre← era scritto
in `LAVORI-APERTI.md` e Claude ha detto ad Alex che non c'era traccia.


# LA NOTTE DEL 17 SETTEMBRE 2026 — I 30 GIORNI DI PROVA NASCONO COL PROFILO

`prova-il-gestionale.html` promette «30 giorni gratis, senza carta». Chi si
iscriveva da quella porta nasceva con `gest_prova_fine` vuoto — →0← righe su
→137← ce l'avevano — e trovava il **paywall** al primo ingresso.

Migrazione **`prova_30_giorni_porta_gestionale_17set2026`**, due funzioni:

- `crea_profilo_impresa()` scrive `now() + interval '30 days'` **solo** quando
  `raw_user_meta_data->>'vetrina_attiva' = 'false'`, cioe' solo dalla porta del
  gestionale. Dal marketplace non cambia niente.
- `imprese_blocca_piano()` ha un'eccezione nuova, la **1-bis**: passa l'INSERT
  quando `current_setting('app.nascita_profilo')` vale `'1'`.

## ⛔ Perche' il contrassegno e non un controllo sul ruolo

`imprese_blocca_piano()` azzera `gest_prova_fine` su ogni INSERT che non venga
da `service_role`/`postgres`/`supabase_admin` — regola del →30 ago←, e va
tenuta. Allargarla al ruolo con cui gira la registrazione sarebbe stato fragile.

`app.nascita_profilo` lo accende **solo** `crea_profilo_impresa()`, per la riga
che sta creando lei, e lo spegne alla riga dopo (anche nel ramo `exception`).
**Dal browser non si puo' accendere**: PostgREST lascia passare solo i parametri
con prefisso `request.`. Provato fingendo il ruolo `anon`: un UPDATE del browser
a →9999← giorni viene respinto, un INSERT a mano con la prova dentro viene
azzerato, e la nascita legittima tiene i suoi →30← giorni.

## ⚠️ Se un giorno si tocca questa roba

La prova e la vetrina viaggiano **sullo stesso metadato**: `vetrina_attiva`
uguale a `'false'` vuol dire insieme «vetrina spenta» e «30 giorni aperti».
Se un giorno servisse una nascita con la vetrina spenta **senza** prova, quel
metadato non basta piu': ci vuole un `da_gestionale` suo, scritto dai →3← moduli.

## Regola nuova

- ⛔ **Una promessa scritta su una pagina e' un collaudo da fare.** «30 giorni
  gratis» stava li' dal →14 settembre← e non li riceveva nessuno. Quando una
  pagina promette qualcosa, si controlla nel database che quel qualcosa arrivi.


# 18 SETTEMBRE 2026 — LA PAGINA DEL GESTIONALE SI CHIAMA `/gestionale`

Si chiamava `prova-il-gestionale.html`. La gente su Google scrive **«gestionale
trovaimpresa»**, non «prova il gestionale»: l'indirizzo non combaciava con la
ricerca. Adesso indirizzo, `<title>` e `<h1>` dicono tutti e tre **Gestionale
TrovaImpresa**.

- `/prova-il-gestionale` → `/gestionale`, **301 con `force = true`**. Il `force`
  serve perche' il vecchio file e' rimasto nella cartella: senza, Netlify
  servirebbe il file e il rinvio non partirebbe.
- La scorciatoia `/gestionale` → `gestionale-invito.html` e' diventata
  `/invito-gestionale`. `gestionale-app.html` chiama sempre
  `gestionale-invito.html?codice=…`, quindi non si rompe niente.
- →90← link cambiati in →32← file, **generatore compreso**
  (`genera-pagine-gestionale.js`): se si cambia un indirizzo e non si tocca il
  generatore, la prima rigenerazione delle pagine rimette il link vecchio.

## Regola nuova

- ⛔ **L'indirizzo di una pagina e' una parola chiave.** Deve contenere quello
  che la gente scrive su Google, non come la chiamiamo noi in casa. Prima di
  battezzare una pagina: quale ricerca deve intercettare?
- ⛔ **Prima di prendersi un indirizzo, cercarlo in `netlify.toml`**: puo' gia'
  rinviare da qualche parte.


# 18–19 SETTEMBRE 2026 — «IL GESTIONALE SA LA COSA, MA NON TE LA FA TROVARE»

Due giornate su una cosa sola: non funzioni nuove, ma **avvisi che dicevano
«c'e' un problema» senza dire dove**. Alex l'ha chiesto cosi': «controlla cosa
puo' mancare per funzionare e essere piu' completo possibile… se alcuni
passaggi sono troppo difficili da capire, semplifichiamoli».

## ⛔ LA REGOLA NUOVA, IN UNA RIGA

> **Ogni messaggio che dice «c'e' qualcosa» deve anche dire DOVE, e portarci.**

Trovata cinque volte in due giorni, sempre uguale: il gestionale conosceva
gia' la risposta (il numero del SAL, quale casella, quale fattura) e la
buttava via mentre scriveva il messaggio. Non era un problema di codice
mancante: era informazione gia' in mano, non consegnata.

## GLI →8← BUCHI, CHIUSI E PROVATI DAL VIVO

| n | dove | prima | adesso |
|---|---|---|---|
| 1 | file per lo SDI | →25← righe e un solo «Ho capito» | raggruppate per posto, un tasto per gruppo |
| 2 | resoconto prezzario | le righe dicevano il problema | le righe ci portano |
| 3 | «non so dove cercare i prezzi» | solo testo | due tasti veri |
| 4 | cronoprogramma | →3← avvisi che sparivano | portano alla pagina e alla casella |
| 5 | fatture emesse | «mancano le n.3, n.5» | apre il Cestino (solo se ci sono davvero) |
| 6 | SAL non collegato | messaggino cancellato da «Fattura creata» | pannello che dice **quale** SAL e ci porta |
| 7 | emetti senza cliente | messaggino che svaniva | la tendina si segna in rosso e prende il fuoco |
| 8 | eliminazione a meta' | `alert()` con l'elenco dentro | resta in cima al Cestino finche' non lo chiudi |

⚠️ **Il buco 6 era il piu' caro**: senza quel collegamento si puo' fatturare
**due volte lo stesso acconto**. E il messaggio che lo diceva veniva cancellato
tre righe dopo da «Fattura creata ✔», che gli finiva sopra.

## L'APERTURA DEL GESTIONALE: DA →16,8← A →1,5← SECONDI

`js/cestino.js` faceva **→28← domande di prova al database a ogni apertura**,
per ogni iscritto, solo per sapere se le tabelle avevano la colonna
`eliminato_il`. La risposta non cambia mai: adesso si ricorda per →30← giorni
(`localStorage`, chiave `gest_cestino_colonne`).

⚠️ **La trappola dentro la correzione**: senza la riga
`if (!daFare.length) { aggiornaMotivo(); return Promise.resolve(); }` la
promessa `cestinoPronto()` non si chiudeva mai e **ogni Elimina restava
bloccato**. Una cache che non risolve la promessa e' peggio di nessuna cache.

⚠️ **E la trappola nella misura**: il browser dentro l'app Claude aggiunge
~→600← ms a ogni connessione nuova. Misurando li' sembrava che la correzione
non servisse. Provata la stessa pagina in Chrome vero: →16,8← → →1,5←.
**Le misure di velocita' si fanno in Chrome vero, mai nel browser dell'app.**

## IL CONTROLLO DEGLI AGGIORNAMENTI DEL DATABASE (19 set)

Il database e' **UNO SOLO** per tutti gli iscritti. Se un aggiornamento c'e',
c'e' per tutti; se manca, e' rotto per tutti insieme. Quindi non esiste
«l'iscritto a cui manca una migrazione»: o manca a tutti o a nessuno.

Il rischio vero e' un altro: **Alex scrive un file sql nuovo e si dimentica di
eseguirlo**. Adesso ci sono due reti:

1. **Nel gestionale** — `js/fondatore.js`, variabile `PROVE`: →149← controlli
   su →37← file sql, **una sola domanda** al database (funzione
   `gest_schema_mancanti`, in `sql/controllo-aggiornamenti.sql`). Gira solo
   per Alex, →6← secondi dopo l'apertura. Se manca qualcosa: barra rossa col
   nome del file da eseguire.
2. **Al push** — `tools/controllo-push.js`, **punto 8**: legge la cartella
   `sql/` e **ferma la pubblicazione** se un file sql nominato dal gestionale
   non e' in `PROVE`, o se `PROVE` nomina un file cancellato.

Provato il 19 settembre: →149← controlli, →833← ms, **zero mancanti**.

⚠️ **Due esclusioni volute**, scritte come eccezioni in `controllo-push.js`
(`FUORI_APPOSTA`) per non avere avvisi finti a ogni push:
`gest_note.eliminato_il` (tolta il 9/8, rompeva le note del calendario) e
`nol_mezzi.eliminato_il` (tabella sparita il 4/9).

⛔ **La trappola del lettore sql**: un `alter table` puo' aggiungere **piu'
colonne in una volta sola**. Leggendo solo la prima si perdevano →54← colonne
su →151←. Se un giorno si riscrive quel pezzo: si prende **tutta**
l'istruzione fino al punto e virgola, poi dentro si cercano tutte le
`add column`.

## ⚠️ LE LEZIONI — TUTTE E TRE MIE

**1. Misurare prima di lavorare. Due lavori interi sono morti cosi'.**
- «Sistemare i →35← messaggi sql»: controllate tutte le migrazioni, **c'erano
  tutte**. Quei messaggi sono rami morti che non vede nessuno. Il lavoro non
  esisteva — ed e' diventato il controllo qui sopra.
- «Far girare le migrazioni per ogni iscritto»: il database e' uno solo.
  Il lavoro non esisteva proprio.

**2. Una cosa non e' finita finche' non l'hai toccata sul sito vero.**
Il →19← settembre il collaudo dal vivo ha trovato **→3← difetti** che
`node --check` aveva lasciato passare tranquillamente:
- «Copia l'elenco» **non copiava**: `navigator.clipboard` e' negato in
  parecchi browser. **Cura: prima la strada vecchia** (`textarea` nascosta +
  `document.execCommand("copy")`), che funziona sempre e non chiede permessi;
  quella nuova solo come riserva.
- «L'ho sistemato, togli l'avviso» lasciava l'avviso a schermo →3← secondi
  (il rinfresco e' asincrono): si toglie **prima** dal DOM, poi si rinfresca.
- Il SAL non trovato non diceva **niente** — cioe' il difetto che stavamo
  togliendo.

**3. Un tasto pubblicato puo' essere morto.**
Il →18← settembre ho pubblicato `data-action="vai-sezione"` in
`gest-computo-pdf.js` **senza** il pezzo che lo ascolta in
`gestionale-app.html`. Il tasto c'era, si cliccava, non succedeva niente.
⛔ **Quando si inventa un `data-action` nuovo, si controlla che il suo
`if(a==="…")` sia davvero nel file grande, e si prova il clic dal vivo.**

## ⚠️ IL FILE CHE TORNA INDIETRO — CONFERMATO E CON LA CURA

Il →19← settembre e' successo di nuovo: `device_commit_files` risponde
**`written`**, ma poi il file sul computer e' quello di prima (le scritture di
Claude e i `git add -A` di Alex si pestano i piedi). Il push diceva
**«nothing to commit»** con dentro →30← righe di lavoro sparite.

**La cura, da fare sempre:** dopo ogni `device_commit_files`, **ristaggiare il
file e confrontarlo** con la copia in `/mnt/user-data/outputs/`. Se non
combaciano, si riscrive con `force: true` e si ricontrolla. Solo allora si da'
ad Alex il blocco git.

## ⚠️ TRE DIAGNOSI SBAGLIATE, RITIRATE IN PUBBLICO

1. «Crediti formativi si vede all'artigiano e non all'impresa» — avevo letto
   l'elenco delle sezioni nel DOM invece del menu. Non la vede nessuno dei due,
   ed e' giusto cosi'.
2. «pulizia ed elettricista sono reparti fantasma» — stanno nel Cestino dal
   →21← agosto, **scritto nel commento di Alex del →4← settembre**.
   ⛔ Prima di riaprire una decisione, **cercare se e' gia' scritta**.
3. «La correzione del cestino non ha migliorato niente» — misurata nel browser
   sbagliato (vedi sopra).

## Regole nuove, in breve

- ⛔ Ogni messaggio che dice «c'e' qualcosa» deve dire **dove**, e portarci.
- ⛔ Un tasto che non porta da nessuna parte e' peggio di nessun tasto: se non
  c'e' niente da aprire (un numero mai usato, per esempio), **il riquadro resta
  fermo**.
- ⛔ Le misure di velocita' **in Chrome vero**, mai nel browser dentro l'app.
- ⛔ Dopo `device_commit_files`, **ristaggiare e confrontare** prima di dare il
  blocco git.
- ⛔ Un `data-action` nuovo si prova **cliccandolo**, non leggendolo.
- ⛔ Un avviso che comparirebbe a ogni push va messo fra le **eccezioni con il
  suo perche'**: un avviso finto ripetuto insegna a saltare gli avvisi.

---

# 26 SETTEMBRE 2026 — LE IDEE RUBATE AI GESTIONALI STRANIERI

Alessio ha chiesto di «rubare idee» ai gestionali fuori dall'Italia (Jobber,
Buildertrend, Plancraft, Tradify...). Ne ha scelte cinque, fatte tutte
insieme, un solo push. Codice nuovo quasi tutto in **`js/gest-ai-cantiere.js`**
(stesso stile degli altri js/ del gestionale: non in un IIFE, un suo
ascoltatore su `[data-action]`).

| n | cosa | dove si apre |
|---|---|---|
| 1 | **Foto della fattura del fornitore**: l'AI legge fornitore, numero, data, totale IVA compresa, scadenza; propone di aggiungere il fornitore se non c'e'; la foto resta fra i documenti del fornitore | Fornitori → «📷 Fotografa una fattura» / «+ Fattura da pagare» |
| 2 | **«Parla»**: microfono del browser (Web Speech, gratis) nella riga AI di lavoro, cliente, preventivo | riga «AI» dentro i moduli |
| 3 | **Aggiorna il cliente**: dai rapportini del periodo l'AI scrive il messaggio WhatsApp | finestra del lavoro → «📣 Aggiorna il cliente» |
| 4 | **Scrivilo meglio**: riscrive il messaggio al cliente senza cambiare date e prezzi, con «Torna com'era» | dentro «Aggiorna il cliente» e nell'email del documento al cliente |
| 5 | **Scelte del cliente**: l'impresa mette le possibilita' (con foto e prezzo), il cliente sceglie da `trovaimpresa.com/scelte?t=...` senza account e conferma; all'impresa arriva un'email | finestra del lavoro → «🎨 Scelte del cliente» (non per i professionisti) |

## Dove sta cosa

- **Edge Function nuova `ai-cantiere`** (Supabase, verify_jwt): le feature
  `dati_fattura_fornitore` (con immagine o PDF), `resoconto_cliente`,
  `scrivi_meglio`. 1 credito l'una, stesse funzioni SQL di `ai-generate`
  (consume/settle/refund). Copia nel repo: `supabase/functions/ai-cantiere/index.ts`.
  ⛔ `ai-generate` NON e' stata toccata apposta.
- `js/ai-integrazione.js`: nuova porta `AI.cantiere(feature, testo, file, json)`.
- **Tabelle nuove** `gest_scelte` e `gest_scelte_link` — `sql/gest-scelte.sql`,
  eseguito il 26/9 (migrazione `gest_scelte_26set2026`), in `PROVE` di fondatore.js.
  Niente `eliminato_il` apposta: il cestino non le conosce e una scelta buttata
  la vedrebbe ancora il cliente. Trigger `gest_scelte_controlla_lavoro`: il
  lavoro deve essere dell'impresa che scrive.
- **`netlify/functions/scelte-cliente.js`**: l'unica porta del cliente. Chi e'
  lo dice solo il token; dopo la conferma le scelte sono ferme (409), si
  riaprono dal gestionale.
- **`scelte.html`**: la pagina del cliente, noindex, grande, col pollice.

## Decisioni di Alessio

- ⛔ In fondo al messaggio «Aggiorna il cliente» **niente** riga «Lavori seguiti
  con TrovaImpresa»: l'aveva proposta Claude, Alessio l'ha fatta togliere.
  Il messaggio porta solo il nome dell'impresa (da Dati azienda).
- Al resoconto l'AI non riceve nome ne' indirizzo del cliente, e non parla mai
  di soldi. Il «Buongiorno Marco» lo mette il gestionale.

## Provato prima del push

Edge function con un finto (13 prove verdi: immagine, PDF, file sbagliato,
JSON rotto → rimborso, crediti finiti → 402). SQL su Postgres 16 vero (altro
account rifiutato da RLS e dal trigger, cascata sul lavoro). Le 5 funzioni nel
gestionale vero col finto delle imprese, computer e telefono: zero errori.
⚠️ Le risposte VERE dell'AI si vedono solo sul sito, dopo il push.

---

# 26 SETTEMBRE 2026 (pomeriggio) — PREZZI, GALLERIA, CHAT

Idee prese da siti stranieri (Thumbtack, Houzz), scelte da Alessio. Un push solo.

| cosa | dove |
|---|---|
| **«I tuoi prezzi»** nei 3 pannelli (impresa, artigiano, professionisti): l'impresa scrive «Rifacimento bagno — da 6.000 € a lavoro finito» | `js/prezzi-impresa.js` (aggiunge da solo sezione `sec-prezzi` e carta dopo «Foto dei lavori», avvolge `showSection`) · tabella `prezzi_impresa` |
| **I prezzi sulla scheda pubblica** (carta `#card-prezzi-impresa`, prima di «Quanto costa»; nascosta se non ce ne sono) | `profilo-impresa.html` |
| **Galleria «Lavori realizzati»**: le foto di «Foto dei lavori» di tutte le imprese, filtri tipo/città/cerca fatti DAL DATABASE a pezzi da 24; il tocco porta alla scheda | `lavori-realizzati.html` · vista `galleria_lavori` (security_invoker) · link sotto le foto di ogni scheda · sitemap |
| **Chat: email di avviso** all'impresa quando il cliente scrive, al cliente quando l'impresa risponde (link `profilo-impresa?id=X&chat=<codice>` che riapre la chat da qualsiasi telefono) | `netlify/functions/chat-avviso.js` · tabella `chat_avvisi` |
| **Chat: numeri ed email non si cancellano più** (tolto il trigger `pulisci_chat`) | `sql/chat-avvisi.sql` |
| **Chat: Invio manda, e un invio fallito lo dice** (il testo resta nella casella) | scheda + 3 pannelli |
| **Tolta la casella «giro la richiesta ad altre 5 imprese»** | `profilo-impresa.html` |

## Decisioni e cose da sapere

- ⛔ La casella «se l'impresa non risponde in 48 ore giro la richiesta ad altre 5 imprese» **non l'ha mai fatto nessuno**: nessuna funzione inoltrava. Era una promessa falsa, ed era contro il modello vetrina (5 set). Tolta; `condivisibile` si scrive sempre false.
- ⛔ Galleria: **niente commenti** fra imprese (deciso con Alessio): diventerebbero critiche fra concorrenti e andrebbero controllati a mano.
- ⛔ `chat-avviso.js`: chi scrive a chi lo decidono i MESSAGGI nel database, non il browser. L'email del cliente si prende solo dai messaggi scritti dal cliente (così un'impresa non manda email a chi vuole). Una email ogni 30 minuti per conversazione e verso, massimo 20 avvisi al giorno per impresa. 10 prove verdi + 2 sabotaggi accusati.
- ⚠️ `chat_avvisi` ha RLS accesa e ZERO regole, ma la SELECT data a `authenticated`: serve solo perché `gest_schema_mancanti` (che guarda information_schema) la veda. Senza, il controllo del fondatore la darebbe mancante.
- ⚠️ `maschera_contatti` resta: la usa ancora `trg_pulisci_preventivo` sulle richieste di preventivo.
- ⚠️ Resend gratuito = 100 email al giorno in tutto il sito: gli avvisi della chat ci passano dentro.
- Numeri al 26 set: →110← foto pubbliche di →44← imprese nella galleria; nella chat c'era →1← solo messaggio da sempre.
- Migrazioni applicate: `prezzi_e_galleria_26set2026`, `chat_avvisi_26set2026` (file in `sql/`, righe in `PROVE` di fondatore.js).

## 26 set (sera) — la grafica di Foto dei lavori, Messaggi, I tuoi prezzi

- `js/sezioni-vetrina.js` (nei 3 pannelli, DOPO `prezzi-impresa.js`): solo aspetto, stile limitato a `#sec-foto-lavori`, `#sec-messaggi`, `#sec-prezzi`, larghezza massima →1100← px (Alex: «queste linee lunghe e piatte»).
- Foto dei lavori: riquadro grande «Tocca per scegliere la foto» con anteprima; **l'elenco `#lista-lavori-foto` è stato spostato dal RIEPILOGO dentro la sezione** (la funzione lo trova per id). `salvaLavoroFoto` avvolta solo per svuotare l'anteprima.
- Messaggi: conversazioni a riquadri con iniziale e ora (avvolge `renderListaConversazioni`), chat aperta con testa (nome, email, pulsanti a destra; avvolge `apriConversazione`).
- ⚠️ `js/freccia-indietro.js` parte PRIMA e trasforma i «← Torna» in `.ti-back`: chi aggiunge sezioni dopo di lui deve scrivere la freccia già fatta (come `prezzi-impresa.js`).
- Alex: «il sito è tutto così, miglioriamolo». Deciso di andare un pannello/sezione alla volta, sempre con le foto prima.
- 26 set (sera, 2): il RIEPILOGO dei pannelli nello stesso `js/sezioni-vetrina.js` — al centro (max →1240← px, anche Foto/Messaggi/Prezzi: sul 1920 di Alex restava un buco a destra), copertina max →320← px, carte in riga icona+scritte, via le strisce colorate, emoji QR/Priorità/Video → icone. ⚠️ Nelle carte doppie (lavoro, subappalto) la colonna va scritta a mano, se no la scritta finisce nella colonna stretta dell'icona. Calendario e «I due gestionali» ancora da rifare.
- Home: riquadro `#le-idee` «Cerchi idee per casa?» → `/lavori-realizzati`, subito dopo `#categorie`.

---

# 27 SETTEMBRE 2026 — LA GRAFICA DEI GESTIONALI, IL LOGO, E L'ASSISTENZA CHE AVVISA

Giornata lunga, →11← push, tutti provati dal vivo su trovaimpresa.com.

## Grafica (gestionale principale + Noleggio)
- **Righe «gonfie»**: ogni lista (`.griglia-schede > .job`) e' una riga con filo
  colorato a sinistra (`--acc` per sezione, in `css/gestionale.css`), ombra, «Apri» a destra.
  Nel Noleggio stesse righe su `.nol-elenco > .nol-card` e `#prom-list > .card`
  (CSS dentro `gestionale-noleggio.html`, prefisso `#app-root`).
- **Promemoria a righe**: `js/gest-promemoria.js` ora passa `cards:` a `renderTabella`
  (`promCard`, usa `schedaJob`). La nota gialla (`.job-note`) sta su una riga sua.
- **Menu del telefono**: icone →34← px a menu aperto (`.side.open`).
- **Noleggio**: menu in alto a →16,5← px; tolto `&nbsp;` dalle `.sub` vuote (3 punti).
- `js/gest-icone.js`: aggiunta l'icona `ripeti` (🔁 🔄).

## Il logo dell'impresa (richiesta n. 1 di «Chiedi una funzione», chiusa «Fatta»)
- `js/gest-logo.js` (IIFE): legge `imprese.logo_url` (lo stesso della vetrina,
  deposito `loghi-imprese`, `<uid>/logo.webp`). Slot `[data-logo="grande"]` nella
  prima schermata (se manca: riquadro «+ Il tuo logo» che lo carica) e
  `[data-logo="piccolo"]` in barra reparto, menu del telefono e testata Noleggio.
  La pagina lo accende con `gestLogoAvvia(sb,()=>sbUid)` subito dopo `let sbUid`.
- **Nei PDF**: `window.gestLogoPdf(doc,M,y)` disegna il logo sopra il nome
  dell'impresa e restituisce la y nuova. Chiamato in →7← PDF: `generaPdf` (app),
  `prevPdf`/`incaricoPdf`/`ordinePdf`/`verbalePdf` (gest-documenti-pdf.js),
  `fatturaPdf` (gest-fatture.js), `salPdf` (gest-sal-prezzario.js).
  ⛔ NON nei fogli del computo (Lista gara, analisi): intestazione del modello ufficiale.
  Se il logo non si carica il PDF esce lo stesso (timeout 6 s, ridisegnato in PNG).

## «Chiedi una funzione» e «Assistenza diretta»
- Card del menu modello «1» (bordo blu pieno, icona nel tondo, stessa altezza).
  Con qualcosa di nuovo la card si accende d'arancione, tondo rosso col numero, e la
  scritta diventa «Hai una risposta nuova» / «Hai un messaggio nuovo» (solo CSS, `:has`).
- Nel Noleggio: due riquadri in cima al Riepilogo (`.nol-cta`, `data-sup-apri`) e le
  due sezioni copiate, codice con prefisso `sup` dentro l'IIFE. Stesse tabelle.
- Esempi da toccare (`data-rq-es`), microfono «Parla» (riusa `aiMicrofono` di
  gest-ai-cantiere.js), Invio manda / Maiusc+Invio a capo, spunte «✓ Inviato / ✓✓ Letto».
- Bug chiuso: `.asst-chip` mostrava un riquadro vuoto (display vinceva su `[hidden]`).

## Le email (Resend) — PROVATE CON EMAIL VERE
- **Impresa scrive in Assistenza → Alessio**: `netlify/functions/supporto-avviso.js`.
  Dal browser solo `msg_id` + gettone; il server controlla che il messaggio sia di chi
  chiama e scritto da meno di 10 min. Una email ogni 15 min per impresa.
- **Alessio risponde → impresa**: dentro `admin-supporto.js` azione `reply`
  (una ogni 15 min per conversazione; `origine` decide il link, gestionale o sito).
- **Richiesta cambia stato o riceve risposta → impresa**: azione `avvisa_richiesta`
  di `admin-supporto.js`, chiamata da `admin.html`.
- `richiesta-funzione.js`: parte solo per richieste di meno di 10 min (prima chiunque
  poteva rimandare le email di una richiesta vecchia).
- ⚠️ Tutto dentro le →100← email al giorno di Resend gratuito.

## Pannello admin
- «Cosa chiedono»: filtro «Da fare / Tutte», risposta in una casella dentro la
  scheda (niente piu' `prompt()`), stato attuale acceso in blu, avviso `rqaToast`.
- Chat: sotto le tue risposte «✓ Consegnata / ✓✓ Letta».

## L'ACCOUNT SBAGLIATO (successo davvero oggi)
Alessio ha aperto il gestionale dall'admin e l'ha trovato vuoto: in un'altra scheda
era entrato con **pintoalessio@hotmail.it** (account di prova, reparto «pinto
ristrutturazione»). Il browser tiene UN account alla volta per tutto il sito, e il
pulsante «Apri il Gestionale» dell'admin apre quello collegato.
- Prima schermata del gestionale: «Sei dentro come … · Cambia account» (gest-logo.js).
- `js/fondatore.js`: se il browser e' quello dell'admin (`ti_admin_user`) e l'account
  NON e' in `AMMESSI`, fascia arancione «qui sei dentro come …» + «Esci e rientra col tuo».
- Consiglio dato: l'account di prova si apre in una finestra in incognito.

## Da ricordare
- Il negozio (`gestionale-negozio.html`) non esiste piu' nella cartella.
- Il Noleggio ha il menu in alto, non a sinistra: deciso di lasciarlo cosi'.

# 27 SETTEMBRE 2026 — CHIUSE LE PORTE DELLE EMAIL

Trovato nel controllo completo del sito: →6← funzioni spedivano email firmate
TrovaImpresa a chiunque, senza controllare chi le chiamava (bastava conoscere
l'indirizzo). Rischio: dominio in lista nera dello spam → tutte le email del
sito (conferme, avvisi) finiscono nello spam.

Regola da oggi: **una funzione che manda email NON si fida del messaggio**.
Legge destinatario e testo dal database, oppure chiede una chiave.
- `notifica-risposta-preventivo` → prende solo `preventivo_id`; parte se nel DB
  c'e' una risposta con `risposta_at` dell'ultima ora. Testo, email, nome dal DB.
- `notifica-risposta-incarico` → idem con `incarico_id` (il pannello
  professionisti ora lo manda).
- `notifica-preventivo` → parte solo se nell'ultima ora c'e' una riga vera in
  `preventivi` / `incarichi_richieste` per quell'impresa con la stessa email o
  lo stesso telefono (ultime 6 cifre). Tutto il testo del modulo disinnescato.
- `invia-email-lead` → serve utente+password admin (admin.html li manda).
- `notifica-spazio-libero` → rilegge la riga di `lista_attesa_pubblicita` per id,
  parte solo se `stato='offerto'`, usa l'email del DB.
- `invia-email-benvenuto` → `premium:true` solo con header `x-chiave-interna`
  = SUPABASE_SERVICE_KEY (lo manda `stripe-webhook-abbonamenti`); email di
  nessun iscritto → non manda piu' niente; nome disinnescato.
- `invia-email` (modulo contatti → info@) → testo disinnescato.
Banco: `prove-claude/banchi-fissi/banco-email.js` (24 prove, tutte verdi).
Backup: `prove-claude/*-prima-email-27set.*`.

# 27 SETTEMBRE 2026 (sera) — I 4 PUNTI DI SICUREZZA

Migrazione `sicurezza_27set2026` (gia' nel database) + codice:
1. **Freno password admin** — tabella `admin_tentativi` + funzione `admin_freno`
   (solo chiave di servizio). Tutte le funzioni admin (16) chiamano
   `netlify/functions/lib/admin-freno.js` PRIMA di confrontare la password:
   10 errori dallo stesso IP in 15 min (o 100 in tutto) → bloccato 15 min,
   anche con la password giusta. Se il DB non risponde NON blocca.
   admin.html mostra «Troppi tentativi sbagliati» (`bloccato:true` da admin-auth).
   ⚠️ Una funzione admin NUOVA deve chiamare anche lei il freno.
2. **Candidati** — `candidati_lavoro_pubblici` ricreata SENZA `sesso` e solo
   con chi ha un account (`user_id is not null`): chi si candida a un annuncio
   senza iscriversi non finisce piu' nell'elenco pubblico.
3. **Anti-spam** — trigger `trg_freno_moduli` (funzione `freno_moduli`) su
   `preventivi`, `incarichi_richieste` (10/ora stessa email o telefono, 30/ora
   per impresa), `subappalti` (5 al giorno) e `chat_messaggi` lato cliente
   (30 in 10 min per conversazione, 60/ora per email).
4. **Gestionale** — trigger `trg_gest_stesso_padrone` su tutte le tabelle gest_
   con collegamenti: ogni collegamento deve puntare a una riga dello STESSO
   account. `gest_redeem_invito`: serve essere collegati e il codice vale
   →14← giorni.
Banco: `prove-claude/banchi-fissi/banco-freno.js` (16 verdi); le prove del
database sono state fatte in transazioni annullate (tutte verdi).

## 27 SETTEMBRE 2026 (notte) — TASSE E FISCO, TAPPA 1: «FARSI PAGARE» (NASCOSTO)

- File nuovo `js/gest-fisco.js` + 4 punti in `gestionale-app.html` (voce `#tab-fisco`, `<section id="fisco">`, `fisco:_rt("renderFisco")` in RENDER_TAB, `<script>`) + stile `.fp-*` in fondo a `css/gestionale.css`.
- ⛔ NASCOSTO: `#tab-fisco` nasce `display:none`; lo accende `fiscoAccendi()` solo con `?giro=1` o per le email in `FISCO_ANTEPRIMA`. Per accenderlo a tutti: togliere il controllo in `fiscoAccendi()` (e aggiungere "fisco" all'elenco dei deep link).
- Legge le fatture `emessa` NON pagate di TUTTI i reparti (non filtra per mestiere), scadenza = data + `gest_azienda.giorni_pagamento`.
- 4 passi: 1 promemoria gentile, 2 sollecito deciso, 3 diffida PEC (testo + PDF), 4 giudice (info). Ogni passo mandato va in `gest_solleciti` (RLS own, giro_demo_lettura, trg_gest_piano, trg_gest_stesso_padrone). «Ha pagato» = come fattCambiaStato: stato pagata + data_pagata + gest_lavori.fatt_stato.
- Interessi: B2B (cliente tipo `azienda`) mora D.Lgs 231/2002 + 40 €; privati interesse legale. Tassi in `FP_MORA` / `FP_LEGALE`: quando cambiano si AGGIUNGE una riga, non si corregge la vecchia.
- Numeri verificati il 27/09/2026: mora 2H2026 10,40% (1H2026 10,15%), legale 2026 1,60%, giudice di pace fino a 10.000 €, da soli fino a 1.100 €, contributo unificato decreto ingiuntivo 21,50/49/118,50/259 € + marca 27 €.
- Banco: `prove-claude/banchi-fissi/banco-fisco.html` (dati finti, niente rete).

## 27 SETTEMBRE 2026 (notte, 2) — TASSE E FISCO, TAPPA 2: «LE TUE TASSE» (NASCOSTO)

- File nuovo `js/gest-fisco-tasse.js` (`fiscoTasse(box)`), chiamato da `renderFisco()` quando si sceglie «Le tue tasse». Stile `.ft-*` in fondo a `css/gestionale.css`.
- Tabella `gest_fisco_profilo` (una riga per utente: forma, regime, cassa, anno_inizio, aliquota_5, coeff, riduzione35, iva, spese_anno, perc_commercialista). File `sql/fisco.sql` (con `gest_solleciti`), riga in `PROVE` di fondatore.js. Giro: profili di esempio per i 3 utenti demo (impresa = srl, artigiano = forfettario, professionista = forfettario CIPAG).
- Senza profilo: lo indovina da `gest_azienda.regime_fiscale` (RF19 = forfettario) e dal ruolo, e dice «l'ho indovinato: controllalo».
- Incassato = fatture PAGATE nell'anno (data_pagata), imponibile. Stima sull'anno intero (proiezione) dopo il 60° giorno.
- Conti: forfettario = incassi × coeff, contributi (INPS minimo + 24%/25% oltre 18.808/56.224; −35% se riduzione; GS 26,07%; CIPAG 20% min 4.240; Inarcassa 14,5% min 2.785), imposta 15%/5% su (reddito − contributi). Ordinario individuale = IRPEF 23/33/43 su (incassi − spese − contributi), SENZA detrazioni e addizionali (lo dice). Società: nessun calcolo, solo la % del commercialista.
- Scadenze dal calendario 1/10/2026–31/12/2027 (fisco/regole-2026 voce 11), acconti stimati al 50% delle tasse dell'anno. «Ricordamelo» scrive nei `promemoria` (avviso 7 giorni prima), senza doppioni.
- Strumenti: ravvedimento (D.Lgs 87/2024: 0,0833%/giorno fino a 14, 1,25% fino a 30, 1,39% fino a 90, 3,125% entro l'anno, 3,57% entro 2, 4,17% oltre; interessi legali 2% 2025, 1,6% 2026) e «Mi è arrivata una lettera» (avviso bonario 60 gg / 20 rate; cartella 60 gg / 84 rate fino a 120.000 €, decadenza a 8 rate).
- ⚠️ Quando esce la circolare INPS 2027 si aggiornano `FT_INPS` e le date 2027.
- Banco: `prove-claude/banchi-fissi/banco-fisco-tasse.html` (?sez=tasse&p=forf|ord|srl|gs|none).

## 27 SETTEMBRE 2026 (notte, 3) — TASSE E FISCO, TAPPA 3: «SOPRAVVIVERE» (NASCOSTO)

- File nuovo `js/gest-fisco-vivere.js` (`fiscoVivere(box, mio)`), stile `.fv-*`. Usa `ftStima`, `ftScadenze`, `ftIndovina` di gest-fisco-tasse.js: i conti NON sono rifatti.
- «Quanto ti resta»: incassato (fatture pagate, imponibile) − spese − tasse stimate. Le spese sono le STESSE fonti del Riepilogo (gest_spese, gest_carte_movimenti tipo spesa, gest_rifornimenti senza movimento_id, gest_fatture_fornitori), di tutti i reparti e dell'anno. Se il Riepilogo aggiunge una fonte, va aggiunta in `fvSpese`.
- «I prossimi 3 mesi»: entrano le fatture emesse alla loro scadenza (quelle già scadute a parte, con link a Farsi pagare), escono le fatture fornitori non pagate e le scadenze fiscali stimate. Avviso sul mese peggiore.
- «Il prezzo giusto»: bisezione su ftStima per trovare l'incasso annuo che lascia il netto voluto; giornata e ora minime; «Usa come mia tariffa oraria» scrive `gest_azienda.tariffa_oraria`. I numeri si ricordano nelle colonne `pg_*` di `gest_fisco_profilo` (migrazione `fisco_prezzo_giusto`, in sql/fisco.sql e PROVE).
- «La cartella dell'anno»: PDF (jsPDF, logo con gestLogoPdf) con profilo, incassi per mese, spese, fatture aperte, fornitori da pagare, stima, domande per il commercialista.
- ⛔ Corsa fra sezioni: `fpGiro` in gest-fisco.js. Ogni sezione riceve `mio` e dopo ogni await esce se `mio !== fpGiro`. Chi aggiunge una sezione nuova deve fare lo stesso.

## 27 SETTEMBRE 2026 (notte, 4) — TASSE E FISCO, TAPPA 4: «CHIEDI ALL'AI» (NASCOSTO)

- File nuovo `js/gest-fisco-ai.js` (`fiscoAI(box, mio)`), stile `.fi-*`. Chat semplice come la Chat con AI (niente benvenuto, niente domande di esempio: decisione di Alessio del 29 agosto) + «📷 Lettera» (foto o PDF).
- AI: Edge Function Supabase `ai-cantiere` (versione 4, deploy dal connettore, NON costa crediti Netlify), feature nuove `domanda_fisco` (testo) e `spiega_lettera` (foto/PDF → JSON chi/cosa/in_breve/importo/scadenza/urgenza/cosa_fare/rate/attenzione). 1 credito AI ciascuna. Le regole 2026 sono nella costante `REGOLE` dentro la funzione: quando cambiano, si cambiano LI' e in `js/gest-fisco-tasse.js`. Copia nel repo: `supabase/functions/ai-cantiere/index.ts`.
- Il contesto lo costruisce `fiContesto()` (profilo, incassato, stima, riduzione 35%, spese, fatture aperte, tariffa): niente nomi di clienti. Alle AI vanno le ultime 3 domande/risposte; la conversazione vive solo in memoria.
- Provato DAL VIVO con l'account di Alessio (3 crediti): la prima versione sbagliava i contributi del forfettario («paghi sempre il minimo») e scriveva in markdown → corretto il prompt (esempio 38.000 € → circa 7.850 € di INPS, riduzione 35% su tutto, niente markdown, niente sanzioni inventate). Lettera di prova (avviso bonario, ricevuta il 15/09) → scadenza 14/11 giusta, importo giusto, 20 rate.
- ⚠️ È Haiku: sui calcoli a mano può sbagliare. Per questo il contesto porta già i numeri calcolati dal gestionale e il prompt gli dice di usare quelli.
- In giro di prova l'AI non risponde (niente sessione): lo dice con «provalo gratis 30 giorni».

## 30 SETTEMBRE 2026 — SEMPLIFICARE IL GESTIONALE: COSA SI E' FATTO E COSA SI E' DECISO DI LASCIARE

- FATTURE (fatto, `js/gest-fatture.js` + fondo di `css/gestionale.css`): i riquadri in cima da 5 a 3 (Da incassare, Da fatturare, Entrato in cassa). «Il credito piu' vecchio» e «Fatture emesse» non sono piu' riquadri: c'e' UNA riga rossa (`.fatt-avviso`) che compare solo se c'e' un problema (credito fermo oltre i giorni di pagamento, numeri mancanti). Se i numeri mancanti sono nel Cestino la riga si clicca e apre il Cestino. Provata con 5 casi in Node e sul sito vero (3 riquadri, 0 errori, niente sotto 13 px). La riga rossa non e' stata vista sul sito vero: nel reparto provato non c'erano problemi.
- ⛔ DA LASCIARE COSI (Alessio, 30/09): la riga «Puoi scriverlo a mano, dettarlo all'AI, o farlo nascere da un computo metrico gia' fatto» sotto il titolo di Preventivi — «serve questa informazione».
- ⛔ DA LASCIARE COSI (Alessio, 30/09): il Riepilogo coi suoi 16 riquadri — «lo voglio cosi come lo abbiamo fatto». NON riproporre di nasconderne una parte.
  Perche': le schede del Riepilogo compaiono GIA' da sole, solo per le sezioni che hanno qualcosa dentro (js/gest-riepilogo.js: reparto vuoto = «Questo reparto e' ancora vuoto»). I 16 riquadri visti il 30/09 erano il reparto «giardiniere», pieno di dati di prova: un utente nuovo ne vede pochissimi.
- Lavori e Preventivi: gia' ordinati (tabella, un solo pulsante «Apri», numeri solo quando servono). Niente da toccare.
- Noleggio, operatore e negozio non hanno quei riquadri: niente da replicare.
- Nota: la shell sul computer di Alessio non parte (aggiornamento Windows dell'8 settembre); i file si leggono e si scrivono con stage/commit.
- PROVA DA GEOMETRA (30/09, con `?giro=1&tipo=professionista`, dati finti, non si salva niente). Trovato: (1) «Computo metrico» sta dentro «Altre 15 voci», ma per un geometra e' il lavoro principale; (2) nella fattura la casella «Descrizione» e' larga ~114 px; (3) in Mezzi il testo dice «Attrezzature» ma nel menu dello studio la voce e' «Strumenti»; (4) «Falla leggere anche all'AI · 1 credito» non si capisce; (5) filtri di Pratiche tagliati a destra («Arc…»). Da fare solo se Alessio dice di si.
- Le fatture finte del giro partono da numeri a meta' (25-27, 12-13, 8-9): l'avviso rosso «mancano le n.1…» compariva in ogni giro. Ora in giro (`window.TI_GIRO`) l'avviso non si mostra. Nel gestionale vero i numeri li da il gestionale da 1 (`fattProssimoNumero`), quindi l'avviso resta.
- ⚠️ Per scrivere file sul computer di Alessio: un nome di passaggio NUOVO a ogni scrittura in `/mnt/user-data/outputs/`. Riusare lo stesso nome ha fatto scrivere la copia vecchia (successo due volte il 30/09: gest-fatture.js e CLAUDE.md). Dopo ogni scrittura, ri-leggere e confrontare md5/misura.
- FATTO (30/09, dopo la prova da geometra): per gli studi tecnici il «Computo metrico» sale in vista nel menu corto, sotto Clienti (`window.menuCortoPromuovi('computi','clienti')` in `js/gest-menu-corto.js`, chiamata da `adattaMenuProfessionista` in `js/gest-core.js`; se il menu non e' ancora montato la richiesta aspetta in `window._tiPromuovi`). Impresa e artigiano non cambiano. In Mezzi la frase «Il resto sta in Attrezzature» diventa «Strumenti» per gli studi.
- ⚠️ Effetto da tenere d'occhio: con 9 voci in vista il menu degli studi e' piu' lungo; su schermi bassi (768 px) compare lo scorrimento e «Altre voci» finisce sotto. Possibile rimedio, NON deciso: rimpicciolire i due riquadri «Chiedi una funzione» / «Assistenza diretta» (li aveva fissati Alessio il 28/09, quindi chiedere prima).

### 30 settembre 2026 (sera) — PAROLE SEMPLICI per artigiano e impresa

Alex ha chiesto di sostituire le parole difficili, **solo per artigiano e impresa** (lo studio resta com'era; PDF e XML fiscali non si toccano). Deciso con lista «prima → dopo» approvata prima di toccare i file. Tutte le condizioni sono `ruoloUtente==='professionista'` (studio = vecchie parole).

- Backup (JSON) → «Salva una copia dei dati»; Esporta CSV → «Scarica per Excel» (impostati in gest-core.js dopo `applicaNomeGestionale()`).
- Fattura (gest-fatture.js): Imponibile → «Prezzo senza IVA»; «Imponibile IVA» → «Su cui si paga l'IVA»; Bollo → «Marca da bollo (€)»; Ritenuta d'acconto → «Trattenuta (ritenuta d'acconto) %».
- gest-core.js: «Controlla prima di mandarlo» → «Controlla che sia giusto»; `CTR_AI_LABEL` non c'è più, ora è la funzione `ctrAiLabel()` («Fai controllare anche all'intelligenza artificiale · 1 credito»); «Come si incastrano» → «Cosa viene prima e cosa dopo»; blocco `imp` di `_cm`: «Computo da prezzare» → «Elenco lavori da prezzare».
- Collaudato sul sito vero nel giro artigiano, impresa e studio. Non provata dal vivo la riga «Cosa viene prima e cosa dopo» (compare solo con 2+ passi visibili).
- ⚠️ Se si aggiunge una parola nuova: stessa regola, condizione sul ruolo, mai cambiarla per lo studio.


