import { normalizeVietnamese } from '../../../utils/normalizeVietnamese';

const OTHER = { id: '__other__', name: 'Khác' };

// Flat services ({ id, name, category, target }) → [{ category, targets: [{ target, services }] }].
// Services without a target are grouped under "Khác" so nothing from the backend is hidden.
export function buildServiceTree(services) {
  const categories = new Map();
  services.forEach((service) => {
    const category = service.category || OTHER;
    const target = service.target || OTHER;
    if (!categories.has(category.id)) categories.set(category.id, { category, targets: new Map() });
    const node = categories.get(category.id);
    if (!node.targets.has(target.id)) node.targets.set(target.id, { target, services: [] });
    node.targets.get(target.id).services.push(service);
  });
  const byName = (a, b) => a.localeCompare(b, 'vi');
  return [...categories.values()]
    .map((c) => ({ category: c.category, targets: [...c.targets.values()].sort((a, b) => byName(a.target.name, b.target.name)) }))
    .sort((a, b) => byName(a.category.name, b.category.name));
}

// Diacritic/case-insensitive match on category, target or service name.
export function filterServices(services, query, categoryId) {
  const words = normalizeVietnamese(query).split(' ').filter(Boolean);
  return services.filter((s) => {
    if (categoryId && s.category?.id !== categoryId) return false;
    if (!words.length) return true;
    const text = normalizeVietnamese(`${s.name} ${s.category?.name || ''} ${s.target?.name || ''}`);
    return words.every((w) => text.includes(w));
  });
}

export const uniqueCategories = (services) =>
  [...new Map(services.filter((s) => s.category).map((s) => [s.category.id, s.category])).values()].sort((a, b) =>
    a.name.localeCompare(b.name, 'vi'),
  );
