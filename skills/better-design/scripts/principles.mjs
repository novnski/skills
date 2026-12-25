// Serialized into Chromium. Keep document text and input values out of the evidence.
// Signals describe what to inspect. A match alone cannot decide intent or quality.
export function inspectDesign(reducedOnly = false) {
  const rows = Object.create(null);
  const $ = (s, parent=document) => [...parent.querySelectorAll(s)];
  const style = e => getComputedStyle(e);
  const rect = e => e.getBoundingClientRect();
  const shown = e => e.getClientRects().length && style(e).visibility === "visible" &&
    (!e.checkVisibility || e.checkVisibility({opacityProperty:true,checkOpacity:true}));
  const text = e => (e?.textContent || "").trim().replace(/\s+/g," ");
  const visible = s => $(s).filter(shown);
  const control = 'a[href],button,input,select,textarea,summary,[role="button"],[role="link"],[role="tab"],[role="switch"]';
  const headings = "h1,h2,h3,h4,h5,h6";
  function locate(e) {
    const path = [];
    for (; e && e !== document.body && path.length < 4; e=e.parentElement) {
      if (e.id && /^[a-z][\w-]{0,40}$/i.test(e.id)) { path.unshift("#"+e.id); break; }
      const index = e.parentElement ? Array.prototype.indexOf.call(e.parentElement.children,e)+1 : 1;
      path.unshift(e.localName + ":nth-child(" + index + ")");
    }
    return path.join(" > ") || "body";
  }
  function test(id, e, hit, detail) {
    const row = rows[id] ??= {tested:0,count:0,examples:[]};
    row.tested++;
    if (!hit) return;
    row.count++;
    if (row.examples.length < 3) row.examples.push({at:locate(e), detail});
  }
  const many = (id, list, n) => test(id,list[0],list.length >= n,list.length);
  const controls = visible(control);
  const elements = visible("body *").filter(e => !e.ownerSVGElement);
  const loops = document.getAnimations().filter(a=>a.playState==="running" && a.effect?.target && shown(a.effect.target));
  if (reducedOnly) {
    if (!matchMedia("(prefers-reduced-motion: reduce)").matches) throw Error("Reduced motion unavailable");
    for (const a of loops) {
      const k = a.effect.getKeyframes();
      const movement = ["transform","translate","rotate","scale","left","top","offsetDistance","backgroundPosition"]
        .some(p => new Set(k.map(frame=>frame[p])).size > 1);
      test("reducedMotion",a.effect.target,movement);
    }
    return rows;
  }
  for (const a of loops) test("animation",a.effect.target,a.effect.getTiming().iterations === Infinity);
  const marked = (e, pattern) => pattern.test([e.id,e.getAttribute("class"),e.getAttribute("data-slot")].join(" "));
  const headingList = visible(headings);
  const normalize = s => s.toLowerCase().replace(/[.?!:]+$/,"").trim();
  const titles = new Set();
  const italics=[], capitals=[], stops=[], eyebrows=[], numbered=[];
  for (const [i,e] of headingList.entries()) {
    const s=style(e), value=text(e), prior=e.previousElementSibling;
    if (s.fontStyle !== "normal" || e.querySelector("em,i")) italics.push(e);
    if (s.textTransform==="uppercase" || (/[A-Z]{3}/.test(value) && value===value.toUpperCase())) capitals.push(e);
    if (/\.$/.test(value)) stops.push(e);
    if (prior && shown(prior) && text(prior).length && text(prior).length<60 && parseFloat(style(prior).fontSize)<parseFloat(s.fontSize)) {
      eyebrows.push(prior);
      if (/^0\d\b/.test(text(prior))) numbered.push(prior);
    }
    const key=normalize(value);
    test("repeatedHeading",e,key && titles.has(key));
    titles.add(key);
    test("redundantCopy",e,key && e.nextElementSibling && shown(e.nextElementSibling) && normalize(text(e.nextElementSibling))===key);
    test("skipHeading",e,i && Number(e.localName[1])>Number(headingList[i-1].localName[1])+1);
  }
  many("italic",italics,3); many("caps",capitals,3); many("headlineStops",stops,3);
  many("uppercaseLabel",eyebrows,3); many("numbering",numbered,3);

  const face = e => style(e).fontFamily.split(",")[0].trim().toLowerCase();
  const bodyFace = face(document.body);
  const displayFaces = new Map();
  for (const heading of headingList) {
    const family = face(heading);
    if (family === bodyFace) continue;
    if (!displayFaces.has(family)) displayFaces.set(family, []);
    displayFaces.get(family).push(heading);
  }
  if (!displayFaces.size && headingList.length) test("displayFace", headingList[0], false);
  for (const group of displayFaces.values()) many("displayFace", group, 3);

  const strings = visible(headings+",p,blockquote,li,figcaption,small,label,pre,span,td,th");
  for (const e of strings) {
    const s=style(e), value=text(e), size=parseFloat(s.fontSize);
    if (!value || !size) continue;
    const font=s.fontFamily.split(",")[0];
    test("tracking",e,parseFloat(s.letterSpacing)/size < -0.055,s.letterSpacing);
    test("tightLeading",e,parseFloat(s.lineHeight)<size*0.95,s.lineHeight);
    test("mono",e,value.length>100 && !e.closest("pre,code,kbd,samp") && /mono|menlo|courier|consolas/i.test(font));
    test("centeredProse",e,s.textAlign==="center" && value.length>130);
    test("genericCopy",e,/\b(unlock (?:the |your )?(?:full )?(?:potential|power)|seamless(?:ly)?|elevate your|effortlessly|game.chang(?:er|ing)|supercharge your|revolutioni[sz]e)\b/i.test(value));
    test("claims",e,/\b(trusted by|used by|loved by|guaranteed|award.winning)\b|\d[\d.,]*%\s*(faster|more|less|growth|uptime|saved|increase)/i.test(value));
    test("ascii",e,/[#*+@%=:|.█░▒▓─┼│\-]{24}/u.test(value));
    const cut = e.scrollWidth>e.clientWidth+1 && /hidden|clip/.test(s.overflowX);
    const short = e.scrollHeight>e.clientHeight+1 && /hidden|clip/.test(s.overflowY);
    test("clipped",e,(cut && s.textOverflow!=="ellipsis") || (short && s.webkitLineClamp==="none"));
    test("clamp",e,short && parseInt(s.webkitLineClamp)>0);
    test("fileExtension",e,cut && /\.[a-z\d]{2,7}$/i.test(value));
    // Compare the final words on the same text run. Skip mixed scripts without spaces.
    if (e.matches(headings+",p") && value.split(" ").length>=6) {
      const walker=document.createTreeWalker(e,NodeFilter.SHOW_TEXT);
      const ends=[];
      for(let t=walker.nextNode(); t; t=walker.nextNode()) {
        if (!t.nodeValue.trim()) continue;
        for(const m of t.nodeValue.matchAll(/\S+/g)) {ends.push([t,m.index+m[0].length]);if(ends.length>2)ends.shift();}
      }
      if (ends.length===2) {
        const bottom=([node,end])=>{
          const range=document.createRange();
          range.setStart(node,end-1); range.setEnd(node,end);
          return range.getBoundingClientRect().bottom;
        };
        test("shortLastLine",e,bottom(ends[1])-bottom(ends[0])>size*0.6);
      }
    }
  }
  for(const e of visible("p a,li a")) {
    const s=style(e);
    test("underlines",e,s.textDecorationLine.includes("underline") && parseFloat(s.textUnderlineOffset)<=0);
  }
  for(const e of visible("sup,sub")) test("superscript",e,parseFloat(style(e).lineHeight)>parseFloat(style(e.parentElement).fontSize)*1.6);
  const arrows=[], destinations=new Map(), commands=new Map(), small=[], onScreen=[];
  for(const e of controls) {
    const r=rect(e), name=normalize(text(e).replace(/[→↗›»➜]/g,""));
    if (/[→↗›»➜]/.test(text(e)) || marked(e,/arrow/i)) arrows.push(e);
    if (e.matches("a[href]")) {
      const href=e.getAttribute("href").trim();
      test("emptyLink",e,!href || href==="#" || /^javascript:void\(0\)/i.test(href));
      if (href && href!=="#") {
        if(!destinations.has(e.href)) destinations.set(e.href,[]);
        destinations.get(e.href).push(e);
      }
    }
    if (name && e.matches('button,[role="button"]')) {
      if(!commands.has(name)) commands.set(name,[]);
      commands.get(name).push(e);
    }
    test("vagueAction",e,/^(ok|submit|click here|learn more|get started|continue|more|explore)$/i.test(name));
    test("nestedControl",e,e.parentElement?.closest(control));
    test("tabOrder",e,e.tabIndex>0,e.tabIndex);
    test("hiddenFocus",e,e.tabIndex>=0 && e.closest('[aria-hidden="true"]') && !e.closest("[inert]"));
    if (r.width<24 || r.height<24) small.push(e);
    if (r.top<innerHeight && r.left<innerWidth && r.bottom>0 && r.right>0) onScreen.push(e);
    for (const icon of $("svg,img",e).filter(shown)) {
      const ir=rect(icon);
      test("iconOffset",e,text(e) && Math.abs(ir.y+ir.height/2-r.y-r.height/2)>Math.max(3,r.height*0.2));
    }
  }
  many("smallTarget",small,1); many("arrows",arrows,3);
  for(const list of destinations.values())many("sameDestination",list,3);
  for(const list of commands.values())many("duplicateAction",list,3);
  for(const [i,e] of onScreen.slice(0,160).entries()) {
    const a=rect(e);
    test("targetOverlap",e,onScreen.slice(0,i).some(peer=>{
      if (e.contains(peer) || peer.contains(e)) return false;
      const b=rect(peer);
      return Math.min(a.right,b.right)>Math.max(a.left,b.left)+1 && Math.min(a.bottom,b.bottom)>Math.max(a.top,b.top)+1;
    }));
    const x=a.left+a.width/2,y=a.top+a.height/2;
    if(x>=0 && x<innerWidth && y>=0 && y<innerHeight) {
      const hit=document.elementFromPoint(x,y);
      test("coveredTarget",e,hit && !e.contains(hit) && !hit.contains(e) && !hit.closest("dialog:modal"));
    }
  }
  for (const row of visible('li,[role="listitem"],tr')) {
    const actions=$(control,row).filter(shown);
    if (actions.length===1) test("rowTarget",row,rect(actions[0]).width<rect(row).width*0.3 && !row.matches("[onclick]"));
  }
  for (const e of visible('input,textarea,select')) {
    const label=e.labels && [...e.labels].some(l=>shown(l) && text(l));
    test("placeholder",e,e.placeholder && !label && !e.getAttribute("aria-labelledby"));
    test("inputPurpose",e,/^(tel|email|password)$/.test(e.type) && !e.autocomplete);
    test("paste",e,e.hasAttribute("onpaste"));
    test("invalidFeedback",e,e.getAttribute("aria-invalid")==="true" && !e.matches("[aria-errormessage],[aria-describedby]"));
    test("mobileInput",e,innerWidth<500 && parseFloat(style(e).fontSize)<16 && !e.matches('[type=checkbox],[type=radio]'));
  }
  const ids=new Set(), tiles=[], chips=[], stripes=[], shadows=[], gradients=[], translucent=[];
  const framed=new Set(), boxed=[], rules=[], iconTiles=[], dots=[], loaders=[], dialogs=[];
  const families=new Set(), alphas=new Set();
  const isPainted=s=>s.backgroundColor!=="rgba(0, 0, 0, 0)" || s.backgroundImage!=="none";
  const radius=s=>/^\d*\.?\d+px$/.test(s.borderRadius) ? parseFloat(s.borderRadius) : null;
  for(const e of elements) {
    const s=style(e), r=rect(e);
    const tag=e.localName;
    if (e.id) {test("duplicateID",e,ids.has(e.id));ids.add(e.id);}
    for (const attr of ["aria-labelledby","aria-describedby","aria-controls","aria-errormessage","for"]) {
      if(e.hasAttribute(attr))test("brokenReference",e,e.getAttribute(attr).trim().split(/\s+/).some(id=>!document.getElementById(id)),attr);
    }
    if (e.matches('dialog:modal,dialog[aria-modal=true],[role=dialog][aria-modal=true],[role=alertdialog][aria-modal=true]')) {
      dialogs.push(e);
      test("dialogName",e,!e.matches("[aria-label],[aria-labelledby],[title]"));
      test("dialogFocus",e,!e.contains(document.activeElement));
    }
    if(e.matches("[onclick],[role=button],[role=link]"))test("clickOnly",e,e.tabIndex<0 && !e.matches(":disabled,[aria-disabled=true]") && !e.closest("[inert]"));
    if(tag==="img"){
      test("imageAlt",e,!e.hasAttribute("alt") && !e.matches('[role="presentation"],[aria-hidden="true"]'));
      test("imageSize",e,(!e.hasAttribute("width")||!e.hasAttribute("height")) && s.aspectRatio==="auto");
    }
    if(tag==="svg")test("diagram",e,e.childElementCount>40 || e.querySelectorAll("text,path").length>60);
    if(tag==="canvas")test("chartAlternative",e,!text(e) && !e.matches('[aria-label],[aria-labelledby],[aria-hidden=true]'));
    if(tag==="table")test("tableHeaders",e,!e.querySelector("th,[role=columnheader]") && !e.matches('[role=presentation],[role=none]'));
    test("scrollRegion",e,e.scrollWidth>e.clientWidth+1 && /scroll|auto/.test(s.overflowX) && e.tabIndex<0 && !e.querySelector(control));
    test("fixedHeight",e,Math.abs(r.height-innerHeight)<1 && !e.matches("main,html,body"));
    test("transitionAll",e,s.transitionProperty==="all" && parseFloat(s.transitionDuration)>0);
    test("blend",e,s.mixBlendMode!=="normal" || s.backgroundBlendMode!=="normal");
    test("mask",e,s.maskImage && s.maskImage!=="none");
    test("blur",e,/blur\(/.test(s.backdropFilter));
    test("texture",e,marked(e,/noise|dither|grain/i) || !!e.querySelector("filter feTurbulence"));
    test("breadcrumb",e,e.matches('nav,[role=navigation]') && (marked(e,/crumb/i) || /breadcrumb/i.test(e.getAttribute("aria-label")||"")) && !e.querySelector("a[href]"));
    test("mockup",e,marked(e,/mockup|preview|miniature/i) && e.querySelectorAll(control).length>=6);
    if (e.matches('[role=progressbar],[aria-busy=true]')||marked(e,/skeleton|shimmer|loading/i))loaders.push(e);
    if (s.backgroundImage.includes("gradient("))gradients.push(e);
    if (s.boxShadow!=="none")shadows.push(e);
    if (s.backgroundColor.startsWith("rgba(") && isPainted(s)) {
      translucent.push(e); alphas.add(s.backgroundColor);
    }
    if ([...e.childNodes].some(t=>t.nodeType===3 && t.textContent.trim())) {
      families.add(s.fontFamily.split(",")[0]);
      let ancestor=e;
      while(ancestor && style(ancestor).backgroundImage==="none" && !isPainted(style(ancestor)))ancestor=ancestor.parentElement;
      test("imageText",e,ancestor && style(ancestor).backgroundImage!=="none");
    }
    if (tag==="hr" || (r.width>innerWidth*0.5 && parseFloat(s.borderBottomWidth)>0))rules.push(e);
    if (parseFloat(s.borderLeftWidth)>2 && parseFloat(s.borderLeftWidth)>parseFloat(s.borderRightWidth))stripes.push(e);
    const painted=isPainted(s) || parseFloat(s.borderTopWidth)>0 || s.boxShadow!=="none";
    if (painted && parseFloat(s.borderTopLeftRadius)>0 && r.width>24 && r.height>24)tiles.push(e);
    if (painted && e.querySelector(":scope > svg") && r.width<72 && r.height<72)iconTiles.push(e);
    if (painted && r.width>=4 && r.width<=12 && Math.abs(r.width-r.height)<1 && parseFloat(s.borderTopLeftRadius)>=r.width/2)dots.push(e);
    if (!e.closest(control) && (e.matches(".badge,[data-badge]") ||
        (painted && r.height<44 && r.width<220 && parseFloat(s.borderTopLeftRadius)>=r.height*0.4 && text(e).length>0)))chips.push(e);
    if(painted && r.width>=72 && r.height>=44 && !e.matches(control)){
      framed.add(e);
      if(e.matches("section,article"))boxed.push(e);
      const parent=e.parentElement;
      test("nestedFrames",e,framed.has(parent));
      if (framed.has(parent)) {
        const outer=rect(parent), ro=radius(style(parent)), ri=radius(s);
        const gaps=[r.x-outer.x,r.y-outer.y,outer.right-r.right,outer.bottom-r.bottom];
        if (ro>0 && ri!==null && Math.min(...gaps)>=0 && Math.max(...gaps)-Math.min(...gaps)<1 &&
            ro<=Math.min(outer.width,outer.height)/2 && ri<=Math.min(r.width,r.height)/2)
          test("cornerFit",e,Math.abs(Math.max(0,ro-gaps[0])-ri)>1,{outer:ro,inner:ri,inset:gaps[0]});
      }
    }
  }
  const siblings=new Map();
  for (const e of boxed) {
    const key=[...e.children].map(child=>child.localName).join(",");
    if(!siblings.has(e.parentElement))siblings.set(e.parentElement,new Map());
    const byShape=siblings.get(e.parentElement);
    if (!byShape.has(key))byShape.set(key,[]);
    byShape.get(key).push(e);
  }
  for (const byShape of siblings.values())for(const group of byShape.values())many("repeatedCards",group,3);
  for(const [id,list,n] of [
    ["roundedTiles",tiles,4],["iconTiles",iconTiles,3],["statusDot",dots,3],["leftStripe",stripes,3],
    ["chips",chips,3],["gradients",gradients,3],["shadows",shadows,4],["dividers",rules,3],
    ["boxedSections",boxed,3],["translucency",translucent,4],["dialogDepth",dialogs,2],["loader",loaders,2]
  ]) many(id,list,n);
  test("tintVariants",document.body,alphas.size>=8,alphas.size);
  test("typeFamilies",document.body,families.size>4,families.size);
  const meta=document.querySelector('meta[name=viewport]');
  test("zoom",meta,/user-scalable\s*=\s*(no|0)|maximum-scale\s*=\s*1(?:\.0*)?\s*(,|$)/i.test(meta?.content||""));
  return rows;
}
