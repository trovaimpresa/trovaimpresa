/* js/iscriviti-cliente.js — 26 dic 2026
   L'iscrizione del CLIENTE (iscriviti-cliente.html): nome, citta', email, password.
   L'account nasce con tipo «cliente»: la riga in `clienti` la fa il database
   (crea_profilo_cliente), MAI una riga in `imprese`.
   Dal riquadro «Avvisami» si arriva con ?citta=&tipo=&mestiere=&etichetta=&origine=:
   l'avviso chiesto si accende da solo quando il cliente conferma l'email. */
(function () {
  'use strict';
  var sb = supabase.createClient('https://nacvrsgkyfavykxjxszu.supabase.co', 'sb_publishable_TnPNRwYVQu3IlwY4GpZsUg_okv0sI0R');
  var $ = function (id) { return document.getElementById(id); };
  var q = new URLSearchParams(location.search), msg = $('form-msg'), btn = $('btn-next'), spedita = '';
  $('comuni').innerHTML = ComuneDalTesto.elenco().map(function (c) { return '<option value="' + c.replace(/"/g, '&quot;') + '">'; }).join('');

  var avviso = null, dove = ComuneDalTesto.trova(q.get('citta') || '');
  if (dove) $('citta').value = dove.citta;
  if (/^[^@\s]+@[^@\s]+\.[^@\s]{2,}$/.test(q.get('email') || '')) $('email').value = q.get('email');
  if (dove && /^(impresa|artigiano|professionista|mestiere)$/.test(q.get('tipo') || '')) {
    avviso = { citta: dove.citta, regione: dove.regione, tipo: q.get('tipo'), mestiere: (q.get('mestiere') || '').slice(0, 300),
      etichetta: (q.get('etichetta') || '').slice(0, 80), origine: (q.get('origine') || '').slice(0, 60) };
    if (avviso.tipo === 'mestiere' && !avviso.mestiere) avviso = null;
  }
  if (avviso) {
    var cosa = avviso.etichetta || { impresa: 'un\u2019impresa', artigiano: 'un artigiano', professionista: 'un professionista', mestiere: '' }[avviso.tipo];
    $('riga-avviso').textContent = 'Ti avvisiamo quando arriva qualcuno di nuovo: ' + cosa + ' a ' + avviso.citta + '.';
    $('riga-avviso').hidden = false;
  }
  /* 26 dic 2026 — dall'email d'invito (admin-clienti.js): #invito=<codice> → email e citta' gia' scritte.
     Il codice si toglie subito dall'indirizzo. Se qualcosa va storto il modulo resta vuoto e funziona lo stesso. */
  var inv = (location.hash.match(/^#invito=([a-f0-9-]{36})$/i) || [])[1];
  if (inv) {
    history.replaceState(null, '', location.pathname);
    fetch('/.netlify/functions/avvisi-gestione', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ a: 'invito', t: inv }) })
      .then(function (r) { return r.json(); }).then(function (d) {
        if (!d || !d.ok) return;
        if (!$('email').value) $('email').value = d.email || '';
        var c = ComuneDalTesto.trova(d.citta || '');
        if (c && !$('citta').value) $('citta').value = c.citta;
      }).catch(function () {});
  }
  /* 26 dic 2026 — dal riquadro nella pagina della richiesta (richiesta.html): si legge una volta e si butta */
  try {
    var dr = JSON.parse(sessionStorage.getItem('ti_da_richiesta') || 'null');
    sessionStorage.removeItem('ti_da_richiesta');
    if (dr) {
      var cr = ComuneDalTesto.trova(dr.citta || '');
      if (!$('email').value) $('email').value = dr.email || '';
      if (cr && !$('citta').value) $('citta').value = cr.citta;
      if (!$('nome').value) $('nome').value = String(dr.nome || '').slice(0, 80);
    }
  } catch (e) {}
  /* chi e' gia' dentro non si iscrive due volte */
  sb.auth.getSession().then(function (r) {
    if (r.data && r.data.session) sb.from('clienti').select('user_id').maybeSingle().then(function (c) { 
      if (!c.data) return;
      if (!avviso) return location.replace('/pannello-cliente.html');
      sb.rpc('cliente_avviso_metti', { _citta: avviso.citta, _regione: avviso.regione, _tipo: avviso.tipo, _mestiere: avviso.mestiere || null,
        _etichetta: avviso.etichetta || null, _origine: avviso.origine || null }).then(function () { location.replace('/pannello-cliente.html#avvisi'); });
    });
  }).catch(function () {});

  document.querySelector('.toggle-pw').onclick = function () { var p = $('password'); p.type = p.type === 'password' ? 'text' : 'password'; };
  function errore(t, campo, link) {
    msg.textContent = t; msg.hidden = !t;
    if (link) { var a = document.createElement('a'); a.href = link[0]; a.textContent = link[1]; msg.append(' ', a); }
    if (campo) $(campo).focus();
  }
  $('modulo').addEventListener('submit', async function (ev) {
    ev.preventDefault(); errore('');
    var nome = $('nome').value.trim(), email = $('email').value.trim().toLowerCase(), pw = $('password').value;
    if ($('website_hp').value) return;
    if (nome.length < 2) return errore('Scrivi il tuo nome.', 'nome');
    var c = ComuneDalTesto.trova($('citta').value);
    if (!c) return errore('Scegli la tua città dall\u2019elenco che compare mentre scrivi.', 'citta');
    $('citta').value = c.citta;
    if (!/^[^@\s]+@[^@\s]+\.[a-z]{2,}$/i.test(email)) return errore('Controlla l\u2019email: non sembra scritta bene.', 'email');
    if (pw.length < 8) return errore('La password deve avere almeno 8 caratteri.', 'password');
    if (!$('termini').checked) return errore('Per andare avanti spunta «Accetto i Termini di Servizio».', 'termini');
    btn.disabled = true; btn.textContent = 'Un attimo\u2026';
    try {
      var r = await Promise.race([
        sb.auth.signUp({ email: email, password: pw, options: {
          emailRedirectTo: location.origin + '/conferma.html',
          data: { tipo: 'cliente', nome: nome, citta: c.citta, provincia: c.provincia, regione: c.regione,
            consigli: $('avvisi').checked ? 'si' : 'no', avviso: avviso } } }),
        new Promise(function (_, no) { setTimeout(function () { no(new Error('network')); }, 25000); })
      ]);
      if (r.error) throw r.error;
      /* email gia' registrata: Supabase risponde con un utente senza identita' */
      if (r.data.user && Array.isArray(r.data.user.identities) && !r.data.user.identities.length) throw new Error('already registered');
      if (r.data.session) { location.href = '/pannello-cliente.html'; return; }
      spedita = email; $('fatto-email').textContent = email;
      $('modulo').hidden = true; $('fatto').hidden = false; document.querySelector('.cl-giu').hidden = true;
      $('fatto').scrollIntoView({ block: 'center' });
    } catch (e) {
      var m = String(e && e.message || '');
      if (/already registered|already been registered/i.test(m)) errore('Questa email è già registrata.', null, ['/login-impresa.html?cliente=1', 'Entra da qui']);
      else if (/password/i.test(m)) errore('Questa password è troppo semplice. Aggiungi lettere e numeri.', 'password');
      else if (/rate limit|too many|security purposes/i.test(m)) errore('Troppi tentativi vicini. Aspetta un minuto e riprova.');
      else if (/invalid/i.test(m) && /email/i.test(m)) errore('Controlla l\u2019email: non sembra scritta bene.', 'email');
      else errore('Non sono riuscito a iscriverti. Controlla la connessione e riprova.');
    }
    btn.disabled = false; btn.textContent = 'Crea la mia rubrica';
  });
  $('rimanda').onclick = async function () {
    this.disabled = true;
    var r = await sb.auth.resend({ type: 'signup', email: spedita, options: { emailRedirectTo: location.origin + '/conferma.html' } }).catch(function (e) { return { error: e }; });
    $('rimanda-msg').textContent = r.error ? 'Aspetta un minuto e riprova.' : 'Fatto, è ripartita.';
    this.disabled = false;
  };
})();
