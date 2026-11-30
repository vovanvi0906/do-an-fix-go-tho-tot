const normalize = (value) => String(value || '').normalize('NFD').replace(/\p{M}/gu, '').replace(/[đĐ]/g, 'd').toLowerCase().trim();
export function searchRegisteredServices(items, query, category = 'ALL') {
  const terms = normalize(query).split(/\s+/).filter(Boolean);
  return items.filter(item => {
    const text = normalize([item.serviceName, item.category?.name, item.target?.name].join(' '));
    return (category === 'ALL' || item.category?.id === category) && terms.every(term => text.includes(term));
  });
}
