/* =====================================================================
   10 dic 2026 — «INTESTATARIO DEL DOMINIO .it» (solo Sito Star)
   Aruba, per registrare il .it, vuole: tipo di intestatario, email e
   cellulare, e il LEGALE RAPPRESENTANTE (nome, cognome, codice fiscale,
   residenza, email, telefono). Per ditta individuale / libero
   professionista basta il TITOLARE. Un PRIVATO (senza P.IVA) da' i suoi
   dati: nome, cognome, codice fiscale, residenza, email, cellulare. Ragione sociale, P.IVA, C.F. e sede
   si prendono dai «Dati per la fattura» (dati_fatturazione): non si
   chiedono due volte.
   Salva in `siti_imprese.intestatario_dominio` (jsonb).
   ⛔ Il server ricontrolla (crea-checkout-sito.js): senza questi dati
      il Sito Star non si paga.

   Dentro c'e' anche CapComune: controlla che CAP, comune e provincia
   vadano d'accordo (elenco /js/comuni-cap.json, caricato solo al
   bisogno). La usa anche js/dati-fattura-modulo.js.

   Uso:
     var dom = DominioIntestatario.crea(box);
     dom.carica(impresa, riga_siti_imprese, dati_fatturazione_o_null);
     if (!(await dom.salva(client, sitoId, datiFattura))) return;
   ===================================================================== */
(function () {
  if (typeof window === 'undefined') return;

  /* ------------------------------------------------ CAP e comune */
  var elenco = null, inArrivo = null;
  function norm(t) {
    return String(t || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '')
      .replace(/[^a-z0-9]+/g, ' ').trim();
  }
  function carElenco() {
    if (elenco) return Promise.resolve(elenco);
    if (!inArrivo) {
      inArrivo = fetch('/js/comuni-cap.json?v=1').then(function (r) { return r.ok ? r.json() : null; })
        .then(function (j) {
          if (!j) return null;
          var m = {};   /* nome normalizzato -> [{nome, prov, cap:[...]}] */
          Object.keys(j).forEach(function (pr) {
            Object.keys(j[pr]).forEach(function (n) {
              var c = j[pr][n];
              (m[norm(n)] = m[norm(n)] || []).push({ nome: n, prov: pr, cap: Array.isArray(c) ? c : [c] });
            });
          });
          elenco = m;
          return m;
        }).catch(function () { return null; });
    }
    return inArrivo;
  }
  function capTesto(a) { return a.length > 3 ? a[0] + ' – ' + a[a.length - 1] : a.join(', '); }
  /* null = va bene (o elenco non disponibile: non si blocca nessuno); stringa = cosa non va */
  async function controlla(cap, comune, prov) {
    var m = await carElenco();
    if (!m) return null;
    var tutti = m[norm(comune)];
    if (!tutti || !tutti.length) return 'non trovo il comune «' + comune + '»: controlla come è scritto';
    prov = String(prov || '').toUpperCase();
    var c = tutti.filter(function (x) { return x.prov === prov; })[0];
    if (!c) return tutti[0].nome + ' è in provincia di ' + tutti.map(function (x) { return x.prov; }).join(' o ') + ', non ' + prov;
    if (c.cap.indexOf(String(cap)) < 0) return 'il CAP di ' + c.nome + ' è ' + capTesto(c.cap) + ', non ' + cap;
    return null;
  }
  window.CapComune = { controlla: controlla };

  /* ------------------------------------------------ stile */
  var CSS =
    '.di-box .di-scelte{display:grid;grid-template-columns:repeat(4,1fr);gap:12px;margin-bottom:16px}' +
    '.di-box .di-scelta{display:flex;align-items:center;gap:12px;font-size:17px;font-weight:700;color:#1a1a1a;border:1.5px solid #d6dde7;border-radius:12px;padding:12px 15px;cursor:pointer;background:#fff}' +
    '.di-box .di-scelta input{width:22px;height:22px;accent-color:#0066ff;margin:0;flex:0 0 22px}' +
    '.di-box .di-scelta:has(input:checked){border-color:#0066ff;background:#f0f6ff}' +
    '.di-box .di-da{border:1.5px solid #d6dde7;background:#f6f8fb;border-radius:12px;padding:12px 15px;font-size:16px;color:#3f4652;line-height:1.5;margin-bottom:16px}' +
    '.di-box .di-da b{color:#0a2a4d;font-size:17px}' +
    '.di-box .di-griglia{display:grid;grid-template-columns:1fr 1fr;gap:12px 14px}' +
    '.di-box .di-tutta{grid-column:1/-1}' +
    '.di-box .di-tre{display:grid;grid-template-columns:1fr 1fr 1fr;gap:12px 14px}' +
    '.di-box .di-cp{display:grid;grid-template-columns:110px 1fr 80px;gap:12px}' +
    '.di-box .di-sotto{font-size:18px;font-weight:800;color:#0a2a4d;margin:22px 0 12px;padding-top:18px;border-top:1.5px solid #e6ebf1}' +
    '.di-box label{font-size:15px;font-weight:800;color:#3f4652;display:block;margin-bottom:6px}' +
    '.di-box input[type=text],.di-box input[type=email],.di-box input[type=tel]{width:100%;box-sizing:border-box;font:inherit;font-size:17px;padding:13px 15px;border:1.5px solid #d6dde7;border-radius:12px;background:#fff;color:#1a1a1a}' +
    '.di-box .di-err{display:none;margin-top:14px;background:#fdecec;border:1px solid #f5c6c6;color:#9b2c22;border-radius:12px;padding:12px 15px;font-size:16px;font-weight:700}' +
    '@media (max-width:640px){.di-box .di-scelte,.di-box .di-griglia,.di-box .di-tre{grid-template-columns:1fr}.di-box .di-cp{grid-template-columns:1fr 70px}.di-box .di-cp>div:first-child{grid-column:1/-1}}';

  function stile() {
    if (document.getElementById('di-stile')) return;
    var s = document.createElement('style');
    s.id = 'di-stile';
    s.textContent = CSS;
    document.head.appendChild(s);
  }
  function esc(t) {
    return String(t == null ? '' : t).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function cfPersona(cf) {
    cf = String(cf || '').toUpperCase();
    return /^[A-Z0-9]{16}$/.test(cf) && (!window.DatiFattura || window.DatiFattura.cfGiusto(cf));
  }
  function cell(t) {   /* +39 e 9-10 cifre che iniziano per 3 */
    var n = String(t || '').replace(/[\s.\-\/()]/g, '').replace(/^(\+39|0039)/, '');
    return /^3[0-9]{8,9}$/.test(n) ? '+39' + n : '';
  }
  function tel(t) {    /* cellulare o fisso italiano */
    var n = String(t || '').replace(/[\s.\-\/()]/g, '').replace(/^(\+39|0039)/, '');
    return /^[03][0-9]{5,10}$/.test(n) ? '+39' + n : '';
  }
  function emailOk(e) { return /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(String(e || '')); }
  function indovinaTipo(nome, impresa) {
    if (/\b(s\.?r\.?l\.?s?|s\.?n\.?c\.?|s\.?a\.?s\.?|s\.?p\.?a\.?|soc(ieta|ietà)?\b|coop|consorzio)/i.test(nome || '')) return 'societa';
    if (impresa && /profession/i.test(String(impresa.tipo || ''))) return 'libero';
    return 'ditta';
  }

  var uid = 0;

  function crea(box) {
    stile();
    var n = 'di' + (++uid);
    var st = { impresa: null, fatt: null };
    box.classList.add('di-box');
    box.innerHTML =
      '<div class="di-scelte" data-di="scelte">' +
        '<label class="di-scelta"><input type="radio" name="' + n + '-tipo" value="societa"> Società<br>(Srl, Snc…)</label>' +
        '<label class="di-scelta"><input type="radio" name="' + n + '-tipo" value="ditta"> Ditta individuale</label>' +
        '<label class="di-scelta"><input type="radio" name="' + n + '-tipo" value="libero"> Libero professionista</label>' +
        '<label class="di-scelta"><input type="radio" name="' + n + '-tipo" value="privato"> Privato<br>(senza P.IVA)</label>' +
      '</div>' +
      '<div class="di-da" data-di="da"></div>' +
      '<div class="di-griglia">' +
        '<div><label data-di="em-lab">Email dell\'impresa</label><input type="email" data-di="em" maxlength="200" autocomplete="email"></div>' +
        '<div><label>Cellulare</label><input type="tel" data-di="cel" maxlength="20" inputmode="tel" placeholder="+39 3.."></div>' +
      '</div>' +
      '<div class="di-sotto" data-di="rp-tit">Legale rappresentante</div>' +
      '<div class="di-tre">' +
        '<div><label>Nome</label><input type="text" data-di="rn" maxlength="80" autocomplete="given-name"></div>' +
        '<div><label>Cognome</label><input type="text" data-di="rc" maxlength="80" autocomplete="family-name"></div>' +
        '<div><label>Codice fiscale</label><input type="text" data-di="rcf" maxlength="16" style="text-transform:uppercase" placeholder="16 caratteri"></div>' +
      '</div>' +
      '<div data-di="res">' +
        '<div class="di-griglia" style="margin-top:12px">' +
          '<div class="di-tutta"><label>Indirizzo di residenza</label><input type="text" data-di="ri" maxlength="200" placeholder="Via e numero"></div>' +
          '<div class="di-tutta di-cp">' +
            '<div><label>CAP</label><input type="text" data-di="rcap" inputmode="numeric" maxlength="5"></div>' +
            '<div><label>Comune</label><input type="text" data-di="rcom" maxlength="100"></div>' +
            '<div><label>Prov.</label><input type="text" data-di="rpr" maxlength="2" style="text-transform:uppercase" placeholder="RI"></div>' +
          '</div>' +
        '</div>' +
        '<div class="di-griglia" data-di="rcont" style="margin-top:12px">' +
          '<div><label>Email</label><input type="email" data-di="rem" maxlength="200"></div>' +
          '<div><label>Telefono</label><input type="tel" data-di="rtel" maxlength="20" inputmode="tel"></div>' +
        '</div>' +
      '</div>' +
      '<div class="di-err" data-di="err"></div>';

    function q(k) { return box.querySelector('[data-di="' + k + '"]'); }
    function val(k) { var el = q(k); return el ? el.value.trim() : ''; }
    function metti(k, v) { var el = q(k); if (el && v != null && v !== '') el.value = v; }
    function tipo() {
      var r = box.querySelector('input[name="' + n + '-tipo"]:checked'); return r ? r.value : '';
    }
    function scegli(t) { var r = box.querySelector('input[name="' + n + '-tipo"][value="' + t + '"]'); if (r) r.checked = true; }

    function mostra() {
      var t = tipo(), soc = t === 'societa', priv = t === 'privato';
      q('res').style.display = (soc || priv) ? '' : 'none';
      q('rcont').style.display = soc ? '' : 'none';
      q('rp-tit').textContent = soc ? 'Legale rappresentante' : (priv ? 'I tuoi dati' : 'Titolare');
      q('em-lab').textContent = priv ? 'La tua email' : 'Email dell\'impresa';
      q('da').style.display = priv ? 'none' : '';
      var f = st.fatt;
      q('da').innerHTML = f
        ? '<b>' + esc(f.denominazione) + '</b><br>' +
          (f.partita_iva ? 'P.IVA ' + esc(f.partita_iva) + ' · ' : '') + 'C.F. ' + esc(f.codice_fiscale) + '<br>' +
          esc(f.indirizzo) + ', ' + esc(f.cap) + ' ' + esc(f.comune) + ' (' + esc(f.provincia) + ')'
        : 'Ragione sociale, Partita IVA e sede le prendiamo dai <b>Dati per la fattura</b> qui sopra.';
    }
    box.querySelectorAll('input[name="' + n + '-tipo"]').forEach(function (r) { r.addEventListener('change', mostra); });

    function errore(t) {
      var e = q('err');
      e.textContent = t || '';
      e.style.display = t ? 'block' : 'none';
      if (t) box.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }

    return {
      /* imp = riga imprese, salvati = siti_imprese.intestatario_dominio, fatt = dati_fatturazione (o null) */
      carica: function (imp, salvati, fatt) {
        st.impresa = imp || {}; st.fatt = fatt || null;
        var d = salvati || {}, r = d.rapp || {};
        var den = (fatt && fatt.denominazione) || st.impresa.nome_attivita || st.impresa.nome || '';
        scegli(d.tipo || (fatt && fatt.tipo === 'privato' ? 'privato' : indovinaTipo(den, st.impresa)));
        metti('em', d.email || st.impresa.email);
        metti('cel', d.cellulare || cell(st.impresa.whatsapp) || cell(st.impresa.telefono));
        metti('rn', r.nome); metti('rc', r.cognome);
        var cfF = fatt && String(fatt.codice_fiscale || '').toUpperCase();
        metti('rcf', r.cf || (cfF && cfF.length === 16 ? cfF : ''));
        metti('ri', r.indirizzo); metti('rcap', r.cap); metti('rcom', r.comune); metti('rpr', r.provincia);
        metti('rem', r.email || st.impresa.email);
        metti('rtel', r.telefono || cell(st.impresa.whatsapp) || tel(st.impresa.telefono));
        errore('');
        mostra();
      },
      /* la fattura e' stata appena salvata/cambiata: si aggiorna il riquadro grigio */
      fattura: function (fatt) { st.fatt = fatt || null; mostra(); },
      /* true = tutto a posto e salvato; false = errore (gia' scritto nel riquadro) */
      salva: async function (client, sitoId, fatt) {
        if (fatt) { st.fatt = fatt; mostra(); }
        var t = tipo(), soc = t === 'societa', priv = t === 'privato', e = [];
        var d = {
          tipo: t,
          email: val('em'),
          cellulare: cell(val('cel')),
          rapp: {
            nome: val('rn'), cognome: val('rc'), cf: val('rcf').replace(/\s/g, '').toUpperCase()
          }
        };
        if (soc || priv) {
          d.rapp.indirizzo = val('ri'); d.rapp.cap = val('rcap'); d.rapp.comune = val('rcom');
          d.rapp.provincia = val('rpr').toUpperCase();
        }
        if (soc) { d.rapp.email = val('rem'); d.rapp.telefono = tel(val('rtel')); }
        if (!t) e.push('se sei società, ditta individuale, libero professionista o privato');
        if (!emailOk(d.email)) e.push('l\'email');
        if (!d.cellulare) e.push('il cellulare (deve iniziare con 3)');
        var chi = soc ? ' del legale rappresentante' : (priv ? '' : ' del titolare');
        if (d.rapp.nome.length < 2) e.push('il nome' + chi);
        if (d.rapp.cognome.length < 2) e.push('il cognome' + chi);
        if (!cfPersona(d.rapp.cf)) e.push('il codice fiscale' + chi + ' (16 caratteri giusti)');
        if (soc || priv) {
          if (d.rapp.indirizzo.length < 3) e.push('l\'indirizzo di residenza');
          if (!/^[0-9]{5}$/.test(d.rapp.cap)) e.push('il CAP di residenza (5 cifre)');
          if (d.rapp.comune.length < 2) e.push('il comune di residenza');
          if (!/^[A-Z]{2}$/.test(d.rapp.provincia)) e.push('la provincia di residenza (2 lettere)');
        }
        if (soc) {
          if (!emailOk(d.rapp.email)) e.push('l\'email' + chi);
          if (!d.rapp.telefono) e.push('il telefono' + chi);
        }
        if (e.length) { errore('Per il dominio controlla: ' + e.join(', ') + '.'); return false; }
        /* CAP e comune devono andare d'accordo (Aruba li controlla) */
        if (soc || priv) {
          var p = await controlla(d.rapp.cap, d.rapp.comune, d.rapp.provincia);
          if (p) { errore('Residenza: ' + p + '.'); return false; }
        }
        if (st.fatt && !priv) {
          var s = await controlla(st.fatt.cap, st.fatt.comune, st.fatt.provincia);
          if (s) { errore('Sede (Dati per la fattura): ' + s + '. Premi «Cambia» nei Dati per la fattura e correggi.'); return false; }
        }
        errore('');
        if (!client || !sitoId) { errore('Ricarica la pagina e riprova.'); return false; }
        var r = await client.from('siti_imprese').update({ intestatario_dominio: d }).eq('id', sitoId).select('id');
        if (r.error || !r.data || !r.data.length) {
          if (r.error) console.error('[intestatario dominio]', r.error);
          errore('Non riesco a salvare i dati del dominio. Riprova tra poco.');
          return false;
        }
        return true;
      }
    };
  }

  window.DominioIntestatario = { crea: crea };
})();
