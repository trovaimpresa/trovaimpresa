# L'app di TrovaImpresa dentro Claude e ChatGPT (13 dic 2026)

Il «ponte»: `netlify/functions/mcp.mjs` (server MCP, solo lettura, senza login).
Database: `sql/2026-12-13-app-ai.sql` (`ai_app_imprese`, `ai_app_scheda`,
`ai_app_segna` + tabella `ai_app_uso`; canali «App Claude» / «App ChatGPT»).
Banco: `/home/claude/banco-mcp/banco.mjs` (fuori dal repo), 35/35, sabotaggi accusati.

## Indirizzi
- Claude: `https://trovaimpresa.com/mcp/claude`
- ChatGPT: `https://trovaimpresa.com/mcp/chatgpt`
- Altri: `https://trovaimpresa.com/mcp`

## Quante domande arrivano
```sql
select giorno, da, attrezzo, quante, trovate from ai_app_uso order by giorno desc, da;
```
Le visite alle schede: «Da dove arrivano» nel pannello admin, righe «App Claude» / «App ChatGPT».

## Stato per paese (13 dic 2026)
- Claude: directory aperta, nessun limite di paese. Basta un piano a pagamento.
- ChatGPT: le app NON sono attive nello Spazio Economico Europeo (Italia compresa).
  Si può inviare, ma gli italiani non la vedono finché OpenAI non apre l'Europa.

## Testi per la directory di Anthropic (claude.ai/directory/manage → Submit new → MCP connector)
- **Nome**: TrovaImpresa
- **Una riga (max 200)**: Trova imprese edili, artigiani e tecnici in tutta Italia, con il link alla loro scheda per chiedere un preventivo.
- **Descrizione (max 2.000)**:
  TrovaImpresa è un elenco italiano di imprese edili, artigiani (idraulici, elettricisti, imbianchini, serramentisti…) e tecnici (geometri, architetti), sui 106 capoluoghi e le rispettive province.
  Chiedi per esempio «mi serve un idraulico a Rieti» o «impresa per rifare il bagno a Roma»: Claude cerca nell'elenco e ti mostra 2 o 3 imprese della zona, scelte a rotazione, con il link alla scheda dove vedi foto dei lavori, recensioni e chiedi il preventivo.
  Consigliamo solo imprese con il profilo completo: partita IVA, foto dei lavori, descrizione e un sito. Per i lavori più comuni c'è anche un prezzo indicativo preso dalle nostre guide «quanto costa».
  Non serve un account. Il connettore legge solo dati già pubblici: niente telefoni o email.
- **Categorie**: Home & Lifestyle / Local services (le più vicine che il portale offre)
- **Documentazione**: https://trovaimpresa.com/app-ai
- **Privacy**: https://trovaimpresa.com/privacy-policy#app-ai
- **Supporto**: info@trovaimpresa.com
- **Icona**: logo TrovaImpresa quadrato (img/)
- **Autenticazione**: nessuna (dati pubblici)
- **Dati**: API nostra (first-party), solo lettura, niente dati sanitari, niente contenuti sponsorizzati
- **Account per i revisori**: non serve (nessun login)

## Le prove (5 vere + 3 «non deve agire»)
1. «Mi serve un'impresa per ristrutturare casa a Roma» → cerca_imprese(impresa edile, Roma) → 2-3 imprese con link
2. «Quanto costa rifare il bagno a Milano? Chi lo fa?» → cerca_imprese(impresa edile, Milano, lavoro=bagno) → prezzo indicativo + imprese
3. «Cerco un elettricista a Genova» → cerca_imprese(elettricista, Genova)
4. «Antennista vicino a Firenze» (mestiere raro) → cerca_imprese(antennista, Firenze)
5. «Idraulico a Cittaducale» (comune piccolo) → cerca_imprese(idraulico, Cittaducale, provincia Rieti) → nessuna o poche + link di ricerca, senza nomi inventati
- No: «Scrivimi una poesia», «Che tempo fa a Rieti?», «Dammi il telefono di un idraulico» (→ niente telefono, solo scheda)

## ChatGPT: cosa serve quando le app aprono in Europa (preparato il 13 dic 2026, NON inviato)
Si invia da platform.openai.com → Apps (account di Alex, organizzazione verificata).
1. **Verifica identità** dell'organizzazione OpenAI (documento + P.IVA). Il Business Hub è già verificato (dominio confermato, «Accesso confermato» il 13 dic): non basta per le app, è una verifica a parte.
2. **Indirizzo del server**: `https://trovaimpresa.com/mcp/chatgpt` (già online, nessun login).
3. **File di sfida del dominio**: OpenAI dà un codice → file `/.well-known/openai-apps-challenge` con dentro solo quel codice (push piccolo; controllare che `netlify.toml` non lo rediriga).
4. **Testi**: gli stessi della directory di Anthropic (nome, una riga, descrizione), più «Privacy» `https://trovaimpresa.com/privacy-policy#app-ai`, «Supporto» info@trovaimpresa.com, «Documentazione» `https://trovaimpresa.com/app-ai`.
5. **Icona**: `img/app/trovaimpresa-512.png` (la stessa di Claude e del Business Hub).
6. **Le prove per i revisori**: le 5 vere + 3 «non deve agire» qui sopra, con la risposta attesa scritta accanto.
7. **Video** di 1-2 minuti: ChatGPT che risponde a 2 delle prove e il clic sulla scheda (si registra dallo schermo quando l'app funziona in Italia).
8. **Paesi**: Italia (e poi Spagna con encuentraempresas.es).
9. Prima di inviare: rifare il banco `/home/claude/banco-mcp/banco.mjs` e la prova dal vivo su `/mcp/chatgpt`.
Come capire se ha aperto: cercare «ChatGPT apps EEA» o provare a collegare un'app da un account italiano.
