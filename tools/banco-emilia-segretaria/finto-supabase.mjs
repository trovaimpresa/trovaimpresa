// Finto supabase-js per ai-cantiere: utente valido, crediti finti. Le sole chiamate
// permesse sono quelle dei crediti; tutto il resto finisce in __SCRITTURE (deve restare vuoto).
globalThis.__SCRITTURE = globalThis.__SCRITTURE || [];
const RPC = { consume_ai_credit: { ok: true, log_id: 'finto', remaining: 99 }, settle_ai_usage: null, refund_ai_credit: null };
export function createClient() {
  return {
    auth: { getUser: async () => ({ data: { user: { id: 'u1' } }, error: null }) },
    rpc: async nome => { if (!(nome in RPC)) globalThis.__SCRITTURE.push('rpc ' + nome); return { data: RPC[nome] ?? null, error: null }; },
    from: nome => { globalThis.__SCRITTURE.push('from ' + nome); throw new Error('finto: ai-cantiere non deve toccare ' + nome); }
  };
}
