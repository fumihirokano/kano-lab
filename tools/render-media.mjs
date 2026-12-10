import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

// Edit assets/media.json; then run: node tools/render-media.mjs
// The archive and home feed are pre-rendered, so all links work without JavaScript.
const root = fileURLToPath(new URL('../', import.meta.url));
const render = (files,entries)=>{
  const esc=s=>String(s??"").replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;").replace(/"/g,"&quot;").replace(/'/g,"&#39;");
  const categories={
    media:{ja:"報道・記事",en:"Media coverage"},
    broadcast:{ja:"テレビ・ラジオ",en:"TV / radio"},
    press:{ja:"研究機関・出版社の発表",en:"Institutional / publisher release"},
    repost:{ja:"発表の転載",en:"Republished release"},
    archive:{ja:"紙面掲載記録",en:"Print coverage record"},
    outreach:{ja:"研究者による一般向け解説",en:"Researcher-authored outreach"},
    profile:{ja:"研究者紹介",en:"Researcher profile"},
    activity:{ja:"Instagram・研究室の活動",en:"Instagram / lab activity"}
  };
  const sort=entries.slice().sort((a,b)=>(a.date==="undated"?"":a.date) < (b.date==="undated"?"":b.date) ? 1 : (a.date==="undated"?"":a.date) > (b.date==="undated"?"":b.date) ? -1 : 0);
  const yearKey=e=>e.date==="undated"?"undated":e.date.slice(0,4);
  const known=new Set(Object.keys(categories));
  for(const e of sort) {
    if((e.date!=="undated"&&!/^\d{4}(-\d{2}(-\d{2})?)?$/.test(e.date))||!known.has(e.kind)||!/^https:\/\//.test(e.url)||!e.outlet||!e.headline||!e.topicJa||!e.topicEn)
      throw new Error("Invalid media entry: "+JSON.stringify(e));
  }
  const updated={...files};
  const langs=[["ja",""],["en","en/"]];
  const all=sort.filter(x=>x.kind!=="activity");
  for(const [lang,prefix] of langs){
    const ja=lang==="ja", t=(a,b)=>ja?a:b, title=t("メディア","Media"), label=t("最新の活動・メディア掲載","Latest activity & media coverage");
    const pageNames=["index","research","life","publications","members","students","postdocs-staff","funding","contact"];
    const addNav=s=>s.replace(/<nav id="navigation"[\s\S]*?<\/nav>|<div class="footer-nav"[\s\S]*?<\/div>/g, block=>/href="media\.html"/.test(block)?block:block.replace(/(<a\b[^>]*href="publications\.html"[^>]*>[\s\S]*?<\/a>)/,`$1<a href="media.html">${title}</a>`));
    for(const p of pageNames){
      const path=prefix+p+".html";
      if(!updated[path])throw new Error("Missing "+path);
      updated[path]=addNav(updated[path]);
    }
    const row=(e,compact)=>{
      const date=esc(e.date), dateMarkup=e.date==="undated"?`<span class="media-undated">${t("掲載日不明","Date unknown")}</span>`:`<time datetime="${date}">${esc((ja?e.dateLabelJa:e.dateLabelEn)||e.date)}</time>`, topic=esc(ja?e.topicJa:e.topicEn), outlet=esc(e.outlet), headline=esc(e.headline);
      const category=categories[e.kind][lang], kind=esc(e.kind);
      const search=esc([e.outlet,e.headline,e.topicJa,e.topicEn,e.date,e.dateLabelJa,e.dateLabelEn,e.noteJa,e.noteEn,categories[e.kind].ja,categories[e.kind].en].join(" "));
      const linkNote=e.kind==="archive"?t("掲載記録を見る","View coverage record"):t("記事を見る","Read / view");
      return `<li class="media-row"${compact?"":` data-media-entry data-kind="${kind}" data-date="${date}" data-search="${search}"`}>${dateMarkup}<div class="media-content"><p class="media-meta"><span class="media-outlet">${outlet}</span><span class="media-kind">${esc(category)}</span></p>${compact?`<a class="media-headline" href="${esc(e.url)}" target="_blank" rel="noopener noreferrer">${topic} <span aria-hidden="true">↗</span></a><p class="media-topic">${headline}</p>`:`<h3><a class="media-headline" href="${esc(e.url)}" target="_blank" rel="noopener noreferrer">${headline} <span aria-hidden="true">↗</span></a></h3><p class="media-topic">${topic}</p>${e.kind==="archive"?`<p class="media-source-note">${t("当時の紙面の掲載記録。リンク先は大学等の確認資料です。","Contemporary print record; the link leads to the confirming institutional archive, not the original newspaper article.")}</p>`:""}${e.noteJa&&e.noteEn?`<p class="media-source-note">${esc(ja?e.noteJa:e.noteEn)}</p>`:""}`}</div></li>`;
    };
    // Keep all current-year coverage (including every distinct recent report), plus
    // the previous year's coverage to keep a useful continuous news timeline.
    const newest=sort[0]?.date.slice(0,4)||"2026";
    const recent=sort.filter(x=>Number(x.date.slice(0,4))>=Number(newest)-1);
    const feed=`<!-- media-feed:start -->
<section class="wrap latest-media" aria-labelledby="latest-media-heading">
<div class="latest-media-heading"><div><p class="eyebrow">NEWS &amp; MEDIA</p><h2 id="latest-media-heading">${label}</h2></div><div class="latest-media-links"><a href="media.html">${t("過去のメディア掲載一覧","Media archive")} ↗</a><a href="https://www.instagram.com/kano.kyushu.lab/" target="_blank" rel="noopener noreferrer">Instagram ↗</a></div></div>
<p class="media-scroll-note">${t("新しい順に掲載しています。リスト内をスクロールすると、これまでの活動・報道を確認できます。","Newest first. Scroll within the list to see earlier activities and media coverage.")}</p>
<div class="latest-media-list" data-latest-list tabindex="0" role="region" aria-label="${label}"><ol>${recent.map(e=>row(e,true)).join("\n")}</ol></div>
</section>
<!-- media-feed:end -->`;
    const i=prefix+"index.html";
    const prior=updated[i];
    if(prior.includes("<!-- media-feed:start -->")){
      updated[i]=prior.replace(/<!-- media-feed:start -->[\s\S]*?<!-- media-feed:end -->/,feed);
    } else {
      const marker=/<\/section>(?=<section id="home" class="wrap home-overview-copy">)/;
      if(!marker.test(prior))throw new Error("Home intro section boundary not found: "+i);
      updated[i]=prior.replace(marker,`</section>\n${feed}\n`);
    }
    let template=updated[i];
    let top=template.slice(0,template.indexOf("<main id=\"main\""));
    top=top.replace(/<meta name="description" content="[^"]*">/,`<meta name="description" content="${esc(t("狩野文浩が関わった研究の報道、研究機関の発表、テレビ・ラジオ番組などの掲載記録。","Media coverage, institutional announcements, broadcasts and historical press records about research involving Fumihiro Kano."))}">`);
    top=top.replace(/<title>[^<]*<\/title>/,`<title>${title} | KANO LAB</title>`)
      .replace(/<link rel="alternate" hreflang="(?:en|ja)" href="[^"]*">/,`<link rel="alternate" hreflang="${ja?"en":"ja"}" href="${ja?"en/media.html":"../media.html"}">`)
      .replace(/href="index\.html" aria-current="page"/,'href="index.html"').replace(/href="media\.html">([^<]+)<\/a>/,`href="media.html" aria-current="page">$1</a>`)
      .replace(/(<div class="language-switch"[\s\S]*?<\/div>)/,match=>match.replace(/href="(en\/|\.\.\/)?index\.html"/g,'href="$1media.html"'));
    const footer=template.slice(template.indexOf("<footer "));
    const years=[...new Set(all.map(yearKey))]; const yearLabel=y=>y==="undated"?t("掲載日不明","Date unknown"):y;
    const countText=t(`${all.length} 件`,`${all.length} entries`);
    updated[prefix+"media.html"]=top+`<main id="main" class="site-main page-media">
<section class="wrap media-archive" aria-labelledby="media-heading">
<p class="eyebrow">MEDIA ARCHIVE</p><h1 id="media-heading">${title}</h1>
<p class="media-intro">${t("狩野文浩が関わってきた研究について、確認できた国内外の報道、テレビ・ラジオ、研究機関や出版社の発表などを、新しいものから順にまとめました。九州大学以前の研究も含みます。","A chronological record of confirmed international and Japanese media coverage, television and radio, institutional and publisher announcements about research involving Fumihiro Kano, including work before Kyushu University.")}</p>
<p class="media-intro muted">${t("元記事へのリンクを掲載しています。紙面のみで確認できた記事は、掲載記録へのリンクを付けています。リンク先に閲覧制限がある場合があります。確認できたものから随時追加します。","Links lead to the original coverage where available; print-only records link to the archive confirming publication. Some sources may be paywalled or access-restricted. This archive is updated as further records are confirmed.")}</p>
<div class="media-filter" data-media-controls hidden>
<label>${t("キーワード","Keyword")}<input data-media-search type="search" placeholder="${t("研究テーマ・媒体名など","Research topic, outlet, etc.")}" autocomplete="off"></label>
<label>${t("年","Year")}<select data-media-year><option value="">${t("すべての年","All years")}</option>${years.map(y=>`<option value="${y}">${yearLabel(y)}</option>`).join("")}</select></label>
<label>${t("種類","Type")}<select data-media-category><option value="">${t("すべての種類","All types")}</option>${Object.entries(categories).filter(([k])=>k!=="activity"&&all.some(e=>e.kind===k)).map(([k,v])=>`<option value="${k}">${esc(v[lang])}</option>`).join("")}</select></label>
<button class="media-clear" type="button" data-media-clear>${t("リセット","Clear filters")}</button>
</div>
<p class="media-count" data-media-count role="status" aria-live="polite" data-count-suffix="${t(" 件"," entries")}">${countText}</p>
<div class="media-groups">${years.map(y=>`<section class="media-year" data-media-group aria-labelledby="media-${y}"><h2 id="media-${y}">${yearLabel(y)}</h2><ol class="media-archive-list">${all.filter(e=>yearKey(e)===y).map(e=>row(e,false)).join("\n")}</ol></section>`).join("\n")}</div>
<p class="media-empty" data-media-empty hidden>${t("該当する記事がありません。別のキーワードや条件をお試しください。","No matching entries. Try another keyword or change the filters.")}</p>
<p class="media-archive-footer"><a href="index.html">${t("ホームに戻る","Back to home")} ↗</a><a href="https://www.instagram.com/kano.kyushu.lab/" target="_blank" rel="noopener noreferrer">${t("研究室のInstagram","Lab Instagram")} ↗</a></p>
</section></main>
`+footer;
  }
  return updated;
};

const pagePaths = ['','en/'].flatMap(prefix => ['index','research','life','publications','members','students','postdocs-staff','funding','contact','media'].map(p=>prefix+p+'.html'));
const files = Object.fromEntries(pagePaths.map(p=>[p,fs.existsSync(path.join(root,p))?fs.readFileSync(path.join(root,p),'utf8'):null]));
const entries = JSON.parse(fs.readFileSync(path.join(root,'assets/media.json'),'utf8'));
const generated = render(files,entries);
const stale = pagePaths.filter(p=>generated[p]!==files[p]);
if (process.argv.includes('--check')) {
 if (stale.length) { console.error('Stale generated pages: '+stale.join(', ')); process.exitCode=1; }
 else console.log('All media-generated pages are up to date.');
} else {
 stale.forEach(p=>fs.writeFileSync(path.join(root,p),generated[p],'utf8'));
 console.log('Updated '+stale.length+' pages.');
}
