/* TrovaImpresa Lavoro Edilizia — 24 ottobre 2026.
   Una pagina sola (lavoro-edilizia.html) con dentro, insieme:
     · le offerte di lavoro   (tabella offerte_lavoro, attiva = true e non scadute)
     · i subappalti           (tabella subappalti, attivo = true): «cerco» e «offro»
     · Compra e vendi (13 dic 2026, tabella materiali_annunci): vendo / regalo / noleggio di
       materiali e attrezzature tra imprese. Il modulo per pubblicare sta in js/compra-vendi.js
   Stessa forma del Forum Edilizia (classi f-* di css/forum.css).
   Si legge e basta: per pubblicare si va sui moduli che ci sono gia'
   (offerte-registrazione.html, subappalto.html), che mandano il link per gestire.
   Gli id sono UUID: negli attributi data-* vanno bene, mai dentro onclick. */
(function () {
  'use strict';

  var SB_URL = 'https://nacvrsgkyfavykxjxszu.supabase.co';
  var SB_KEY = 'sb_publishable_TnPNRwYVQu3IlwY4GpZsUg_okv0sI0R';
  var sb = window.supabase.createClient(SB_URL, SB_KEY);

  var MESTIERI = ['Muratore', 'Elettricista', 'Idraulico', 'Carpentiere', 'Imbianchino', 'Piastrellista',
    'Operaio generico', 'Gruista', 'Saldatore', 'Cartongessista', 'Geometra', 'Altro'];
  /* le parole da cercare nei testi per ogni mestiere (le offerte e i subappalti li scrivono in modi diversi) */
  var PAROLE = {
    'Muratore': ['murator', 'muratura'], 'Elettricista': ['elettric'], 'Idraulico': ['idraul', 'termoidraul'],
    'Carpentiere': ['carpent'], 'Imbianchino': ['imbianc', 'pittor', 'tinteggi'], 'Piastrellista': ['piastrell', 'pavimentist'],
    'Operaio generico': ['operai', 'manoval'], 'Gruista': ['gruist', 'gru '], 'Saldatore': ['saldat'],
    'Cartongessista': ['cartongess'], 'Geometra': ['geometr'], 'Altro': []
  };
  /* 25 ott 2026: si sceglie la REGIONE, non la citta' — le imprese scrivono la zona a mano («Lombardia», «nord italia»,
     «Lecce e provincia»), quindi una regione prende: il suo nome, i suoi capoluoghi, la sua parte d'Italia e chi lavora ovunque */
  var REGIONI = {
    'Abruzzo': { p: ['abruzz'], c: ["L'Aquila", 'Chieti', 'Pescara', 'Teramo'], z: 'sud' },
    'Basilicata': { p: ['basilicat', 'lucania'], c: ['Matera', 'Potenza'], z: 'sud' },
    'Calabria': { p: ['calabri'], c: ['Catanzaro', 'Cosenza', 'Crotone', 'Reggio Calabria', 'Vibo Valentia'], z: 'sud' },
    'Campania': { p: ['campani'], c: ['Napoli', 'Avellino', 'Benevento', 'Caserta', 'Salerno'], z: 'sud' },
    'Emilia-Romagna': { p: ['emilia', 'romagna'], c: ['Bologna', 'Parma', 'Modena', 'Reggio Emilia', 'Ferrara', 'Forlì', 'Piacenza', 'Ravenna', 'Rimini'], z: 'nord' },
    'Friuli-Venezia Giulia': { p: ['friuli', 'venezia giulia'], c: ['Trieste', 'Gorizia', 'Pordenone', 'Udine'], z: 'nord' },
    'Lazio': { p: ['lazio'], c: ['Roma', 'Rieti', 'Frosinone', 'Latina', 'Viterbo'], z: 'centro' },
    'Liguria': { p: ['liguri'], c: ['Genova', 'Imperia', 'La Spezia', 'Savona'], z: 'nord' },
    'Lombardia': { p: ['lombard'], c: ['Milano', 'Brescia', 'Bergamo', 'Como', 'Cremona', 'Lecco', 'Lodi', 'Mantova', 'Monza', 'Pavia', 'Sondrio', 'Varese'], z: 'nord' },
    'Marche': { p: ['marche'], c: ['Ancona', 'Ascoli Piceno', 'Fermo', 'Macerata', 'Pesaro'], z: 'centro' },
    'Molise': { p: ['molise'], c: ['Campobasso', 'Isernia'], z: 'sud' },
    'Piemonte': { p: ['piemont'], c: ['Torino', 'Alessandria', 'Asti', 'Biella', 'Cuneo', 'Novara', 'Verbania', 'Vercelli'], z: 'nord' },
    'Puglia': { p: ['pugli', 'salento'], c: ['Bari', 'Barletta', 'Brindisi', 'Foggia', 'Lecce', 'Taranto'], z: 'sud' },
    'Sardegna': { p: ['sardegn'], c: ['Cagliari', 'Nuoro', 'Oristano', 'Sassari'], z: 'sud' },
    'Sicilia': { p: ['sicili'], c: ['Palermo', 'Catania', 'Messina', 'Agrigento', 'Caltanissetta', 'Enna', 'Ragusa', 'Siracusa', 'Trapani'], z: 'sud' },
    'Toscana': { p: ['toscan'], c: ['Firenze', 'Arezzo', 'Grosseto', 'Livorno', 'Lucca', 'Massa', 'Pisa', 'Pistoia', 'Prato', 'Siena'], z: 'centro' },
    'Trentino-Alto Adige': { p: ['trentino', 'alto adige', 'sudtirol'], c: ['Bolzano', 'Trento'], z: 'nord' },
    'Umbria': { p: ['umbri'], c: ['Perugia', 'Terni'], z: 'centro' },
    "Valle d'Aosta": { p: ['valle d', 'aosta'], c: ['Aosta'], z: 'nord' },
    'Veneto': { p: ['veneto'], c: ['Verona', 'Venezia', 'Padova', 'Belluno', 'Rovigo', 'Treviso', 'Vicenza'], z: 'nord' }
  };
  function senzaAccenti(s) { return String(s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, ''); }
  /* «tutta italia», «italia», «territorio nazionale»: vale per ogni regione */
  function nazionale(z) { return /tutt[ao] (l')?italia|territorio nazionale|^\s*italia\s*$|in tutta italia|^\s*nazionale/.test(z); }
  function inRegione(x, nomeReg) {
    var R = REGIONI[nomeReg]; if (!R) return true;
    var z = senzaAccenti(x.citta + ' ' + (x.regione || ''));
    if (nazionale(z)) return true;
    if (R.p.some(function (p) { return z.indexOf(p) > -1; })) return true;
    if (new RegExp('\\b' + R.z + '(?:\\s|-|$)').test(z) && /ital/.test(z)) return true; /* «nord italia», «centro-sud italia» */
    return R.c.some(function (c) { return new RegExp('(^|[^a-z])' + senzaAccenti(c).replace(/[.*+?^${}()|[\]\\']/g, '.') + '([^a-z]|$)').test(z); });
  }

  var COL_OFF = 'id,titolo,nome_azienda,tipo_offerta,tipo_contratto,descrizione,citta,provincia,stipendio,orario,mestiere,data_pubblicazione,data_scadenza_annuncio';
  var COL_SUB = 'id,tipo,nome_impresa,descrizione,lavoro,citta,regione,mestiere,categoria,created_at';
  /* 13 dic 2026: la terza porta, «Compra e vendi» (tabella materiali_annunci). Gli scaduti non si vedono */
  var COL_MAT = 'id,tipo,genere,titolo,descrizione,prezzo,prezzo_unita,citta,regione,nome_impresa,foto,created_at,scade_il';
  var TIPI_MAT = { vendo: 'Vendo', regalo: 'Regalo', noleggio: 'Noleggio' };
  var PER_PAGINA = 15;

  /* 25 ott 2026: due sezioni separate — «lavoro» (offerte di lavoro) e «sub» (subappalti, con dentro cerco/offro) */
  var stato = { sezione: '', tipo: '', tipoMat: '', contratto: '', orario: '', mestiere: '', q: '', regione: '', tutti: [], mostrati: 0 };

  function $(s, r) { return (r || document).querySelector(s); }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]; }); }
  function nl2br(s) { return esc(s).replace(/\n/g, '<br>'); }
  function corto(s, n) { s = String(s || '').trim(); return s.length > n ? s.slice(0, n).replace(/\s+\S*$/, '') + '…' : s; }
  function fa(iso) {
    var s = Math.max(0, (Date.now() - new Date(iso).getTime()) / 1000);
    if (s < 90) return 'adesso';
    if (s < 3600) return Math.round(s / 60) + ' min fa';
    if (s < 86400) { var o = Math.round(s / 3600); return o + (o === 1 ? ' ora fa' : ' ore fa'); }
    if (s < 172800) return 'ieri';
    if (s < 2592000) return Math.round(s / 86400) + ' giorni fa';
    return new Date(iso).toLocaleDateString('it-IT', { day: 'numeric', month: 'short', year: 'numeric' });
  }
  function iniziale(n) { return esc(String(n || '?').trim().charAt(0).toUpperCase() || '?'); }
  function pulisci(t) { return String(t || '').replace(/[,()*%\\"'.:;<>]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 60); }
  /* 1500 → «1.500», 1500.5 → «1.500,50» (toLocaleString in italiano non mette il punto sotto i 10.000) */
  function euroIt(n) {
    n = Number(n); var t = Math.round(n * 100) % 100 ? n.toFixed(2) : n.toFixed(0);
    var p = t.split('.'); return p[0].replace(/\B(?=(\d{3})+(?!\d))/g, '.') + (p[1] ? ',' + p[1] : '');
  }
  function oggi() { return new Date().toISOString().slice(0, 10); }

  /* ---------- un annuncio, qualunque sia ---------- */
  function normaOfferta(o) {
    return {
      genere: 'offerta', id: o.id, quando: o.data_pubblicazione,
      nome: o.nome_azienda || 'Impresa', titolo: o.titolo || 'Offerta di lavoro',
      testo: o.descrizione || '', citta: o.citta || o.provincia || '', regione: o.provincia || '',
      etichetta: 'Offerta di lavoro', chip: o.tipo_offerta || o.mestiere || '',
      dettagli: [o.tipo_contratto, o.orario, o.stipendio].filter(Boolean),
      contratto: o.tipo_contratto || '', orario: o.orario || '',
      url: '/offerta-lavoro.html?id=' + encodeURIComponent(o.id),
      cerca: [o.titolo, o.descrizione, o.tipo_offerta, o.mestiere, o.citta, o.provincia, o.nome_azienda].join(' ').toLowerCase()
    };
  }
  function normaSub(a) {
    var cerca = a.tipo === 'cerca';
    var testo = (cerca ? a.descrizione : a.lavoro) || a.descrizione || a.lavoro || '';
    var primaRiga = String(testo).split('\n')[0];
    return {
      genere: cerca ? 'cerca' : 'offre', id: a.id, quando: a.created_at,
      nome: a.nome_impresa || 'Impresa', titolo: corto(primaRiga, 90) || (cerca ? 'Cerco subappaltatori' : 'Offro disponibilità'),
      testo: testo, citta: a.citta || a.regione || '', regione: a.regione || '',
      etichetta: cerca ? 'Cerco subappaltatori' : 'Offro disponibilità', chip: a.mestiere || a.categoria || '',
      dettagli: [],
      url: '/subappalto-annuncio.html?id=' + encodeURIComponent(a.id),
      cerca: [testo, a.mestiere, a.categoria, a.citta, a.regione, a.nome_impresa].join(' ').toLowerCase()
    };
  }

  function normaMat(m) {
    return {
      genere: 'mat', tipoMat: m.tipo, id: m.id, quando: m.created_at,
      nome: m.nome_impresa || 'Impresa', titolo: m.titolo || 'Materiale', testo: m.descrizione || '',
      citta: m.citta || m.regione || '', regione: m.regione || '',
      etichetta: TIPI_MAT[m.tipo] || 'Vendo', chip: m.genere === 'attrezzatura' ? 'Attrezzatura' : 'Materiale',
      dettagli: [], foto: fotoBuona(m.foto && m.foto[0]), prezzo: prezzoMat(m),
      url: '/compra-vendi-annuncio?id=' + encodeURIComponent(m.id),
      cerca: [m.titolo, m.descrizione, m.citta, m.regione, m.nome_impresa, m.genere].join(' ').toLowerCase()
    };
  }
  /* solo foto del nostro deposito: un indirizzo scritto a mano nel database non finisce nella pagina */
  function fotoBuona(u) { return typeof u === 'string' && u.indexOf(SB_URL + '/storage/v1/object/public/compra-vendi/') === 0 ? u : ''; }
  window.tiRicaricaAnnunci = function () { return carica(); };
  window.tiSbLavoro = sb;
  /* la regione di una citta' scritta a mano (per Compra e vendi): capoluogo o nome della regione */
  window.tiRegioneDi = function (citta) {
    var z = senzaAccenti(citta);
    if (!z) return '';
    return Object.keys(REGIONI).filter(function (r) {
      var R = REGIONI[r];
      return R.p.some(function (p) { return z.indexOf(p) > -1; }) ||
        R.c.some(function (c) { return senzaAccenti(c) === z.trim(); });
    })[0] || '';
  };
  /* «Gratis», «350 €», «40 € al giorno», «Prezzo da concordare» */
  function prezzoMat(m) {
    if (m.tipo === 'regalo') return 'Gratis';
    if (m.prezzo == null || m.prezzo === '') return 'Prezzo da concordare';
    var n = euroIt(m.prezzo);
    return n + ' €' + (m.prezzo_unita && m.prezzo_unita !== 'totale' ? ' ' + m.prezzo_unita : '');
  }
  function htmlMat(x) {
    var nome = nomePulito(x.nome), zona = zonaPulita(x.citta);
    return '<article class="f-post le-post le-mat">' +
      '<a class="le-mat-foto" href="' + x.url + '">' + (x.foto ? '<img src="' + esc(x.foto) + '" alt="" loading="lazy">' : '<span>Senza foto</span>') + '</a>' +
      '<div class="le-mat-dx">' +
      '<div class="f-ph"><div class="f-av">' + iniziale(nome) + '</div><b>' + esc(nome) + '</b> · ' + esc(fa(x.quando)) +
      (zona ? ' · <span class="le-zona">' + ICO_ZONA + esc(zona) + '</span>' : '') +
      ' <span class="f-chip le-et-' + esc(x.tipoMat) + '">' + esc(x.etichetta) + '</span> <span class="f-chip">' + esc(x.chip) + '</span></div>' +
      '<h2><a href="' + x.url + '">' + esc(x.titolo) + '</a></h2>' +
      '<div class="le-prezzo' + (x.tipoMat === 'regalo' ? ' gratis' : '') + '">' + esc(x.prezzo) + '</div>' +
      (x.testo ? '<div class="f-tx">' + nl2br(corto(x.testo, 160)) + '</div>' : '') +
      '<div class="f-az"><a class="f-b le-apri" href="' + x.url + '">Vedi le foto e i contatti →</a></div>' +
      '</div></article>';
  }

  /* il testo sotto il titolo, senza ripetere il titolo (nei subappalti il titolo e' la prima riga del testo) */
  function resto(x) {
    var t = String(x.testo || '').trim();
    var prima = t.split('\n')[0].trim();
    if (prima && x.titolo.replace(/…$/, '') && prima.indexOf(x.titolo.replace(/…$/, '')) === 0) t = t.slice(t.indexOf('\n') + 1 || t.length).trim();
    return t === x.titolo ? '' : t;
  }

  /* 25 ott 2026: nome e zone scritti dalle imprese «come viene» — si puliscono solo a schermo, nel database restano come sono */
  function nomePulito(n) { return String(n || '').replace(/^[\s,.;:\-–]+|[\s,.;:\-–]+$/g, '').replace(/\s+/g, ' ') || 'Impresa'; }
  function zonaPulita(z) {
    var parti = String(z || '').split(/\s*[,;\/]\s*|\s+-\s+|-(?=[A-Za-z])/).map(function (p) { return p.trim(); }).filter(Boolean);
    return parti.map(function (p) {
      return p.toLowerCase().replace(/(^|\s|')([a-zà-ù])/g, function (m, a, b) { return a + b.toUpperCase(); })
        .replace(/\b(E|Di|Del|Della|In)\b/g, function (w) { return w.toLowerCase(); });
    }).join(', ');
  }
  var ICO_ZONA = '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 21s-7-6.2-7-11.5A7 7 0 0 1 19 9.5C19 14.8 12 21 12 21z"/><circle cx="12" cy="9.5" r="2.5"/></svg>';

  function htmlAnnuncio(x) {
    var classe = x.genere === 'offerta' ? 'le-off' : (x.genere === 'cerca' ? 'le-cerca' : 'le-offre');
    var nome = nomePulito(x.nome), zona = zonaPulita(x.citta);
    /* l'etichetta grigia «subappalto» si toglie: lo dice gia' l'etichetta colorata */
    var chip = x.chip && x.chip.toLowerCase() !== 'subappalto' ? x.chip : '';
    /* 25 ott 2026 (sera): la riga in cima uguale al Forum — pallino, nome, quando, dove, etichetta. Niente strisce colorate */
    return '<article class="f-post le-post ' + classe + '">' +
      '<div class="f-ph"><div class="f-av">' + iniziale(nome) + '</div><b>' + esc(nome) + '</b> · ' + esc(fa(x.quando)) +
      (zona ? ' · <span class="le-zona">' + ICO_ZONA + esc(zona) + '</span>' : '') +
      ' <span class="f-chip le-et-' + x.genere + '">' + esc(x.etichetta) + '</span>' +
      (chip ? ' <span class="f-chip">' + esc(chip) + '</span>' : '') + '</div>' +
      '<h2><a href="' + x.url + '">' + esc(x.titolo) + '</a></h2>' +
      (resto(x) ? '<div class="f-tx">' + nl2br(corto(resto(x), 280)) + '</div>' : '') +
      (x.dettagli.length ? '<div class="le-det">' + x.dettagli.map(function (d) { return '<span>' + esc(d) + '</span>'; }).join('') + '</div>' : '') +
      '<div class="f-az"><a class="f-b le-apri" href="' + x.url + '">' + (x.genere === 'offerta' ? 'Vedi l\'offerta e candidati' : 'Vedi l\'annuncio e i contatti') + ' →</a></div>' +
      '</article>';
  }

  /* ---------- il filtro (tutto qui, gli annunci sono pochi centinaia) ---------- */
  function filtrati() {
    var parole = stato.mestiere ? (PAROLE[stato.mestiere] || []).concat([stato.mestiere.toLowerCase()]) : null;
    var q = stato.q.toLowerCase().split(' ').filter(Boolean);
    return stato.tutti.filter(function (x) {
      if (stato.sezione === 'mat') { if (x.genere !== 'mat') return false; if (stato.tipoMat && x.tipoMat !== stato.tipoMat) return false; }
      else if (x.genere === 'mat') return false;
      if (stato.sezione === 'lavoro' ? x.genere !== 'offerta' : (stato.sezione === 'sub' && x.genere === 'offerta')) return false;
      if (stato.sezione === 'sub' && stato.tipo && x.genere !== stato.tipo) return false;
      if (stato.sezione === 'lavoro' && stato.contratto && x.contratto !== stato.contratto) return false;
      if (stato.sezione === 'lavoro' && stato.orario && x.orario !== stato.orario) return false;
      if (stato.regione && !inRegione(x, stato.regione)) return false;
      if (parole && x.genere !== 'mat' && stato.mestiere !== 'Altro' && !parole.some(function (p) { return x.cerca.indexOf(p) > -1; })) return false;
      if (q.length && !q.every(function (p) { return x.cerca.indexOf(p) > -1; })) return false;
      return true;
    });
  }

  function disegna(aggiungi) {
    var box = $('#le-elenco'), altro = $('#le-carica');
    var lista = filtrati();
    if (!aggiungi) stato.mostrati = 0;
    var da = stato.mostrati, a = Math.min(lista.length, da + PER_PAGINA);
    if (!lista.length) {
      var lav = stato.sezione === 'lavoro', mat = stato.sezione === 'mat', filtri = stato.q || stato.mestiere || stato.tipo || stato.regione || stato.contratto || stato.orario;
      box.innerHTML = '<div class="f-vuoto"><b>' + (filtri ? 'Nessun annuncio trovato con questi filtri.' : mat ? 'Ancora nessun annuncio di materiali o attrezzature.' : (lav ? 'Ancora nessuna offerta di lavoro.' : 'Ancora nessun subappalto.')) + '</b><br>' +
        (mat ? 'Pubblica tu il primo: è gratis per le imprese iscritte.</div>' :
        'Pubblica tu il primo: è gratis e non serve registrarsi.<br><br>' +
        (lav ? '<a href="/offerte-registrazione.html" style="color:#0a2a4d;font-weight:800">Pubblica un\'offerta di lavoro</a>'
             : '<a href="/subappalto.html" style="color:#0a2a4d;font-weight:800">Pubblica un subappalto</a>') + '</div>');
      altro.style.display = 'none';
      return;
    }
    var html = lista.slice(da, a).map(function (x) { return x.genere === 'mat' ? htmlMat(x) : htmlAnnuncio(x); }).join('');
    if (aggiungi) box.insertAdjacentHTML('beforeend', html); else { box.innerHTML = html; box.scrollTop = 0; }
    stato.mostrati = a;
    altro.style.display = a < lista.length ? '' : 'none';
  }

  function carica() {
    var box = $('#le-elenco');
    box.innerHTML = '<div class="f-vuoto">Carico gli annunci…</div>';
    var q1 = sb.from('offerte_lavoro').select(COL_OFF).eq('attiva', true)
      .or('data_scadenza_annuncio.is.null,data_scadenza_annuncio.gte.' + oggi())
      .order('data_pubblicazione', { ascending: false }).limit(300);
    var q2 = sb.from('subappalti').select(COL_SUB).eq('attivo', true)
      .order('created_at', { ascending: false }).limit(300);
    var q3 = sb.from('materiali_annunci').select(COL_MAT).eq('attivo', true).gte('scade_il', oggi())
      .order('created_at', { ascending: false }).limit(300);
    return Promise.all([q1, q2, q3]).then(function (r) {
      if (r[0].error && r[1].error) throw r[0].error;
      var off = (r[0].data || []).map(normaOfferta);
      var sub = (r[1].data || []).map(normaSub);
      var mat = (r[2] && r[2].data || []).map(normaMat);
      /* lo stesso annuncio pubblicato piu' volte (succede: doppio clic, pagina ricaricata) si vede una volta sola */
      var visti = {};
      stato.tutti = off.concat(sub, mat).sort(function (a, b) { return new Date(b.quando) - new Date(a.quando); })
        .filter(function (x) {
          var k = x.genere + '|' + x.nome.toLowerCase().trim() + '|' + String(x.testo).toLowerCase().replace(/\s+/g, ' ').trim();
          if (visti[k]) return false; visti[k] = 1; return true;
        });
      if (!stato.sezione) stato.sezione = sezionePredefinita();
      segnaSezione();
      contaTipi();
      disegna(false);
    }).catch(function () {
      box.innerHTML = '<div class="f-vuoto">Non riesco a caricare gli annunci adesso. Riprova fra poco.</div>';
    });
  }

  /* quanti per ogni tipo, scritto sui pulsanti */
  function contaTipi() {
    var base = stato.regione ? stato.tutti.filter(function (x) { return inRegione(x, stato.regione); }) : stato.tutti;
    var n = { '': 0, offerta: 0, cerca: 0, offre: 0, mat: 0 }, nm = { '': 0, vendo: 0, regalo: 0, noleggio: 0 };
    base.forEach(function (x) { n[x.genere]++; if (x.genere === 'mat') { nm[x.tipoMat] = (nm[x.tipoMat] || 0) + 1; nm['']++; } });
    document.querySelectorAll('#le-tipi-mat button').forEach(function (b) {
      var t = b.getAttribute('data-tm') || '';
      if (!b.getAttribute('data-nome')) b.setAttribute('data-nome', b.textContent);
      b.textContent = b.getAttribute('data-nome') + ' (' + (nm[t] || 0) + ')';
    });
    var nmat = $('#le-n-mat'); if (nmat) nmat.textContent = n.mat;
    $('#le-tipi-mat').hidden = stato.sezione !== 'mat';
    var cm = $('#le-comp-mat'); if (cm) cm.hidden = stato.sezione !== 'mat';
    n[''] = n.cerca + n.offre;
    document.querySelectorAll('#le-tipi button').forEach(function (b) {
      var t = b.getAttribute('data-tipo') || '';
      if (!b.getAttribute('data-nome')) b.setAttribute('data-nome', b.textContent);
      b.textContent = b.getAttribute('data-nome') + ' (' + n[t] + ')';
    });
    var nl = $('#le-n-lavoro'), ns = $('#le-n-sub');
    if (nl) nl.textContent = n.offerta;
    if (ns) ns.textContent = n[''];
    $('#le-tipi').hidden = stato.sezione !== 'sub';
    /* i filtri delle offerte servono solo quando ci sono offerte da filtrare */
    var fo = $('#le-filtri-off'); if (fo) fo.hidden = !(stato.sezione === 'lavoro' && n.offerta > 0);
  }

  /* la sezione da aprire se l'indirizzo non la dice: quella con annunci dentro (le offerte, se ce ne sono) */
  function sezionePredefinita() {
    return stato.tutti.some(function (x) { return x.genere === 'offerta'; }) ? 'lavoro' : 'sub';
  }
  function segnaSezione() {
    document.querySelectorAll('#le-sez button').forEach(function (b) {
      var on = b.getAttribute('data-sez') === stato.sezione;
      b.classList.toggle('on', on); b.setAttribute('aria-pressed', on ? 'true' : 'false');
    });
  }

  function avvia() {
    var qs = new URLSearchParams(location.search);
    var mm = qs.get('m'); if (mm && MESTIERI.indexOf(mm) > -1) stato.mestiere = mm;
    var rr = qs.get('r'); if (rr && REGIONI[rr]) stato.regione = rr;
    var ss = qs.get('s'); if (ss === 'lavoro' || ss === 'sub' || ss === 'mat') stato.sezione = ss;
    var tt = qs.get('t');
    if (tt === 'offerta') stato.sezione = 'lavoro';
    else if (tt === 'cerca' || tt === 'offre') { stato.sezione = 'sub'; stato.tipo = tt; }
    stato.q = pulisci(qs.get('q'));
    var campoQ = $('.fs-cerca input'); if (campoQ && stato.q) campoQ.value = stato.q;
    document.querySelectorAll('.fs-sub a').forEach(function (a) {
      a.classList.toggle('on', (a.getAttribute('data-m') || '') === stato.mestiere);
    });
    var tipi = $('#le-tipi');
    tipi.querySelectorAll('button').forEach(function (b) { b.classList.toggle('on', (b.getAttribute('data-tipo') || '') === stato.tipo); });
    tipi.addEventListener('click', function (e) {
      var b = e.target.closest('button[data-tipo]'); if (!b) return;
      tipi.querySelectorAll('button').forEach(function (x) { x.classList.remove('on'); }); b.classList.add('on');
      stato.tipo = b.getAttribute('data-tipo') || '';
      disegna(false);
    });
    var tmat = $('#le-tipi-mat');
    tmat.addEventListener('click', function (e) {
      var b = e.target.closest('button[data-tm]'); if (!b) return;
      tmat.querySelectorAll('button').forEach(function (x) { x.classList.remove('on'); }); b.classList.add('on');
      stato.tipoMat = b.getAttribute('data-tm') || '';
      disegna(false);
    });
    $('#le-carica').addEventListener('click', function () { disegna(true); });
    /* i due bottoni grandi: Offerte di lavoro / Subappalti */
    $('#le-sez').addEventListener('click', function (e) {
      var b = e.target.closest('button[data-sez]'); if (!b) return;
      stato.sezione = b.getAttribute('data-sez'); stato.tipo = ''; stato.tipoMat = '';
      tmat.querySelectorAll('button').forEach(function (x) { x.classList.toggle('on', !x.getAttribute('data-tm')); });
      tipi.querySelectorAll('button').forEach(function (x) { x.classList.toggle('on', !x.getAttribute('data-tipo')); });
      var u = new URL(location.href); u.searchParams.set('s', stato.sezione); u.searchParams.delete('t');
      history.replaceState(null, '', u.pathname + u.search);
      segnaSezione(); contaTipi(); disegna(false);
    });
    /* 25 ott 2026: le offerte si filtrano anche per contratto e orario */
    ['contratto', 'orario'].forEach(function (k) {
      var s = $('#le-f-' + k); if (!s) return;
      s.addEventListener('change', function () { stato[k] = s.value; disegna(false); });
    });
    /* come nel Forum: l'elenco ha un'altezza fissa e scorre da solo; in fondo carica gli altri da solo */
    var elenco = $('#le-elenco');
    elenco.classList.add('f-scroll');
    elenco.addEventListener('scroll', function () {
      if (elenco.scrollTop + elenco.clientHeight >= elenco.scrollHeight - 160 && stato.mostrati < filtrati().length) disegna(true);
    });
    /* la tendina delle regioni: si sceglie e l'elenco cambia subito, l'indirizzo si aggiorna (si puo' condividere) */
    var sel = $('#le-regione');
    if (sel) {
      sel.innerHTML = '<option value="">Tutta Italia</option>' + Object.keys(REGIONI).map(function (r) { return '<option>' + esc(r) + '</option>'; }).join('');
      sel.value = stato.regione;
      sel.addEventListener('change', function () {
        stato.regione = sel.value;
        var u = new URL(location.href);
        if (stato.regione) u.searchParams.set('r', stato.regione); else u.searchParams.delete('r');
        history.replaceState(null, '', u.pathname + u.search);
        contaTipi();
        disegna(false);
      });
    }
    carica();
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', avvia); else avvia();
})();
