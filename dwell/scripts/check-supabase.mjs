// Run with: npm run check:db
import {readFileSync} from 'node:fs';
const env = Object.fromEntries(readFileSync(new URL('../.env', import.meta.url), 'utf8').split(/\r?\n/)
  .filter(l => l.includes('=') && !l.startsWith('#')).map(l => [l.slice(0, l.indexOf('=')).trim(), l.slice(l.indexOf('=') + 1).trim()]));
const url = env.VITE_SUPABASE_URL, key = env.VITE_SUPABASE_PUBLISHABLE_KEY;
const checks = [['Sign-in service', '/auth/v1/health'], ['Listings table', '/rest/v1/properties?select=id&limit=1']];
let ok = true;
for (const [name, path] of checks) {
  try {
    const r = await fetch(url + path, {headers: {apikey: key}});
    console.log(`${r.ok ? 'OK  ' : 'FAIL'} ${name} (${r.status})`);
    ok &&= r.ok;
  } catch (e) { console.log(`FAIL ${name}: ${e.message}`); ok = false; }
}
process.exitCode = ok ? 0 : 1;
