// The rules for a line a friend picks on the web. The page and the app both use this file.

/** Scrambled only so the words don't sit on a public page. The same list as the friends server. */
const UNKIND = atob('a3lzLGtpbGwgeW91cnNlbGYsa2lsbCBteXNlbGYsaHVydCB5b3Vyc2VsZixodXJ0IG15c2VsZixjdXQgbXlzZWxmLGN1dCB5b3Vyc2VsZixoYW5nIHlvdXJzZWxmLHdhbnQgdG8gZGllLHNob3VsZCBkaWUsZ28gZGllLGhhdGUgeW91LGhhdGUgbXlzZWxmLGhhdGVzIHlvdSxoYXRlcyBtZSx3b3J0aGxlc3MsdWdseSxmYXQsc3R1cGlkLGlkaW90LGxvc2VyLHBhdGhldGljLGRpc2d1c3RpbmcsZHVtYixtb3JvbixyZXRhcmQscmV0YXJkZWQsc2x1dCx3aG9yZSxiaXRjaCxjdW50LGZ1Y2ssZnVja2luZyxmdWNrZXIsc2hpdCxuYXppLGZhZ2dvdCxmYWcsdHJhbm55LG5pZ2dlcixuaWdnYSxjaGluayxzcGljLGtpa2UscGFraSxyYXBlLG51ZGVzLHBvcm4=').split(',');

/** Also refused here. The server's own list is changed separately. */
const MORE = ['kill urself', 'fucked', 'fck'];

/** Lower case, number swaps undone, everything else a space, then whole words only. As on the
    server, and stricter: accents drop out and spelled-out letters are joined up. */
export function isUnkind(/** @type {string} */ text) {
  const swap = /** @type {Record<string, string>} */ ({ 0: 'o', 1: 'i', 3: 'e', 4: 'a', 5: 's', 7: 't', '@': 'a', $: 's' });
  const plain = ` ${text.normalize('NFKD').replace(/\p{M}/gu, '').toLowerCase().replace(/[013457@$]/g, (c) => swap[c]).replace(/[^a-z]+/g, ' ')} `;
  const joined = plain.replace(/\b([a-z]) (?=[a-z]\b)/g, '$1');
  return [...UNKIND, ...MORE].some((w) => plain.includes(` ${w} `) || joined.includes(` ${w} `));
}

/** One tidy line: no line breaks, no invisible or text-flipping characters. */
export const tidy = (/** @type {string} */ text) => text.replace(/[\u0000-\u001f\u007f\s]+/g, ' ').replace(/[\u200b-\u200f\u2028-\u202e\u2060-\u2069\ufeff]/g, '').replace(/ +/g, ' ').trim();

/** A first name, or nothing if it isn't one. */
export function cleanName(/** @type {string | null | undefined} */ name) {
  if (!name || /[<>]/.test(name) || hasLink(name)) return '';
  // Emoji and such are left out, rather than turning the whole name down.
  const n = tidy(name.replace(/[^\p{L}\p{M}\p{N} .&'’-]/gu, ''));
  return n.length <= 24 && /^[\p{L}\p{M}]/u.test(n) && !isUnkind(n) ? n : '';
}

const hasLink = (/** @type {string} */ t) => /\b[\w-]+\.(com|net|org|io|co|app|me|ly|gg|link|xyz|tv|shop|store|site|online|dev|info|biz|club|live|ru|uk|de)\b/.test(t.replace(/\b[A-Z.]+\b/g, (w) => w.toLowerCase())) || /@|:\/\/|www\.|(?:\d[ ().-]*){9,}/i.test(t);

/** Why a line can't be sent, or null if it's fine. */
export function linkProblem(/** @type {string} */ line) {
  const t = tidy(line);
  if (t.length < 8 || t.split(' ').filter((w) => /[\p{L}\p{N}]/u.test(w)).length < 2) return 'Make it at least a few words.';
  if (t.length > 90) return 'Keep it under 90 characters.';
  if (hasLink(t)) return 'Just words, no links, numbers to call or usernames.';
  if (isUnkind(t)) return "That has a word we don't send. Try kinder words.";
  return null;
}

/** The line and who it's from, as one piece that is safe in a link and doesn't give the line away. */
export function pack(/** @type {string} */ line, /** @type {string} */ name) {
  const bytes = new TextEncoder().encode(JSON.stringify([line, name]));
  return btoa(String.fromCharCode(...bytes)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

/** Undoes pack. Null for anything that isn't a line we'd send. */
export function unpack(/** @type {string} */ code) {
  try {
    const text = atob(code.replace(/-/g, '+').replace(/_/g, '/'));
    const [line, name] = JSON.parse(decodeURIComponent(text.replace(/[^]/g, (c) => `%${c.charCodeAt(0).toString(16).padStart(2, '0')}`)));
    if (typeof line !== 'string' || typeof name !== 'string' || linkProblem(line)) return null;
    return { line: tidy(line), name: cleanName(name) };
  } catch {
    return null;
  }
}
