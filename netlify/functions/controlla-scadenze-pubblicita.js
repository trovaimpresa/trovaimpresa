// netlify/functions/controlla-scadenze-pubblicita.js
//
// Gira ogni mattina alle 7 e chiude i due anelli che prima dipendevano dal
// fatto che Alex si ricordasse di guardare il pannello:
//
//   1. RINNOVI — gli annunci che scadono fra 7 giorni: manda all'inserzionista
//      un'email con il link per ricomprare lo stesso spazio. Il pagamento e'
//      una tantum (mode: 'payment'), quindi senza questo avviso l'annuncio
//      sparisce in silenzio e quasi nessuno torna a rinnovare.
//
//   2. LISTA D'ATTESA — gli annunci scaduti ieri: avvisa per email tutti
//      quelli in lista per quello spazio in quella citta' (1 dic 2026).
//
// Nessuna modifica al database: entrambe le ricerche usano una data esatta,
// quindi ogni annuncio viene preso in considerazione una volta sola.

const { schedule } = require('@netlify/functions');
const { createClient } = require('@supabase/supabase-js');

function esc(str) {
  return String(str || '')
    .replace(/&/g, '&amp;').replace(/</g, '&lt;')
    .replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

function giorno(offset) {
  const d = new Date();
  d.setDate(d.getDate() + offset);
  return d.toISOString().slice(0, 10);
}

function dataItaliana(iso) {
  const [a, m, g] = iso.split('-');
  return `${g}/${m}/${a}`;
}


// 22 ott 2026: una email parte UNA volta sola. Il 21 ottobre l'avviso del
// gestionale e' partito tre volte alle stesse imprese (Netlify ha lanciato la
// funzione tre volte). Prima di mandare si scrive la chiave in email_una_volta:
// se c'e' gia', e' gia' partita. Se la tabella non risponde si manda lo stesso
// (meglio un doppione raro che un avviso perso). Vedi sql/email-una-volta.sql.
async function unaVolta(sb, chiave) {
  const { error } = await sb.from('email_una_volta').insert({ chiave });
  if (!error) return true;
  if (error.code === '23505') return false;
  console.error('email_una_volta:', error.message);
  return true;
}

async function inviaEmail(to, subject, html) {
  const res = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: {
      Authorization: 'Bearer ' + process.env.RESEND_API_KEY,
      'Content-Type': 'application/json'
    },
    body: JSON.stringify({
      from: 'TrovaImpresa <info@trovaimpresa.com>',
      to: [to], subject, html
    })
  });
  if (!res.ok) console.error('Resend:', to, await res.text());
  return res.ok;
}

// 10 SETTEMBRE 2026 — LA MAIL DI CHI HA L'ABBONAMENTO.
// Non e' un avviso di scadenza, e' un avviso di addebito. Dire "stai per
// scadere, rinnova" a chi si rinnova da solo lo farebbe pagare due volte.
// Il tasto qui non e' "Rinnova": e' "Disdici", nel caso non gli serva piu'.
function emailRinnovoAutomatico(nome, spazio, citta, quando, importo) {
  return `
  <div style="font-family:sans-serif;max-width:560px;margin:0 auto;color:#333">
        <div style="text-align:center;padding:16px 0 20px">
          <a href="https://trovaimpresa.com" style="text-decoration:none">
            <img src="https://trovaimpresa.com/img/logo-email.png" width="220" alt="TrovaImpresa"
                 style="width:220px;max-width:70%;height:auto;border:0;display:block;margin:0 auto">
          </a>
        </div>
    <div style="background:linear-gradient(135deg,#0052cc,#0066ff);padding:28px 24px;text-align:center;border-radius:12px 12px 0 0">
      <h1 style="color:white;margin:0;font-size:22px">Il tuo spazio si rinnova fra una settimana</h1>
    </div>
    <div style="padding:32px 24px;background:#fff;border:1px solid #eee;border-top:none;border-radius:0 0 12px 12px">
      <p style="font-size:15px;margin:0 0 18px">Ciao <strong>${esc(nome)}</strong>,</p>
      <p style="font-size:14px;line-height:1.6;margin:0 0 20px">
        il tuo spazio pubblicitario <strong>${esc(spazio)}</strong> a <strong>${esc(citta)}</strong>
        si rinnova il <strong>${esc(quando)}</strong>${importo ? ' e ti addebiteremo <strong>' + esc(importo) + '</strong>' : ''}.
        <strong>Non devi fare niente:</strong> il tuo annuncio resta online.
      </p>
      <p style="font-size:14px;line-height:1.6;margin:0 0 20px">
        Se non ti serve piu', puoi disdire in qualsiasi momento. Anche dopo la disdetta
        l'annuncio resta online fino alla fine del periodo che hai gia' pagato.
      </p>
      <div style="text-align:center;margin:0 0 24px">
        <a href="https://trovaimpresa.com/le-mie-inserzioni.html"
           style="display:inline-block;background:#fff;color:#666;border:1px solid #ddd;padding:14px 32px;border-radius:8px;font-size:15px;font-weight:700;text-decoration:none">
          Gestisci o disdici &rarr;
        </a>
      </div>
      <p style="font-size:13px;color:#999;border-top:1px solid #eee;padding-top:16px;margin:0">
        Ricevi questa email perche' hai uno spazio pubblicitario attivo su TrovaImpresa.
      </p>
    </div>
    <p style="text-align:center;font-size:13px;color:#bbb;margin-top:12px">
      TrovaImpresa — <a href="https://trovaimpresa.com" style="color:#bbb">trovaimpresa.com</a>
    </p>
  </div>`;
}

function emailRinnovo(nome, spazio, citta, scadenza) {
  return `
  <div style="font-family:sans-serif;max-width:560px;margin:0 auto;color:#333">
        <div style="text-align:center;padding:16px 0 20px">
          <a href="https://trovaimpresa.com" style="text-decoration:none">
            <img src="https://trovaimpresa.com/img/logo-email.png" width="220" alt="TrovaImpresa"
                 style="width:220px;max-width:70%;height:auto;border:0;display:block;margin:0 auto">
          </a>
        </div>
    <div style="background:linear-gradient(135deg,#0052cc,#0066ff);padding:28px 24px;text-align:center;border-radius:12px 12px 0 0">
      <h1 style="color:white;margin:0;font-size:22px">Il tuo spazio scade fra una settimana</h1>
    </div>
    <div style="padding:32px 24px;background:#fff;border:1px solid #eee;border-top:none;border-radius:0 0 12px 12px">
      <p style="font-size:15px;margin:0 0 18px">Ciao <strong>${esc(nome)}</strong>,</p>
      <p style="font-size:14px;line-height:1.6;margin:0 0 20px">
        il tuo spazio pubblicitario <strong>${esc(spazio)}</strong> a <strong>${esc(citta)}</strong>
        scade il <strong>${esc(scadenza)}</strong>. Dopo quella data l'annuncio smette di comparire
        e lo spazio torna disponibile per altri.
      </p>
      <div style="text-align:center;margin:0 0 24px">
        <a href="https://trovaimpresa.com/pubblicita.html?citta=${encodeURIComponent(citta)}"
           style="display:inline-block;background:#0066ff;color:white;padding:14px 32px;border-radius:8px;font-size:15px;font-weight:700;text-decoration:none">
          Rinnova il tuo spazio &rarr;
        </a>
      </div>
      <p style="font-size:13px;color:#999;border-top:1px solid #eee;padding-top:16px;margin:0">
        Ricevi questa email perché hai uno spazio pubblicitario attivo su TrovaImpresa.
      </p>
    </div>
    <p style="text-align:center;font-size:13px;color:#bbb;margin-top:12px">
      TrovaImpresa — <a href="https://trovaimpresa.com" style="color:#bbb">trovaimpresa.com</a>
    </p>
  </div>`;
}

// Riepilogo per Alex: cosa sta per scadere, così può chiamare/riproporre il rinnovo.
function emailRiepilogoAdmin(righe) {
  const tr = righe.map(function (r) {
    return `<tr>
      <td style="padding:8px;border-bottom:1px solid #eee"><strong>${esc(r.nome)}</strong><br>
        <span style="font-size:13px;color:#888">${esc(r.email || '—')}</span></td>
      <td style="padding:8px;border-bottom:1px solid #eee">${esc(r.spazio)}<br>
        <span style="font-size:13px;color:#888">📍 ${esc(r.citta)}</span></td>
      <td style="padding:8px;border-bottom:1px solid #eee">${esc(r.durata)}</td>
      <td style="padding:8px;border-bottom:1px solid #eee">${esc(r.scadenza)}</td>
    </tr>`;
  }).join('');

  return `
  <div style="font-family:sans-serif;max-width:640px;margin:0 auto;color:#333">
    <div style="background:#0a2a4d;padding:22px 24px;border-radius:12px 12px 0 0">
      <h1 style="color:#fff;margin:0;font-size:19px">Spazi pubblicitari in scadenza fra 7 giorni</h1>
    </div>
    <div style="padding:24px;background:#fff;border:1px solid #eee;border-top:none;border-radius:0 0 12px 12px">
      <p style="font-size:14px;margin:0 0 16px">
        ${righe.length} annunc${righe.length === 1 ? 'io' : 'i'} in scadenza.
        Al cliente è già partita la mail di rinnovo automatica.
      </p>
      <table style="width:100%;border-collapse:collapse;font-size:13px">
        <thead>
          <tr style="background:#f5f7fa;text-align:left">
            <th style="padding:8px">Cliente</th><th style="padding:8px">Spazio</th>
            <th style="padding:8px">Durata</th><th style="padding:8px">Scade il</th>
          </tr>
        </thead>
        <tbody>${tr}</tbody>
      </table>
      <p style="margin:20px 0 0">
        <a href="https://trovaimpresa.com/admin" style="color:#0066ff;font-weight:700">Apri il pannello admin &rarr;</a>
      </p>
    </div>
  </div>`;
}

// Durata leggibile: usa la colonna "mesi"; se manca (righe vecchie) la ricava dalle date.
function durataLabel(inizio, fine, mesi) {
  let m = Number(mesi) > 0 ? Number(mesi) : null;
  if (m === null) {
    if (!inizio || !fine) return '—';
    const a = new Date(inizio), b = new Date(fine);
    m = (b.getFullYear() - a.getFullYear()) * 12 + (b.getMonth() - a.getMonth());
  }
  if (m === 12) return '1 anno';
  if (m === 1) return '1 mese';
  if (m > 0 && m % 12 === 0) return (m / 12) + ' anni';
  return m > 0 ? m + ' mesi' : '—';
}

// 1 dic 2026 — i 3 pacchetti di pubblicita.html (stessi di js/spazi-elenco.js,
// che e' un file del browser: qui serve solo il nome e la chiave per il link).
const PACCHETTI = [
  { chiave: 'grande',  nome: 'Grande',  spazi: ['hero-sx', 'hero-dx'] },
  { chiave: 'medio',   nome: 'Medio',   spazi: ['perche-sx', 'perche-dx'] },
  { chiave: 'piccolo', nome: 'Piccolo', spazi: ['profilo-sx-2', 'profilo-dx-2'] }
];
function pacchettoDiSpazi(spazi) {
  return PACCHETTI.find(p => spazi.some(id => p.spazi.indexOf(id) >= 0)) || null;
}

function emailSpazioLibero(nome, pk, citta) {
  const link = 'https://trovaimpresa.com/pubblicita.html?'
    + (pk ? 'pk=' + pk.chiave + '&' : '') + 'citta=' + encodeURIComponent(citta);
  const cosa = pk ? 'il pacchetto <strong>' + esc(pk.nome) + '</strong>' : 'uno spazio pubblicitario';
  return `
  <div style="font-family:sans-serif;max-width:560px;margin:0 auto;color:#333">
        <div style="text-align:center;padding:16px 0 20px">
          <a href="https://trovaimpresa.com" style="text-decoration:none">
            <img src="https://trovaimpresa.com/img/logo-email.png" width="220" alt="TrovaImpresa"
                 style="width:220px;max-width:70%;height:auto;border:0;display:block;margin:0 auto">
          </a>
        </div>
    <div style="background:linear-gradient(135deg,#0052cc,#0066ff);padding:28px 24px;text-align:center;border-radius:12px 12px 0 0">
      <h1 style="color:white;margin:0;font-size:22px">Si è liberato uno spazio a ${esc(citta)}</h1>
    </div>
    <div style="padding:32px 24px;background:#fff;border:1px solid #eee;border-top:none;border-radius:0 0 12px 12px">
      <p style="font-size:15px;margin:0 0 18px">Gentile <strong>${esc(nome || 'cliente')}</strong>,</p>
      <p style="font-size:15px;line-height:1.6;margin:0 0 20px">
        ci avevi chiesto di avvisarti: a <strong>${esc(citta)}</strong> si è liberato ${cosa}.
        Il tuo logo può tornare nella pagina della città.
      </p>
      <p style="font-size:15px;line-height:1.6;margin:0 0 24px">
        Abbiamo avvisato tutte le imprese in lista: lo spazio va a chi lo prende per primo.
      </p>
      <div style="text-align:center;margin:0 0 24px">
        <a href="${link}"
           style="display:inline-block;background:#0066ff;color:white;padding:14px 32px;border-radius:8px;font-size:16px;font-weight:700;text-decoration:none">
          Prendi lo spazio &rarr;
        </a>
      </div>
      <p style="font-size:15px;margin:0 0 18px">Un cordiale saluto,<br>Il Team di TrovaImpresa.com</p>
      <p style="font-size:13px;color:#999;border-top:1px solid #eee;padding-top:16px;margin:0">
        Ricevi questa email perché hai chiesto di essere avvisato quando si libera uno spazio su TrovaImpresa.
      </p>
    </div>
  </div>`;
}

const handler = async function () {
  const SUPABASE_URL = process.env.SUPABASE_URL || 'https://nacvrsgkyfavykxjxszu.supabase.co';
  const SUPABASE_KEY = process.env.SUPABASE_SERVICE_KEY;
  if (!SUPABASE_KEY) return { statusCode: 500, body: 'SUPABASE_SERVICE_KEY non configurata' };

  const sb = createClient(SUPABASE_URL, SUPABASE_KEY, {
    auth: { autoRefreshToken: false, persistSession: false }
  });

  const risultato = { promemoria: 0, errori: [] };

  try {
    // ---------- 1. RINNOVI: annunci in scadenza fra 7 giorni ----------
    const { data: inScadenza, error: e1 } = await sb
      .from('annunci_pubblicitari')
      .select('id, spazio_id, citta, impresa_id, data_inizio, data_fine, mesi, prezzo, rinnovo_auto')
      .eq('stato', 'pagato')
      .eq('data_fine', giorno(7));
    if (e1) throw e1;

    const perAdmin = [];

    for (const ann of inScadenza || []) {
      const { data: imp } = await sb
        .from('imprese')
        .select('email, nome_attivita, nome')
        .eq('id', ann.impresa_id)
        .maybeSingle();
      const nomeCliente = (imp && (imp.nome_attivita || imp.nome)) || ('Impresa #' + ann.impresa_id);

      // Riga per il riepilogo ad Alex: ci finisce anche chi non ha l'email,
      // così il caso "email mancante" resta visibile invece di sparire.
      perAdmin.push({
        nome: nomeCliente,
        email: (imp && imp.email) || '',
        spazio: ann.spazio_id,
        citta: ann.citta,
        durata: durataLabel(ann.data_inizio, ann.data_fine, ann.mesi),
        scadenza: dataItaliana(ann.data_fine) + (ann.rinnovo_auto ? ' (si rinnova)' : ' (scade)')
      });

      const email = imp && imp.email;
      if (!email) { risultato.errori.push('email mancante per annuncio ' + ann.id); continue; }
      if (!(await unaVolta(sb, 'pubb-7gg-' + ann.id + '-' + ann.data_fine))) continue;

      // 10 set 2026: due mail diverse. Chi ha l'abbonamento non deve
      // rinnovare niente: va solo avvisato dell'addebito in arrivo.
      const importo = ann.prezzo != null
        ? Number(ann.prezzo).toFixed(2).replace('.', ',') + ' \u20ac'
        : '';
      const ok = ann.rinnovo_auto
        ? await inviaEmail(
            email,
            'Il tuo spazio pubblicitario si rinnova fra una settimana',
            emailRinnovoAutomatico(nomeCliente, ann.spazio_id, ann.citta, dataItaliana(ann.data_fine), importo)
          )
        : await inviaEmail(
            email,
            'Il tuo spazio pubblicitario scade fra una settimana',
            emailRinnovo(nomeCliente, ann.spazio_id, ann.citta, dataItaliana(ann.data_fine))
          );
      if (ok) risultato.promemoria++;
    }

    // ---------- 1b. RIEPILOGO ad Alex ----------
    if (perAdmin.length && await unaVolta(sb, 'pubb-admin-' + giorno(7))) {
      const okAdmin = await inviaEmail(
        process.env.ADMIN_EMAIL || 'info@trovaimpresa.com',
        '[Admin] ' + perAdmin.length + ' spazi pubblicitari in scadenza fra 7 giorni',
        emailRiepilogoAdmin(perAdmin)
      );
      risultato.riepilogoAdmin = okAdmin;
    }

    // ---------- 2. LISTA D'ATTESA: spazi liberati ieri ----------
    // 1 dic 2026 — RIFATTO. Prima si metteva il primo in lista a «offerto» e
    // partiva la mail di notifica-spazio-libero.js, che prometteva «riservato
    // a te» (nessun codice lo teneva da parte), mandava sempre al pannello
    // artigiano e scriveva la data gg/mm/aaaa in una colonna data (sbagliata).
    // Adesso la mail parte da qui, a TUTTI quelli in lista per quello spazio
    // in quella citta': il primo che paga se lo prende. Le righe passano a
    // stato «avvisato» (cosi' il vecchio webhook, che guarda solo «offerto»,
    // resta fermo). spazio_id della riga = gli spazi del pacchetto
    // («hero-sx,hero-dx», scritto da pubblicita.html); vuoto = qualunque spazio.
    // Chi ha l'abbonamento NON libera niente finche' non disdice: la disdetta
    // mette rinnovo_auto = false (disdici_annuncio_abbonamento).
    const { data: scaduti, error: e2 } = await sb
      .from('annunci_pubblicitari')
      .select('spazio_id, citta')
      .eq('stato', 'pagato')
      .eq('rinnovo_auto', false)
      .eq('data_fine', giorno(-1));
    if (e2) throw e2;

    // Lo spazio liberato ieri potrebbe essere gia' stato ricomprato stamattina
    const { data: vivi } = await sb
      .from('annunci_pubblicitari')
      .select('spazio_id, citta')
      .eq('stato', 'pagato')
      .gte('data_fine', giorno(0));
    const preso = new Set((vivi || []).map(v => String(v.citta).toLowerCase() + '|' + v.spazio_id));

    const liberi = (scaduti || []).filter(s => !preso.has(String(s.citta).toLowerCase() + '|' + s.spazio_id));
    const giaAvvisati = new Set();
    risultato.avvisati = 0;

    for (const lib of liberi) {
      const { data: coda, error: eC } = await sb
        .from('lista_attesa_pubblicita')
        .select('id, email, nome_azienda, spazio_id, impresa_id')
        .ilike('citta', lib.citta)
        .eq('stato', 'attesa')
        .order('created_at', { ascending: true });
      if (eC) { risultato.errori.push('lista ' + lib.citta + ': ' + eC.message); continue; }

      for (const r of coda || []) {
        if (giaAvvisati.has(r.id)) continue;
        const spazi = String(r.spazio_id || '').split(',').map(x => x.trim()).filter(Boolean);
        if (spazi.length && spazi.indexOf(lib.spazio_id) < 0) continue;
        if (!r.email) { risultato.errori.push('lista senza email: ' + r.id); continue; }
        if (!(await unaVolta(sb, 'lista-libero-' + r.id))) { giaAvvisati.add(r.id); continue; }

        const pk = pacchettoDiSpazi(spazi.length ? spazi : [lib.spazio_id]);
        const ok = await inviaEmail(
          r.email,
          'Si è liberato ' + (pk ? 'il pacchetto ' + pk.nome : 'uno spazio') + ' a ' + lib.citta,
          emailSpazioLibero(r.nome_azienda, pk, lib.citta)
        );
        giaAvvisati.add(r.id);
        if (ok) {
          risultato.avvisati++;
          const { error: eU } = await sb.from('lista_attesa_pubblicita')
            .update({ stato: 'avvisato' }).eq('id', r.id);
          if (eU) risultato.errori.push('stato non salvato ' + r.id + ': ' + eU.message);
        }
      }
    }

    return { statusCode: 200, body: JSON.stringify({ ok: true, ...risultato }) };
  } catch (err) {
    return { statusCode: 500, body: 'Errore: ' + err.message };
  }
};

exports.handler = schedule('0 7 * * *', handler);
