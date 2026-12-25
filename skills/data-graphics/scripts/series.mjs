// Prepare already calculated observations for a host's line or dot plot.
// Keep the independent verifier on the original source rows.
export function prepareSeries({periods,entities,rows,include,unit}) {
  const unique = values => Array.isArray(values) && values.length>0 &&
    values.every(s=>typeof s==="string" && s.trim()) && new Set(values).size===values.length;
  if (!unique(periods) || !Array.isArray(entities) || !unique(entities.map(e=>e.id)) ||
      !Array.isArray(rows) || typeof unit!=="string" || !unit.trim()) {
    throw Error("Supply ordered periods, stable entity IDs, observations and a unit");
  }
  const columns = new Set(periods), byEntity = new Map(entities.map(e=>[e.id,new Map()]));
  const selected = include ?? entities.map(e=>e.id);
  if (!unique(selected) || !selected.every(id=>byEntity.has(id))) throw Error("Invalid included series");
  for (const {entity,period,value} of rows) {
    const group = byEntity.get(entity);
    if (!group || !columns.has(period) || group.has(period)) throw Error("Unknown or duplicate entity and period");
    if (value!==null && !Number.isFinite(value)) throw Error("Use finite values or explicit null");
    group.set(period,value);
  }
  const visible = new Set(selected);
  const series = [], table = [];
  for (const definition of entities) {
    if (!visible.has(definition.id)) continue;
    const values = byEntity.get(definition.id), segments=[], isolated=[];
    let segment=[];
    const finish=()=>{
      if (segment.length===1) isolated.push(segment[0]);
      if (segment.length>1) segments.push(segment);
      segment=[];
    };
    const points = periods.map(period=>{
      const value=values.get(period) ?? null;
      const point={entity:definition.id,period,value,unit,missing:!values.has(period)};
      table.push(point);
      if (value===null) finish();
      else segment.push(point);
      return point;
    });
    finish();
    series.push({...definition,points,segments,isolated});
  }
  return {series,table};
}
