/* =====================================================================
   8 dic 2026 — MODULO «DATI PER LA FATTURA», UNO SOLO PER TUTTE LE CASSE
   Lucia: fattura elettronica a ogni pagamento, anche al privato.
   Copiato da pubblicita.html (1 dic 2026): stessi campi, stessi controlli
   (cifra di controllo della P.IVA, lettera finale del codice fiscale).
   Salva in `dati_fatturazione` (una riga per impresa, la legge solo lei).
   ⛔ Il server controlla di nuovo (crea-checkout-*.js): questo e' solo
      il modulo. Se l'impresa i dati li ha gia', si vede il riepilogo con
      «Cambia», non il modulo intero.

   Uso:
     var df = DatiFattura.crea(box);          // box = un <div> vuoto
     await df.carica(client, impresa);         // client = sb, impresa = riga imprese
     if (!(await df.salva())) return;          // prima di aprire il pagamento
   ===================================================================== */
(function () {
  if (typeof window === 'undefined') return;

  var CSS =
    '.df-box .df-scelte{display:flex;gap:12px;flex-wrap:wrap;margin-bottom:16px}' +
    '.df-box .df-scelta{flex:1 1 200px;display:flex;align-items:center;gap:12px;font-size:17px;font-weight:700;color:#1a1a1a;border:1.5px solid #d6dde7;border-radius:12px;padding:12px 15px;cursor:pointer;background:#fff}' +
    '.df-box .df-scelta input{width:22px;height:22px;accent-color:#0066ff;margin:0;flex:0 0 22px}' +
    '.df-box .df-scelta:has(input:checked){border-color:#0066ff;background:#f0f6ff}' +
    '.df-box .df-griglia{display:grid;grid-template-columns:1fr 1fr;gap:12px 14px}' +
    '.df-box .df-tutta{grid-column:1/-1}' +
    '.df-box .df-cp{display:grid;grid-template-columns:110px 1fr 80px;gap:12px}' +
    '.df-box label{font-size:15px;font-weight:800;color:#3f4652;display:block;margin-bottom:6px}' +
    '.df-box input[type=text],.df-box input[type=email]{width:100%;box-sizing:border-box;font:inherit;font-size:17px;padding:13px 15px;border:1.5px solid #d6dde7;border-radius:12px;background:#fff;color:#1a1a1a}' +
    '.df-box .df-nota{font-size:15px;color:#5a6472;margin-top:10px}' +
    '.df-box .df-err{display:none;margin-top:14px;background:#fdecec;border:1px solid #f5c6c6;color:#9b2c22;border-radius:12px;padding:12px 15px;font-size:16px;font-weight:700}' +
    '.df-box .df-riep{display:flex;align-items:center;gap:16px;flex-wrap:wrap;border:1.5px solid #9fd8b5;background:#f3fbf6;border-radius:12px;padding:14px 16px}' +
    '.df-box .df-riep-t{flex:1 1 260px;font-size:17px;color:#1a1a1a;line-height:1.5}' +
    '.df-box .df-riep-t b{color:#0a2a4d}' +
    '.df-box .df-riep-t small{display:block;font-size:15px;color:#5a6472}' +
    '.df-box .df-cambia{font:inherit;font-size:16px;font-weight:800;color:#0066ff;background:#fff;border:2px solid #0066ff;border-radius:12px;padding:10px 18px;cursor:pointer}' +
    '@media (max-width:640px){.df-box .df-griglia{grid-template-columns:1fr}.df-box .df-cp{grid-template-columns:1fr 70px}.df-box .df-cp>div:first-child{grid-column:1/-1}}';

  function stile() {
    if (document.getElementById('df-stile')) return;
    var s = document.createElement('style');
    s.id = 'df-stile';
    s.textContent = CSS;
    document.head.appendChild(s);
  }
  function esc(t) {
    return String(t == null ? '' : t).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }

  /* controlli veri: uno sbaglio qui = fattura scartata dallo SDI */
  function pivaGiusta(p) {
    if (!/^[0-9]{11}$/.test(p)) return false;
    var s = 0;
    for (var i = 0; i < 11; i++) { var c = +p[i]; if (i % 2 === 1) { c *= 2; if (c > 9) c -= 9; } s += c; }
    return s % 10 === 0;
  }
  function cfGiusto(cf) {
    cf = String(cf || '').toUpperCase();
    if (/^[0-9]{11}$/.test(cf)) return pivaGiusta(cf);
    if (!/^[A-Z0-9]{16}$/.test(cf)) return false;
    var d = { '0':1,'1':0,'2':5,'3':7,'4':9,'5':13,'6':15,'7':17,'8':19,'9':21,
      A:1,B:0,C:5,D:7,E:9,F:13,G:15,H:17,I:19,J:21,K:2,L:4,M:18,N:20,O:11,P:3,Q:6,R:8,S:12,T:14,U:16,V:10,W:22,X:25,Y:24,Z:23 };
    var s = 0;
    for (var i = 0; i < 15; i++) { var ch = cf[i]; s += i % 2 === 0 ? d[ch] : (/[0-9]/.test(ch) ? +ch : ch.charCodeAt(0) - 65); }
    return String.fromCharCode(65 + (s % 26)) === cf[15];
  }

  var uid = 0;

  function crea(box) {
    stile();
    var n = 'df' + (++uid);
    var st = { client: null, impresa: null, salvati: null, apri: false };
    box.classList.add('df-box');
    box.innerHTML =
      '<div class="df-riep" data-df="riep" style="display:none"><div class="df-riep-t" data-df="riep-t"></div>' +
        '<button type="button" class="df-cambia" data-df="cambia">Cambia</button></div>' +
      '<div data-df="mod">' +
        '<div class="df-scelte">' +
          '<label class="df-scelta"><input type="radio" name="' + n + '-tipo" value="piva" checked> Ho la Partita IVA</label>' +
          '<label class="df-scelta"><input type="radio" name="' + n + '-tipo" value="privato"> Sono un privato</label>' +
        '</div>' +
        '<div class="df-griglia">' +
          '<div class="df-tutta"><label data-df="den-lab">Ragione sociale</label><input type="text" data-df="den" maxlength="200" autocomplete="organization"></div>' +
          '<div data-df="solo-piva"><label>Partita IVA</label><input type="text" data-df="piva" inputmode="numeric" maxlength="13" placeholder="11 cifre"></div>' +
          '<div><label>Codice fiscale</label><input type="text" data-df="cf" maxlength="16" style="text-transform:uppercase"></div>' +
          '<div class="df-tutta"><label data-df="ind-lab">Indirizzo della sede</label><input type="text" data-df="ind" maxlength="200" autocomplete="street-address" placeholder="Via e numero"></div>' +
          '<div class="df-tutta df-cp">' +
            '<div><label>CAP</label><input type="text" data-df="cap" inputmode="numeric" maxlength="5"></div>' +
            '<div><label>Comune</label><input type="text" data-df="com" maxlength="100"></div>' +
            '<div><label>Prov.</label><input type="text" data-df="prov" maxlength="2" style="text-transform:uppercase" placeholder="RI"></div>' +
          '</div>' +
          '<div data-df="solo-piva"><label>Codice SDI</label><input type="text" data-df="sdi" maxlength="7" style="text-transform:uppercase" placeholder="7 caratteri"></div>' +
          '<div data-df="solo-piva"><label>oppure PEC</label><input type="email" data-df="pec" maxlength="200" placeholder="nome@pec.it"></div>' +
        '</div>' +
        '<div class="df-nota" data-df="solo-piva">Basta uno dei due: codice SDI o PEC.</div>' +
      '</div>' +
      '<div class="df-err" data-df="err"></div>';

    function q(k) { return box.querySelector('[data-df="' + k + '"]'); }
    function tutti(k) { return box.querySelectorAll('[data-df="' + k + '"]'); }
    function val(k) { var el = q(k); return el ? el.value.trim() : ''; }
    function metti(k, v) { var el = q(k); if (el && v != null) el.value = v; }
    function tipo() { var r = box.querySelector('input[name="' + n + '-tipo"]:checked'); return r ? r.value : 'piva'; }

    function mostraTipo() {
      var t = tipo();
      tutti('solo-piva').forEach(function (el) { el.style.display = t === 'piva' ? '' : 'none'; });
      q('den-lab').textContent = t === 'piva' ? 'Ragione sociale' : 'Nome e cognome';
      q('ind-lab').textContent = t === 'piva' ? 'Indirizzo della sede' : 'Indirizzo di residenza';
      q('cf').placeholder = t === 'piva' ? 'Anche se uguale alla P.IVA' : '16 caratteri';
    }
    box.querySelectorAll('input[name="' + n + '-tipo"]').forEach(function (r) { r.addEventListener('change', mostraTipo); });

    function mostra() {
      var d = st.salvati, vedi = !!d && !st.apri;
      q('riep').style.display = vedi ? '' : 'none';
      q('mod').style.display = vedi ? 'none' : '';
      if (d) {
        q('riep-t').innerHTML = '<b>' + esc(d.denominazione) + '</b>' +
          '<small>' + (d.tipo === 'piva' ? 'P.IVA ' + esc(d.partita_iva) : 'C.F. ' + esc(d.codice_fiscale)) + '</small>' +
          '<small>' + esc(d.indirizzo) + ', ' + esc(d.cap) + ' ' + esc(d.comune) + ' (' + esc(d.provincia) + ')</small>';
      }
      mostraTipo();
    }
    q('cambia').onclick = function () { st.apri = true; mostra(); };

    function errore(t) {
      var e = q('err');
      e.textContent = t || '';
      e.style.display = t ? 'block' : 'none';
      if (t) box.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }

    function leggi() {
      var t = tipo();
      var d = {
        tipo: t,
        denominazione: val('den'),
        partita_iva: t === 'piva' ? val('piva').replace(/^IT/i, '').replace(/\s/g, '') : null,
        codice_fiscale: val('cf').replace(/\s/g, '').toUpperCase(),
        indirizzo: val('ind'),
        cap: val('cap'),
        comune: val('com'),
        provincia: val('prov').toUpperCase(),
        codice_sdi: t === 'piva' ? (val('sdi').toUpperCase() || null) : null,
        pec: t === 'piva' ? (val('pec') || null) : null
      };
      var e = [];
      if (d.denominazione.length < 2) e.push(t === 'piva' ? 'la ragione sociale' : 'nome e cognome');
      if (t === 'piva' && !pivaGiusta(d.partita_iva || '')) e.push('la Partita IVA (11 cifre giuste)');
      if (t === 'privato' && !(/^[A-Z0-9]{16}$/.test(d.codice_fiscale) && cfGiusto(d.codice_fiscale))) e.push('il codice fiscale (16 caratteri giusti)');
      if (t === 'piva' && !cfGiusto(d.codice_fiscale)) e.push('il codice fiscale');
      if (d.indirizzo.length < 3) e.push('l\'indirizzo');
      if (!/^[0-9]{5}$/.test(d.cap)) e.push('il CAP (5 cifre)');
      if (d.comune.length < 2) e.push('il comune');
      if (!/^[A-Z]{2}$/.test(d.provincia)) e.push('la provincia (2 lettere, es. RI)');
      if (t === 'piva') {
        if (d.codice_sdi && !/^[A-Z0-9]{7}$/.test(d.codice_sdi)) e.push('il codice SDI (7 caratteri)');
        if (d.pec && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(d.pec)) e.push('la PEC');
        if (!d.codice_sdi && !d.pec) e.push('il codice SDI oppure la PEC');
      }
      return { dati: d, errori: e };
    }

    function riempi() {
      var d = st.salvati, imp = st.impresa || {};
      if (d) {
        var r = box.querySelector('input[name="' + n + '-tipo"][value="' + d.tipo + '"]');
        if (r) r.checked = true;
        metti('den', d.denominazione); metti('piva', d.partita_iva || ''); metti('cf', d.codice_fiscale);
        metti('ind', d.indirizzo); metti('cap', d.cap); metti('com', d.comune); metti('prov', d.provincia);
        metti('sdi', d.codice_sdi || ''); metti('pec', d.pec || '');
        return;
      }
      /* prima volta: si parte da quello che c'e' gia' nel profilo */
      metti('den', imp.nome_attivita || imp.nome || '');
      var piva = String(imp.partita_iva || '').replace(/^IT/i, '').replace(/\s/g, '');
      if (/^[0-9]{11}$/.test(piva)) { metti('piva', piva); metti('cf', piva); }
      else if (/^[A-Z0-9]{16}$/i.test(piva)) metti('cf', piva.toUpperCase());
      metti('ind', imp.indirizzo || ''); metti('cap', /^[0-9]{5}$/.test(String(imp.cap || '')) ? imp.cap : '');
      metti('com', imp.citta || '');
      var pr = String(imp.provincia || '').trim();
      if (/^[A-Za-z]{2}$/.test(pr)) metti('prov', pr.toUpperCase());
    }

    return {
      carica: async function (client, impresa) {
        st.client = client; st.impresa = impresa; st.salvati = null; st.apri = false;
        if (client && impresa && impresa.id) {
          try {
            var r = await client.from('dati_fatturazione').select('*').eq('impresa_id', impresa.id).maybeSingle();
            st.salvati = (r && r.data) || null;
          } catch (e) { st.salvati = null; }
        }
        riempi();
        errore('');
        mostra();
        return !!st.salvati;
      },
      haDati: function () { return !!st.salvati; },
      /* 11 dic 2026 (idea 5): cosa manca ADESSO, senza salvare (per la lista a spunte del sito) */
      errori: function () { return (st.salvati && !st.apri) ? [] : leggi().errori; },
      dati: function () { return st.salvati; },
      /* 11 dic 2026: quello che c'e' scritto adesso (anche non salvato), per il riquadro del dominio */
      bozza: function () { return st.salvati && !st.apri ? st.salvati : leggi().dati; },
      /* true = dati a posto e salvati; false = c'e' un errore (gia' scritto nel riquadro) */
      salva: async function () {
        if (st.salvati && !st.apri) { errore(''); return true; }
        var l = leggi();
        if (l.errori.length) { errore('Per la fattura controlla: ' + l.errori.join(', ') + '.'); return false; }
        /* 10 dic 2026: CAP, comune e provincia devono andare d'accordo (js/dominio-intestatario.js) */
        if (window.CapComune) {
          var pc = await window.CapComune.controlla(l.dati.cap, l.dati.comune, l.dati.provincia);
          if (pc) { errore('Per la fattura controlla: ' + pc + '.'); return false; }
        }
        errore('');
        if (!st.client || !st.impresa || !st.impresa.id) { errore('Profilo non trovato. Ricarica la pagina.'); return false; }
        var riga = Object.assign({ impresa_id: st.impresa.id }, l.dati);
        var r = await st.client.from('dati_fatturazione').upsert(riga, { onConflict: 'impresa_id' }).select('*');
        if (r.error || !r.data || !r.data.length) {
          if (r.error) console.error('[dati fattura]', r.error);
          errore('Non riesco a salvare i dati per la fattura. Riprova tra poco.');
          return false;
        }
        st.salvati = r.data[0]; st.apri = false;
        mostra();
        return true;
      }
    };
  }

  window.DatiFattura = { crea: crea, pivaGiusta: pivaGiusta, cfGiusto: cfGiusto };
})();
