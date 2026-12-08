const axios = require('axios');
const asyncHandler = require('../utils/asyncHandler');

// In-memory cache for live news (5 mins TTL)
const newsCache = new Map();
const CACHE_TTL = 5 * 60 * 1000;

const decodeEntities = (str = '') =>
  String(str)
    .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/gi, '$1')
    .replace(/&amp;/g, '&')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/<[^>]+>/g, ' ')
    .replace(/\s{2,}/g, ' ')
    .trim();

const extractBingTargetUrl = (rawLink = '') => {
  const clean = decodeEntities(rawLink);
  try {
    const u = new URL(clean);
    const target = u.searchParams.get('url');
    return target || clean;
  } catch {
    return clean || '#';
  }
};

const parseBingNewsRss = (xmlText, districtName) => {
  const items = [];
  const itemRegex = /<item>[\s\S]*?<\/item>/gi;
  const matches = xmlText.match(itemRegex) || [];

  matches.forEach((itemXml) => {
    const titleMatch = itemXml.match(/<title>([\s\S]*?)<\/title>/i);
    const linkMatch = itemXml.match(/<link>([\s\S]*?)<\/link>/i);
    const descMatch = itemXml.match(/<description>([\s\S]*?)<\/description>/i);
    const pubDateMatch = itemXml.match(/<pubDate>([\s\S]*?)<\/pubDate>/i);
    const sourceMatch = itemXml.match(/<News:Source>([\s\S]*?)<\/News:Source>/i) || itemXml.match(/<source[^>]*>([\s\S]*?)<\/source>/i);
    const imageMatch =
      itemXml.match(/<News:Image>([\s\S]*?)<\/News:Image>/i) ||
      itemXml.match(/<media:thumbnail[^>]+url=["']([^"']+)["']/i) ||
      itemXml.match(/<media:content[^>]+url=["']([^"']+)["']/i);

    const title = titleMatch ? decodeEntities(titleMatch[1]) : '';
    const rawImage = imageMatch ? decodeEntities(imageMatch[1]) : '';
    const imageUrl = rawImage ? rawImage.replace(/^http:\/\//i, 'https://') : '';

    // Strictly require both a real headline and a real article image (zero fallback/hardcoded images)
    if (!title || !imageUrl) return;

    const link = linkMatch ? extractBingTargetUrl(linkMatch[1]) : '#';
    const description = descMatch ? decodeEntities(descMatch[1]) : '';
    const pubDateStr = pubDateMatch ? pubDateMatch[1].trim() : '';
    const source = sourceMatch ? decodeEntities(sourceMatch[1]) : 'Live News';

    const pubDate = pubDateStr ? new Date(pubDateStr) : new Date();
    const timestamp = isNaN(pubDate.getTime()) ? 0 : pubDate.getTime();
    const formattedDate = isNaN(pubDate.getTime())
      ? 'Recent'
      : pubDate.toLocaleDateString('en-IN', { day: 'numeric', month: 'short' });

    items.push({
      title,
      description,
      link,
      source,
      time: formattedDate,
      pubDate: pubDateStr,
      timestamp,
      imageUrl,
      district: districtName,
    });
  });

  // Sort strictly newest-first
  items.sort((a, b) => b.timestamp - a.timestamp);
  return items;
};

const fetchBingRss = async (searchText, districtName) => {
  const rssUrl = `https://www.bing.com/news/search?q=${encodeURIComponent(searchText)}&format=rss&setlang=hi&qft=sortbydate%3d%221%22`;
  const response = await axios.get(rssUrl, {
    timeout: 6000,
    headers: { 'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64)' },
  });
  return parseBingNewsRss(response.data, districtName);
};

exports.getLiveDistrictNews = asyncHandler(async (req, res) => {
  const district = (req.query.district || '').trim();
  const state = (req.query.state || '').trim();
  const limit = parseInt(req.query.limit, 10) || 20;

  if (!district && !state) {
    return res.status(200).json({ success: true, district: '', source: 'bing_news_rss', data: [] });
  }

  const locationTerm = [district, state].filter(Boolean).join(' ');
  const cacheKey = `bing_news_24h_${locationTerm.toLowerCase()}_${limit}`;

  if (newsCache.has(cacheKey)) {
    const cached = newsCache.get(cacheKey);
    if (Date.now() - cached.timestamp < CACHE_TTL) {
      return res.status(200).json({
        success: true,
        district: district || state,
        source: 'cache',
        data: cached.data,
      });
    }
  }

  try {
    const now = Date.now();
    const last24h = now - 24 * 60 * 60 * 1000;
    const last48h = now - 48 * 60 * 60 * 1000;

    const queries = [
      { q: locationTerm, label: district || state },
      ...(state && district ? [{ q: `${state} news`, label: state }] : []),
      { q: `${state || 'India'} latest hindi news`, label: state || 'India' },
    ];

    const batches = await Promise.all(
      queries.map((item) => fetchBingRss(item.q, item.label).catch(() => []))
    );

    const seen = new Set();
    const fresh24h = [];
    const fresh48h = [];

    batches.flat().forEach((item) => {
      const key = item.title.toLowerCase();
      if (seen.has(key)) return;
      seen.add(key);
      if (item.timestamp >= last24h) fresh24h.push(item);
      else if (item.timestamp >= last48h) fresh48h.push(item);
    });

    fresh24h.sort((a, b) => b.timestamp - a.timestamp);
    fresh48h.sort((a, b) => b.timestamp - a.timestamp);

    const combined = fresh24h.length >= Math.min(limit, 8)
      ? fresh24h
      : [...fresh24h, ...fresh48h];

    const finalItems = combined.slice(0, limit);
    if (finalItems.length > 0) {
      newsCache.set(cacheKey, { data: finalItems, timestamp: Date.now() });
    }

    res.status(200).json({
      success: true,
      district: district || state,
      source: 'bing_news_rss_live_24h',
      data: finalItems,
    });
  } catch (err) {
    console.warn(`Failed to fetch live news for ${locationTerm}:`, err.message);
    res.status(200).json({
      success: true,
      district: district || state,
      source: 'bing_news_rss_error',
      data: [],
    });
  }
});
