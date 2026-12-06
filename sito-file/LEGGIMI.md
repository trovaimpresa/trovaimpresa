# /sito-file

File che usa `netlify/functions/sito-immagine.mjs` (icona e anteprima dei siti delle imprese), scaricati dal sito stesso al primo giro della funzione.

- `resvg-2.6.2.wasm`: @resvg/resvg-wasm 2.6.2, licenza MPL-2.0.
- `Inter-Regular.otf`, `Inter-ExtraBold.otf`: scrittura Inter, licenza SIL Open Font License 1.1 (rsms.me/inter). In .otf perché resvg non legge i .woff2 di /fonts.
