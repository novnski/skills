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
    rows.push({game,task,tone,observation,exercise,frame,context,styles:stylesFor({game,task,tone})});
  }
  if (!rows.length) throw new Error("The atlas has no entries");
  return rows;
}

const fold = value=>value.normalize("NFKD").replace(/\p{M}/gu,"").toLowerCase()
  .replace(/[’']/g,"").replace(/[^\p{L}\p{N}]+/gu," ").trim();


// A visual family is a starting point for comparison, not a quality rating.
// Rules apply to the cited frame. Scope exceptions to the relevant mode.
const families = {
  minimal: /^(Ico$|Inside$|Journey$|Shadow of the Colossus|The Witness|Monument Valley|Portal|Myst |The Last Guardian|Prince of Persia|Thief:|Pong$|Firewatch|What Remains of Edith Finch)/,
  diegetic: /^(Dead Space|Metro Exodus|Alien: Isolation|Half-Life: Alyx|Metroid Prime|Far Cry 2|Firewatch|Sea of Thieves|Return of the Obra Dinn|What Remains of Edith Finch|Papers, Please|Splinter Cell: Conviction)/,
  grounded: /^(Red Dead Redemption|The Last of Us|The Long Dark|Battlefield|Call of Duty|The Division|Hunt:|DiRT Rally|Gran Turismo|Forza|F1 |EA Sports|Hitman|Uncharted|Resident Evil|Silent Hill|Alan Wake|Death Stranding|Metal Gear|Splinter Cell|Metro Exodus|Ghost of Tsushima)/,
  western: /^Red Dead Redemption|^Hunt: Showdown/,
  period: /^(Red Dead Redemption|Hunt: Showdown|Ghost of Tsushima|Total War|Age of Empires|Return of the Obra Dinn|Battlefield 1|Papers, Please|Civilization|Ōkami|Prince of Persia|The Secret of Monkey Island|Sea of Thieves|Dishonored)/,
  horror: /^(Dead Space|Alien: Isolation|Resident Evil|Silent Hill|Alan Wake|Bioshock|Bloodborne|Left 4 Dead|Dredge|Returnal|Doom |Control$|Diablo IV)/,
  "sci-fi": /^(Dead Space|Halo|Alien: Isolation|Metroid|Super Metroid|Returnal|Half-Life|Mass Effect|Destiny|Star Wars|Deus Ex|Cyberpunk|Rez$|Portal|FTL|XCOM|StarCraft|Into the Breach|Death Stranding|NieR|Outer Wilds|Horizon|Fallout|Apex Legends|Overwatch)/,
  tactical: /^(Metal Gear|Splinter Cell|Counter-Strike|Call of Duty|Battlefield|The Division|Hunt:|Valorant|PUBG|Apex Legends|Tom Clancy|XCOM|Into the Breach|Hitman|GoldenEye|Left 4 Dead|Total War)/,
  industrial: /^(Bioshock|Half-Life|Metro|Dead Space|Frostpunk|Doom|Dredge|Alien:|Fallout|Deus Ex|Dishonored|Death Stranding|Control$|Cyberpunk)/,
  fantasy: /^(Bloodborne|Dark Souls|Elden Ring|The Elder Scrolls|Dragon Age|Baldur|The Witcher|God of War|Final Fantasy|Fable|Monster Hunter|World of Warcraft|Diablo|The Legend of Zelda|Chrono Trigger|Hades|Hollow Knight|Horizon|Ultima|Shadow of the Colossus|Clair Obscur|Thief:|Castlevania|Slay the Spire|Ōkami)/,
  graphic: /^(Persona|Sifu|Hades|Disco Elysium|Control$|Splatoon|Kentucky Route Zero|Monument Valley|Balatro|Undertale|The Finals|Tony Hawk|Street Fighter|Valorant|Rez$|Tetris Effect|Firewatch|Ōkami|Yakuza|Slay the Spire)/,
  arcade: /^(OutRun|Pac-Man|Pong$|Space Invaders|Super Mario|Tony Hawk|Rez$|Tetris|Street Fighter|GoldenEye|Spelunky|The Finals|Balatro)/,
  retro: /^(Super Mario Bros|Super Mario Kart|Super Mario World|Super Mario 64|Super Metroid|OutRun|Tetris \(|Pong$|Pac-Man|Space Invaders|Prince of Persia|Doom|SimCity|Ultima|Myst |Castlevania|Final Fantasy (VI|VII|IX)$|Stardew|Chrono Trigger|Pokémon|The Legend of Zelda: (A Link|Majora|Ocarina)|The Secret of Monkey Island|GoldenEye|Undertale|Shenmue|Metal Gear Solid$|Street Fighter|Balatro)/,
  playful: /^(Stardew|Super Mario|Pokémon|Splatoon|Fortnite|Overwatch|Spelunky|The Sims|Minecraft|The Secret of Monkey Island|The Legend of Zelda: The Wind Waker|Undertale|Monument Valley|Fable|Tony Hawk)/,
  technical: /^(DiRT Rally|Gran Turismo|Forza|F1 |EA Sports|The Division|Civilization|SimCity|Total War|Age of Empires|FTL|StarCraft|Into the Breach|XCOM|Frostpunk|Destiny|NieR|The Sims|Papers, Please|Death Stranding|Outer Wilds|Deus Ex|Metroid Prime|Cyberpunk)/,
  urban: /^(Grand Theft Auto|Yakuza|Tony Hawk|Disco Elysium|Cyberpunk|The Division|Persona|Hitman|Splatoon|The Finals|SimCity|Sifu)/,
};
function stylesFor({game,task,tone}){
  const styles=Object.keys(families).filter(style=>families[style].test(game));
  if (game==="Red Dead Redemption 2") {
    if (/minimal|compass/.test(tone))styles.push("minimal");
    if (["shop","journal"].includes(task))styles.push("diegetic");
  }
  return styles;
}
function wordsFor(row) {
  const cues=[];
  if (/^(Half-Life|Doom|Bioshock|Halo|Call of Duty|Counter-Strike|Battlefield|Valorant|Metro Exodus|Left 4 Dead|Apex Legends|GoldenEye|Overwatch|The Finals|Destiny|Far Cry 2)/.test(row.game))
    cues.push("fps shooter");
  if (["hud","aim","race","score","status","combat","team","navigation","touch","scan"].includes(row.task))
    cues.push("hud");
  if (row.task==="quick" && /ring|wheel/.test(row.tone+" "+row.observation)) cues.push("wheel radial");
  if (row.task==="quick" && /belt|slot/.test(row.observation)) cues.push("hotbar");
  if (row.task==="pause") cues.push("menu");
  if (row.task==="inventory") cues.push("items bag");
  if (row.task==="equipment") cues.push("gear loadout");
  return cues.join(" ");
}
const normalize = value=>fold(value)
  .replace(/\b(?:rdr ?2|red dead redemption ii)\b/g,"red dead redemption 2")
  .replace(/\bgta ?(iii|iv|v|3|4|5)\b/g,(_,n)=>"grand theft auto "+({3:"iii",4:"iv",5:"v"}[n]??n))
  .replace(/\btlou ?2\b/g,"the last of us part ii")
  .replace(/\bbotw\b/g,"breath of the wild")
  .replace(/\b(?:sci fi|science fiction)\b/g,"scifi")
  .replace(/\bminimalist\b/g,"minimal")
  .replace(/\b(?:realistic|sober)\b/g,"grounded")
  .replace(/\b(?:radial menu|quick wheel)\b/g,"wheel");

function main(args) {
  let task, style, limit=4, list=false, json=false;
  const terms=[];
  for(let i=0;i<args.length;i++){
    const arg=args[i];
    if(arg==="--task") {
      task=args[++i]?.toLowerCase();
      if(!task || !/^[a-z]+$/.test(task))throw Error("Use --task followed by a topic from --list");
    } else if(arg==="--style") {
      style=args[++i]?.toLowerCase();
      if(!Object.hasOwn(families,style))throw Error("Use --style followed by a family from --list");
    } else if(arg==="--limit"){
      limit=Number(args[++i]);
      if(!Number.isInteger(limit)||limit<1||limit>12)throw Error("Limit must be an integer from 1 to 12");
    } else if(arg==="--list")list=true;
    else if(arg==="--json")json=true;
    else if(arg==="--help" || arg==="-h"){
      console.log('node scripts/atlas.mjs [words] [--style grounded] [--task map] [--limit 4] [--json] | --list');
      return;
    } else if(arg.startsWith("-"))throw Error("Unknown option "+arg);
    else terms.push(arg);
  }
  const rows=parse(),query=normalize(terms.join(" "));
  const topics=[...new Set(rows.map(r=>r.task))].sort();
  if(list && (task||style||terms.length))throw Error("Use --list without filters");
  if(list||!terms.length&&!task&&!style) {
    const info={games:new Set(rows.map(r=>r.game)).size,frames:rows.length,
      styles:Object.fromEntries(Object.keys(families).map(k=>[k,rows.filter(r=>r.styles.includes(k)).length])),
      topics:Object.fromEntries(topics.map(t=>[t,rows.filter(r=>r.task===t).length]))};
    console.log(json?JSON.stringify(info):info.games+" games · "+info.frames+" frames\n--style  "+Object.keys(families).join(", ")+"\n--task  "+topics.map(t=>t+" ("+info.topics[t]+")").join(", "));
    return;
  }
  if(task && !topics.includes(task))throw Error("Unknown task. See --list.");
  if(terms.length && !query)throw Error("Provide a game, task or descriptive words");
  function rank(r){
    const title=normalize(r.game);
    if(query && title===query)return 1000;
    const words=query.split(" ");
    const field=[r.game,r.task,r.tone,r.styles.join(" "),wordsFor(r),r.observation,r.exercise].map(normalize);
    let score=0;
    for (const word of words){
      const hit=field.findIndex(s=>s.split(" ").includes(word));
      if(hit<0)return -1;
      score+=[30,25,12,10,8,3,1][hit];
    }
    return score + (query && title.includes(query)?45:0);
  }
  const ranked=rows.filter(r=>(!task||r.task===task)&&(!style||r.styles.includes(style))).map(row=>({row,score:query?rank(row):0}))
    .filter(x=>x.score>=0).sort((a,b)=>b.score-a.score).map(x=>x.row);
  // Show the strongest match from each game first. Exact titles can keep all their modes.
  const seen=new Set(), first=[], rest=[];
  for(const row of ranked) {
    (seen.has(row.game)?rest:first).push(row);
    seen.add(row.game);
  }
  const matches=first.concat(rest).slice(0,limit);
  if(!matches.length) {
    if(json)console.log("[]");
    else console.error("No matching frame. Try fewer words or --list.");
    process.exitCode=1;return;
  }
  console.log(json?JSON.stringify(matches,null,2):matches.map(r=>[
    r.game+" · "+r.task+" · "+r.tone,r.styles.join(", "),r.observation,r.exercise,r.frame,r.context
  ].filter(Boolean).join("\n")).join("\n\n"));
}
try {main(process.argv.slice(2));}
catch(error){console.error(error.message);process.exitCode=2;}
