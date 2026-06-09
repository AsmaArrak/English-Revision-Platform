/**
 * Dictionary Service
 *
 * Three-tier lookup:
 *   1. Local dictionary.json  — curriculum words added by the teacher
 *                               (fast, offline, includes Arabic translation)
 *   2. Groq / Llama           — AI-powered definitions with Arabic translation
 *                               (requires groqApiKey in src/config.js)
 *   3. Free Dictionary API    — fallback if Groq is unavailable / no key set
 */

import { config } from '../config.js';

const FREE_DICT_API = 'https://api.dictionaryapi.dev/api/v2/entries/en';
const GROQ_API      = 'https://api.groq.com/openai/v1/chat/completions';

let   localCache = null;
const groqCache  = new Map();   // word → entry
const apiCache   = new Map();   // word → entry (Free Dict fallback)

// ── Tier 1 — Local dictionary ─────────────────────────────────────────────────

async function getLocal() {
  if (localCache) return localCache;
  try {
    const res = await fetch('./data/dictionary/dictionary.json');
    if (!res.ok) throw new Error('not found');
    const data = await res.json();
    localCache = data.entries || [];
  } catch {
    localCache = [];
  }
  return localCache;
}

function localLookup(dict, word) {
  const q = word.trim().toLowerCase();
  return dict.find(e => e.word.toLowerCase() === q) || null;
}

// ── Tier 2 — Groq / Llama ────────────────────────────────────────────────────

const GROQ_PROMPT = (word) => `
You are a dictionary for English language students. Look up the word "${word}".

Respond with ONLY a valid JSON object in exactly this structure (no markdown, no extra text):
{
  "word": "${word}",
  "meanings": [
    {
      "partOfSpeech": "adjective",
      "definition": "clear definition suitable for a language student",
      "example": "a natural example sentence using the word",
      "synonyms": ["syn1", "syn2", "syn3"],
      "antonyms": ["ant1", "ant2"]
    }
  ],
  "translation": "Arabic translation of the most common meaning",
  "synonyms": ["overall", "list", "of", "synonyms"],
  "antonyms": ["overall", "list", "of", "antonyms"]
}

Rules:
- Include one object per part of speech (adjective, noun, verb, etc.) as needed.
- Focus on the most common modern meaning first.
- Keep definitions clear and concise for non-native English speakers.
- The "translation" field must be in Arabic script.
- If the word does not exist in English, return: {"error": "not found"}
`.trim();

async function groqLookup(word) {
  if (!config.groqApiKey) return null;

  const key = word.trim().toLowerCase();
  if (groqCache.has(key)) return groqCache.get(key);

  try {
    const res = await fetch(GROQ_API, {
      method: 'POST',
      headers: {
        'Content-Type':  'application/json',
        'Authorization': `Bearer ${config.groqApiKey}`,
      },
      body: JSON.stringify({
        model:       config.groqModel,
        messages:    [{ role: 'user', content: GROQ_PROMPT(key) }],
        temperature: 0.2,
        max_tokens:  600,
      }),
    });

    if (!res.ok) {
      groqCache.set(key, null);
      return null;
    }

    const data    = await res.json();
    const content = data.choices?.[0]?.message?.content?.trim();
    if (!content) { groqCache.set(key, null); return null; }

    // Strip accidental markdown fences
    const cleaned = content.replace(/^```json\s*/i, '').replace(/^```\s*/i, '').replace(/```$/, '').trim();
    const parsed  = JSON.parse(cleaned);

    if (parsed.error) { groqCache.set(key, null); return null; }

    const entry = { ...parsed, _fromGroq: true };
    groqCache.set(key, entry);
    return entry;

  } catch {
    groqCache.set(key, null);
    return null;
  }
}

// ── Tier 3 — Free Dictionary API fallback ────────────────────────────────────

async function freeDictLookup(word) {
  const key = word.trim().toLowerCase();
  if (apiCache.has(key)) return apiCache.get(key);

  try {
    const res = await fetch(`${FREE_DICT_API}/${encodeURIComponent(key)}`);
    if (!res.ok) { apiCache.set(key, null); return null; }
    const data  = await res.json();
    const entry = _parseFreeDictResponse(data, key);
    apiCache.set(key, entry);
    return entry;
  } catch {
    apiCache.set(key, null);
    return null;
  }
}

function _parseFreeDictResponse(data, word) {
  if (!Array.isArray(data) || data.length === 0) return null;

  const meanings    = [];
  const allSynonyms = [];
  const allAntonyms = [];

  for (const entry of data) {
    for (const meaning of (entry.meanings || [])) {
      const pos  = meaning.partOfSpeech || '';
      const defs = meaning.definitions  || [];

      const def     = defs.find(d => d.definition)?.definition || '';
      const example = defs.find(d => d.example)?.example       || '';
      const syns    = [...(meaning.synonyms || []), ...defs.flatMap(d => d.synonyms || [])];
      const ants    = [...(meaning.antonyms || []), ...defs.flatMap(d => d.antonyms || [])];

      allSynonyms.push(...syns);
      allAntonyms.push(...ants);

      if (def) meanings.push({
        partOfSpeech: pos,
        definition: def,
        example,
        synonyms: [...new Set(syns)].slice(0, 5),
        antonyms: [...new Set(ants)].slice(0, 5),
      });
    }
  }

  if (meanings.length === 0) return null;

  // Preferred order: adjective → noun → verb → other
  const posOrder = { adjective: 0, noun: 1, verb: 2 };
  meanings.sort((a, b) => (posOrder[a.partOfSpeech] ?? 9) - (posOrder[b.partOfSpeech] ?? 9));

  return {
    word:        data[0].word || word,
    meanings,
    synonyms:    [...new Set(allSynonyms)].slice(0, 8),
    antonyms:    [...new Set(allAntonyms)].slice(0, 8),
    translation: '',
    _fromApi:    true,
  };
}

// ── Public API ────────────────────────────────────────────────────────────────

export const DictionaryService = {
  /**
   * Look up a single word.
   * Tier 1: local → Tier 2: Groq → Tier 3: Free Dictionary API
   */
  async lookup(word) {
    const local = await getLocal();
    const hit   = localLookup(local, word);
    if (hit) return hit;

    const groq = await groqLookup(word);
    if (groq) return groq;

    return freeDictLookup(word);
  },

  /**
   * Partial-match search — local dictionary only.
   */
  async search(query, limit = 8) {
    const local      = await getLocal();
    const normalized = query.trim().toLowerCase();
    if (!normalized) return [];
    return local
      .filter(e => e.word.toLowerCase().includes(normalized))
      .slice(0, limit);
  },

  async getAll() {
    return getLocal();
  },

  clearCache() {
    localCache = null;
    groqCache.clear();
    apiCache.clear();
  },
};
