/**
 * clima-citta.js — 8 dic 2026
 * Gradi giorno e zona climatica dei 106 capoluoghi (Allegato A del
 * DPR 412/1993) e periodo di accensione del riscaldamento (DPR 74/2013).
 * Li usano genera-mestiere-citta.js e genera-imprese-citta.js.
 * Barletta (1.306), Fermo (1.955) e Monza (2.404) controllati a mano.
 */
const GRADI_GIORNO = {
  "Roma": 1415, "Milano": 2404, "Torino": 2617, "Napoli": 1034, "Rieti": 2324,
  "Palermo": 751, "Genova": 1435, "Bologna": 2259, "Firenze": 1821, "Bari": 1185,
  "Catania": 833, "Verona": 2468, "Venezia": 2345, "Messina": 707, "Padova": 2383,
  "Trieste": 2102, "Brescia": 2410, "Parma": 2502, "Modena": 2258, "Reggio Emilia": 2560,
  "Agrigento": 729, "Alessandria": 2559, "Ancona": 1688, "Aosta": 2850, "Arezzo": 2104,
  "Ascoli Piceno": 1698, "Asti": 2617, "Avellino": 1742, "Barletta": 1306, "Belluno": 3043,
  "Benevento": 1316, "Bergamo": 2533, "Biella": 2589, "Bolzano": 2791, "Brindisi": 1083,
  "Cagliari": 990, "Caltanissetta": 1550, "Campobasso": 2346, "Caserta": 1013,
  "Catanzaro": 1328, "Chieti": 1556, "Como": 2228, "Cosenza": 1317, "Cremona": 2389,
  "Crotone": 899, "Cuneo": 3012, "Enna": 2248, "Fermo": 1955, "Ferrara": 2326,
  "Foggia": 1530, "Forlì": 2087, "Frosinone": 2196, "Gorizia": 2333, "Grosseto": 1550,
  "Imperia": 1201, "Isernia": 1866, "L'Aquila": 2514, "La Spezia": 1413, "Latina": 1220,
  "Lecce": 1153, "Lecco": 2383, "Livorno": 1408, "Lodi": 2592, "Lucca": 1715,
  "Macerata": 2005, "Mantova": 2388, "Massa": 1525, "Matera": 1776, "Monza": 2404,
  "Novara": 2463, "Nuoro": 1602, "Oristano": 1059, "Pavia": 2623, "Perugia": 2289,
  "Pesaro": 2083, "Pescara": 1718, "Piacenza": 2715, "Pisa": 1694, "Pistoia": 1885,
  "Pordenone": 2459, "Potenza": 2472, "Prato": 1668, "Ragusa": 1324, "Ravenna": 2227,
  "Reggio Calabria": 772, "Rimini": 2139, "Rovigo": 2466, "Salerno": 994, "Sassari": 1185,
  "Savona": 1481, "Siena": 1943, "Siracusa": 799, "Sondrio": 2755, "Taranto": 1071,
  "Teramo": 1834, "Terni": 1650, "Trapani": 810, "Trento": 2567, "Treviso": 2378,
  "Udine": 2323, "Varese": 2652, "Verbania": 2426, "Vercelli": 2571, "Vibo Valentia": 1586,
  "Vicenza": 2371, "Viterbo": 1989
};

/* ⚠️ 8 dic 2026 — PAGINE PIU' DIVERSE FRA LORO (punto 2 SEO).
   Misurato prima: ogni pagina mestiere+citta' aveva in media il 50%
   del testo uguale alla «gemella» di un'altra citta'. Tre pezzi nuovi,
   tutti con dati VERI e diversi per ogni pagina:
   1) il clima della citta' (gradi giorno e zona del DPR 412/1993,
      periodo di accensione del DPR 74/2013) + un consiglio per mestiere;
   2) «in numeri»: cosa dichiarano gli iscritti di quella pagina;
   3) nel riquadro del Forum, le domande vere gia' fatte (prima quelle
      della citta', poi quelle del mestiere). Nessun prezzo nuovo. */
const ZONE_CLIMA = {
  A: { da: '1° dicembre', a: '15 marzo', ore: 6, fuoriDa: '16 marzo', fuoriA: '30 novembre' },
  B: { da: '1° dicembre', a: '31 marzo', ore: 8, fuoriDa: '1° aprile', fuoriA: '30 novembre' },
  C: { da: '15 novembre', a: '31 marzo', ore: 10, fuoriDa: '1° aprile', fuoriA: '14 novembre' },
  D: { da: '1° novembre', a: '15 aprile', ore: 12, fuoriDa: '16 aprile', fuoriA: '31 ottobre' },
  E: { da: '15 ottobre', a: '15 aprile', ore: 14, fuoriDa: '16 aprile', fuoriA: '14 ottobre' },
  F: { da: null, a: null, ore: null, fuoriDa: null, fuoriA: null }
};
function zonaDa(gg) { return gg <= 600 ? 'A' : gg <= 900 ? 'B' : gg <= 1400 ? 'C' : gg <= 2100 ? 'D' : gg <= 3000 ? 'E' : 'F'; }
const migliaia = n => String(n).replace(/\B(?=(\d{3})+(?!\d))/g, '.');
function elencoE(a) { return a.length < 2 ? a.join('') : a.slice(0, -1).join(', ') + ' e ' + a[a.length - 1]; }

/* il paragrafo per la pagina citta' (senza consiglio di mestiere) */
function paragrafoClimaCitta(nome, regione, CITTA) {
  const gg = GRADI_GIORNO[nome];
  if (!gg) return '';
  const z = zonaDa(gg), Z = ZONE_CLIMA[z];
  const e = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  const altri = CITTA.filter(x => x.regione === regione && x.nome !== nome && GRADI_GIORNO[x.nome]);
  const piuFredde = altri.filter(x => GRADI_GIORNO[x.nome] > gg).sort((a, b) => GRADI_GIORNO[b.nome] - GRADI_GIORNO[a.nome]).map(x => x.nome);
  const piuMiti = altri.filter(x => GRADI_GIORNO[x.nome] < gg).sort((a, b) => GRADI_GIORNO[a.nome] - GRADI_GIORNO[b.nome]).map(x => x.nome);
  let confronto = '';
  if (altri.length) {
    if (!piuFredde.length) confronto = `È il capoluogo più freddo della regione: più di ${e(elencoE(piuMiti.slice(0, 3)))}.`;
    else if (!piuMiti.length) confronto = `È il capoluogo più mite della regione: meno freddo di ${e(elencoE(piuFredde.slice(0, 3)))}.`;
    else confronto = `Nella regione è più fredda di ${e(elencoE(piuMiti.slice(0, 2)))} e più mite di ${e(elencoE(piuFredde.slice(0, 2)))}.`;
  }
  const stagione = Z.da ? `Il riscaldamento si può accendere dal ${Z.da} al ${Z.a}, per ${Z.ore} ore al giorno (DPR 74/2013).` : 'In zona F non ci sono limiti di periodo né di ore per il riscaldamento (DPR 74/2013).';
  const fuori = Z.fuoriDa ? `fra il ${Z.fuoriDa} e il ${Z.fuoriA}` : 'nei mesi più caldi';
  return `<p>${e(nome)} è in <strong>zona climatica ${z}</strong>, con <strong>${migliaia(gg)} gradi giorno</strong> (DPR 412/1993). ${stagione} ${confronto}</p>
    <p>I lavori che lasciano la casa senza riscaldamento (caldaia, impianti, bagno) qui conviene farli ${fuori}. Il controllo della caldaia conviene farlo prima del ${Z.da || 'freddo'}.</p>`;
}

module.exports = { GRADI_GIORNO, ZONE_CLIMA, zonaDa, migliaia, elencoE, paragrafoClimaCitta };
