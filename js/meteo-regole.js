/* js/meteo-regole.js — 20 dic 2026 — AVVISO METEO DEI CANTIERI

   Le REGOLE in un posto solo: le usa il gestionale (js/gest-meteo.js, riquadro
   in cima al Riepilogo) e l'email del mattino (netlify/functions/
   promemoria-mattina.js, con require). Se cambi una soglia, cambia qui e basta.

   Fonte: Open-Meteo (gratis, senza chiave). Scelte di Alessio (20 dic 2026):
   - dove: Riepilogo in alto + email del mattino
   - quali lavori: tutti quelli aperti (stato diverso da «fatto»)
   - per cosa: pioggia, neve, vento forte, gelo
   - quando: oggi e domani
   - posto del lavoro: le sue coordinate (Mappa); se non ci sono, la citta'
     dell'azienda (Dati azienda).

   ⛔ Funzioni pure: niente fetch qui dentro, cosi' i banchi le provano. */
(function (radice) {
  'use strict';

  var SOGLIE = {
    pioggiaProb: 60,   // % probabilita' di pioggia nella giornata
    pioggiaMm: 1,      // mm di pioggia nella giornata
    pioggiaForte: 10,  // mm: da qui si scrive «pioggia forte»
    neveCm: 0.5,       // cm di neve
    ventoKmh: 50,      // raffiche in km/h
    geloC: 0           // minima sotto questo valore
  };

  /* Un giorno di Open-Meteo -> l'elenco delle cose brutte (vuoto se va bene). */
  function guaiDelGiorno(g) {
    var r = [];
    var neve = +g.neve || 0, mm = +g.mm || 0, prob = +g.prob || 0;
    if (neve >= SOGLIE.neveCm) r.push({ tipo: 'neve', icona: '❄️', parola: 'neve', dett: Math.round(neve) + ' cm' });
    else if (prob >= SOGLIE.pioggiaProb && mm >= SOGLIE.pioggiaMm)
      r.push({ tipo: 'pioggia', icona: '🌧️', parola: mm >= SOGLIE.pioggiaForte ? 'pioggia forte' : 'pioggia',
               dett: Math.round(prob) + '% · ' + (Math.round(mm * 10) / 10).toString().replace('.', ',') + ' mm' });
    if ((+g.raffiche || 0) >= SOGLIE.ventoKmh) r.push({ tipo: 'vento', icona: '💨', parola: 'vento forte', dett: 'raffiche ' + Math.round(g.raffiche) + ' km/h' });
    if (g.min != null && +g.min < SOGLIE.geloC) r.push({ tipo: 'gelo', icona: '🥶', parola: 'gelo', dett: 'minima ' + Math.round(g.min) + '°' });
    return r;
  }

  /* La risposta di Open-Meteo (un posto) -> [{giorno:'oggi'|'domani', data, guai:[...]}] */
  function leggiPrevisione(json, oggiISO) {
    var d = (json && json.daily) || {};
    var t = d.time || [];
    var out = [];
    for (var i = 0; i < t.length && i < 2; i++) {
      var g = {
        prob: (d.precipitation_probability_max || [])[i],
        mm: (d.precipitation_sum || [])[i],
        neve: (d.snowfall_sum || [])[i],
        raffiche: (d.wind_gusts_10m_max || [])[i],
        min: (d.temperature_2m_min || [])[i]
      };
      var guai = guaiDelGiorno(g);
      if (guai.length) out.push({ giorno: t[i] === oggiISO ? 'oggi' : 'domani', data: t[i], guai: guai });
    }
    return out;
  }

  /* «Via Salaria 4, 02100 Rieti (RI)» -> «Rieti» */
  function cittaDa(dove) {
    var s = String(dove || '').split(',').map(function (x) { return x.trim(); }).filter(Boolean);
    if (!s.length) return '';
    var c = s[s.length - 1].replace(/\(.*?\)/g, '').replace(/\b\d{5}\b/g, '').replace(/\b[A-Z]{2}\b$/, '').trim();
    if (/^italia$/i.test(c) && s.length > 1) return cittaDa(s.slice(0, -1).join(','));
    return c;
  }

  /* La citta' scritta nell'indirizzo del lavoro, solo se l'indirizzo ha la
     virgola («Via di Prova 2, Rieti»). Senza virgola («BONACINI DANIELA»,
     «Casa Gentili») non e' un indirizzo: si lascia stare. */
  function cittaDelLavoro(dove) {
    if (String(dove || '').indexOf(',') < 0) return '';
    var c = cittaDa(dove);
    return /[a-zà-ù]/i.test(c) && c.length <= 40 ? c : '';
  }

  /* I lavori aperti -> i posti da chiedere al meteo.
     1) lavoro col punto sulla mappa -> quel punto (lavori vicini, circa 10 km,
        = un posto solo);
     2) senza punto, ma con la citta' nell'indirizzo -> quella citta'
        (21 dic 2026: «Via di Prova 2, Rieti» prima veniva saltato);
     3) senza niente -> la citta' dell'azienda (Dati azienda).
     Una citta' con lo stesso nome di un punto sulla mappa non fa una riga
     in piu': i suoi lavori vanno di la'. */
  function raggruppa(lavori, azienda) {
    var posti = {};
    (lavori || []).forEach(function (l) {
      if (!l || l.stato === 'fatto' || l.eliminato_il) return;
      var lat = +l.dove_lat, lon = +l.dove_lon, k, nome;
      if (l.dove_lat != null && l.dove_lon != null && isFinite(lat) && isFinite(lon) && (lat || lon)) {
        k = lat.toFixed(1) + ',' + lon.toFixed(1);
        nome = cittaDa(l.dove);
      } else {
        nome = cittaDelLavoro(l.dove) || (azienda && azienda.citta) || '';
        if (!nome) return;
        k = 'citta:' + nome.toLowerCase(); lat = null; lon = null;
      }
      var p = posti[k] || (posti[k] = { chiave: k, lat: lat, lon: lon, nome: '', lavori: [] });
      if (!p.nome && nome) p.nome = nome;
      p.lavori.push({ id: l.id, titolo: l.descrizione || 'Lavoro senza titolo' });
    });
    Object.keys(posti).forEach(function (k) {
      if (k.indexOf('citta:') !== 0) return;
      var c = posti[k];
      var gemello = Object.keys(posti).map(function (x) { return posti[x]; }).filter(function (p) {
        return p.lat != null && p.nome && p.nome.toLowerCase() === c.nome.toLowerCase();
      })[0];
      if (gemello) { gemello.lavori = gemello.lavori.concat(c.lavori); delete posti[k]; }
    });
    return Object.keys(posti).map(function (k) { return posti[k]; });
  }

  function _unisci(parole) {
    if (parole.length < 2) return parole[0] || '';
    return parole.slice(0, -1).join(', ') + ' e ' + parole[parole.length - 1];
  }

  /* Un posto + un giorno brutto -> la frase.
     «Domani piove a Rieti: hai 2 lavori aperti lì» */
  function frase(posto, giorno, pro) {
    var G = giorno.giorno === 'oggi' ? 'Oggi' : 'Domani';
    var tipi = giorno.guai.map(function (x) { return x.tipo; });
    var cosa;
    if (tipi.length === 1 && tipi[0] === 'pioggia') cosa = giorno.guai[0].parola === 'pioggia forte' ? 'piove forte' : 'piove';
    else if (tipi.length === 1 && tipi[0] === 'neve') cosa = 'nevica';
    else cosa = _unisci(giorno.guai.map(function (x) { return x.parola; }));
    var dove = posto.nome ? ' a ' + posto.nome : '';
    var n = posto.lavori.length;
    var cosaLav = pro ? (n === 1 ? 'pratica aperta' : 'pratiche aperte') : (n === 1 ? 'lavoro aperto' : 'lavori aperti');
    var verbo = /^(piove|nevica)/.test(cosa) ? cosa : cosa;
    return G + ' ' + verbo + dove + ': hai ' + n + ' ' + cosaLav + ' lì';
  }

  /* Tutto insieme: posti (con la loro previsione) -> righe da mostrare.
     Ordine: prima oggi, poi domani; dentro, chi ha piu' lavori. */
  function righe(posti, pro) {
    var r = [];
    (posti || []).forEach(function (p) {
      (p.previsione || []).forEach(function (g) {
        r.push({
          giorno: g.giorno, data: g.data, posto: p.nome, n: p.lavori.length,
          icona: g.guai[0].icona,
          titolo: frase(p, g, pro),
          dett: g.guai.map(function (x) { return x.dett; }).join(' · '),
          lavori: p.lavori.map(function (l) { return l.titolo; })
        });
      });
    });
    r.sort(function (a, b) {
      if (a.giorno !== b.giorno) return a.giorno === 'oggi' ? -1 : 1;
      return b.n - a.n;
    });
    return r;
  }

  /* L'indirizzo per Open-Meteo: piu' posti in una chiamata sola. */
  function urlPrevisione(posti) {
    var lat = posti.map(function (p) { return (+p.lat).toFixed(3); }).join(',');
    var lon = posti.map(function (p) { return (+p.lon).toFixed(3); }).join(',');
    return 'https://api.open-meteo.com/v1/forecast?latitude=' + lat + '&longitude=' + lon
      + '&daily=precipitation_probability_max,precipitation_sum,snowfall_sum,wind_gusts_10m_max,temperature_2m_min'
      + '&timezone=Europe%2FRome&forecast_days=2';
  }
  function urlCitta(citta) {
    return 'https://geocoding-api.open-meteo.com/v1/search?count=1&language=it&countryCode=IT&name=' + encodeURIComponent(citta);
  }

  /* SECONDA FONTE (wttr.in, la stessa dei pannelli): se Open-Meteo non
     risponde (es. «limite giornaliero superato» da un indirizzo condiviso),
     si chiede qui un posto alla volta. Si riporta alla stessa forma di
     Open-Meteo, cosi' leggiPrevisione() resta una sola. */
  function urlWttrCitta(citta) { return 'https://wttr.in/' + encodeURIComponent(citta + ', Italia') + '?format=j1'; }
  function urlWttr(lat, lon) { return 'https://wttr.in/' + (+lat).toFixed(3) + ',' + (+lon).toFixed(3) + '?format=j1'; }
  function daWttr(json) {
    var W = (json && json.weather) || [];
    var d = { time: [], precipitation_probability_max: [], precipitation_sum: [], snowfall_sum: [], wind_gusts_10m_max: [], temperature_2m_min: [] };
    W.slice(0, 2).forEach(function (w) {
      var h = w.hourly || [];
      var max = function (k) { return h.reduce(function (m, x) { return Math.max(m, +x[k] || 0); }, 0); };
      var somma = h.reduce(function (t, x) { return t + (+x.precipMM || 0); }, 0);
      d.time.push(w.date);
      d.precipitation_probability_max.push(max('chanceofrain'));
      d.precipitation_sum.push(Math.round(somma * 10) / 10);
      d.snowfall_sum.push(+w.totalSnow_cm || 0);
      d.wind_gusts_10m_max.push(max('WindGustKmph'));
      d.temperature_2m_min.push(w.mintempC != null ? +w.mintempC : null);
    });
    return { daily: d };
  }

  var M = { SOGLIE: SOGLIE, urlWttr: urlWttr, urlWttrCitta: urlWttrCitta, daWttr: daWttr, guaiDelGiorno: guaiDelGiorno, leggiPrevisione: leggiPrevisione,
            cittaDa: cittaDa, cittaDelLavoro: cittaDelLavoro, raggruppa: raggruppa, frase: frase, righe: righe,
            urlPrevisione: urlPrevisione, urlCitta: urlCitta };
  if (typeof module !== 'undefined' && module.exports) module.exports = M;
  else radice.MeteoRegole = M;
})(typeof window !== 'undefined' ? window : this);
