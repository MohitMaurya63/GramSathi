const GovernmentScheme = require('../models/GovernmentScheme');

const WIKI_SCHEMES_API =
  'https://en.wikipedia.org/w/api.php?action=parse&page=List_of_schemes_of_the_government_of_India&prop=wikitext&format=json';

const cleanWikiText = (raw = '') => {
  return String(raw)
    .replace(/<ref[^>]*>[\s\S]*?<\/ref>/gi, '')
    .replace(/<ref[^>]*\/>/gi, '')
    .replace(/\{\{INRConvert\|([^|}]+)(?:\|([^|}]+))?[^}]*\}\}/gi, (_, amt, unit) =>
      `₹${amt}${unit === 'c' ? ' Crore' : unit === 'l' ? ' Lakh' : ''}`
    )
    .replace(/\{\{Lang\|[^|}]+\|([^}]+)\}\}/gi, '$1')
    .replace(/\{\{small\|([^}]+)\}\}/gi, '($1)')
    .replace(/\{\{[^}]*\}\}/g, '')
    .replace(/\[\[([^|\]]+)\|([^\]]+)\]\]/g, '$2')
    .replace(/\[\[([^\]]+)\]\]/g, '$1')
    .replace(/<br\s*\/?>/gi, ' ')
    .replace(/<[^>]+>/g, ' ')
    .replace(/\(\s*\)/g, '')
    .replace(/\s+/g, ' ')
    .trim();
};

const parseSchemeRows = (wikitext) => {
  const rows = wikitext.split(/\n\|-\s*\n/);
  const parsed = [];
  const seenTitles = new Set();

  for (const row of rows) {
    if (!row.trim().startsWith('!')) continue;

    const govUrlMatch = row.match(/https?:\/\/[^\s|<}\]]+\.(?:gov|nic)\.in[^\s|<}\]]*/i);

    // Split by newline cell markers first, then expand inline || or !! separators
    const rawLines = row.split(/\n(?=[!|])/);
    const cells = [];
    for (const line of rawLines) {
      const stripped = line.replace(/^[!|]\s*/, '');
      const parts = stripped.split(/\s*(?:\|\||!!)\s*/);
      for (const p of parts) {
        const cleaned = p.trim();
        if (cleaned) cells.push(cleaned);
      }
    }

    if (cells.length < 4) continue;

    // First cell is Scheme name; strip attribute prefix if present (e.g. scope="row" | Name)
    const rawTitleCell = cells[0].replace(/^[^|\[]*scope\s*=[^|]*\|\s*/i, '');
    const wikiLinkMatch = rawTitleCell.match(/\[\[([^|\]]+)/);
    let title = cleanWikiText(rawTitleCell)
      .replace(/^[^a-zA-Z0-9]+/, '')
      .trim();

    if (!title || title.length < 4 || /^(scheme|name|title)$/i.test(title)) continue;
    if (seenTitles.has(title.toLowerCase())) continue;

    // Extract sector (usually second-to-last cell) and description (last cell)
    const sectorRaw = cells.length >= 2 ? cleanWikiText(cells[cells.length - 2]) : '';
    const descRaw = cleanWikiText(cells[cells.length - 1]);

    if (!descRaw || descRaw.length < 25) continue;

    const combined = `${title} ${sectorRaw} ${descRaw}`;
    const isRuralRelevant =
      /agri|rural|farm|kisan|krishi|water|solar|energy|employ|hous|health|welfare|bank|insurance|village|gram|crop|irrigation|panchayat|dairy|fish|soil|fertilizer|seed/i.test(
        combined
      );
    if (!isRuralRelevant) continue;

    seenTitles.add(title.toLowerCase());

    const sector = sectorRaw && sectorRaw.length < 60 && !/^\d{4}$/.test(sectorRaw)
      ? sectorRaw
      : 'Rural & Citizen Welfare';

    const wikiUrl = wikiLinkMatch
      ? `https://en.wikipedia.org/wiki/${encodeURIComponent(wikiLinkMatch[1].replace(/ /g, '_'))}`
      : 'https://www.myscheme.gov.in';

    const firstSentence = descRaw.split(/(?<=\.)\s+/)[0] || descRaw;

    parsed.push({
      title: title.slice(0, 140),
      department: `Govt. of India — ${sector}`.slice(0, 100),
      description: descRaw.slice(0, 600),
      eligibility: /farmer|kisan|agri|crop/i.test(combined)
        ? 'Eligible Indian farmers & rural landholders as per Government of India scheme norms.'
        : 'Eligible Indian rural citizens & households as per Government of India scheme norms.',
      benefits: firstSentence.slice(0, 220),
      applicationLink: govUrlMatch ? govUrlMatch[0] : wikiUrl,
      status: 'active',
      isFeatured: /agri|farm|kisan|rural|water|solar/i.test(combined)
    });

    if (parsed.length >= 30) break;
  }

  return parsed;
};

exports.fetchLiveSchemesFromAPI = async () => {
  const response = await fetch(WIKI_SCHEMES_API, {
    headers: {
      'User-Agent': 'GramSathiApp/1.0 (https://gramsathi.in)',
      Accept: 'application/json'
    }
  });

  if (!response.ok) {
    throw new Error(`Live Schemes API returned HTTP ${response.status}`);
  }

  const json = await response.json();
  const wikitext = json?.parse?.wikitext?.['*'];
  if (!wikitext) {
    throw new Error('Live Schemes API returned empty payload');
  }

  return parseSchemeRows(wikitext);
};

exports.syncLiveSchemes = async ({ replaceOld = false } = {}) => {
  console.log('[SchemeSyncService] Fetching live Government of India schemes from free public API...');
  const liveSchemes = await exports.fetchLiveSchemesFromAPI();

  if (!liveSchemes.length) {
    throw new Error('No schemes parsed from live public API');
  }

  if (replaceOld) {
    // Remove previously hardcoded seed titles if requested
    const oldSeedTitles = [
      'PM Kisan Samman Nidhi (PM-KISAN)',
      'Pradhan Mantri Fasal Bima Yojana (PMFBY)',
      'Pradhan Mantri Krishi Sinchayee Yojana (PMKSY)',
      'PM Kusum Solar Pump Scheme',
      'UP Agriculture Machinery Subsidy Scheme',
      'Sub-Mission on Agricultural Mechanization (SMAM)'
    ];
    await GovernmentScheme.deleteMany({ title: { $in: oldSeedTitles } });
  }

  let upsertedCount = 0;
  for (const item of liveSchemes) {
    await GovernmentScheme.findOneAndUpdate(
      { title: item.title },
      { $set: item },
      { upsert: true, new: true, setDefaultsOnInsert: true }
    );
    upsertedCount += 1;
  }

  console.log(`[SchemeSyncService] Synced ${upsertedCount} live schemes into MongoDB.`);
  return { syncedCount: upsertedCount, schemes: liveSchemes };
};

exports.syncIfEmpty = async () => {
  try {
    const count = await GovernmentScheme.countDocuments();
    if (count === 0) {
      await exports.syncLiveSchemes();
    }
  } catch (err) {
    console.error('[SchemeSyncService] Initial live sync skipped/failed:', err.message);
  }
};
