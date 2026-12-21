// Sostituisce @supabase/supabase-js col finto dell'app operaio, solo dentro il banco.
const FINTO = new URL('./finto-supabase.mjs', import.meta.url).href;
export async function resolve(spec, ctx, next) {
  if (spec === '@supabase/supabase-js') return { url: FINTO, shortCircuit: true };
  return next(spec, ctx);
}
