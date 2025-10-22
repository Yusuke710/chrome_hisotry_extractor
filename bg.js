function midnight(d=new Date()){ return new Date(d.getFullYear(), d.getMonth(), d.getDate()); }

async function buildRangeByVisits(start, end, label){
  // 1) Grab candidate URLs (coarse) …
  const items = await chrome.history.search({ text:"", startTime:+start, maxResults: 10000 });

  // 2) Expand to visit events and filter strictly to [start, end)
  const visits = [];
  await Promise.all(items.map(async (it) => {
    const vs = await chrome.history.getVisits({ url: it.url });
    vs.forEach(v => {
      const t = v.visitTime;
      if (t >= +start && t < +end) visits.push({ url: it.url, title: it.title || it.url, t });
    });
  }));

  // 3) Sort newest-first & render
  visits.sort((a,b)=>b.t - a.t);
  const html =
    `<style>ol{list-style:none;counter-reset:item ${visits.length+1}}li{counter-increment:item -1}li:before{content:counter(item)". ";font-weight:bold}</style>` +
    `<h1>History — ${label}</h1><ol>` +
    visits.map(v =>
      `<li><a href="${v.url}" target="_blank" rel="noopener noreferrer">` +
      `${v.title}</a> (${new Date(v.t).toLocaleTimeString()})</li>`).join("") +
    `</ol>`;

  chrome.tabs.create({ url: 'data:text/html;charset=utf-8,' + encodeURIComponent(html) });
}

function buildTodaySoFar(){
  const start = midnight();          // today 00:00 local
  const end   = new Date();          // now
  buildRangeByVisits(start, end, `${start.toDateString()} (so far)`);
}

function buildYesterday(){
  const today0 = midnight();         // today 00:00 local
  const y0     = new Date(+today0 - 86400000); // yesterday 00:00 local
  buildRangeByVisits(y0, today0, y0.toDateString());
}

chrome.action.onClicked.addListener(buildTodaySoFar);

chrome.runtime.onInstalled.addListener(() => {
  chrome.contextMenus.create({ id: "today",     title: "Build Today (so far)", contexts: ["action"] });
  chrome.contextMenus.create({ id: "yesterday", title: "Build Yesterday",      contexts: ["action"] });
});

chrome.contextMenus.onClicked.addListener(({menuItemId}) => {
  if (menuItemId === "today") buildTodaySoFar();
  if (menuItemId === "yesterday") buildYesterday();
});
