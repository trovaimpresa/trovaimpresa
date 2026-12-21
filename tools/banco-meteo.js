// tools/banco-meteo.js — 20 dic 2026 — prova le regole dell'avviso meteo (js/meteo-regole.js)
// node tools/banco-meteo.js  -> deve dire «BANCO METEO OK»
const R = require('../js/meteo-regole.js');
let ko = 0; const ok = (c, t) => { if (!c) { ko++; console.log('✗', t); } else console.log('✓', t); };
const g = R.guaiDelGiorno;
ok(g({ prob: 59, mm: 5 }).length === 0, 'pioggia 59% non avvisa');
ok(g({ prob: 60, mm: 1 })[0].tipo === 'pioggia', 'pioggia 60% e 1 mm avvisa');
ok(g({ prob: 90, mm: 0.5 }).length === 0, 'pioggia sotto 1 mm non avvisa');
ok(g({ prob: 80, mm: 12 })[0].parola === 'pioggia forte', 'da 10 mm è pioggia forte');
ok(g({ prob: 80, mm: 5, neve: 2 }).map(x => x.tipo).join() === 'neve', 'neve vince sulla pioggia');
ok(g({ raffiche: 49 }).length === 0 && g({ raffiche: 50 })[0].tipo === 'vento', 'vento da 50 km/h');
ok(g({ min: 0 }).length === 0 && g({ min: -0.4 })[0].tipo === 'gelo', 'gelo sotto zero');
ok(R.cittaDa('Via Salaria 4, 02100 Rieti (RI)') === 'Rieti', 'città dall\'indirizzo');
ok(R.cittaDa('Piazza Duomo 1, Milano, Italia') === 'Milano', 'città con «Italia» in fondo');
const L = [
  { id: 'a', descrizione: 'Bagno', stato: 'da_fare', dove: 'Via A 1, Rieti', dove_lat: 42.404, dove_lon: 12.857 },
  { id: 'b', descrizione: 'Tetto', stato: 'in_corso', dove: 'Via B 2, Rieti', dove_lat: 42.41, dove_lon: 12.86 },
  { id: 'c', descrizione: 'Finito', stato: 'fatto', dove_lat: 42.4, dove_lon: 12.86 },
  { id: 'd', descrizione: 'Senza posto', stato: 'da_fare' },
  { id: 'e', descrizione: 'Cestino', stato: 'da_fare', dove_lat: 41.9, dove_lon: 12.5, eliminato_il: '2026-12-01' }];
const P = R.raggruppa(L, { citta: 'Terni' });
ok(P.length === 2, 'due posti (Rieti + azienda); fatto e cestino fuori');
const rieti = P.find(p => p.nome === 'Rieti'), az = P.find(p => p.chiave === 'citta:terni');
ok(rieti && rieti.lavori.length === 2, 'i due lavori vicini fanno un posto solo');
ok(az && az.nome === 'Terni' && az.lavori[0].id === 'd', 'senza coordinate -> città dell\'azienda');
ok(R.raggruppa([{ id: 'x', stato: 'da_fare' }], null).length === 0, 'senza coordinate e senza città: niente');
const json = { daily: { time: ['2026-12-20', '2026-12-21'], precipitation_probability_max: [10, 85], precipitation_sum: [0, 4], snowfall_sum: [0, 0], wind_gusts_10m_max: [10, 20], temperature_2m_min: [3, 4] } };
const prev = R.leggiPrevisione(json, '2026-12-20');
ok(prev.length === 1 && prev[0].giorno === 'domani', 'solo domani brutto');
rieti.previsione = prev;
ok(R.righe([rieti], false)[0].titolo === 'Domani piove a Rieti: hai 2 lavori aperti lì', 'frase impresa');
ok(R.righe([rieti], true)[0].titolo === 'Domani piove a Rieti: hai 2 pratiche aperte lì', 'frase studio tecnico');
const uno = { nome: 'Rieti', lavori: [{ titolo: 'x' }], previsione: [{ giorno: 'oggi', guai: [g({ neve: 3 })[0], g({ raffiche: 70 })[0]] }] };
ok(R.righe([uno], false)[0].titolo === 'Oggi neve e vento forte a Rieti: hai 1 lavoro aperto lì', 'due cose insieme, singolare');
ok(R.righe([rieti, uno], false)[0].giorno === 'oggi', 'oggi prima di domani');
ok(/latitude=42\.404,42\.410/.test(R.urlPrevisione([{ lat: 42.404, lon: 1 }, { lat: 42.41, lon: 2 }])), 'più posti in una chiamata');
const wt = R.daWttr({ weather: [{ date: '2026-12-20', mintempC: '-2', totalSnow_cm: '0', hourly: [{ chanceofrain: '70', precipMM: '0.8', WindGustKmph: '30' }, { chanceofrain: '40', precipMM: '0.6', WindGustKmph: '55' }] }] });
const wg = R.leggiPrevisione(wt, '2026-12-20')[0];
ok(wg && wg.guai.map(x => x.tipo).join() === 'pioggia,vento,gelo', 'seconda fonte (wttr.in) letta come la prima');
const doppio = R.raggruppa([{ id: 1, stato: 'da_fare', dove: 'Via A, Rieti', dove_lat: 42.4, dove_lon: 12.86 }, { id: 2, stato: 'da_fare' }], { citta: 'Rieti' });
ok(doppio.length === 1 && doppio[0].lavori.length === 2, 'azienda a Rieti + lavoro a Rieti = una riga sola');
// 21 dic 2026: la città dall'indirizzo quando manca il punto sulla mappa
const P2 = R.raggruppa([
  { id: 1, stato: 'da_fare', dove: 'Via di Prova 2, Rieti' },
  { id: 2, stato: 'da_fare', dove: 'BONACINI DANIELA' },
  { id: 3, stato: 'da_fare', dove: 'Piazza 1, 31010 Farra di Soligo (TV)' }], { citta: 'Reggio Emilia' });
ok(P2.length === 3 && P2.some(p => p.nome === 'Rieti') && P2.some(p => p.nome === 'Farra di Soligo') && P2.some(p => p.nome === 'Reggio Emilia' && p.lavori[0].id === 2), 'città presa dall\'indirizzo; senza virgola -> città dell\'azienda');
ok(R.raggruppa([{ id: 1, stato: 'da_fare', dove: 'Via di Prova 2, Rieti' }], null).length === 1, 'senza Dati azienda ma con indirizzo: il posto c\'è');
ok(R.raggruppa([{ id: 1, stato: 'da_fare', dove: 'Via A, Rieti', dove_lat: 42.4, dove_lon: 12.86 }, { id: 2, stato: 'da_fare', dove: 'Via B, Rieti' }], null).length === 1, 'stessa città con e senza punto = una riga');
console.log(ko ? 'BANCO METEO: ' + ko + ' ROSSI' : 'BANCO METEO OK'); process.exit(ko ? 1 : 0);
