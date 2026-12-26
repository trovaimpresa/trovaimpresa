"""Banco del codice segreto del cliente (24 dic 2026).   python3 tools/banco-codice-segreto.py
PostgreSQL vero (16, temporaneo): stesse colonne, regole e permessi di Supabase, poi la migrazione VERA
sql/2026-12-24-incarichi-codice-segreto.sql. Le letture provate sono quelle scritte nei file del sito."""
import re, subprocess, tempfile, os, glob, sys
R = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'); B = '/usr/lib/postgresql/16/bin/'
D = tempfile.mkdtemp(); os.chmod(D, 0o777); PSQL = ['psql', '-h', D, '-p', '5499', '-U', 'postgres', '-d', 'postgres', '-v', 'ON_ERROR_STOP=1', '-qAt']
su = (lambda c: ['su', 'postgres', '-s', '/bin/bash', '-c', c]) if os.getuid() == 0 else (lambda c: ['bash', '-c', c])
def sql(q):
    r = subprocess.run(PSQL, input=q, capture_output=True, text=True); return r.returncode == 0, (r.stdout if r.returncode == 0 else r.stderr).strip()
subprocess.run(su(f"{B}initdb -D {D}/d -U postgres -A trust >/dev/null && {B}pg_ctl -D {D}/d -o '-p 5499 -k {D} -c listen_addresses=' -w start >/dev/null"), check=True)
n = ko = 0
def ok(c, t, x=''):
    global n, ko; n += 1
    if not c: ko += 1; print('ROSSA ', t, x)
try:
    U1, U2, T = '00000000-0000-0000-0000-000000000001', '00000000-0000-0000-0000-000000000002', '11111111-1111-1111-1111-111111111111'
    s, e = sql(f"""create role anon; create role authenticated; create role service_role bypassrls; create schema auth; grant usage on schema auth to public;
create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('app.u',true),'')::uuid $$;
create table imprese(id bigint primary key, user_id uuid); insert into imprese values (1,'{U1}'),(2,'{U2}'); grant select on imprese to anon, authenticated;
create table incarichi_richieste(id uuid primary key default gen_random_uuid(), created_at timestamptz default now(), professionista_id bigint, richiedente_user_id uuid, nome text, email text, telefono text, prestazione text, comune text, urgenza text, note text, documenti text[], stato text default 'nuova', risposta text, onorario text, risposta_at timestamptz, visto_il timestamptz, preventivo_creato_id uuid, token_cliente uuid not null default gen_random_uuid(), chat_conv text, arrivata_inviata_at timestamptz, alternative_inviate_at timestamptz, promemoria_inviato_at timestamptz, esito text, esito_il timestamptz, non_posso_avviso_at timestamptz, promemoria2_inviato_at timestamptz, contatto text, mandata_da uuid);
alter table incarichi_richieste enable row level security;
grant select, insert, update, delete on incarichi_richieste to anon, authenticated; grant all on all tables in schema public to service_role;
create policy s on incarichi_richieste for select to authenticated using (exists(select 1 from imprese im where im.id=professionista_id and im.user_id=auth.uid()));
create policy u on incarichi_richieste for update to authenticated using (exists(select 1 from imprese im where im.id=professionista_id and im.user_id=auth.uid())) with check (exists(select 1 from imprese im where im.id=professionista_id and im.user_id=auth.uid()));
create policy d on incarichi_richieste for delete to authenticated using (exists(select 1 from imprese im where im.id=professionista_id and im.user_id=auth.uid()));
create policy i on incarichi_richieste for insert to anon, authenticated with check (true);
create function richiesta_proteggi_codici() returns trigger language plpgsql as $$ begin return new; end $$;
create trigger proteggi_codici before insert or update on incarichi_richieste for each row execute function richiesta_proteggi_codici();
insert into incarichi_richieste(professionista_id,nome,email,token_cliente,chat_conv) values (1,'Lia','lia@c.it','{T}','c1'),(2,'Ugo','ugo@c.it',gen_random_uuid(),'c2');""")
    assert s, e
    IO = f"set role authenticated; set app.u='{U1}'; "
    ok(sql(IO + "select token_cliente from incarichi_richieste")[1] == T, 'PRIMA il codice si leggeva (il banco vede il difetto)')
    s, e = sql(open(f'{R}/sql/2026-12-24-incarichi-codice-segreto.sql').read()); assert s, e
    # 26 dic 2026: la colonna dell'appuntamento (sql/2026-12-26-appuntamento.sql, provato da tools/banco-appuntamento.sql)
    s, e = sql('alter table incarichi_richieste add column appuntamento jsonb; ' + re.search(r'grant select \(appuntamento\) on public\.incarichi_richieste to authenticated;', open(f'{R}/sql/2026-12-26-appuntamento.sql').read()).group(0)); assert s, e
    for c in ['token_cliente', 'chat_conv', 'mandata_da', '*']: ok(not sql(IO + f"select {c} from incarichi_richieste")[0], 'non si legge: ' + c)
    ok(not sql(IO + f"select id from incarichi_richieste where token_cliente='{T}'")[0], 'nemmeno per tentativi'); ok(not sql(IO + "update incarichi_richieste set stato='x' returning token_cliente")[0], 'nemmeno di ritorno da una scrittura')
    ok(not sql("set role anon; select id from incarichi_richieste")[0], 'chi non è entrato non legge niente')
    # le letture vere del sito
    lette = set()
    for f in glob.glob(R + '/*.html') + glob.glob(R + '/js/*.js'):
        t = open(f, encoding='utf-8', errors='ignore').read()
        if 'incarichi_richieste' not in t: continue
        t = re.sub(r'/\*[\s\S]*?\*/', '', t)
        for m in re.finditer(r"""from\(['"]incarichi_richieste['"]\)\s*\.select\(['"]([^'"]+)['"]""", t): lette.add((os.path.basename(f), m.group(1)))
        for m in re.finditer(r'const _base="([^"]+)"', t): lette.add((os.path.basename(f), m.group(1) + ',preventivo_creato_id'))
    ch = open(R + '/netlify/functions/chat-gestionale.mjs').read(); lette.add(('chat', re.search(r"tabella:'incarichi_richieste', campi:'([^']+)'", ch).group(1)))
    ok(len(lette) >= 6, 'letture trovate', lette)
    for f, c in sorted(lette): s, e = sql(IO + f"select {c} from incarichi_richieste order by created_at desc"); ok(s and e.count('\n') == 0 and e, f'{f} legge: {c[:50]}', e)
    # le scritture vere
    ID = sql("select id from incarichi_richieste where professionista_id=1")[1]
    for q in [f"update incarichi_richieste set risposta='ok',onorario='1',risposta_at=now(),stato='risposta_inviata' where id='{ID}' returning id", f"update incarichi_richieste set visto_il=now() where id='{ID}' and visto_il is null returning id", f"update incarichi_richieste set stato='preventivo',preventivo_creato_id=gen_random_uuid() where id='{ID}' returning id"]:
        s, e = sql(IO + q); ok(s and e == ID, 'scrive: ' + q[27:60], e)
    s, e = sql(IO + f"update incarichi_richieste set email='ladro@x.it', token_cliente=gen_random_uuid(), chat_conv='c2', mandata_da=gen_random_uuid() where id='{ID}'")
    ok(sql(f"select email||token_cliente||chat_conv||coalesce(mandata_da::text,'') from incarichi_richieste where id='{ID}'")[1] == 'lia@c.it' + T + 'c1', 'email, codice e conversazione non si cambiano', e)
    ok(sql("set role anon; insert into incarichi_richieste(professionista_id,nome,email,telefono,contatto,documenti,chat_conv) values (1,'Eva','e@c.it','','email','{1/a.pdf}','c2')")[0], 'il cliente manda')
    ok(sql("select chat_conv is null and token_cliente is not null from incarichi_richieste where nome='Eva'")[1] == 't', 'nuova: codice suo, niente conversazione altrui')
    s, e = sql(f"set role service_role; update incarichi_richieste set chat_conv='c9', esito='parlato' where id='{ID}' returning token_cliente, chat_conv"); ok(e == T + '|c9', 'il server legge e scrive tutto', e)
    ok(sql(IO + "delete from incarichi_richieste where professionista_id=2 returning id")[1] == '', 'non cancella quelle degli altri'); ok(sql(IO + f"delete from incarichi_richieste where id='{ID}' returning id")[1] == ID, 'cancella la sua')
finally:
    subprocess.run(su(f"{B}pg_ctl -D {D}/d -m immediate stop >/dev/null")); subprocess.run(['rm', '-rf', D])
print(f'{ko} rosse su {n}' if ko else f'BANCO OK: {n} prove verdi'); sys.exit(1 if ko else 0)
