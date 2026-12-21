// Solo dentro il banco: ai-cantiere (Deno) importa supabase-js da esm.sh → qui diventa il finto.
const FINTO = new URL('./finto-supabase.mjs', import.meta.url).href;
export async function resolve(spec, ctx, next) {
  if (spec.startsWith('https://esm.sh/@supabase/supabase-js')) return { url: FINTO, shortCircuit: true };
  const r = await next(spec, ctx);
  return r.url.endsWith('/ai-cantiere/index.ts') ? { ...r, format: 'module-typescript' } : r;   // è TypeScript a moduli
}
