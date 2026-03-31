import { useState, useEffect } from 'react';
import * as veloloAPI from '../services/velolo';
import * as dotdramaAPI from '../services/api';
import * as microdramaAPI from '../services/microdrama';
import * as stardusttvAPI from '../services/stardusttv';
import * as snackshortAPI from '../services/snackshort';
import * as starshortAPI from '../services/starshort';
import * as flickreelsAPI from '../services/flickreels';
import * as hishortAPI from '../services/hishort';
import * as viglooAPI from '../services/vigloo';

export const useDramaData = (dramaId = null, options = {}, platform = 'all') => {
  const [data, setData] = useState(dramaId ? null : []);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const toArray = (r) => {
    if (!r) return [];
    if (Array.isArray(r)) return r;
    const core = r.data || r.dgiv || r.result || r;
    if (Array.isArray(core)) return core;
    if (core && typeof core === 'object') {
      // Handle Vigloo / others with 'payloads'
      if (Array.isArray(core.payloads)) return core.payloads;
      // Handle SnackShort double-nested: { data: { code, data: [...] } }
      if (core.data && typeof core.data === 'object' && Array.isArray(core.data.data)) return core.data.data;
      if (core.data && Array.isArray(core.data)) return core.data;
      const keys = ['popular', 'rows', 'list', 'lint', 'items', 'banner', 'hot', 'latest', 'hits', 'episodes', 'episodeInfo', 'chapters', 'ebeer', 'dramas', 'book', 'payloads'];
      for (const key of keys) {
        if (Array.isArray(core[key])) return core[key];
        if (core[key] && typeof core[key] === 'object') {
            const sub = core[key].rows || core[key].list || core[key].items || core[key].episodes || core[key].data || [];
            if (Array.isArray(sub)) return sub;
        }
      }
    }
    return [];
  };

  const normalizeViglooItem = (item) => {
    if (!item) return item;
    const p = item.program || item;
    const thumb = p.thumbnails?.[0]?.url || p.thumbnail_v || p.thumbnail;
    
    return {
      ...item,
      id: p.id,
      title: p.title,
      name: p.title,
      cover: thumb,
      poster: thumb,
      episode: p.episodeCount,
      chaptersCount: p.episodeCount,
      synopsis: p.description || p.introduction,
      lang: p.language || p.captionLanguages?.[0], 
      rating_val: p.rating
    };
  };

  // Flatten SnackShort's nested {book, chapter, play_url} structure into a flat drama object
  const normalizeSnackItem = (item) => {
    if (!item || !item.book) return item;
    const b = item.book;
    return {
      ...item,
      id: b.book_id,
      book_id: b.book_id,
      title: b.book_name,
      name: b.book_name,
      cover: b.image || b.horizontalImage,
      poster: b.image || b.horizontalImage,
      episode: b.chapters || b.onlineChapter,
      chaptersCount: b.chapters || b.onlineChapter,
      synopsis: b.introduce,
    };
  };

  useEffect(() => {
    const fetchData = async () => {
      setLoading(true);
      try {
        if (dramaId) {
          const [idPrefix, actualId] = dramaId.toString().includes('-') ? dramaId.split('-') : [null, dramaId];
          const activePlatform = idPrefix || (platform !== 'all' ? platform : 'velolo');
          let res;

          switch (activePlatform) {
            case 'dotdrama': res = await dotdramaAPI.getDramaDetail(actualId); break;
            case 'microdrama': res = await microdramaAPI.getDramaDetail(actualId, options.lang); break;
            case 'stardusttv': res = await stardusttvAPI.getDramaDetail(actualId, options.lang); break;
            case 'snackshort': {
              const [dRes, eRes] = await Promise.all([
                snackshortAPI.getDramaDetail(actualId, options.lang).catch(() => ({})),
                snackshortAPI.getSnackEpisodes(actualId, options.lang).catch(() => ({}))
              ]);
              const meta = dRes.data?.data || dRes.data || dRes;
              let episodeList = toArray(eRes);
              if (eRes?.data?.data && Array.isArray(eRes.data.data)) episodeList = eRes.data.data;
              else if (eRes?.data && Array.isArray(eRes.data)) episodeList = eRes.data;
              res = { ...meta, episodes: episodeList };
              break;
            }
            case 'starshort': {
              const [dRes, eRes] = await Promise.all([
                starshortAPI.getDramaDetail(actualId, options.lang).catch(() => ({})),
                starshortAPI.getEpisodes(actualId, options.lang).catch(() => ({}))
              ]);
              const meta = dRes.data || dRes.drama || dRes;
              const episodeList = toArray(eRes);
              res = { ...meta, episodes: episodeList };
              break;
            }
            case 'flickreels': res = await flickreelsAPI.getDramaDetail(actualId, options.lang); break;
            case 'hishort': res = await hishortAPI.getHiDetail(actualId); break;
            case 'vigloo': {
              const detail = await viglooAPI.getViglooDetail(actualId, options.lang);
              res = detail;
              const program = detail.drama || detail.program || detail;
              const seasonId = program.seasons?.[0]?.id || program.seasonId;
              if (seasonId) {
                const epRes = await viglooAPI.getViglooEpisodes(actualId, seasonId, options.lang);
                if (epRes && (epRes.payloads || epRes.data)) {
                  res.episodes = epRes.payloads || epRes.data;
                }
              }
              break;
            }
            default: res = await veloloAPI.getDramaDetail(actualId, options.lang);
          }

          setData(res.data || res.dgiv || res);
        } else {
          const targetPlatform = options.platform || platform;
          const pageNum = options.page || 1;
          const itemsPerPage = 80;
          const fetchOptions = { ...options, limit: itemsPerPage, page: pageNum };
          const langIdNum = options.lang === 'id' ? 4 : 3;

          if (targetPlatform === 'all' || options.q) {
            // Fetch multiple pages in parallel from paginated APIs for maximum content volume
            const p2 = pageNum + 1;
            const p3 = pageNum + 2;

            const fetchSets = [
              // Velolo – 3 pages
              veloloAPI.getDramas({ ...fetchOptions, page: pageNum }),
              veloloAPI.getDramas({ ...fetchOptions, page: p2 }).catch(() => ({})),
              veloloAPI.getDramas({ ...fetchOptions, page: p3 }).catch(() => ({})),
              // DotDrama – 3 pages
              dotdramaAPI.getTrendingDramas({ ...fetchOptions, page: pageNum }),
              dotdramaAPI.getTrendingDramas({ ...fetchOptions, page: p2 }).catch(() => ({})),
              dotdramaAPI.getTrendingDramas({ ...fetchOptions, page: p3 }).catch(() => ({})),
              // MicroDrama – 3 pages
              (options.q ? microdramaAPI.searchMicroDramas(options.q, options.lang) : microdramaAPI.getMicroDramas({ ...fetchOptions, page: pageNum })),
              microdramaAPI.getMicroDramas({ ...fetchOptions, page: p2 }).catch(() => ({})),
              microdramaAPI.getMicroDramas({ ...fetchOptions, page: p3 }).catch(() => ({})),
              // StardustTV
              stardusttvAPI.getTrendingDramas(options.lang),
              // SnackShort – 3 pages
              snackshortAPI.getSnackBrowsing(options.lang, pageNum, itemsPerPage),
              snackshortAPI.getSnackBrowsing(options.lang, p2, itemsPerPage).catch(() => ({})),
              snackshortAPI.getSnackBrowsing(options.lang, p3, itemsPerPage).catch(() => ({})),
              // StarShort
              (options.q ? starshortAPI.getStarSearch(options.q, langIdNum) : starshortAPI.getStarDramas(langIdNum)),
              // FlickReels
              flickreelsAPI.getFlickHotRank(options.lang),
              // HiShort
              (options.q ? hishortAPI.getHiSearch(options.q) : hishortAPI.getHiHome()),
              // Vigloo – 3 batches
              (options.q ? viglooAPI.getViglooSearch(options.q, options.lang) : viglooAPI.getViglooBrowse(options.lang, 'POPULAR', 40, 0)),
              viglooAPI.getViglooBrowse(options.lang, 'POPULAR', 40, 40).catch(() => ({})),
              viglooAPI.getViglooBrowse(options.lang, 'LATEST', 40, 0).catch(() => ({})),
            ];

            const fetchPlatformMap = [
              'velolo','velolo','velolo',
              'dotdrama','dotdrama','dotdrama',
              'microdrama','microdrama','microdrama',
              'stardusttv',
              'snackshort','snackshort','snackshort',
              'starshort',
              'flickreels',
              'hishort',
              'vigloo','vigloo','vigloo'
            ];

            const results = await Promise.allSettled(fetchSets);

            let combined = [];
            results.forEach((r, idx) => {
              if (r.status === 'fulfilled') {
                let list = toArray(r.value);
                const plat = fetchPlatformMap[idx];
                // Normalize SnackShort nested structure
                if (plat === 'snackshort') {
                  list = list.map(normalizeSnackItem);
                }
                if (plat === 'vigloo') {
                  list = list.map(normalizeViglooItem);
                }
                combined = [...combined, ...list.map((item, i) => {
                  const id = item.id || item.dcup || item.bookId || item.playletId || item.dramaId || item.slug || item.book_id || item.playlet_id || item.video_id || `gen-${idx}-${i}`;
                  return { ...item, _platform: plat, _id: `${plat}-${id}` };
                })];
              }
            });

            const seen = new Set();
            combined = combined.filter(item => {
              if (seen.has(item._id)) return false;
              seen.add(item._id);
              
              // Language filtering: skip content if browsing in Indonesian/English
              if (options.lang === 'id') {
                const itemLang = (item.lang || item.language || item.langName || item.languageName || "").toLowerCase();
                const titleToTest = (item.name || item.nseri || item.title || item.bookName || "").toLowerCase();
                
                // If it's explicitly English, skip it
                if (itemLang === 'en' || itemLang.includes('english')) return false;
                
                // If it's explicitly Indonesian, keep it
                if (itemLang === 'id' || itemLang.includes('indonesian') || itemLang.includes('indo')) return true;

                // Special handling for Vigloo: many titles are English even if they have ID subs, 
                // but let's filter purely English ones if we're in ID mode and the lang is 'en'
                if (item._platform === 'vigloo' && itemLang === 'en') return false;

                // Heuristic for platforms without reliable language fields (HiShort, etc)
                if (item._platform === 'hishort' || !itemLang) {
                  const engWordsList = /\b(the|of|and|in|to|a|is|for|with|my|you|your|love|wife|husband|billionaire|ceo|boss|mr|mrs|miss|obsessed|fall|truth|romance|night|nights|winter|summer|spring|autumn|passionate|military|governor|unheard|unspoken|alpha|vampire|werewolf|secret|baby|revenge|contract|marriage|divorce|pregnant|dr|doctor|sweet|crazy|after|reborn|return|fake|real)\b/i;
                  if (engWordsList.test(titleToTest)) return false;
                }
              }

              const title = (item.name || item.nseri || item.title || item.bookName || "").toLowerCase();
              if (options.q && !title.includes(options.q.toLowerCase())) {
                if (!item._id.toLowerCase().includes(options.q.toLowerCase())) return false;
              }
              return true;
            });
            setData(combined.sort(() => Math.random() - 0.5));
          } else {
            // For single platform: fetch 3 pages in parallel for volume
            const p2 = pageNum + 1;
            const p3 = pageNum + 2;

            let fetchBatch;
            switch(targetPlatform) {
              case 'dotdrama':
                fetchBatch = await Promise.allSettled([
                  dotdramaAPI.getTrendingDramas({ ...fetchOptions, page: pageNum }),
                  dotdramaAPI.getTrendingDramas({ ...fetchOptions, page: p2 }).catch(() => ({})),
                  dotdramaAPI.getTrendingDramas({ ...fetchOptions, page: p3 }).catch(() => ({})),
                ]);
                break;
              case 'microdrama':
                fetchBatch = await Promise.allSettled([
                  microdramaAPI.getMicroDramas({ ...fetchOptions, page: pageNum }),
                  microdramaAPI.getMicroDramas({ ...fetchOptions, page: p2 }).catch(() => ({})),
                  microdramaAPI.getMicroDramas({ ...fetchOptions, page: p3 }).catch(() => ({})),
                ]);
                break;
              case 'snackshort':
                fetchBatch = await Promise.allSettled([
                  snackshortAPI.getSnackBrowsing(options.lang, pageNum, itemsPerPage),
                  snackshortAPI.getSnackBrowsing(options.lang, p2, itemsPerPage).catch(() => ({})),
                  snackshortAPI.getSnackBrowsing(options.lang, p3, itemsPerPage).catch(() => ({})),
                ]);
                break;
              case 'flickreels':
                fetchBatch = await Promise.allSettled([
                  flickreelsAPI.getFlickHotRank(options.lang),
                  flickreelsAPI.getFlickForYou(pageNum, options.lang).catch(() => ({})),
                  flickreelsAPI.getFlickForYou(p2, options.lang).catch(() => ({})),
                ]);
                break;
              case 'vigloo':
                fetchBatch = await Promise.allSettled([
                  (options.q ? viglooAPI.getViglooSearch(options.q, options.lang, itemsPerPage, (pageNum - 1) * itemsPerPage) : viglooAPI.getViglooBrowse(options.lang, 'POPULAR', itemsPerPage, (pageNum - 1) * itemsPerPage)),
                  viglooAPI.getViglooBrowse(options.lang, 'POPULAR', itemsPerPage, (p2 - 1) * itemsPerPage).catch(() => ({})),
                  viglooAPI.getViglooBrowse(options.lang, 'POPULAR', itemsPerPage, (p3 - 1) * itemsPerPage).catch(() => ({})),
                ]);
                break;
              default: {
                // velolo, starshort, stardusttv, hishort
                const singleFetches = {
                  velolo: () => Promise.allSettled([
                    veloloAPI.getDramas({ ...fetchOptions, page: pageNum }),
                    veloloAPI.getDramas({ ...fetchOptions, page: p2 }).catch(() => ({})),
                    veloloAPI.getDramas({ ...fetchOptions, page: p3 }).catch(() => ({})),
                  ]),
                  starshort: () => Promise.allSettled([starshortAPI.getStarDramas(langIdNum)]),
                  stardusttv: () => Promise.allSettled([stardusttvAPI.getTrendingDramas(options.lang)]),
                  hishort: () => Promise.allSettled([hishortAPI.getHiHome()]),
                };
                fetchBatch = await (singleFetches[targetPlatform] || singleFetches.velolo)();
              }
            }

            let clean = [];
            for (const r of fetchBatch) {
              if (r.status === 'fulfilled') {
                let batch = toArray(r.value);
                if (targetPlatform === 'snackshort') batch = batch.map(normalizeSnackItem);
                if (targetPlatform === 'vigloo') batch = batch.map(normalizeViglooItem);
                clean = [...clean, ...batch];
              }
            }

            const seenIds = new Set();
            const filtered = clean.filter(item => {
              const rawId = item.id || item.dcup || item.bookId || item.playletId || item.dramaId || item.slug || item.book_id || item.playlet_id || item.video_id;
              if (!rawId || seenIds.has(String(rawId))) return false;
              seenIds.add(String(rawId));

                // Language filtering
                if (options.lang === 'id') {
                  const itemLang = (item.lang || item.language || item.langName || item.languageName || "").toLowerCase();
                  const titleToTest = (item.name || item.nseri || item.title || item.bookName || "").toLowerCase();
                  
                  // If it's explicitly English, skip it
                  if (itemLang === 'en' || itemLang.includes('english')) return false;

                  // If it's explicitly Indonesian, keep it
                  if (itemLang === 'id' || itemLang.includes('indonesian') || itemLang.includes('indo')) return true;

                  // Special handling for Vigloo: filter 'en' if in 'id' mode
                  if (item._platform === 'vigloo' && itemLang === 'en') return false;

                  if (targetPlatform === 'hishort' || !itemLang) {
                    const engWordsList = /\b(the|of|and|in|to|a|is|for|with|my|you|your|love|wife|husband|billionaire|ceo|boss|mr|mrs|miss|obsessed|fall|truth|romance|night|nights|winter|summer|spring|autumn|passionate|military|governor|unheard|unspoken|alpha|vampire|werewolf|secret|baby|revenge|contract|marriage|divorce|pregnant|dr|doctor|sweet|crazy|after|reborn|return|fake|real)\b/i;
                    if (engWordsList.test(titleToTest)) return false;
                  }
                }
              return true;
            });
            setData(filtered.map((item, i) => {
              const id = item.id || item.dcup || item.bookId || item.playletId || item.dramaId || item.slug || item.book_id || item.playlet_id || item.video_id || `gen-${i}`;
              return { ...item, _platform: targetPlatform, _id: `${targetPlatform}-${id}` };
            }));
          }
        }
        setError(null);
      } catch (err) {
        setError(err.message || 'Gagal mengambil data.');
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, [dramaId, JSON.stringify(options), platform]);

  return { data, loading, error };
};
