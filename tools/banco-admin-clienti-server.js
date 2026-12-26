// Server di prova per tools/banco-admin-clienti.py: le funzioni VERE con un Postgres LOCALE e un finto Resend.
const http = require('http'), fs = require('fs'), path = require('path'), Module = require('module'), { execFileSync } = require('child_process');
const R = path.join(__dirname, '..'), mail = []; let guasto = '';
Object.assign(process.env, { SUPABASE_URL: 'http://finto', SUPABASE_SERVICE_KEY: 'k', ADMIN_USER: 'a', ADMIN_PASS: 'p', RESEND_API_KEY: 'r' });
const lit = x => x === null || x === undefined ? 'null' : "'" + String(x).replace(/'/g, "''") + "'";
const sql = (q, ruolo) => execFileSync('su', ['postgres', '-c', 'cd /tmp; psql -d tiadm -At -q -v ON_ERROR_STOP=1 -f -'], { input: 'set role ' + (ruolo || 'service_role') + ';\n' + q, encoding: 'utf8', stdio: ['pipe', 'pipe', 'pipe'] }).trim();
function tabella(t) {
  const w = []; let set = null, uno = false, ord = '';
  const o = { select: () => o, order: (c) => { ord = ' order by ' + c + ' desc'; return o; }, update: p => { set = p; return o; },
    eq: (c, v) => { w.push(c + '::text=' + lit(v)); return o; }, ilike: (c, v) => { w.push(c + ' ilike ' + lit(v)); return o; },
    is: (c, v) => { w.push(c + ' is ' + (v === null ? 'null' : v)); return o; }, in: (c, v) => { w.push(c + '::text in (' + v.map(lit).join(',') + ')'); return o; },
    maybeSingle: () => { uno = true; return o; },
    then: (ok, ko) => { try {
      const dove = w.length ? ' where ' + w.join(' and ') : '';
      const q = set ? 'with x as (update ' + t + ' set ' + Object.keys(set).map(k => k + '=' + lit(set[k])).join(',') + dove + ' returning *) select coalesce(json_agg(x),\'[]\') from x'
        : 'select coalesce(json_agg(x),\'[]\') from (select * from ' + t + dove + ord + ') x';
      const d = JSON.parse(sql(q)); return Promise.resolve({ data: uno ? (d[0] || null) : d, error: null }).then(ok, ko);
    } catch (e) { return Promise.resolve({ data: null, error: e }).then(ok, ko); } } };
  return o;
}
const load0 = Module._load;
Module._load = function (n) { return n === '@supabase/supabase-js' ? { createClient: () => ({ from: tabella, rpc: async f => { try { return { data: JSON.parse(sql('select ' + f + '()')), error: null }; } catch (e) { return { data: null, error: e }; } } }) } : load0.apply(this, arguments); };
globalThis.fetch = async (u, o) => {
  if (String(u).includes('resend')) { const b = JSON.parse(o.body); if (b.to[0] === guasto) return new Response('giu', { status: 500 }); mail.push(b); return new Response('{}'); }
  return new Response('false', { status: 404 });
};
http.createServer((q, r) => {
  const p = decodeURIComponent(q.url.split('?')[0]); let c = ''; q.on('data', d => c += d).on('end', async () => {
    const f = p.match(/^\/\.netlify\/functions\/([a-z-]+)$/);
    if (p === '/_mail') return r.end(JSON.stringify(mail)); if (p === '/_guasto') { guasto = c; return r.end('ok'); }
    if (f) {
      if (!['admin-clienti', 'admin-apertura', 'admin-dati', 'avvisi-gestione'].includes(f[1])) { r.writeHead(500, { 'Content-Type': 'application/json' }); return r.end('{}'); }
      const x = await require(R + '/netlify/functions/' + f[1]).handler({ httpMethod: q.method, headers: {}, body: c }); r.writeHead(x.statusCode, x.headers); return r.end(x.body);
    }
    let v = R + (p === '/' ? '/index.html' : p); if (!fs.existsSync(v) && fs.existsSync(v + '.html')) v += '.html';
    if (!fs.existsSync(v)) { r.writeHead(404); return r.end(); }
    r.writeHead(200, { 'Content-Type': { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml' }[path.extname(v)] || 'application/octet-stream' }); r.end(fs.readFileSync(v));
  });
}).listen(8131, '127.0.0.1', () => console.log('pronto'));
