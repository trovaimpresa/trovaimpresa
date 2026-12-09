// =====================================================================
// MESSAGGIO A TUTTE LE IMPRESE — l'email (30 novembre 2026)
//
// Alex scrive «a tutte» dall'admin: admin-supporto.js mette una riga per
// impresa in supporto_messaggi (stesso «gruppo») e chiama questa funzione.
//
// ⚠️ IL NOME FA IL LAVORO: finisce per `-background.js`, quindi Netlify
//    risponde subito 202 e la lascia girare fino a 15 minuti. Serve: il
//    caricamento dei contatti su Resend non e' istantaneo.
//
// PERCHE' L'INVIO UNICO (Broadcast) E NON 300 EMAIL
// Il piano Resend ha un tetto di 100 email al giorno; le imprese sono di
// piu' (e saranno migliaia). Il Broadcast di Resend non conta in quel tetto:
// conta solo il numero di contatti (fino a 1000 sul piano gratis).
//
// COME
// 1. ricontrolla le credenziali admin (nessuno da fuori puo' far partire
//    un invio a tutti);
// 2. rilegge dal database il testo e le imprese del gruppo — non si fida
//    di niente mandato dal browser;
// 3. rifa' da zero il segmento «Messaggi TrovaImpresa» (cosi' dentro ci
//    sono SOLO le imprese di oggi, non quelle cancellate) e ci carica i
//    contatti con un file CSV;
// 4. crea il Broadcast e lo manda; scrive l'invio in admin_email_inviate
//    (si vede in «Email inviate» dell'admin).
// Chi si e' tolto dalle email (email_promo = false) riceve il messaggio
// nel pannello ma non l'email. Chi si toglie dal link in fondo, Resend lo
// ricorda da solo.
// =====================================================================
const { createClient } = require('@supabase/supabase-js');
const { emailMessaggio } = require('./lib/messaggio-email');
const { linkPaginaCitta } = require('./invia-annuncio');

const API = 'https://api.resend.com';
const MITTENTE = 'TrovaImpresa <info@trovaimpresa.com>';
const EMAIL_PROVA = 'info@trovaimpresa.com';
const NOME_SEGMENTO = 'Messaggi TrovaImpresa';
const NOME_SEGMENTO_PROVA = 'Messaggi TrovaImpresa (prova)';

const aspetta = ms => new Promise(r => setTimeout(r, ms));
const escH = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const csvCampo = s => '"' + String(s == null ? '' : s).replace(/[\r\n]+/g, ' ').replace(/"/g, '""') + '"';

async function resend(metodo, percorso, corpo, tentativi = 3) {
  for (let i = 0; i < tentativi; i++) {
    const opz = { method: metodo, headers: { Authorization: 'Bearer ' + process.env.RESEND_API_KEY } };
    if (corpo instanceof FormData) opz.body = corpo;
    else if (corpo) { opz.body = JSON.stringify(corpo); opz.headers['Content-Type'] = 'application/json'; }
    const r = await fetch(API + percorso, opz);
    const t = await r.text();
    let j = null; try { j = t ? JSON.parse(t) : null; } catch (e) { j = { testo: t }; }
    if (r.status === 429 || r.status >= 500) { await aspetta(1500 * (i + 1)); continue; }
    if (!r.ok) throw new Error(metodo + ' ' + percorso + ' → ' + r.status + ' ' + ((j && (j.message || j.testo)) || ''));
    return j || {};
  }
  throw new Error(metodo + ' ' + percorso + ' → Resend non risponde');
}

// il segmento si rifa' ogni volta: dentro ci devono stare solo i destinatari di oggi
async function segmentoNuovo(nome) {
  const elenco = await resend('GET', '/segments?limit=100');
  for (const s of (elenco.data || [])) {
    if (s.name === nome) await resend('DELETE', '/segments/' + s.id);
  }
  const nuovo = await resend('POST', '/segments', { name: nome });
  if (!nuovo.id) throw new Error('Segmento non creato');
  return nuovo.id;
}

async function caricaContatti(segId, persone) {
  // 30 nov 2026: anche citta' e pagina della citta', per [CITTA] e [PAGINA_CITTA]
  const righe = ['email,first_name,citta,pagina_citta'].concat(persone.map(x => csvCampo(x.email) + ',' + csvCampo(x.nome)
    + ',' + csvCampo(x.citta) + ',' + csvCampo(x.pagina_citta)));
  const fd = new FormData();
  fd.append('file', new Blob([righe.join('\n')], { type: 'text/csv' }), 'imprese.csv');
  fd.append('column_map', JSON.stringify({ email: 'email', first_name: 'first_name',
    properties: { citta: { column: 'citta', type: 'string' }, pagina_citta: { column: 'pagina_citta', type: 'string' } } }));
  fd.append('segments', JSON.stringify([{ id: segId }]));
  fd.append('on_conflict', 'upsert');
  const imp = await resend('POST', '/contacts/imports', fd);
  if (!imp.id) throw new Error('Caricamento contatti non partito');
  // si aspetta che Resend finisca (al massimo ~8 minuti)
  for (let i = 0; i < 160; i++) {
    await aspetta(3000);
    const st = await resend('GET', '/contacts/imports/' + imp.id);
    if (st.status === 'completed') return st.counts || {};
    if (st.status === 'failed') throw new Error('Caricamento contatti fallito');
  }
  throw new Error('Caricamento contatti troppo lento');
}

function htmlEmail(testo) {
  return `
    <div style="font-family:system-ui,Arial,sans-serif;font-size:17px;line-height:1.7;color:#12233a;max-width:560px">
      <div style="text-align:center;padding:16px 0 20px">
        <img src="https://trovaimpresa.com/img/logo-email.png" width="220" alt="TrovaImpresa" style="width:220px;max-width:70%;height:auto;border:0;display:block;margin:0 auto">
      </div>
      <p>Gentile {{{FIRST_NAME|impresa}}},</p>
      <p>ti abbiamo scritto un messaggio nel tuo pannello:</p>
      <blockquote style="border-left:4px solid #0066ff;margin:18px 0;padding:8px 0 8px 16px;color:#334;white-space:pre-wrap">${escH(testo)}</blockquote>
      <p><a href="https://trovaimpresa.com/login-impresa.html" style="display:inline-block;background:#0066ff;color:#fff;text-decoration:none;font-weight:700;padding:12px 22px;border-radius:10px">Leggi e rispondi</a></p>
      <p>Un cordiale saluto,<br>Il Team di TrovaImpresa.com</p>
      <p style="font-size:13px;color:#7a8699;margin-top:28px">Non vuoi più ricevere queste email? <a href="{{{RESEND_UNSUBSCRIBE_URL}}}" style="color:#7a8699">Clicca qui</a>.</p>
    </div>`;
}

/* 30 nov 2026 — «Scrivi alle imprese» con l'oggetto: l'email E' il messaggio.
   Le parole magiche diventano quelle di Resend, una per contatto. */
function testoPerResend(t) {
  return String(t || '')
    .replace(/\[NOME\]/g, '{{{FIRST_NAME|impresa}}}')
    .replace(/\[CITTA\]/g, '{{{contact.citta|}}}')
    // il link si mette DOPO l'html (se no «cliccabili» lo spezza): qui un segnaposto
    .replace(/\[(PAGINA_CITTA|PAGINA|VETRINA)\]/g, '@@PAGCITTA@@')
    .replace(/\[(PANNELLO|ATTIVA)\]/g, 'https://trovaimpresa.com/login-impresa.html')
    .replace(/\[SCADENZA\]/g, '');
}

exports.handler = async function (event) {
  event = await require('./lib/admin-fondatore')(event); // 9 dic 2026: il fondatore entra col gettone del sito
  let corpo = {};
  try { corpo = JSON.parse(event.body || '{}'); } catch (e) { return { statusCode: 400 }; }
  const { u, p, gruppo, prova } = corpo;
  if (!process.env.ADMIN_USER || u !== process.env.ADMIN_USER || p !== process.env.ADMIN_PASS) {
    console.error('[messaggio-tutte] credenziali non valide');
    return { statusCode: 401 };
  }
  if (!/^[0-9a-f-]{36}$/i.test(String(gruppo || ''))) return { statusCode: 400 };
  if (!process.env.RESEND_API_KEY) { console.error('[messaggio-tutte] RESEND_API_KEY mancante'); return { statusCode: 500 }; }

  const sb = createClient(process.env.SUPABASE_URL, process.env.SUPABASE_SERVICE_KEY);
  let testo = '', persone = [], etichetta = 'messaggio_a_tutte';
  try {
    const { data: righe, error } = await sb.from('supporto_messaggi')
      .select('user_id, messaggio, modello, gruppo_tipo').eq('gruppo', gruppo).eq('da_admin', true);
    if (error) throw error;
    testo = (righe && righe[0] && (righe[0].modello || righe[0].messaggio)) || corpo.testo || '';
    etichetta = (righe && righe[0] && righe[0].gruppo_tipo === 'scelte') ? 'messaggio_a_scelte' : 'messaggio_a_tutte';
    if (prova) {
      persone = [{ email: EMAIL_PROVA, nome: 'Alessio', citta: 'Rieti', pagina_citta: linkPaginaCitta({ citta: 'Rieti', provincia: 'RI', tipo: 'impresa' }) }];
      if (!testo) { console.error('[messaggio-tutte] prova senza testo'); return { statusCode: 200 }; }
    } else {
      if (!righe || !righe.length) { console.error('[messaggio-tutte] gruppo vuoto', gruppo); return { statusCode: 200 }; }
      const ids = [...new Set(righe.map(r => r.user_id))];
      const visti = new Set();
      for (let k = 0; k < ids.length; k += 200) {
        const { data: imp, error: e2 } = await sb.from('imprese')
          .select('user_id, email, nome, nome_attivita, email_promo, citta, provincia, tipo, mestiere, mestieri').in('user_id', ids.slice(k, k + 200));
        if (e2) throw e2;
        (imp || []).forEach(r => {
          const em = String(r.email || '').trim().toLowerCase();
          if (!em.includes('@') || r.email_promo === false || visti.has(em)) return;
          visti.add(em);
          persone.push({ email: em, nome: r.nome_attivita || r.nome || '', citta: (r.citta || '').trim(), pagina_citta: linkPaginaCitta(r) });
        });
      }
    }
    if (!persone.length) { console.log('[messaggio-tutte] nessuna email da mandare'); return { statusCode: 200 }; }

    const oggettoMail = corpo.oggetto ? testoPerResend(String(corpo.oggetto)).slice(0, 200) : 'Hai un messaggio da TrovaImpresa';
    const segId = await segmentoNuovo(prova ? NOME_SEGMENTO_PROVA : NOME_SEGMENTO);
    const conti = await caricaContatti(segId, persone);
    const b = await resend('POST', '/broadcasts', {
      name: (prova ? 'PROVA ' : '') + (etichetta === 'messaggio_a_scelte' ? 'Messaggio alle scelte ' : 'Messaggio a tutte ') + new Date().toISOString().slice(0, 16).replace('T', ' '),
      from: MITTENTE,
      reply_to: 'info@trovaimpresa.com',
      subject: oggettoMail,
      html: corpo.oggetto ? emailMessaggio(testoPerResend(testo), '{{{RESEND_UNSUBSCRIBE_URL}}}')
        .replace(/@@PAGCITTA@@/g, '<a href="{{{contact.pagina_citta|https://trovaimpresa.com}}}" style="color:#0066ff;text-decoration:underline;word-break:break-all">{{{contact.pagina_citta|https://trovaimpresa.com}}}</a>')
        : htmlEmail(testo),
      segment_id: segId,
      send: true
    });
    console.log('[messaggio-tutte] broadcast', b.id, 'contatti', JSON.stringify(conti));
    try {
      await sb.from('admin_email_inviate').insert({
        modo: prova ? 'prova' : 'vero', gruppo: etichetta,
        oggetto: corpo.oggetto ? String(corpo.oggetto) : 'Hai un messaggio da TrovaImpresa', testo,
        quanti: persone.length, destinatari: persone.map(x => x.email)
      });
    } catch (e) { console.error('[messaggio-tutte] storico non salvato', e.message); }
    return { statusCode: 200 };
  } catch (e) {
    console.error('[messaggio-tutte] ERRORE', e.message);
    try {
      await sb.from('admin_email_inviate').insert({
        modo: prova ? 'prova' : 'vero', gruppo: etichetta,
        oggetto: 'NON PARTITA: ' + e.message.slice(0, 180), testo, quanti: 0, destinatari: []
      });
    } catch (e2) {}
    return { statusCode: 500 };
  }
};
