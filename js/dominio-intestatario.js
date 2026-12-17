/* =====================================================================
   10 dic 2026 — «INTESTATARIO DEL DOMINIO .it» (solo TrovaImpresa Studio Web)
   Aruba, per registrare il .it, vuole: tipo di intestatario, email e
   cellulare, e il LEGALE RAPPRESENTANTE (nome, cognome, codice fiscale,
   residenza, email, telefono). Per ditta individuale / libero
   professionista basta il TITOLARE. Un PRIVATO (senza P.IVA) da' i suoi
   dati: nome, cognome, codice fiscale, residenza, email, cellulare. Ragione sociale, P.IVA, C.F. e sede
   si prendono dai «Dati per la fattura» (dati_fatturazione): non si
   chiedono due volte.
   11 dic 2026: FL Costruzioni — mancava la sede legale e il codice fiscale
   del legale rappresentante aveva le lettere invertite (Aruba lo ha
   rifiutato). Da oggi il riquadro chiede TUTTO quello che vuole Aruba:
   dati della ditta (ragione sociale, tipologia società, P.IVA, C.F.,
   SEDE LEGALE) precompilati dai Dati per la fattura ma modificabili,
   e controlla: codice fiscale (forma, carattere di controllo, lettere
   d'accordo con nome e cognome), P.IVA (cifra di controllo), email NON
   sul dominio che si registra.
   Salva in `siti_imprese.intestatario_dominio` (jsonb), con d.ditta.
   ⛔ Il server ricontrolla (crea-checkout-sito.js): senza questi dati
      TrovaImpresa Studio Web non si paga.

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
    /* 11 dic: il riquadro sta in colonne di larghezza diversa (pannello a 2 colonne, finestra media):
       si guarda la larghezza del RIQUADRO, non dello schermo. Sotto 720 px: 2 colonne */
    '.di-box{container-type:inline-size}' +
    '@container (max-width:720px){.di-box .di-scelte{grid-template-columns:1fr 1fr}}' +
    '@container (max-width:400px){.di-box .di-scelte{grid-template-columns:1fr}}' +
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
    '.di-box select{width:100%;box-sizing:border-box;font:inherit;font-size:17px;padding:13px 15px;border:1.5px solid #d6dde7;border-radius:12px;background:#fff;color:#1a1a1a}' +
    '.di-box .di-cfmsg{display:none;margin-top:10px;border-radius:12px;padding:10px 14px;font-size:16px;font-weight:700}' +
    '.di-box .di-cfmsg.no{display:block;background:#fdecec;border:1px solid #f5c6c6;color:#9b2c22}' +
    '.di-box .di-cfmsg.si{display:block;background:#eaf7ef;border:1px solid #bfe3cc;color:#0a6a32}' +
    '.di-box .di-avviso{font-size:15px;color:#3f4652;margin:6px 0 0}' +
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
  function cell(t) {   /* +39 e 9-10 cifre che iniziano per 3 */
    var n = String(t || '').replace(/[\s.\-\/()]/g, '').replace(/^(\+39|0039)/, '');
    return /^3[0-9]{8,9}$/.test(n) ? '+39' + n : '';
  }
  function tel(t) {    /* cellulare o fisso italiano */
    var n = String(t || '').replace(/[\s.\-\/()]/g, '').replace(/^(\+39|0039)/, '');
    return /^[03][0-9]{5,10}$/.test(n) ? '+39' + n : '';
  }
  function emailOk(e) { return /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(String(e || '')); }

  /* ------------------------------------------------ codice fiscale e P.IVA (11 dic 2026) */
  function pivaGiusta(p) {
    p = String(p || '');
    if (!/^[0-9]{11}$/.test(p)) return false;
    var s = 0;
    for (var i = 0; i < 11; i++) { var c = +p[i]; if (i % 2 === 1) { c *= 2; if (c > 9) c -= 9; } s += c; }
    return s % 10 === 0;
  }
  var CF_D = { '0':1,'1':0,'2':5,'3':7,'4':9,'5':13,'6':15,'7':17,'8':19,'9':21,
    A:1,B:0,C:5,D:7,E:9,F:13,G:15,H:17,I:19,J:21,K:2,L:4,M:18,N:20,O:11,P:3,Q:6,R:8,S:12,T:14,U:16,V:10,W:22,X:25,Y:24,Z:23 };
  var CF_FORMA = /^[A-Z]{6}[0-9LMNPQRSTUV]{2}[ABCDEHLMPRST][0-9LMNPQRSTUV]{2}[A-Z][0-9LMNPQRSTUV]{3}[A-Z]$/;
  function cfControllo(cf) {   /* il 16° carattere */
    var s = 0;
    for (var i = 0; i < 15; i++) { var ch = cf[i]; s += i % 2 === 0 ? CF_D[ch] : (/[0-9]/.test(ch) ? +ch : ch.charCodeAt(0) - 65); }
    return String.fromCharCode(65 + (s % 26));
  }
  function lettere(t) { return String(t || '').toUpperCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^A-Z]/g, ''); }
  function treCognome(t) {
    var l = lettere(t), c = l.replace(/[AEIOU]/g, ''), v = l.replace(/[^AEIOU]/g, '');
    return (c + v + 'XXX').slice(0, 3);
  }
  function treNome(t) {
    var l = lettere(t), c = l.replace(/[AEIOU]/g, ''), v = l.replace(/[^AEIOU]/g, '');
    if (c.length > 3) return c[0] + c[2] + c[3];
    return (c + v + 'XXX').slice(0, 3);
  }
  /* null = giusto; stringa = cosa non va, scritta per chi lo legge */
  function cfProblema(cf, nome, cognome) {
    cf = String(cf || '').replace(/\s/g, '').toUpperCase();
    if (!cf) return 'manca il codice fiscale';
    if (cf.length !== 16) return 'il codice fiscale ha ' + cf.length + ' caratteri, ne servono 16';
    if (!CF_FORMA.test(cf)) return 'il codice fiscale non è scritto bene (controlla lettere e numeri)';
    if (cfControllo(cf) !== cf[15]) return 'il codice fiscale ha un carattere sbagliato (l\'ultima lettera non torna): ricopialo dalla tessera sanitaria';
    if (lettere(cognome).length >= 2 && lettere(nome).length >= 2) {
      var g = treCognome(cognome) + treNome(nome);
      if (cf.slice(0, 6) !== g)
        return 'il codice fiscale non va d\'accordo con nome e cognome: per ' + nome + ' ' + cognome +
          ' deve iniziare con ' + g + ', tu hai scritto ' + cf.slice(0, 6) + '. Controlla di non aver invertito delle lettere, o nome e cognome';
    }
    return null;
  }
  /* C.F. della ditta: 11 cifre (= P.IVA) o 16 caratteri del titolare */
  function cfDittaGiusto(cf) {
    cf = String(cf || '').replace(/\s/g, '').toUpperCase();
    if (/^[0-9]{11}$/.test(cf)) return pivaGiusta(cf);
    return CF_FORMA.test(cf) && cfControllo(cf) === cf[15];
  }
  /* email che finisce col dominio che stiamo registrando: Aruba non la accetta */
  function sulDominio(e, dom) {
    dom = String(dom || '').toLowerCase().replace(/^www\./, '');
    var parte = String(e || '').toLowerCase().split('@')[1] || '';
    return !!dom && (parte === dom || parte.slice(-(dom.length + 1)) === '.' + dom);
  }
  var FORME = ['Srl', 'Srls', 'Snc', 'Sas', 'Spa', 'Società cooperativa', 'Consorzio', 'Associazione', 'Ente', 'Altro'];
  function indovinaForma(den) {
    den = String(den || '');
    if (/s\.?r\.?l\.?s\b|srls/i.test(den)) return 'Srls';
    if (/s\.?r\.?l\b/i.test(den)) return 'Srl';
    if (/s\.?n\.?c\b/i.test(den)) return 'Snc';
    if (/s\.?a\.?s\b/i.test(den)) return 'Sas';
    if (/s\.?p\.?a\b/i.test(den)) return 'Spa';
    if (/coop/i.test(den)) return 'Società cooperativa';
    if (/consorzio/i.test(den)) return 'Consorzio';
    if (/associazione|asd\b|aps\b/i.test(den)) return 'Associazione';
    return '';
  }
  /* i dati salvati bastano per Aruba? (anche per chi li ha scritti prima dell'11 dic) */
  function completo(d) {
    if (!d || !d.tipo) return false;
    if (d.tipo === 'privato') return true;
    var t = d.ditta || {};
    if (!t.ragione || !t.piva || !t.cf || !t.indirizzo || !t.cap || !t.comune || !t.provincia) return false;
    if (d.tipo === 'societa' && !t.forma) return false;
    return true;
  }
  function indovinaTipo(nome, impresa) {
    if (/\b(s\.?r\.?l\.?s?|s\.?n\.?c\.?|s\.?a\.?s\.?|s\.?p\.?a\.?|soc(ieta|ietà)?\b|coop|consorzio)/i.test(nome || '')) return 'societa';
    if (impresa && /profession/i.test(String(impresa.tipo || ''))) return 'libero';
    return 'ditta';
  }

  var uid = 0;

  function crea(box) {
    stile();
    var n = 'di' + (++uid);
    var st = { impresa: null, fatt: null, dominio: '' };
    box.classList.add('di-box');
    box.innerHTML =
      '<div class="di-scelte" data-di="scelte">' +
        '<label class="di-scelta"><input type="radio" name="' + n + '-tipo" value="societa"> Società,<br>ente o associazione</label>' +
        '<label class="di-scelta"><input type="radio" name="' + n + '-tipo" value="ditta"> Ditta individuale</label>' +
        '<label class="di-scelta"><input type="radio" name="' + n + '-tipo" value="libero"> Libero professionista</label>' +
        '<label class="di-scelta"><input type="radio" name="' + n + '-tipo" value="privato"> Persona fisica<br>(senza P.IVA)</label>' +
      '</div>' +
      /* --- la ditta (non per il privato) --- */
      '<div data-di="ditta">' +
        '<div class="di-sotto" style="margin-top:4px;padding-top:0;border-top:0" data-di="dt-tit">La tua impresa</div>' +
        '<div class="di-griglia">' +
          '<div data-di="rag-box"><label data-di="rag-lab">Ragione sociale</label><input type="text" data-di="rag" maxlength="200"></div>' +
          '<div data-di="forma-box"><label>Tipologia società</label><select data-di="forma"><option value="">Scegli…</option>' +
            FORME.map(function (f) { return '<option>' + f + '</option>'; }).join('') + '</select></div>' +
          '<div><label>Partita IVA</label><input type="text" data-di="piva" inputmode="numeric" maxlength="13" placeholder="11 cifre"><div class="di-cfmsg" data-di="piva-msg"></div></div>' +
          '<div><label>Codice fiscale della ditta</label><input type="text" data-di="dcf" maxlength="16" style="text-transform:uppercase" placeholder="Anche se uguale alla P.IVA"><div class="di-cfmsg" data-di="dcf-msg"></div></div>' +
          '<div class="di-tutta"><label>Sede legale: indirizzo</label><input type="text" data-di="si" maxlength="200" placeholder="Via e numero"></div>' +
          '<div class="di-tutta di-cp">' +
            '<div><label>CAP</label><input type="text" data-di="scap" inputmode="numeric" maxlength="5"></div>' +
            '<div><label>Comune</label><input type="text" data-di="scom" maxlength="100"></div>' +
            '<div><label>Prov.</label><input type="text" data-di="spr" maxlength="2" style="text-transform:uppercase" placeholder="RI"></div>' +
          '</div>' +
        '</div>' +
      '</div>' +
      '<div class="di-griglia" style="margin-top:12px">' +
        '<div><label data-di="em-lab">Email dell\'impresa</label><input type="email" data-di="em" maxlength="200" autocomplete="email"><div class="di-cfmsg" data-di="em-msg"></div></div>' +
        '<div><label>Cellulare</label><input type="tel" data-di="cel" maxlength="20" inputmode="tel" placeholder="+39 3.."></div>' +
        '<div class="di-tutta di-avviso" data-di="em-avv"></div>' +
      '</div>' +
      '<div class="di-sotto" data-di="rp-tit">Legale rappresentante</div>' +
      '<div class="di-tre">' +
        '<div><label>Nome</label><input type="text" data-di="rn" maxlength="80" autocomplete="given-name"></div>' +
        '<div><label>Cognome</label><input type="text" data-di="rc" maxlength="80" autocomplete="family-name"></div>' +
        '<div><label>Codice fiscale</label><input type="text" data-di="rcf" maxlength="16" style="text-transform:uppercase" placeholder="16 caratteri"></div>' +
      '</div>' +
      '<div class="di-cfmsg" data-di="cfmsg"></div>' +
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
          '<div><label>Email</label><input type="email" data-di="rem" maxlength="200"><div class="di-cfmsg" data-di="rem-msg"></div></div>' +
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

    function avvisoEmail() {
      var dom = st.dominio || 'il-tuo-dominio.it';
      q('em-avv').innerHTML = 'Usa un\'email che hai già (es. Gmail): <b>non</b> una che finisce con @' + esc(dom.replace(/^www\./, '')) + ', perché quel dominio non esiste ancora.';
    }
    function mostra() {
      var t = tipo(), soc = t === 'societa', priv = t === 'privato';
      q('ditta').style.display = priv ? 'none' : '';
      q('forma-box').style.display = soc ? '' : 'none';
      q('rag-lab').textContent = soc ? 'Ragione sociale' : 'Nome della ditta';
      q('dt-tit').textContent = soc ? 'La tua società' : 'La tua ditta';
      q('res').style.display = (soc || priv) ? '' : 'none';
      q('rcont').style.display = soc ? '' : 'none';
      q('rp-tit').textContent = soc ? 'Legale rappresentante' : (priv ? 'I tuoi dati' : 'Titolare');
      q('em-lab').textContent = priv ? 'La tua email' : (soc ? 'Email della società' : 'Email della ditta');
      avvisoEmail();
      cfVivo();
    }
    box.querySelectorAll('input[name="' + n + '-tipo"]').forEach(function (r) { r.addEventListener('change', mostra); });

    /* il codice fiscale si controlla mentre si scrive */
    function cfVivo() {
      var cf = val('rcf').replace(/\s/g, '').toUpperCase(), m = q('cfmsg');
      if (cf.length < 16) { m.className = 'di-cfmsg'; m.textContent = ''; return; }
      var p = cfProblema(cf, val('rn'), val('rc'));
      m.className = 'di-cfmsg ' + (p ? 'no' : 'si');
      m.textContent = p ? 'Attenzione: ' + p + '.' : 'Codice fiscale giusto.';
    }
    ['rcf', 'rn', 'rc'].forEach(function (k) { q(k).addEventListener('input', cfVivo); });

    /* 11 dic 2026: anche P.IVA, codice fiscale della ditta ed email si controllano subito,
       sotto la casella (prima l'errore usciva solo premendo il pulsante in fondo) */
    function avviso(k, testo, giusto) {
      var m = q(k + '-msg');
      if (!testo) { m.className = 'di-cfmsg'; m.textContent = ''; return; }
      m.className = 'di-cfmsg ' + (giusto ? 'si' : 'no');
      m.textContent = testo;
    }
    var uscito = {};   /* caselle da cui l'impresa e' gia' uscita una volta */
    function pivaVivo() {
      var p = val('piva').replace(/\s/g, '');
      if (!p || (!uscito.piva && p.length < 11)) return avviso('piva', '');
      if (!/^[0-9]+$/.test(p)) return avviso('piva', 'Attenzione: la Partita IVA ha solo numeri, 11 cifre.');
      if (p.length !== 11) return avviso('piva', 'Attenzione: la Partita IVA ha ' + p.length + ' cifre, ne servono 11.');
      if (!pivaGiusta(p)) return avviso('piva', 'Attenzione: la Partita IVA ha una cifra sbagliata: ricopiala da una fattura o dalla visura.');
      avviso('piva', 'Partita IVA giusta.', true);
    }
    function dcfVivo() {
      var c = val('dcf').replace(/\s/g, '').toUpperCase();
      if (!c || (!uscito.dcf && c.length !== 11 && c.length !== 16)) return avviso('dcf', '');
      if (cfDittaGiusto(c)) return avviso('dcf', 'Codice fiscale giusto.', true);
      if (c.length !== 11 && c.length !== 16)
        return avviso('dcf', /^[0-9]+$/.test(c)
          ? 'Attenzione: il codice fiscale della ditta ha ' + c.length + ' cifre: ne servono 11 (come la Partita IVA).'
          : 'Attenzione: il codice fiscale ha ' + c.length + ' caratteri: ne servono 16.');
      avviso('dcf', c.length === 11
        ? 'Attenzione: il codice fiscale della ditta ha una cifra sbagliata: ricopialo da una fattura o dalla visura.'
        : 'Attenzione: il codice fiscale ha un carattere sbagliato: ricopialo dalla tessera sanitaria.');
    }
    function emailVivo(k) {
      var e = val(k);
      if (!e || !uscito[k]) return avviso(k, '');
      if (!emailOk(e)) return avviso(k, 'Attenzione: l\'email non è scritta bene (esempio: nome@gmail.com).');
      if (sulDominio(e, st.dominio))
        return avviso(k, 'Attenzione: questa email finisce con @' + String(st.dominio).replace(/^www\./, '') +
          ', che non esiste ancora. Usa un\'email che hai già (es. Gmail).');
      avviso(k, '');   /* giusta: nessun riquadro */
    }
    function tuttiVivi() { pivaVivo(); dcfVivo(); emailVivo('em'); emailVivo('rem'); }
    q('piva').addEventListener('input', pivaVivo);
    q('dcf').addEventListener('input', dcfVivo);
    q('piva').addEventListener('blur', function () { uscito.piva = true; pivaVivo(); });
    q('dcf').addEventListener('blur', function () { uscito.dcf = true; dcfVivo(); });
    ['em', 'rem'].forEach(function (k) {
      /* mentre scrive: il rosso sparisce appena e' giusta, ma non compare finche' non esce */
      q(k).addEventListener('input', function () {
        var e = val(k);
        if (!e || (emailOk(e) && !sulDominio(e, st.dominio))) avviso(k, '');
      });
      q(k).addEventListener('blur', function () { uscito[k] = true; emailVivo(k); });
    });

    function errore(t) {
      var e = q('err');
      e.textContent = t || '';
      e.style.display = t ? 'block' : 'none';
      if (t) box.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
    /* si riempie da sola dai Dati per la fattura, ma solo le caselle vuote
       o quelle che aveva riempito lei (quello scritto a mano non si tocca) */
    var auto = {};
    function riempiDitta(f, forza) {
      if (!f || f.tipo === 'privato') return;
      var pv = function (k, v) {
        v = v == null ? '' : String(v);
        if (forza || !val(k) || val(k) === auto[k]) { q(k).value = v; auto[k] = v; }
      };
      pv('rag', f.denominazione); pv('piva', f.partita_iva); pv('dcf', String(f.codice_fiscale || '').toUpperCase());
      pv('si', f.indirizzo); pv('scap', f.cap); pv('scom', f.comune); pv('spr', String(f.provincia || '').toUpperCase());
      if (!q('forma').value) q('forma').value = indovinaForma(f.denominazione);
    }

    /* i dati scritti adesso nel riquadro e cosa manca (11 dic 2026: tolto da salva, uguale) */
    function leggiDom() {
        var t = tipo(), soc = t === 'societa', priv = t === 'privato', e = [];
        var d = {
          tipo: t,
          email: val('em'),
          cellulare: cell(val('cel')),
          rapp: {
            nome: val('rn'), cognome: val('rc'), cf: val('rcf').replace(/\s/g, '').toUpperCase()
          }
        };
        if (!priv) {
          d.ditta = {
            ragione: val('rag'),
            forma: soc ? q('forma').value : '',
            piva: val('piva').replace(/^IT/i, '').replace(/\s/g, ''),
            cf: val('dcf').replace(/\s/g, '').toUpperCase(),
            indirizzo: val('si'), cap: val('scap'), comune: val('scom'), provincia: val('spr').toUpperCase()
          };
        }
        if (soc || priv) {
          d.rapp.indirizzo = val('ri'); d.rapp.cap = val('rcap'); d.rapp.comune = val('rcom');
          d.rapp.provincia = val('rpr').toUpperCase();
        }
        if (soc) { d.rapp.email = val('rem'); d.rapp.telefono = tel(val('rtel')); }
        if (!t) e.push('se sei società, ditta individuale, libero professionista o persona fisica');
        if (!priv) {
          var dt = d.ditta;
          if (dt.ragione.length < 2) e.push(soc ? 'la ragione sociale' : 'il nome della ditta');
          if (soc && !dt.forma) e.push('la tipologia della società (Srl, Srls…)');
          if (!pivaGiusta(dt.piva)) e.push('la Partita IVA (11 cifre giuste)');
          if (!cfDittaGiusto(dt.cf)) e.push('il codice fiscale della ditta');
          if (dt.indirizzo.length < 3) e.push('l\'indirizzo della sede legale');
          if (!/^[0-9]{5}$/.test(dt.cap)) e.push('il CAP della sede legale (5 cifre)');
          if (dt.comune.length < 2) e.push('il comune della sede legale');
          if (!/^[A-Z]{2}$/.test(dt.provincia)) e.push('la provincia della sede legale (2 lettere)');
        }
        if (!emailOk(d.email)) e.push('l\'email');
        if (!d.cellulare) e.push('il cellulare (deve iniziare con 3)');
        var chi = soc ? ' del legale rappresentante' : (priv ? '' : ' del titolare');
        if (d.rapp.nome.length < 2) e.push('il nome' + chi);
        if (d.rapp.cognome.length < 2) e.push('il cognome' + chi);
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
        return { t: t, soc: soc, priv: priv, e: e, d: d, chi: chi };
    }

    return {
      /* imp = riga imprese, salvati = siti_imprese.intestatario_dominio, fatt = dati_fatturazione (o null) */
      carica: function (imp, salvati, fatt, dominio) {
        st.impresa = imp || {}; st.fatt = fatt || null;
        if (dominio) st.dominio = dominio;
        var d = salvati || {}, r = d.rapp || {}, t = d.ditta || {};
        var den = (fatt && fatt.denominazione) || st.impresa.nome_attivita || st.impresa.nome || '';
        scegli(d.tipo || (fatt && fatt.tipo === 'privato' ? 'privato' : indovinaTipo(den, st.impresa)));
        metti('rag', t.ragione); metti('piva', t.piva); metti('dcf', t.cf);
        metti('si', t.indirizzo); metti('scap', t.cap); metti('scom', t.comune); metti('spr', t.provincia);
        if (t.forma) q('forma').value = t.forma;
        riempiDitta(fatt, false);
        if (!q('forma').value) q('forma').value = indovinaForma(den);
        /* l'email sul dominio che si registra non si propone (Aruba la rifiuta) */
        var emImp = sulDominio(st.impresa.email, st.dominio) ? '' : st.impresa.email;
        metti('em', d.email || emImp);
        metti('cel', d.cellulare || cell(st.impresa.whatsapp) || cell(st.impresa.telefono));
        metti('rn', r.nome); metti('rc', r.cognome);
        var cfF = fatt && String(fatt.codice_fiscale || '').toUpperCase();
        metti('rcf', r.cf || (cfF && cfF.length === 16 ? cfF : ''));
        metti('ri', r.indirizzo); metti('rcap', r.cap); metti('rcom', r.comune); metti('rpr', r.provincia);
        metti('rem', r.email || emImp);
        metti('rtel', r.telefono || cell(st.impresa.whatsapp) || tel(st.impresa.telefono));
        errore('');
        mostra();
        /* i dati gia' scritti (salvati o presi dalla fattura) si controllano subito */
        ['piva', 'dcf', 'em', 'rem'].forEach(function (k) { if (val(k)) uscito[k] = true; });
        tuttiVivi();
      },
      /* il nome del dominio scelto (serve per l'avviso sull'email) */
      dominio: function (dom) { st.dominio = dom || ''; avvisoEmail(); emailVivo('em'); emailVivo('rem'); },
      /* la fattura e' stata appena salvata/cambiata: si riempiono le caselle vuote della ditta */
      fattura: function (fatt) { st.fatt = fatt || null; riempiDitta(fatt, false); pivaVivo(); dcfVivo(); },
      /* true = tutto a posto e salvato; false = errore (gia' scritto nel riquadro) */
      /* 11 dic 2026 (idea 5): cosa manca ADESSO, senza salvare (per la lista a spunte) */
      errori: function () { return leggiDom().e; },
      salva: async function (client, sitoId, fatt, dominio) {
        if (fatt) { st.fatt = fatt; riempiDitta(fatt, false); }
        if (dominio) st.dominio = dominio;
        var L = leggiDom(), t = L.t, soc = L.soc, priv = L.priv, e = L.e, d = L.d, chi = L.chi;
        if (e.length) { errore('Per il dominio controlla: ' + e.join(', ') + '.'); return false; }
        /* codice fiscale della persona: forma, controllo, lettere di nome e cognome */
        var pcf = cfProblema(d.rapp.cf, d.rapp.nome, d.rapp.cognome);
        if (pcf) { errore('Codice fiscale' + chi + ': ' + pcf + '.'); cfVivo(); return false; }
        /* l'email non puo' stare sul dominio che si registra */
        if (sulDominio(d.email, st.dominio) || (soc && sulDominio(d.rapp.email, st.dominio))) {
          errore('L\'email non può finire con @' + st.dominio.replace(/^www\./, '') + ': quel dominio non esiste ancora e Aruba la rifiuta. Scrivi un\'altra email.');
          return false;
        }
        /* CAP e comune devono andare d'accordo (Aruba li controlla) */
        if (!priv) {
          var s = await controlla(d.ditta.cap, d.ditta.comune, d.ditta.provincia);
          if (s) { errore('Sede legale: ' + s + '.'); return false; }
        }
        if (soc || priv) {
          var p = await controlla(d.rapp.cap, d.rapp.comune, d.rapp.provincia);
          if (p) { errore('Residenza: ' + p + '.'); return false; }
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

  window.DominioIntestatario = {
    crea: crea, completo: completo,
    /* per i banchi di prova */
    cfProblema: cfProblema, pivaGiusta: pivaGiusta, cfDittaGiusto: cfDittaGiusto, sulDominio: sulDominio
  };
})();
