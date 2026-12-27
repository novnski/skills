#!/usr/bin/env node
// Query an installed copy without network access. Links are study destinations.
import {readFileSync} from "node:fs";

function parse() {
  const text = readFileSync(new URL("../references/atlas.md",import.meta.url),"utf8");
  const rows = [], seen = new Set();
  for (const line of text.split(/\r?\n/)) {
    if (!line.startsWith("| [")) continue;
    const fields = line.slice(2,-2).split(" | ");
    const [links,task,tone,observation,exercise] = fields;
    const match = links.match(/^\[([^\]]+)\]\((https:\/\/[^\s)]+)\)(?: · \[context\]\((https:\/\/[^\s)]+)\))?$/);
    if (!match || fields.length !== 5 || fields.some(v=>!v.trim()) || !/^[a-z]+$/.test(task))
      throw new Error("Malformed atlas row: "+line.slice(0,48));
    const [,game,frame,context] = match;
    for (const link of [frame,context].filter(Boolean)) {
      const u = new URL(link);
      if (!u.hostname || u.username || u.password) throw new Error("Invalid reference for "+game);
    }
    if (seen.has(frame)) throw new Error("Repeated frame for "+game);
    seen.add(frame);
    rows.push({game,task,tone,observation,exercise,frame,context});
  }
  if (!rows.length) throw new Error("The atlas has no entries");
  return rows;
}

const fold = value=>value.normalize("NFKD").replace(/\p{M}/gu,"").toLowerCase()
  .replace(/[’']/g,"").replace(/[^\p{L}\p{N}]+/gu," ").trim();

function main(args) {
  let task, limit=4, list=false, json=false;
  const terms=[];
  for(let i=0;i<args.length;i++){
    const arg=args[i];
    if(arg==="--task") {
      task=args[++i]?.toLowerCase();
      if(!task || !/^[a-z]+$/.test(task))throw Error("Use --task followed by a topic from --list");
    } else if(arg==="--limit"){
      limit=Number(args[++i]);
      if(!Number.isInteger(limit)||limit<1||limit>12)throw Error("Limit must be an integer from 1 to 12");
    } else if(arg==="--list")list=true;
    else if(arg==="--json")json=true;
    else if(arg==="--help" || arg==="-h"){
      console.log('node scripts/atlas.mjs [words] [--task map] [--limit 4] [--json] | --list');
      return;
    } else if(arg.startsWith("-"))throw Error("Unknown option "+arg);
    else terms.push(arg);
  }
  const rows=parse(),query=fold(terms.join(" "));
  const topics=[...new Set(rows.map(r=>r.task))].sort();
  if(list && (task||terms.length))throw Error("Use --list without filters");
  if(list||!terms.length&&!task) {
    const info={games:new Set(rows.map(r=>r.game)).size,frames:rows.length,
      topics:Object.fromEntries(topics.map(t=>[t,rows.filter(r=>r.task===t).length]))};
    console.log(json?JSON.stringify(info):info.games+" games · "+info.frames+" frames\n"+topics.map(t=>t+" ("+info.topics[t]+")").join(", "));
    return;
  }
  if(task && !topics.includes(task))throw Error("Unknown task. See --list.");
  if(terms.length && !query)throw Error("Provide a game, task or descriptive words");
  function rank(r){
    const title=fold(r.game);
    if(query && title===query)return 1000;
    const words=query.split(" ");
    const field=[r.game,r.task,r.tone,r.observation,r.exercise].map(fold);
    let score=0;
    for (const word of words){
      const hit=field.findIndex(s=>s.split(" ").includes(word));
      if(hit<0)return -1;
      score+=[30,25,12,3,1][hit];
    }
    return score + (query && title.includes(query)?45:0);
  }
  const matches=rows.filter(r=>!task||r.task===task).map(row=>({row,score:query?rank(row):0}))
    .filter(x=>x.score>=0).sort((a,b)=>b.score-a.score).map(x=>x.row).slice(0,limit);
  if(!matches.length) {
    if(json)console.log("[]");
    else console.error("No matching frame. Try fewer words or --list.");
    process.exitCode=1;return;
  }
  console.log(json?JSON.stringify(matches,null,2):matches.map(r=>[
    r.game+" · "+r.task+" · "+r.tone,r.observation,r.exercise,r.frame,r.context
  ].filter(Boolean).join("\n")).join("\n\n"));
}
try {main(process.argv.slice(2));}
catch(error){console.error(error.message);process.exitCode=2;}
