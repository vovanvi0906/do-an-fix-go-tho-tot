import { normalizeVietnamese } from './normalizeVietnamese';

// Case/diacritic-insensitive. Every query word must appear in question, answer or keywords.
export function searchFaq(items, query, topic) {
  const scoped = topic ? items.filter((item) => item.topic === topic) : items;
  const words = normalizeVietnamese(query).split(' ').filter(Boolean);
  if (!words.length) return scoped;
  return scoped
    .map((item) => {
      const title = normalizeVietnamese(item.question);
      const haystack = `${title} ${normalizeVietnamese(item.keywords.join(' '))} ${normalizeVietnamese(item.answer)}`;
      if (!words.every((w) => haystack.includes(w))) return null;
      const score = words.filter((w) => title.includes(w)).length;
      return { item, score };
    })
    .filter(Boolean)
    .sort((a, b) => b.score - a.score)
    .map((r) => r.item);
}
