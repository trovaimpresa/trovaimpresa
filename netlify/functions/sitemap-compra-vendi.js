// Sitemap degli annunci di «Compra e vendi» (materiali e attrezzature tra imprese) — 13 dic 2026.
// Fatta uguale a sitemap-subappalti.js: stessa forma, stessa cache, mai un errore 500.
// Raggiungibile su https://trovaimpresa.com/sitemap-compra-vendi.xml (vedi netlify.toml).
// Ci vanno solo gli annunci aperti e non scaduti: la regola `materiali_select` li fa leggere anche ad anon.

const SUPABASE_URL = process.env.SUPABASE_URL || 'https://nacvrsgkyfavykxjxszu.supabase.co';
const SUPABASE_ANON = (k => (k && !k.startsWith('eyJ')) ? k : 'sb_publishable_TnPNRwYVQu3IlwY4GpZsUg_okv0sI0R')(process.env.SUPABASE_ANON_KEY);
const SITO = 'https://trovaimpresa.com';
const MAX_URL = 5000;

function escXml(s) {
  return String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&apos;' }[c]));
}

function costruisciXml(annunci) {
  const righe = annunci.map(a => {
    /* lo stesso indirizzo che la pagina dichiara come canonical */
    const url = `${SITO}/compra-vendi-annuncio?id=${encodeURIComponent(a.id)}`;
    const lastmod = a.created_at ? new Date(a.created_at).toISOString().slice(0, 10) : null;
    return ['  <url>', `    <loc>${escXml(url)}</loc>`, lastmod ? `    <lastmod>${lastmod}</lastmod>` : null,
      '    <changefreq>weekly</changefreq>', '    <priority>0.6</priority>', '  </url>'].filter(Boolean).join('\n');
  });
  return '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n'
    + (righe.length ? righe.join('\n') + '\n' : '') + '</urlset>\n';
}

exports.handler = async function () {
  try {
    const q = new URLSearchParams({
      select: 'id,titolo,citta,created_at',
      attivo: 'eq.true',
      scade_il: 'gte.' + new Date().toISOString().slice(0, 10),
      order: 'created_at.desc',
      limit: String(MAX_URL)
    });
    const r = await fetch(`${SUPABASE_URL}/rest/v1/materiali_annunci?${q}`, {
      headers: { apikey: SUPABASE_ANON, Authorization: `Bearer ${SUPABASE_ANON}` }
    });
    if (!r.ok) throw new Error(`Supabase ha risposto ${r.status}`);
    const tutti = await r.json();
    const buoni = (Array.isArray(tutti) ? tutti : []).filter(a => String(a.titolo || '').trim() && String(a.citta || '').trim());
    return { statusCode: 200, headers: { 'Content-Type': 'application/xml; charset=utf-8', 'Cache-Control': 'public, max-age=3600' }, body: costruisciXml(buoni) };
  } catch (e) {
    return { statusCode: 200, headers: { 'Content-Type': 'application/xml; charset=utf-8', 'Cache-Control': 'public, max-age=300' }, body: costruisciXml([]) };
  }
};
