export function summarizeSources(sources = [], leads = []) {
  const counts = new Map();
  for (const lead of Array.isArray(leads) ? leads : []) {
    const name = String(lead?.sourceId || lead?.source || '');
    if (name) counts.set(name, (counts.get(name) || 0) + 1);
  }
  return (Array.isArray(sources) ? sources : []).map(source => {
    const added = Number(source?.added) || 0;
    const failed = source?.ok === false;
    return {
      name: String(source?.name || 'Unknown source'),
      status: failed ? 'failed' : added > 0 ? 'contributing' : 'quiet',
      added,
      leads: counts.get(String(source?.id || source?.name || '')) || 0,
    };
  });
}

export function appendSourceHistory(history, updated, sources) {
  const previous = Array.isArray(history) ? history.filter(x => x && typeof x.updated === 'string' && Array.isArray(x.sources) && x.updated !== updated) : [];
  return [...previous, { updated, sources: sources.map(s => ({ id: s.id || s.name, name:s.name, ok:s.ok===true, added:Number(s.added)||0, leads:Number(s.leads)||0 })) }].slice(-14);
}
export function sourceTrends(history, id) {
  let runs=0, contributing=0, failed=0;
  for(const run of Array.isArray(history)?history:[]) {
    const source=run?.sources?.find(s=>(s.id||s.name)===id);
    if(!source) continue;
    runs++; if(!source.ok) failed++; else if(source.added>0) contributing++;
  }
  return {runs,contributing,failed};
}
