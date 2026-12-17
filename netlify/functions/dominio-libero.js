// =====================================================================
// 6 dic 2026 — IL DOMINIO .it E' LIBERO DAVVERO?
//
// La chiama il questionario di TrovaImpresa Studio Web (js/sito-web-pannello.js,
// domanda 2) dopo `sito_indirizzo_libero`, che guarda SOLO la nostra
// tabella. Qui si chiede al Registro .it, gratis, senza chiavi:
//   1) WHOIS del Registro (whois.nic.it, porta 43): «Status: AVAILABLE»
//      = libero, qualunque altro stato = preso. (Il Registro .it non ha
//      un RDAP ufficiale: su IANA la riga «RDAP Base URLs» e' vuota.)
//   2) se il Registro non risponde: DNS (Cloudflare 1.1.1.1). Un .it
//      registrato ha i suoi name server; NXDOMAIN = quasi certo libero.
//   3) se non risponde nessuno: { libero: null } → il pannello lascia
//      andare avanti e il dominio lo controlla Alex prima di comprarlo.
// GET ?nome=pippo  (solo il nome, senza .it)
// =====================================================================
const net = require('net');

const rispondi = (corpo) => ({
  statusCode: 200,
  headers: { 'Content-Type': 'application/json', 'Cache-Control': 'public, max-age=300' },
  body: JSON.stringify(corpo)
});

async function conTempo(url, ms, opzioni) {
  const ctl = new AbortController();
  const t = setTimeout(() => ctl.abort(), ms);
  try { return await fetch(url, Object.assign({ signal: ctl.signal }, opzioni || {})); }
  finally { clearTimeout(t); }
}

function chiediRegistro(dominio) {
  return new Promise((fatto) => {
    let testo = '', finito = false;
    const fine = (esito) => { if (!finito) { finito = true; try { s.destroy(); } catch (e) {} fatto(esito); } };
    const s = net.connect(43, 'whois.nic.it', () => s.write(dominio + '\r\n'));
    s.setTimeout(5000, () => fine(null));
    s.on('data', (d) => { testo += d.toString('utf8'); });
    s.on('error', () => fine(null));
    s.on('end', () => {
      const m = testo.match(/^\s*Status:\s*(.+)$/mi);
      if (!m) return fine(null);                      // risposta strana (es. troppe domande): si prova il DNS
      fine({ libero: /^AVAILABLE\b/i.test(m[1].trim()), fonte: 'registro', stato: m[1].trim() });
    });
  });
}

async function chiediDns(dominio) {
  try {
    const r = await conTempo('https://cloudflare-dns.com/dns-query?name=' + dominio + '&type=NS', 4000,
      { headers: { Accept: 'application/dns-json' } });
    if (!r.ok) return null;
    const j = await r.json();
    if (j.Status === 3) return { libero: true, fonte: 'dns' };              // NXDOMAIN
    if (j.Status === 0 && (j.Answer || j.Authority || []).length) return { libero: false, fonte: 'dns' };
  } catch (e) { /* niente */ }
  return null;
}

exports.handler = async (event) => {
  const nome = String((event.queryStringParameters || {}).nome || '').toLowerCase().trim();
  if (!/^[a-z0-9]([a-z0-9-]{1,38})[a-z0-9]$/.test(nome) || nome.indexOf('--') === 2) {
    return rispondi({ libero: false, motivo: 'nome' });
  }
  const dominio = nome + '.it';
  const esito = (await chiediRegistro(dominio)) || (await chiediDns(dominio)) || { libero: null, fonte: 'nessuno' };
  return rispondi(Object.assign({ dominio }, esito));
};
