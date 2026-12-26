/* =====================================================================
   CAPITOLATO TROVAIMPRESA — la pagina (capitolato.html), 19 dicembre 2026
   - prende il preventivo (foto rimpicciolite qui, PDF com'e'), lo manda a
     netlify/functions/capitolato.mjs e disegna la risposta;
   - FA IL CONTO del confronto col prezzario: la function da' solo le voci
     vere del prezzario (prezzo unitario), il conto e' qui e si prova col
     banco (funzione pura `confronta`);
   - se una voce ha il prezzo del prezzario ma il preventivo non dice i
     metri, li chiede al cliente PRIMA del confronto;
   - «Scarica il capitolato in PDF» con jsPDF.
   ⛔ «Nella media» = entro il 10% sopra o sotto (MEDIA_PCT). Lo decide Alex.
   ===================================================================== */
(function () {
  'use strict';
  var MEDIA_PCT = 10;

  /* ---------- il conto (puro) ---------- */
  function netto(importo, r) {
    if (!(importo > 0)) return null;
    if (r && r.iva === 'inclusa' && r.aliquota_iva) return importo / (1 + r.aliquota_iva / 100);
    return importo;
  }
  function esito(pct) {
    if (pct == null || !isFinite(pct)) return null;
    var p = Math.round(pct);
    if (Math.abs(pct) <= MEDIA_PCT) return { zona: 'media', pct: p };
    return { zona: pct > 0 ? 'alto' : 'basso', pct: p };
  }
  /* metri: { n: quantita scritta dal cliente } */
  function confronta(r, metri) {
    metri = metri || {};
    var voci = (r.voci || []).map(function (v) {
      var q = v.quantita || (metri[v.n] > 0 ? +metri[v.n] : null);
      var rif = v.prezzario && q ? v.prezzario.prezzo * q : null;
      var imp = netto(v.importo, r);
      return { v: v, q: q, rif: rif, imp: imp, esito: rif && imp ? esito((imp - rif) / rif * 100) : null };
    });
    var chiediMetri = voci.filter(function (x) { return x.v.prezzario && !x.q; }).map(function (x) { return x.v; });
    var conImporto = voci.filter(function (x) { return x.imp != null; });
    var tot = { prev: null, rif: null, esito: null, perche: '' };
    if (conImporto.length) {
      /* 21 dic 2026 (decisione di Alex): la voce del prezzario che comprende una cosa in piu'
         (avviso, es. il davanzale con l'isolante) resta nell'elenco ma NON entra nel totale */
      var pari = voci.filter(function (x) { return x.imp != null && x.rif != null && !x.v.prezzario.avviso; });
      tot.fuori = voci.filter(function (x) { return x.imp != null && x.rif != null && x.v.prezzario.avviso; }).map(function (x) { return x.v; });
      if (pari.length) {
        tot.prev = pari.reduce(function (s, x) { return s + x.imp; }, 0);
        tot.rif = pari.reduce(function (s, x) { return s + x.rif; }, 0);
        tot.parziale = pari.length + tot.fuori.length < voci.length;
        tot.esito = esito((tot.prev - tot.rif) / tot.rif * 100);
      } else tot.perche = chiediMetri.length ? 'metri' : 'nessuna';
    } else if (r.totale) {
      /* prezzo unico: si confronta solo se TUTTE le voci hanno la voce del prezzario e le misure */
      if (voci.length && voci.every(function (x) { return x.rif != null && !x.v.prezzario.avviso; })) {
        tot.prev = netto(r.totale, r);
        tot.rif = voci.reduce(function (s, x) { return s + x.rif; }, 0);
        tot.esito = esito((tot.prev - tot.rif) / tot.rif * 100);
      } else tot.perche = chiediMetri.length ? 'metri' : 'corpo';
    } else tot.perche = 'nessuna';
    return { voci: voci, chiediMetri: chiediMetri, tot: tot };
  }
  if (typeof module !== 'undefined' && module.exports) { module.exports = { confronta: confronta, esito: esito, netto: netto, MEDIA_PCT: MEDIA_PCT }; }
  if (typeof document === 'undefined') return;

  /* ---------- la pagina ---------- */
  var $ = function (id) { return document.getElementById(id); };
  var esc = function (t) { return String(t == null ? '' : t).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  /* il punto delle migliaia SEMPRE (toLocaleString scrive «1560» senza punto) */
  var migliaia = function (t) { return t.replace(/\B(?=(\d{3})+(?!\d))/g, '.'); };
  var euro = function (x) { return migliaia(String(Math.round(x))) + ' €'; };
  var euro2 = function (x) { var p = (Math.round(x * 100) / 100).toFixed(2).split('.'); return migliaia(p[0]) + ',' + p[1] + ' €'; };
  var stato = { tipo: 'privato', file: [], scrivi: false, risposta: null, metri: {} };

  function dispositivo() {
    try {
      var k = localStorage.getItem('ti_cap_disp');
      if (!k) { k = Math.random().toString(36).slice(2) + Date.now().toString(36); localStorage.setItem('ti_cap_disp', k); }
      return k;
    } catch (e) { return 'senza'; }
  }
  function avviso(t) { var a = $('cp-avviso'); a.textContent = t || ''; a.hidden = !t; }

  /* la foto si rimpicciolisce (lato lungo 1800 px): un preventivo si legge
     benissimo e il file passa da 4 MB a ~400 KB */
  function leggiFoto(f) {
    return new Promise(function (ok, ko) {
      var url = URL.createObjectURL(f), img = new Image();
      img.onload = function () {
        var s = Math.min(1, 1800 / Math.max(img.width, img.height));
        var c = document.createElement('canvas'); c.width = Math.round(img.width * s); c.height = Math.round(img.height * s);
        c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
        URL.revokeObjectURL(url);
        ok({ tipo: 'image/jpeg', dati: c.toDataURL('image/jpeg', 0.82).split(',')[1], nome: f.name });
      };
      img.onerror = function () { URL.revokeObjectURL(url); ko(new Error('foto')); };
      img.src = url;
    });
  }
  function leggiPdf(f) {
    return new Promise(function (ok, ko) {
      if (f.size > 4 * 1024 * 1024) return ko(new Error('grande'));
      var r = new FileReader();
      r.onload = function () { ok({ tipo: 'application/pdf', dati: String(r.result).split(',')[1], nome: f.name }); };
      r.onerror = function () { ko(new Error('pdf')); };
      r.readAsDataURL(f);
    });
  }

  function attesa(si) {
    $('cp-vai').disabled = si;
    $('cp-vai').textContent = si ? 'Emilia sta leggendo…' : 'Crea il capitolato';
  }

  /* 20 dic 2026 — LA PROVINCIA (obbligatoria): l'elenco sta in js/province-italia.js.
     La scelta si ricorda sul telefono (solo comodita': se non si puo', pazienza). */
  var CHIAVE_PROV = 'ti-capitolato-provincia';
  function provinceOpzioni(scelta) {
    var P = window.PROVINCE_ITALIA || {};
    return '<option value="">Scegli la provincia</option>' + Object.keys(P).map(function (k) {
      return '<option value="' + esc(k) + '"' + (k === scelta ? ' selected' : '') + '>' + esc(k) + ' — ' + esc(P[k]) + '</option>';
    }).join('');
  }
  function provinciaRicordata() { try { var x = localStorage.getItem(CHIAVE_PROV) || ''; return (window.PROVINCE_ITALIA || {}).hasOwnProperty(x) ? x : ''; } catch (e) { return ''; } }
  function ricordaProvincia(x) { try { localStorage.setItem(CHIAVE_PROV, x || ''); } catch (e) {} }
  function fraseMancaRegione(r) { return 'Il prezzario della Regione ' + (r.regione || '') + ' non c\'è ancora: arriva presto. Il resto del capitolato è valido.'; }

  /* ---------- disegna ---------- */
  var TIPI = { privato: 'Casa privata', condominio: 'Condominio', ente: 'Ente pubblico' };
  /* 21 dic 2026 (collaudo dal vivo): dopo la scelta i tasti restano, con quello scelto acceso,
     cosi' chi ha sbagliato cambia senza rifare la prova */
  function ivaDaScegliere(r) {
    var s = r && r._ivaScelta ? r.aliquota_iva : 0;
    return '<div class="cp-iva' + (s ? ' cp-iva-fatta' : '') + '"><span>' + (s ? 'Il preventivo dice «IVA inclusa»: abbiamo tolto l\'IVA al ' + s + '%. Era un\'altra?' : 'Il preventivo dice «IVA inclusa» ma non quanta. Quale?') + '</span>'
      + [10, 22].map(function (v) { return '<button type="button" data-iva="' + v + '"' + (s === v ? ' class="sel"' : '') + '>IVA ' + v + '%</button>'; }).join('') + '</div>';
  }
  function riquadroPrezzo(r) {
    /* ⛔ 20 dic 2026 (decisione di Alex): il prezzario solo per gli ENTI PUBBLICI.
       Il privato e il condominio confrontano i preventivi delle imprese. */
    if (r.tipo !== 'ente' || !r.voci || !r.voci.length) return '';
    /* 20 dic 2026 — il prezzario di quella regione non c'e' ancora: niente confronto */
    if (r.confronto === 'manca_regione') return '<div class="cp-prezzo" id="cp-prezzo" style="margin:24px 0 0"><h3>Il prezzo</h3><p class="vt-vuoto">' + esc(fraseMancaRegione(r)) + '</p></div>';
    var c = confronta(r, stato.metri), t = c.tot, h = '';
    h += '<div class="cp-prezzo" id="cp-prezzo" style="margin:24px 0 0"><h3>Il prezzo, confrontato col prezzario della tua regione</h3>';
    /* 21 dic 2026 (collaudo largo, Catania): «IVA inclusa» senza la percentuale → si chiede, se no
       i prezzi entrano con l'IVA dentro e l'impresa sembra piu' cara del 10-22% */
    /* 21 dic 2026 (prova dal vivo): i tasti solo se c'e' almeno una voce col prezzario, se no non cambiano niente */
    if (r.iva === 'inclusa' && (!r.aliquota_iva || r._ivaScelta) && r.confronto !== 'non_riuscito' && c.voci.some(function (x) { return x.v.prezzario; })) h += ivaDaScegliere(r);
    if (r.confronto === 'non_riuscito') {
      h += '<p class="vt-vuoto">Il confronto col prezzario adesso non è riuscito. Il capitolato qui sopra è comunque valido.</p>';
    } else if (t.esito) {
      var parole = { media: 'nella media', alto: '+' + t.esito.pct + '% più alto', basso: t.esito.pct + '% più basso' };
      h += '<div class="cp-num"><div>Il tuo preventivo<b>' + euro(t.prev) + '</b></div><div>Prezzario ' + esc(r.regione) + '<b>' + euro(t.rif) + '</b></div>'
        + '<div class="cp-esito">Risultato<b>' + esc(parole[t.esito.zona].replace('-', '−')) + '</b></div></div>'
        + '<div class="cp-barra"><span' + (t.esito.zona === 'basso' ? ' class="qui"' : '') + '>Più basso</span><span' + (t.esito.zona === 'media' ? ' class="qui"' : '') + '>Nella media</span><span' + (t.esito.zona === 'alto' ? ' class="qui"' : '') + '>Più alto</span></div>';
      if (t.parziale) h += '<p class="cp-restano">Il totale conta solo le voci che si trovano nel prezzario.</p>';
      (t.fuori || []).forEach(function (v) { h += '<p class="cp-restano">Nel totale non c\'è «' + esc(v.testo) + '»: la voce del prezzario ' + esc(v.prezzario.avviso) + '.</p>'; });
    } else {
      var perche = { metri: 'Per confrontare il prezzo servono le misure: scrivile qui sotto.', corpo: 'Il preventivo ha un prezzo unico per tutto e non tutte le voci si trovano nel prezzario: il totale non si può confrontare.', nessuna: 'Nel preventivo non abbiamo trovato prezzi da confrontare con le voci del prezzario.' };
      h += '<p class="vt-vuoto">' + esc(perche[t.perche] || perche.nessuna) + '</p>';
    }
    if (c.chiediMetri.length) {
      h += '<div class="cp-metri" id="cp-metri">';
      c.chiediMetri.forEach(function (v) {
        h += '<label>' + esc(v.testo) + ' — quanti ' + esc(v.prezzario.unita) + '?<input type="text" inputmode="decimal" data-n="' + v.n + '" value="' + (stato.metri[v.n] ? String(stato.metri[v.n]).replace('.', ',') : '') + '"></label>';
      });
      h += '<button type="button" id="cp-rifai">Confronta il prezzo</button></div>';
    }
    var righe = c.voci.filter(function (x) { return x.v.prezzario; });
    if (righe.length) {
      h += '<ul class="cp-voci">';
      righe.forEach(function (x) {
        var p = x.v.prezzario, e = x.esito;
        var forb = p.minimo !== p.massimo ? (euro2(p.minimo) + ' – ' + euro2(p.massimo)) : euro2(p.prezzo);
        var em = !e ? '' : e.zona === 'media' ? '<em class="cp-ok">nella media</em>' : e.zona === 'alto' ? '<em class="cp-su">+' + e.pct + '% più alto</em>' : '<em class="cp-giu">−' + Math.abs(e.pct) + '% più basso</em>';
        h += '<li><span>' + esc(x.v.testo) + '<small>Prezzario ' + esc(r.regione) + ' ' + r.anno + ': ' + forb + ' al ' + esc(p.unita) + ' · voce ' + esc(p.codici.join(', ')) + (p.avviso ? '<b class="cp-avv">La voce del prezzario ' + esc(p.avviso) + '</b>' : '') + '</small></span>' + em + '</li>';
      });
      h += '</ul>';
    }
    h += '<ul class="cp-avvisi"><li>È un confronto indicativo, non un giudizio sull\'impresa.</li>';
    h += '<li>Per un ente pubblico il prezzario della Regione è il riferimento dei prezzi.</li>';
    /* 21 dic 2026: senza nessuna voce col prezzario non c'e' niente di confrontato: niente riga sull'IVA */
    if (righe.length) h += '<li>Prezzi confrontati senza IVA.' + (r.iva === 'inclusa' && !r.aliquota_iva ? ' Il preventivo dice «IVA inclusa» ma non quanta: i suoi prezzi sono presi come sono scritti.' : r.iva === 'inclusa' ? ' Dal preventivo abbiamo tolto l\'IVA al ' + r.aliquota_iva + '%.' : '') + '</li>';
    h += '</ul></div>';
    return h;
  }

  /* 20 dic 2026 — A BLOCCHI: un blocco per ogni lavoro del preventivo.
     Con un lavoro solo la pagina resta com'era. */
  function bloccoDentro(b, conPrev) {
    var h = '';
    if (b.incompleto) h += '<p class="cp-bl-incompleto">Emilia non è riuscita a controllare questo lavoro: qui ci sono solo i passaggi.</p>';
    if (conPrev && !b.incompleto) {
      if (b.solo_un_pezzo && b.mancano.length) {
        /* 21 dic 2026 (punto 8): il preventivo fa solo un pezzo del lavoro → non «mancano», ma «se il lavoro è tutto» */
        h += '<div class="cp-manca vt-col cp-pezzo"><h3>Il preventivo fa solo una parte del lavoro</h3>'
          + '<p>Se il lavoro è tutto «' + esc(b.lavoro) + '», mancano anche queste voci. Se all\'impresa chiedi solo questa parte, va bene così.</p><ul>'
          + b.mancano.map(function (m) { return '<li>' + esc(m) + '</li>'; }).join('') + '</ul></div>';
      } else if (b.mancano.length) {
        h += '<div class="cp-manca vt-col no"><h3>Nel preventivo ' + (b.mancano.length === 1 ? 'manca 1 voce' : 'mancano ' + b.mancano.length + ' voci') + '</h3>'
          + '<p>Per fare bene questo lavoro servono anche queste. Chiedile all\'impresa prima di firmare.</p><ul>'
          + b.mancano.map(function (m) { return '<li>' + esc(m) + '</li>'; }).join('') + '</ul></div>';
      } else {
        h += '<div class="cp-manca vt-col ok cp-tutto-ok"><h3>Nel preventivo ci sono tutti i lavori</h3><p>Non manca nessuno dei passaggi qui sotto.</p></div>';
      }
    }
    if (b.da_chiarire && b.da_chiarire.length) {
      h += '<div class="cp-chiari vt-col"><h3>Il preventivo non dice come verrà fatto</h3>'
        + '<p>Fatti scrivere questi dettagli prima di firmare: se non sono scritti, l\'impresa può farli nel modo più semplice.</p><ul>'
        + b.da_chiarire.map(function (d) { return '<li><b>' + esc(d.voce) + '</b> — non dice ' + esc(d.manca) + '.<small>Chiedi: ' + esc(d.domanda) + '</small></li>'; }).join('')
        + '</ul></div>';
    }
    h += '<div class="cp-due"><div class="vt-col"><h3>I lavori, in ordine</h3><ol>' + b.passaggi.map(function (p) { return '<li>' + esc(p) + '</li>'; }).join('') + '</ol></div>'
      + '<div class="vt-col ok"><h3>Come deve venire</h3><ul>' + b.come_deve_venire.map(function (p) { return '<li>' + esc(p) + '</li>'; }).join('') + '</ul></div></div>';
    return h;
  }
  function etichette(b, conPrev) {
    var t = '';
    if (conPrev && !b.incompleto && b.solo_un_pezzo && b.mancano.length) t += '<span class="cp-bl-pezzo">solo una parte</span>';
    else if (conPrev && !b.incompleto) t += b.mancano.length ? '<span class="cp-bl-man">' + (b.mancano.length === 1 ? 'manca 1' : 'mancano ' + b.mancano.length) + '</span>' : '<span class="cp-bl-ok">c\'è tutto</span>';
    if (b.da_chiarire && b.da_chiarire.length) t += '<span class="cp-bl-dom">' + (b.da_chiarire.length === 1 ? '1 domanda' : b.da_chiarire.length + ' domande') + '</span>';
    return t;
  }
  function blocchiHtml(r) {
    var conPrev = !!(r.voci && r.voci.length), bl = r.blocchi || [];
    if (bl.length === 1) return bloccoDentro(bl[0], conPrev);
    var man = bl.reduce(function (s, b) { return s + (b.incompleto || b.solo_un_pezzo ? 0 : b.mancano.length); }, 0);
    var pez = bl.filter(function (b) { return !b.incompleto && b.solo_un_pezzo && b.mancano.length; }).length;
    var h = '<div class="cp-lavori"><h3>Nel preventivo ci sono ' + bl.length + ' lavori</h3><p>'
      + (conPrev ? (man ? 'In tutto ' + (man === 1 ? 'manca 1 voce' : 'mancano ' + man + ' voci') + '. ' : pez ? '' : 'Non manca nessun passaggio. ') : '')
      + (conPrev && pez ? (pez === 1 ? '1 lavoro è fatto solo in parte. ' : pez + ' lavori sono fatti solo in parte. ') : '')
      + 'Tocca un lavoro per aprirlo.</p></div>';
    bl.forEach(function (b, i) {
      h += '<details class="cp-blocco" data-n="' + i + '"><summary><span class="cp-bl-nome">' + esc(b.lavoro) + '</span><span class="cp-bl-tag">' + etichette(b, conPrev) + '</span></summary>'
        + '<div class="cp-bl-dentro">' + bloccoDentro(b, conPrev) + '</div></details>';
    });
    return h;
  }

  function disegna() {
    var r = stato.risposta, h = '';
    var tanti = r.blocchi && r.blocchi.length > 1;
    $('cp-nota').textContent = (r.voci && r.voci.length ? 'IL TUO PREVENTIVO' : 'IL TUO LAVORO') + ' · ' + String(r.lavoro || '').toUpperCase();
    $('cp-titolo').textContent = 'Il tuo Capitolato TrovaImpresa';
    $('cp-intro').textContent = r.voci && r.voci.length ? (tanti ? 'Abbiamo diviso il preventivo lavoro per lavoro e controllato ogni voce.' : 'Abbiamo controllato il preventivo voce per voce.')
      : 'Quando ricevi il preventivo, caricalo qui: ti diciamo cosa manca.';
    h += blocchiHtml(r);
    h += riquadroPrezzo(r);
    h += '<p class="cp-tecnico">Serve a controllare il preventivo. Per lavori grandi non sostituisce il capitolato del tuo tecnico. <a href="/cerca-professionisti.html">Trova un geometra o un ingegnere &rarr;</a></p>';
    h += '<p class="cp-restano">Oggi puoi fare ancora ' + r.restano + (r.restano === 1 ? ' capitolato.' : ' capitolati.') + '</p>';
    $('cp-dentro').innerHTML = h;
  }

  /* ---------- PDF ---------- */
  function latino(t) { return String(t == null ? '' : t).replace(/[’‘]/g, "'").replace(/[“”«»]/g, '"').replace(/[–—−]/g, '-').replace(/€/g, 'EUR').replace(/…/g, '...').replace(/²/g, '2').replace(/³/g, '3').replace(/[^\x00-\xFF]/g, ''); }
  function pdf() {
    var r = stato.risposta;
    if (!r) { avviso('Prima crea il capitolato, poi lo scarichi in PDF.'); $('cp-modulo').scrollIntoView({ behavior: 'smooth' }); return; }
    if (!window.jspdf) { alert('Il PDF non è pronto, riprova tra un secondo.'); return; }
    var doc = new window.jspdf.jsPDF({ unit: 'mm', format: 'a4' }), y = 18, M = 16, W = 178;
    function riga(t, size, bold, colore) {
      doc.setFont('helvetica', bold ? 'bold' : 'normal'); doc.setFontSize(size || 11); doc.setTextColor(colore || '#0a2a4d');
      doc.splitTextToSize(latino(t), W).forEach(function (l) { if (y > 280) { doc.addPage(); y = 18; } doc.text(l, M, y); y += (size || 11) * 0.45; });
    }
    function spazio(n) { y += n || 3; }
    riga('Capitolato TrovaImpresa', 20, true, '#ff8800'); spazio(1);
    riga(r.lavoro + ' - ' + TIPI[r.tipo] + ' - ' + new Date().toLocaleDateString('it-IT'), 12, true); spazio(4);
    var conPrev = !!(r.voci && r.voci.length), bl = r.blocchi || [], tanti = bl.length > 1;
    bl.forEach(function (b) {
      if (tanti) { if (y > 250) { doc.addPage(); y = 18; } riga(b.lavoro, 16, true, '#ff8800'); spazio(2); }
      if (conPrev && !b.incompleto) {
        if (b.solo_un_pezzo && b.mancano.length) { riga('Il preventivo fa solo una parte del lavoro', 14, true); riga('Se il lavoro e\' tutto, mancano anche queste voci:'); }
        else riga(b.mancano.length ? 'Nel preventivo mancano queste voci' : 'Nel preventivo ci sono tutti i lavori', 14, true);
        b.mancano.forEach(function (m) { riga('-  ' + m); }); spazio(4);
      }
      if (b.da_chiarire && b.da_chiarire.length) {
        riga('Il preventivo non dice come verra\' fatto', 14, true);
        b.da_chiarire.forEach(function (d) { riga('-  ' + d.voce + ': non dice ' + d.manca + '. Chiedi: ' + d.domanda); }); spazio(4);
      }
      riga('I lavori, in ordine', 14, true); b.passaggi.forEach(function (p, i) { riga((i + 1) + '.  ' + p); }); spazio(4);
      riga('Come deve venire', 14, true); b.come_deve_venire.forEach(function (p) { riga('-  ' + p); }); spazio(tanti ? 8 : 4);
    });
    if (r.tipo === 'ente' && r.voci && r.voci.length && r.confronto === 'manca_regione') {
      riga('Il prezzo', 14, true); riga(fraseMancaRegione(r)); spazio(2);
    } else if (r.tipo === 'ente' && r.voci && r.voci.length) {
      var c = confronta(r, stato.metri);
      riga('Il prezzo, confrontato col prezzario ' + r.regione + ' ' + r.anno, 14, true);
      if (c.tot.esito) {
        var z = c.tot.esito; riga('Preventivo ' + euro(c.tot.prev) + ' - Prezzario ' + euro(c.tot.rif) + ' - ' + (z.zona === 'media' ? 'nella media' : (z.pct > 0 ? '+' : '') + z.pct + '% ' + (z.zona === 'alto' ? 'piu alto' : 'piu basso')), 11, true);
        (c.tot.fuori || []).forEach(function (v) { riga('Nel totale non c\'e "' + v.testo + '": la voce del prezzario ' + v.prezzario.avviso + '.', 10); });
      } else riga('Prezzo non confrontabile (mancano misure o voci nel prezzario).');
      c.voci.filter(function (x) { return x.v.prezzario; }).forEach(function (x) {
        riga('-  ' + x.v.testo + ': prezzario ' + euro2(x.v.prezzario.prezzo) + ' al ' + x.v.prezzario.unita + ' (voce ' + x.v.prezzario.codici.join(', ') + ')' + (x.v.prezzario.avviso ? ' - ' + x.v.prezzario.avviso : '') + (x.esito ? ' - ' + (x.esito.zona === 'media' ? 'nella media' : (x.esito.pct > 0 ? '+' : '') + x.esito.pct + '%') : ''), 10);
      });
      spazio(2);
      riga('Confronto indicativo, non un giudizio sull\'impresa. Prezzi senza IVA. Il prezzario della Regione e\' fatto per i lavori pubblici.', 9, false, '#5f6c7b');
    }
    spazio(6); riga('Fatto gratis su trovaimpresa.com/capitolato', 9, false, '#5f6c7b');
    doc.save('capitolato-trovaimpresa.pdf');
  }

  /* ---------- le due chiamate (20 dic 2026) ----------
     1. 'leggi': Emilia legge il preventivo (qui si conta la prova);
     2. 'blocchi': un blocco per lavoro + il prezzario. Se va male si riprova
        UNA volta da sola (non conta prove: porta il pacco firmato). */
  function chiama(corpo, testa) {
    return fetch('/.netlify/functions/capitolato', { method: 'POST', headers: Object.assign({ 'Content-Type': 'application/json' }, testa || {}), body: JSON.stringify(corpo) })
      .then(function (r) { return r.json().catch(function () { return { error: 'Risposta non valida, riprova.', riprova: r.status >= 500 }; }); })
      .catch(function () { return { error: 'Connessione persa. Riprova.', riprova: true }; });
  }
  function dueFasi(corpo, testa, scrivi) {
    return chiama(corpo, testa).then(function (a) {
      if (!a || !a.ok) return a;
      var l = a.lavori || [];
      if (scrivi) scrivi(l.length > 1 ? 'Emilia ha trovato ' + l.length + ' lavori: ' + l.join(', ') + '. Ora controlla ogni lavoro… ancora una ventina di secondi.'
        : 'Emilia ha letto il preventivo. Ora controlla i passaggi… ancora una ventina di secondi.');
      var seconda = { fase: 'blocchi', pacco: a.pacco, firma: a.firma };
      return chiama(seconda, testa).then(function (b) { return b && !b.ok && b.riprova ? chiama(seconda, testa) : b; }).then(function (b) {
        if (!b || !b.ok) return { error: (b && b.error) || 'Emilia non è riuscita a finire. Riprova.' };
        var r = Object.assign({}, a, { blocchi: b.blocchi, voci: b.voci, confronto: b.confronto });
        delete r.pacco; delete r.firma;
        return r;
      });
    });
  }

  /* ---------- i pulsanti ---------- */
  function avvia() {
    $('cp-tipo').addEventListener('click', function (e) {
      var b = e.target.closest('button[data-tipo]'); if (!b) return;
      stato.tipo = b.getAttribute('data-tipo');
      [].forEach.call(this.querySelectorAll('button'), function (x) { x.classList.toggle('sel', x === b); });
      etichettaProvincia(); avviso('');
    });
    /* 26 dic 2026 (Alex: «perche' devo selezionare la provincia?»): la provincia serve al prezzario della
       Regione, che si usa SOLO per l'ente pubblico. Li' e' obbligatoria e lo dice; per gli altri e' «se vuoi». */
    function etichettaProvincia() {
      $('cp-prov-lab').innerHTML = stato.tipo === 'ente' ? 'Scegli la provincia, per il prezzario della Regione'
        : 'In che provincia è il lavoro? <span style="font-weight:500;white-space:nowrap">(se vuoi)</span>';
    }
    $('cp-prov').innerHTML = provinceOpzioni(provinciaRicordata());
    $('cp-prov').addEventListener('change', function () { ricordaProvincia(this.value); avviso(''); });
    $('cp-carica').addEventListener('click', function () { $('cp-file').click(); });
    $('cp-file').addEventListener('change', function () {
      var fs = [].slice.call(this.files || [], 0, 4); avviso('');
      if (!fs.length) return;
      Promise.all(fs.map(function (f) { return /pdf$/i.test(f.type) || /\.pdf$/i.test(f.name) ? leggiPdf(f) : leggiFoto(f); }))
        .then(function (lista) {
          stato.file = lista;
          $('cp-file-nome').textContent = '✓ ' + (lista.length === 1 ? lista[0].nome : lista.length + ' foto caricate');
          $('cp-file-nome').hidden = false;
          $('cp-carica').innerHTML = '&#128247; Cambia foto o PDF';
        })
        .catch(function (e) { stato.file = []; avviso(e.message === 'grande' ? 'Il PDF è troppo grande (più di 4 MB). Prova con le foto delle pagine.' : 'Non riesco ad aprire questo file. Prova con una foto.'); });
    });
    $('cp-scrivi').addEventListener('click', function (e) {
      e.preventDefault(); stato.scrivi = !stato.scrivi;
      $('cp-scrivi-box').hidden = !stato.scrivi;
      this.innerHTML = stato.scrivi ? 'Ho un preventivo: caricalo &rarr;' : 'Non hai un preventivo? Scrivi il lavoro &rarr;';
      if (stato.scrivi) $('cp-testo').focus();
    });
    $('cp-modulo').addEventListener('submit', function (e) {
      e.preventDefault(); avviso('');
      var testo = ($('cp-testo').value || '').trim();
      var prov = $('cp-prov').value;
      if (!prov && stato.tipo === 'ente') { avviso('Scegli la provincia: serve per il prezzario della Regione.'); $('cp-prov').focus(); return; }
      if (!stato.file.length && testo.length < 8) { avviso(stato.scrivi ? 'Scrivi il lavoro in due righe.' : 'Carica la foto o il PDF del preventivo.'); return; }
      attesa(true);
      $('cp-dentro').innerHTML = '<div class="cp-attesa">Emilia sta leggendo il preventivo… ci vogliono circa 20 secondi.</div>';
      $('cp-nota').textContent = 'UN ATTIMO'; $('cp-intro').textContent = '';
      $('risultato').scrollIntoView({ behavior: 'smooth' });
      var corpo = { fase: 'leggi', tipo: stato.tipo, provincia: prov, file: stato.file.map(function (f) { return { tipo: f.tipo, dati: f.dati }; }), testo: stato.file.length ? '' : testo, dispositivo: dispositivo() };
      dueFasi(corpo, {}, function (msg) { $('cp-dentro').innerHTML = '<div class="cp-attesa">' + esc(msg) + '</div>'; })
        .then(function (d) {
          attesa(false);
          if (!d || !d.ok) {
            $('cp-nota').textContent = 'NON È ANDATA';
            $('cp-dentro').innerHTML = '<div class="cp-attesa">' + esc((d && d.error) || 'Qualcosa non è andato, riprova.') + '</div>';
            return;
          }
          stato.risposta = d; stato.metri = {};
          disegna();
        });
    });
    $('cp-dentro').addEventListener('click', function (e) {
      var iva = e.target.getAttribute && e.target.getAttribute('data-iva');
      if (iva && stato.risposta) {
        stato.risposta.aliquota_iva = +iva; stato.risposta._ivaScelta = true;
        disegna();
        var q = $('cp-prezzo'); if (q) q.scrollIntoView({ behavior: 'smooth', block: 'start' });
        return;
      }
      if (e.target.id !== 'cp-rifai') return;
      [].forEach.call(document.querySelectorAll('#cp-metri input'), function (i) {
        var x = parseFloat(String(i.value).replace(/\./g, '').replace(',', '.'));
        if (x > 0) stato.metri[i.getAttribute('data-n')] = x; else delete stato.metri[i.getAttribute('data-n')];
      });
      disegna();
      var p = $('cp-prezzo'); if (p) p.scrollIntoView({ behavior: 'smooth', block: 'start' });
    });
    $('cp-pdf').addEventListener('click', function (e) { e.preventDefault(); pdf(); });
  }
  /* 19 dic 2026 — il capitolato PER LE IMPRESE (js/capitolato-impresa.js, gestionale e
     pannelli) usa QUESTI pezzi: il conto e la lettura dei file stanno in un posto solo. */
  window.capitolatoConto = { confronta: confronta, esito: esito, netto: netto, MEDIA_PCT: MEDIA_PCT, leggiFoto: leggiFoto, leggiPdf: leggiPdf, latino: latino, dueFasi: dueFasi,
    provinceOpzioni: provinceOpzioni, provinciaRicordata: provinciaRicordata, ricordaProvincia: ricordaProvincia, fraseMancaRegione: fraseMancaRegione };
  /* la pagina capitolato.html c'e' solo li': altrove questo file da' solo i pezzi */
  function parti() { if (document.getElementById('cp-modulo')) avvia(); }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', parti); else parti();
})();
