/* Klarvy-servern – en Cloudflare Worker med två uppgifter:

   1. /box/<id>  Spegling från telefonen till datorn. Telefonen lägger en krypterad kopia här,
                 datorn hämtar den. Servern kan inte läsa innehållet: nyckeln finns bara i telefonen
                 och datorn (den delas via QR-koden). Gratis för alla användare.
   2. /ai        AI-läsning för Klarvy Plus. Appen skickar maskerad text (aldrig bilder) och får tillbaka
                 de fält som står i pappret. API-nyckeln finns bara här, som en hemlighet.

   Inget loggas. Inställningar i Cloudflare, inte i koden:
     ANTHROPIC_API_KEY  hemlighet, nyckel från platform.claude.com med låg månadsgräns
     ALLOWED_ORIGIN     t.ex. https://visualsbypontus.github.io
     BOX                KV-namnrymd för speglingen
     LIMIT (valfri)     Rate Limiting-bindning, t.ex. 60 anrop per minut per IP
     PLUS_CODES         hemlighet, kommaseparerade Plus-koder. Utan giltig kod svarar /ai inte,
                        så AI kostar ingenting förrän du delar ut koder.
*/
const MODEL = 'claude-haiku-5-5';
const BOX_TTL = 60 * 60 * 24 * 90;           // en låda som inte uppdateras på 90 dagar försvinner
const BOX_MAX = 8 * 1024 * 1024;             // högst 8 MB krypterad data per telefon
const SYSTEM = `Du läser text från svenska papper som en skogsägare har fotat: servicekvitton, fakturor, avtal, virkesredovisningar och skogsbruksplaner.
Texten kommer från textigenkänning och kan innehålla stavfel och trasiga rader.
Fyll bara i fält som tydligt står i texten. Gissa aldrig. Lämna fältet som null om du är osäker.
Datum skrivs ÅÅÅÅ-MM-DD. Belopp och tal skrivs som tal utan enhet och utan mellanslag.
Delar av texten kan vara ersatta med [borttaget]. Försök inte återskapa dem.
För skogsbruksplaner: lista varje avdelning i rows med nummer eller namn, areal i hektar, ålder i år och huvudträdslag (gran, tall, lov eller bland).
Notes: högst fyra korta meningar på svenska om sådant ägaren bör lägga märke till, till exempel uppsägningstid eller nästa service. Inga råd om skatt eller juridik.`;

const json = (obj, status, headers) => new Response(JSON.stringify(obj), { status, headers: { ...headers, 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' } });

export default {
  async fetch(req, env) {
    const url = new URL(req.url);
    const origin = req.headers.get('Origin') || '';
    const okOrigin = origin === env.ALLOWED_ORIGIN;
    const cors = { 'Access-Control-Allow-Origin': env.ALLOWED_ORIGIN, 'Access-Control-Allow-Methods': 'GET, PUT, POST, DELETE, OPTIONS', 'Access-Control-Allow-Headers': 'Content-Type, X-Klarvy-Plus', 'Access-Control-Max-Age': '86400', Vary: 'Origin' };
    if (req.method === 'OPTIONS') return new Response(null, { status: okOrigin ? 204 : 403, headers: cors });
    if (!okOrigin) return json({ error: 'forbidden' }, 403, cors);
    if (env.LIMIT) { const { success } = await env.LIMIT.limit({ key: req.headers.get('CF-Connecting-IP') || 'okand' }); if (!success) return json({ error: 'för många anrop' }, 429, cors); }

    /* ---------- spegling ---------- */
    const m = url.pathname.match(/^\/box\/([A-Za-z0-9_-]{16,64})$/);
    if (m) {
      const id = m[1];
      if (req.method === 'GET') { const v = await env.BOX.get(id); return v == null ? json({ error: 'saknas' }, 404, cors) : new Response(v, { headers: { ...cors, 'Content-Type': 'text/plain', 'Cache-Control': 'no-store' } }); }
      if (req.method === 'PUT') {
        const body = await req.text();
        if (body.length > BOX_MAX) return json({ error: 'för stor' }, 413, cors);
        try { const o = JSON.parse(body); if (o.v !== 1 || typeof o.iv !== 'string' || typeof o.ct !== 'string') throw 0; } catch { return json({ error: 'fel format' }, 400, cors); }
        await env.BOX.put(id, body, { expirationTtl: BOX_TTL });
        return json({ ok: true }, 200, cors);
      }
      if (req.method === 'DELETE') { await env.BOX.delete(id); return json({ ok: true }, 200, cors); }
      return json({ error: 'metod' }, 405, cors);
    }

    /* ---------- AI-läsning ---------- */
    if (url.pathname === '/ai' && req.method === 'POST') {
      const codes = String(env.PLUS_CODES || '').split(',').map((c) => c.trim().toUpperCase()).filter(Boolean);
      const code = String(req.headers.get('X-Klarvy-Plus') || '').trim().toUpperCase();
      if (!code || !codes.includes(code)) return json({ error: 'Plus krävs' }, 402, cors);
      let body; try { body = await req.json(); } catch { return json({ error: 'fel format' }, 400, cors); }
      const text = String(body.text || '').slice(0, 24000);
      const plan = body.type === 'plan';
      const fields = Array.isArray(body.fields) ? body.fields.slice(0, 30).filter((f) => f && /^[a-zA-Z]{1,20}$/.test(f.k)) : [];
      if (!text.trim() || (!fields.length && !plan)) return json({ fields: {}, notes: [] }, 200, cors);
      const props = {};
      for (const f of fields) {
        const label = String(f.l || f.k).slice(0, 60) + (f.t === 'date' ? ' (ÅÅÅÅ-MM-DD)' : '');
        if (f.t === 'num') props[f.k] = { type: ['number', 'null'], description: label };
        else if (Array.isArray(f.o)) props[f.k] = { type: ['string', 'null'], enum: [...f.o.map(String).slice(0, 40), null], description: label };
        else props[f.k] = { type: ['string', 'null'], description: label };
      }
      const schema = { type: 'object', properties: { fields: { type: 'object', properties: props }, notes: { type: 'array', items: { type: 'string' }, maxItems: 4 } }, required: ['fields'] };
      if (plan) schema.properties.rows = { type: 'array', maxItems: 120, items: { type: 'object', properties: { namn: { type: 'string', description: 'Avdelningens nummer eller namn, t.ex. Avd 4' }, ha: { type: ['number', 'null'] }, age: { type: ['number', 'null'] }, sp: { type: 'string', enum: ['gran', 'tall', 'lov', 'bland'] } }, required: ['namn'] } };
      const user = `Typ av papper: ${String(body.type || '').slice(0, 20)}. Kategori: ${String(body.cat || '').slice(0, 20)}. Dagens datum: ${String(body.today || '').slice(0, 10)}.\n\nText från pappret:\n"""\n${text}\n"""`;
      const r = await fetch('https://api.anthropic.com/v1/messages', {
        method: 'POST',
        headers: { 'x-api-key': env.ANTHROPIC_API_KEY, 'anthropic-version': '2023-06-01', 'content-type': 'application/json' },
        body: JSON.stringify({ model: MODEL, max_tokens: plan ? 6000 : 800, system: SYSTEM, tools: [{ name: 'svar', description: 'Det som hittades i pappret.', input_schema: schema }], tool_choice: { type: 'tool', name: 'svar' }, messages: [{ role: 'user', content: user }] })
      });
      if (!r.ok) return json({ error: 'AI-tjänsten svarade ' + r.status }, 502, cors);
      const out = await r.json();
      const use = (out.content || []).find((c) => c.type === 'tool_use');
      const res = use && use.input ? use.input : {};
      return json({ fields: res.fields || {}, rows: Array.isArray(res.rows) ? res.rows : undefined, notes: Array.isArray(res.notes) ? res.notes.slice(0, 4) : [] }, 200, cors);
    }
    return json({ error: 'okänd adress' }, 404, cors);
  }
};
