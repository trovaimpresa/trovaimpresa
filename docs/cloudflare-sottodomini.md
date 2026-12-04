# Sottodomini nome.trovaimpresa.com (Cloudflare)

Riscritta il 4 dic 2026 sera: la prima versione (commit a2dd58c) non è mai
arrivata su GitHub e sul PC non c'è più.

## Come gira oggi (verificato il 4 dic 2026)

1. **DNS su Cloudflare.** I nameserver di trovaimpresa.com sono
   `emerie.ns.cloudflare.com` e `karl.ns.cloudflare.com`.
   Prima il DNS stava su Aruba: i record della posta sono stati portati
   (MX `mx.trovaimpresa.com`, SPF Aruba, DKIM Resend, `send.` per Resend,
   `spese.` MX verso Resend, DMARC). Se un giorno la posta si ferma,
   controllare PRIMA qui.
2. **CNAME `*`** (asterisco), **Proxied** (nuvola arancione): ogni
   `qualsiasi.trovaimpresa.com` passa da Cloudflare.
3. **Worker `trovaimpresa-sottodomini`** (Cloudflare → Workers): prende la
   richiesta del sottodominio e la gira a Netlify. Il codice sta dentro
   Cloudflare, non in questa cartella.
4. **Netlify** → `netlify/edge-functions/sito-host.js` dà lo stampo
   `sito.html` e scrive titolo, descrizione, canonical e anteprima (og:)
   leggendo `sito_pubblico()` su Supabase. Banco: `node tools/banco-sito-meta.mjs`.
5. `trovaimpresa.com` e `www.` restano su Netlify (non passano dal Worker).

## Se un sottodominio non si apre

- Da internet va ma dal PC no → è la memoria DNS del PC/modem (vecchi
  nameserver di Aruba). Si sistema da sola entro 1-2 giorni. Per farla
  prima: spegnere e riaccendere il modem, oppure sul PC
  `ipconfig /flushdns` (Prompt dei comandi).
- Per provare da fuori: https://dns.google/resolve?name=NOME.trovaimpresa.com&type=A
  deve dare indirizzi 188.114.x.x (Cloudflare).
