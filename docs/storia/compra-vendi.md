# Compra e vendi (13 dic 2026)

Terza porta di Lavoro Edilizia (`lavoro-edilizia.html?s=mat`): le imprese iscritte vendono,
regalano o danno a noleggio materiali avanzati e attrezzature ferme. Guardano tutti, pubblica
solo chi ha una riga in `imprese`. Nome scelto da Alex: «Compra e vendi» (Lavoro Edilizia resta).

- Tabella `materiali_annunci` + trigger `materiali_annunci_prima` (nome, email e impresa li mette
  il database; regalo = prezzo vuoto; il rinnovo porta sempre a oggi + 30 giorni) + `materiali_visita()`.
  SQL in `sql/compra-vendi-13dic2026.sql` (eseguito il 13 dic).
- Foto nel deposito pubblico `compra-vendi`, cartella = id dell'utente, fino a 4, compresse a 1600 px.
- `js/lavoro-edilizia.js` (elenco e filtri Vendo/Regalo/Noleggio), `js/compra-vendi.js` (modulo,
  «I tuoi annunci» con Chiudi/Rinnova), `compra-vendi-annuncio.html` + `js/compra-vendi-annuncio.js`
  (pagina dell'annuncio, email dietro clic), `sitemap-compra-vendi.xml`, card nei pannelli (`js/lavoro-card.js`),
  `login-impresa.html?redirect=compra-vendi`.
- Trappola trovata: `<style id="cv-annuncio">` aveva lo stesso id del contenitore: l'annuncio finiva nello stile.
