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
3. **Worker `trovaimpresa-sottodomini`** (Cloudflare → Workers & Pages).
   Per la pagina «/» di `nome.trovaimpresa.com` chiede a Netlify
   `https://trovaimpresa.com/sito/nome`; le altre strade (css, js, foto) le
   chiede uguali. Lascia passare senza toccarli `www`, `mail`, `mx`, `send`,
   `spese`, `api`, `app` e simili. Copia del codice (versione 6c44f2df, 4 dic sera):

```js
const R=new Set(['www','mail','mx','pop','pop3','smtp','webmail','imap','ftp','admin','autoconfig','autodiscover','send','spese','localhost','api','app']);export default{async fetch(request){const url=new URL(request.url);const host=url.hostname.toLowerCase();if(!host.endsWith('.trovaimpresa.com'))return fetch(request);const nome=host.slice(0,-17);if(!nome||nome.includes('.')||R.has(nome)||!/^[a-z0-9-]+$/.test(nome))return fetch(request);const q=url.pathname;const p=(q==='/'||q==='/index.html')?'/sito/'+nome:q==='/robots.txt'?'/sito-robots/'+nome:q==='/sitemap.xml'?'/sito-sitemap/'+nome:q;const r=await fetch(new Request('https://trovaimpresa.com'+p+url.search,request),{redirect:'manual'});return new Response(r.body,r);}};
```

   ⚠️ Prima del 4 dic sera chiedeva `/sito.html` «nudo»: Netlify non sapeva
   di quale impresa fosse e il titolo restava «Sito».
4. **Netlify** → `netlify/edge-functions/sito-host.js` dà lo stampo
   `sito.html` e scrive titolo, descrizione, canonical e anteprima (og:)
   leggendo `sito_pubblico()` su Supabase. Banco: `node tools/banco-sito-meta.mjs`.
5. `trovaimpresa.com` e `www.` restano su Netlify (non passano dal Worker).

**6 dic 2026 — Worker aggiornato per Google:** `/robots.txt` e `/sitemap.xml` di
`nome.trovaimpresa.com` ora chiedono `/sito-robots/nome` e `/sito-sitemap/nome`
(li scrive `sito-host.js`). Il codice qui sopra e' gia' quello nuovo: va incollato
nel Worker su Cloudflare (guida a clic: `docs/guida-google-siti-imprese.md`, parte B).
Finche' il Worker e' quello vecchio, i Base mostrano il robots.txt della home: non rompe nulla.

## Se un sottodominio non si apre

- Da internet va ma dal PC no → è la memoria DNS del PC/modem (vecchi
  nameserver di Aruba). Si sistema da sola entro 1-2 giorni. Per farla
  prima: spegnere e riaccendere il modem, oppure sul PC
  `ipconfig /flushdns` (Prompt dei comandi).
- Per provare da fuori: https://dns.google/resolve?name=NOME.trovaimpresa.com&type=A
  deve dare indirizzi 188.114.x.x (Cloudflare).
