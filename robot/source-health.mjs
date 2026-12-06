export function summarizeSources(sources = [], leads = []) {
  const counts = new Map();
  for (const lead of Array.isArray(leads) ? leads : []) {
    const name = String(lead?.source || '');
    if (name) counts.set(name, (counts.get(name) || 0) + 1);
  }
  return (Array.isArray(sources) ? sources : []).map(source => {
    const added = Number(source?.added) || 0;
    const failed = source?.ok === false;
    return {
      name: String(source?.name || 'Unknown source'),
      status: failed ? 'failed' : added > 0 ? 'contributing' : 'quiet',
      added,
      leads: counts.get(String(source?.name || '')) || 0,
    };
  });
}
