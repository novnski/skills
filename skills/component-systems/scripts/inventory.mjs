// Inspect state coverage and compare an explicitly supplied, matched baseline.
// node inventory.mjs current.json [previous.json]
import { readFileSync } from "node:fs";
import { createHash } from "node:crypto";

const text = s => typeof s === "string" && s.trim();
const list = a => Array.isArray(a) && a.length && a.every(text) && new Set(a).size===a.length;
const scalar = v => typeof v === "string" || typeof v === "boolean" || Number.isFinite(v);
const key = a => JSON.stringify(a);
function need(value, why) { if (!value) throw Error(why); }

function load(file) {
  const buf=readFileSync(file), data=JSON.parse(buf);
  const {scope,unit,revision,instances,contracts=[]}=data;
  need([scope,unit,revision].every(text) && Array.isArray(instances) && instances.length && Array.isArray(contracts),
    "Supply scope, unit, revision and observed instances");
  const ids=new Map(), usage=new Map(), gaps=[], drift=[];
  for(const item of instances) {
    const {component,variant,state,parent,id,props}=item;
    need([component,variant,state,parent,id].every(text) && props && typeof props==="object" &&
      !Array.isArray(props) && Object.keys(props).length && Object.values(props).every(scalar),
    "Use stable instance IDs, component, variant, state, parent and scalar properties");
    const address=key([component,variant,parent,state,id]);
    need(!ids.has(address),"Duplicate observation " + address);
    ids.set(address,item);
    const group=key([component,variant,state]);
    if (!usage.has(group)) usage.set(group,{component,variant,state,parents:new Set(),count:0});
    const entry=usage.get(group);
    entry.parents.add(parent);
    entry.count++;
  }
  for (const contract of contracts) {
    const {component,variant,states,parents,shared}=contract;
    need(text(component) && text(variant) && list(states) && list(parents) && list(shared),
      "Specify contract component, variant and distinct states, parents and shared fields");
    for (const state of states) {
      const group=instances.filter(x=>x.component===component && x.variant===variant && x.state===state && parents.includes(x.parent));
      for (const parent of parents) {
        if (!group.some(x=>x.parent===parent)) gaps.push({component,variant,state,parent});
      }
      for (const field of shared) {
        const values=new Set();
        for (const row of group) {
          if (!Object.hasOwn(row.props,field)) gaps.push({component,variant,state,parent:row.parent,id:row.id,field});
          else values.add(row.props[field]);
        }
        if(values.size>1)drift.push({component,variant,state,field,instances:group.map(r=>({parent:r.parent,id:r.id,value:r.props[field]}))});
      }
    }
  }
  const summary={scope,unit,revision,hash:createHash("sha256").update(buf).digest("hex"),
    usage:[...usage.values()].map(u=>({...u,parents:[...u.parents].sort()})), gaps, drift};
  return {ids,summary};
}

function review(current, prior) {
  const report=current.summary;
  report.baseline={status:"NOT_SUPPLIED"};
  if (prior) {
    const {scope,unit,revision,hash}=prior.summary;
    if (scope!==report.scope || unit!==report.unit) report.baseline={status:"UNVERIFIED",reason:"Scope or units differ"};
    else {
      const changes=[];
      let matched=0;
      for (const address of new Set([...prior.ids.keys(),...current.ids.keys()])) {
        const prev=prior.ids.get(address), next=current.ids.get(address);
        if (!prev || !next) {
          changes.push({address:JSON.parse(address),type:prev?"removed":"added"});
          continue;
        }
        matched++;
        for (const prop of new Set([...Object.keys(prev.props),...Object.keys(next.props)])) {
          const from=Object.hasOwn(prev.props,prop) ? prev.props[prop] : null;
          const to=Object.hasOwn(next.props,prop) ? next.props[prop] : null;
          if (from!==to)changes.push({address:JSON.parse(address),field:prop,from,to});
        }
      }
      report.baseline={status:matched?"COMPARED":"UNVERIFIED",revision,hash,matched,changes};
    }
  }
  report.status=report.gaps.length || report.baseline.status==="UNVERIFIED" ? "UNVERIFIED" :
    report.drift.length ? "FAIL" : report.baseline.changes?.length ? "REVIEW":"OBSERVED";
  return report;
}
try {
  const [now, prior, extra]=process.argv.slice(2);
  need(now && !extra,"Use inventory.mjs current.json [previous.json]");
  const result=review(load(now),prior && load(prior));
  console.log(JSON.stringify(result,null,2));
  process.exitCode=result.status==="UNVERIFIED"?2:result.status==="FAIL"?1:0;
} catch(e) { console.error("Unverified:",e.message);process.exitCode=2; }
