// Serves /trip/<id> with link-preview tags (WhatsApp, X, Slack...) for that trip, then the normal app.
// The single-page app's index.html is fetched from this deployment and the trip's title, dates, price and
// cover photo are written into its <head>. Uses only the public (anon) key; RLS shows open trips only.
const SITE = 'https://sanchari-app-tan.vercel.app';
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const SAMPLE = {
  'coorg-dec12': 'Homestay weekend: Abbey Falls and a coffee estate walk · Coorg', 'chikmagalur-dec12': 'Mullayanagiri sunrise ride and trek · Chikmagalur',
  'wayanad-dec19': 'Calm homestay weekend and Soochipara Falls · Wayanad', 'gokarna-dec19': 'Kudle to Paradise beach trek · Gokarna',
  'hampi-dec26': 'Ruins, sunsets and bouldering · Hampi', 'pondicherry-jan02': 'White Town walks, cafés and a sunrise · Pondicherry',
  'kodaikanal-jan09': 'Pine forests, Kodai lake and clear skies · Kodaikanal', 'coorg-jan16': "Riders' loop: Bhagamandala and Talacauvery · Coorg",
};

async function tripMeta(id) {
  const url = process.env.EXPO_PUBLIC_SUPABASE_URL, key = process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY;
  if (SAMPLE[id]) return { title: SAMPLE[id] + ' (sample trip)', description: 'A sample weekend trip on Sanchari. Small groups, verified hosts.' };
  if (!url || !key || !/^[0-9a-f-]{36}$/i.test(id)) return null;
  const r = await fetch(`${url}/rest/v1/trips?id=eq.${id}&select=title,destination,start_date,end_date,price_per_person_inr,photo_paths,description`, {
    headers: { apikey: key, Authorization: `Bearer ${key}` }, signal: AbortSignal.timeout(2500),
  });
  if (!r.ok) return null;
  const [t] = await r.json();
  if (!t) return null;
  const d = (s) => new Date(s + 'T00:00:00').toLocaleDateString('en-IN', { day: 'numeric', month: 'short' });
  return {
    title: `${t.title} · ${t.destination}`,
    description: `${d(t.start_date)} – ${d(t.end_date)} · ₹${Number(t.price_per_person_inr).toLocaleString('en-IN')} per person. ${t.description ?? 'A small group trip on Sanchari.'}`.slice(0, 200),
    image: t.photo_paths?.[0] ? `${url}/storage/v1/object/public/trip-media/${t.photo_paths[0].split('/').map(encodeURIComponent).join('/')}` : null,
  };
}

module.exports = async (req, res) => {
  const id = String(req.query.id || '').slice(0, 64);
  const host = req.headers['x-forwarded-host'] || req.headers.host;
  let html;
  try {
    html = await (await fetch(`https://${host}/index.html`, { signal: AbortSignal.timeout(2500) })).text();
  } catch {
    res.statusCode = 302; res.setHeader('Location', '/'); return res.end();
  }
  let meta = null;
  try { meta = await tripMeta(id); } catch {}
  if (meta) {
    const page = `${SITE}/trip/${encodeURIComponent(id)}`;
    const img = meta.image || `${SITE}/og.png`;
    const tags = {
      'og:title': meta.title, 'og:description': meta.description, 'og:url': page, 'og:image': img, 'og:type': 'article',
      'twitter:title': meta.title, 'twitter:description': meta.description, 'twitter:image': img,
    };
    for (const [k, v] of Object.entries(tags)) {
      const attr = k.startsWith('og:') ? 'property' : 'name';
      const re = new RegExp(`<meta ${attr}="${k.replace(':', '\\:')}" content="[^"]*"\\s*/?>`);
      const tag = `<meta ${attr}="${k}" content="${esc(v)}" />`;
      html = re.test(html) ? html.replace(re, tag) : html.replace('</head>', `${tag}\n</head>`);
    }
    if (meta.image) html = html.replace(/<meta property="og:image:(width|height)" content="[^"]*"\s*\/?>/g, '');
    html = html.replace(/<title>[^<]*<\/title>/, `<title>${esc(meta.title)} · Sanchari</title>`)
      .replace(/<meta name="description" content="[^"]*"\s*\/?>/, `<meta name="description" content="${esc(meta.description)}" />`)
      .replace(/<link rel="canonical" href="[^"]*"\s*\/?>/, `<link rel="canonical" href="${page}" />`);
  }
  res.setHeader('Content-Type', 'text/html; charset=utf-8');
  res.setHeader('Cache-Control', 'public, max-age=0, s-maxage=300, stale-while-revalidate=600');
  res.end(html);
};
