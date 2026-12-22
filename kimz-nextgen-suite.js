/* KIMZ Next-Generation Live Console
   Uses active marketplace listings as its live data source. Integrations not connected are clearly labelled. */
(function(){
"use strict";
if(document.getElementById("kimzNextGenHub")) return;
const specs=[
["Satellite Intelligence","Remote sensing","Field coverage and regional activity indicators derived from the locations attached to active listings.","LIVE MARKETPLACE VIEW","Satellite imagery, vegetation indices and drought layers require an imagery provider."],
["Market Prediction Engine","Market intelligence","Explore current asking-price ranges and listing supply by commodity.","LIVE PRICE SNAPSHOT","These are asking prices on KIMZ, not a forecast or official national market prices."],
["Crop Health Diagnostics","Crop advisory","Explore crop categories and active supply while reviewing the crop-health support pathway.","LIVE CROP CATALOGUE","No image diagnosis or pesticide recommendation is made. Expert review is required."],
["Autonomous Supply Optimiser","Supply chain","Find products with available stock and compare supply across districts.","LIVE SUPPLY VIEW","This highlights marketplace supply; it does not reserve stock or automatically contact suppliers."],
["Smart Irrigation Management","Water operations","View fresh-produce supply and location distribution to inform planning.","OPERATIONS VIEW","No soil-moisture sensor or irrigation controller is connected."],
["Global Trade Gateway","Cross-border trade","Review export-relevant commodities and available listing volumes.","TRADE DISCOVERY","No customs, permit, FX or cross-border payment service is connected."],
["Institutional Procurement Portal","B2B procurement","Compare available products, quantities and asking prices for bulk sourcing.","LIVE PROCUREMENT VIEW","This is a discovery view, not a submitted RFQ or supplier commitment."],
["Commodity Futures Workspace","Forward supply","Compare current asking-price ranges and supply depth before negotiating future terms.","LIVE MARKET REFERENCE","No futures exchange, escrow or binding forward contract is connected."],
["Digital Auction Arena","Auction operations","Explore current lots and sort by price or stock to identify potential auction candidates.","LIVE LOT DISCOVERY","No bids are accepted; this is not a running auction."],
["Agricultural Asset Marketplace","Equipment & assets","Review marketplace supply categories and identify gaps for future asset listings.","CATEGORY INTELLIGENCE","Equipment listings are not yet represented unless listed as active marketplace products."],
["Autonomous Dispatch","Transport operations","See listing locations and quantities to understand potential pickup demand.","LIVE DEMAND VIEW","No vehicle GPS, transporter availability or automatic dispatch is connected."],
["Edge Operations","Offline workflows","Monitor the current marketplace feed and its last successful refresh state.","CONNECTION MONITOR","Offline records do not sync. This view requires an internet connection."],
["Enterprise API Gateway","Partner integrations","Inspect a safe, public catalogue summary and available commodity fields.","PUBLIC DATA PREVIEW","No API keys or partner access are issued from this screen."],
["Uganda Agricultural Network Twin","Network mapping","Explore active listing distribution by district and commodity.","LISTING NETWORK VIEW","This is not a national map or a complete census of farms and warehouses."],
["Enterprise Control Tower","Executive operations","Monitor live catalogue volume, stock, asking prices and geographic coverage.","LIVE MARKETPLACE KPIs","These are marketplace catalogue indicators, not audited company revenue or finance figures."]
];
const state={products:[],loadedAt:null,error:null,active:0,query:"",district:"",sort:"stock",category:"all"};
const css=document.createElement("style");css.textContent=`
#kimzNextGenHub{max-width:1500px;margin:38px auto;padding:30px 7%;color:#173d30}
.kzn-hero{background:linear-gradient(125deg,#101f29,#173d30 65%,#345b47);color:#fff;padding:32px}
.kzn-kicker{font-size:10px;letter-spacing:2px;color:#d2b777;font-weight:900}
.kzn-hero h2{font:600 clamp(27px,4vw,42px) Georgia,serif;margin:10px 0}
.kzn-hero p{max-width:760px;color:#d8e2dc;font-size:13px;line-height:1.75}
.kzn-livebar{display:flex;align-items:center;gap:12px;flex-wrap:wrap;margin-top:18px}
.kzn-live-dot{width:8px;height:8px;border-radius:50%;background:#7ee0a0;display:inline-block;box-shadow:0 0 0 4px #7ee0a022}
.kzn-livebar span,.kzn-livebar small{font-size:10px;color:#e2eae4}
.kzn-livebar button{margin-left:auto;border:1px solid #ffffff55;background:#ffffff12;color:#fff;padding:10px 14px;font-weight:800;cursor:pointer}
.kzn-layout{display:grid;grid-template-columns:minmax(230px,.8fr) minmax(0,2fr);gap:15px;margin-top:15px;align-items:start}
.kzn-nav{display:grid;gap:6px;max-height:760px;overflow:auto}
.kzn-nav button{text-align:left;border:1px solid #e4e9e2;background:#fff;color:#173d30;padding:12px;cursor:pointer;font:600 12px inherit}
.kzn-nav button.active{background:#173d30;color:#fff;border-color:#173d30}
.kzn-nav small{display:block;font-size:9px;opacity:.68;margin-top:4px;letter-spacing:.6px}
.kzn-panel{background:#fff;border:1px solid #e3e8e1;padding:22px;min-height:470px}
.kzn-panel-head{display:flex;justify-content:space-between;gap:12px;align-items:flex-start}
.kzn-panel h3{font:600 clamp(22px,3vw,30px) Georgia,serif;margin:5px 0 8px}
.kzn-panel p{font-size:12px;color:#6c796f;line-height:1.65}
.kzn-state{background:#f2f3ed;padding:7px 9px;font-size:9px;font-weight:900;letter-spacing:.5px;white-space:nowrap}
.kzn-metrics{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:9px;margin:18px 0}
.kzn-metric{background:#f6f7f2;padding:13px;min-width:0}.kzn-metric small{display:block;font-size:9px;color:#788379;font-weight:800;letter-spacing:.6px}.kzn-metric strong{display:block;font-size:clamp(17px,2.3vw,24px);margin-top:7px;overflow-wrap:anywhere}
.kzn-controls{display:flex;gap:8px;flex-wrap:wrap;margin:14px 0}
.kzn-controls input,.kzn-controls select{min-width:0;flex:1;padding:11px;border:1px solid #dce3da;background:#fff;color:#173d30;font:inherit;font-size:11px}
.kzn-chart{display:grid;gap:9px;margin:15px 0}
.kzn-bar-row{display:grid;grid-template-columns:minmax(85px,1fr) minmax(60px,2fr) auto;gap:9px;align-items:center;font-size:10px}
.kzn-bar-track{height:9px;background:#edf0e9;overflow:hidden}.kzn-bar-fill{height:100%;background:linear-gradient(90deg,#173d30,#b99a5c)}
.kzn-table-wrap{overflow:auto;margin-top:14px}
.kzn-table{width:100%;border-collapse:collapse;font-size:11px;min-width:420px}
.kzn-table th,.kzn-table td{text-align:left;padding:10px;border-bottom:1px solid #e9ece6}
.kzn-table th{font-size:9px;color:#7a867c;letter-spacing:.7px}
.kzn-empty{padding:22px;background:#f6f7f2;color:#657368;font-size:12px;line-height:1.6}
.kzn-caveat{margin-top:18px;padding:12px;background:#f6f7f2;border-left:3px solid #b99a5c;font-size:10px;line-height:1.6;color:#657368}
.kzn-footer{font-size:10px;color:#899389;margin-top:12px}
@media(max-width:850px){#kimzNextGenHub{padding-left:5%;padding-right:5%}.kzn-layout{grid-template-columns:1fr}.kzn-nav{grid-template-columns:repeat(2,minmax(0,1fr));max-height:280px}.kzn-metrics{grid-template-columns:repeat(2,minmax(0,1fr))}}
@media(max-width:520px){.kzn-hero{padding:22px}.kzn-panel{padding:15px}.kzn-nav{grid-template-columns:1fr 1fr}.kzn-nav button{padding:10px;font-size:10px}.kzn-state{white-space:normal}}
`;document.head.append(css);
const hub=document.createElement("section");hub.id="kimzNextGenHub";
hub.innerHTML='<div class="kzn-hero"><span class="kzn-kicker">KIMZ NEXT-GENERATION AGRITECH</span><h2>Live intelligence. One agricultural network.</h2><p>Explore interactive operational dashboards powered by the active KIMZ marketplace catalogue. Switch modules, filter real listings and inspect live supply and price signals — without filling out repetitive forms.</p><div class="kzn-livebar"><i class="kzn-live-dot"></i><span id="kznConnection">Connecting to marketplace data…</span><small id="kznUpdated"></small><button type="button" id="kznRefresh">↻ Refresh data</button></div></div><div class="kzn-layout"><nav class="kzn-nav" id="kznNav" aria-label="Live technology modules"></nav><section class="kzn-panel" id="kznPanel" aria-live="polite"></section></div>';
const anchor=document.getElementById("kimzFrontierHub")||document.querySelector(".marketplace-content");if(anchor)anchor.parentNode.insertBefore(hub,anchor.nextSibling);
const nav=hub.querySelector("#kznNav"),panel=hub.querySelector("#kznPanel");
specs.forEach((s,i)=>{const b=document.createElement("button");b.type="button";b.innerHTML=(String(i+1).padStart(2,"0")+" · "+s[0]+"<small>"+s[1].toUpperCase()+"</small>");b.addEventListener("click",()=>{state.active=i;render()});nav.append(b)});
const fmt=n=>new Intl.NumberFormat("en-UG",{maximumFractionDigits:1}).format(Number(n)||0);
const money=n=>"UGX "+new Intl.NumberFormat("en-UG",{maximumFractionDigits:0}).format(Number(n)||0);
const loc=p=>String(p.district||p.farmer?.district||p.region||p.farmer?.region||"Not specified").trim();
const category=p=>p.category?.name||"Other";
const filtered=()=>{let a=state.products.filter(p=>(state.category==="all"||category(p)===state.category)&&(!state.district||loc(p)===state.district)&&(!state.query||[p.name,p.description,loc(p),category(p)].join(" ").toLowerCase().includes(state.query.toLowerCase())));if(state.sort==="price")a.sort((x,y)=>Number(x.price)-Number(y.price));else if(state.sort==="stock")a.sort((x,y)=>Number(y.stock_quantity)-Number(x.stock_quantity));else a.sort((x,y)=>new Date(y.created_at)-new Date(x.created_at));return a};
function el(tag,cls,txt){const x=document.createElement(tag);if(cls)x.className=cls;if(txt!==undefined)x.textContent=txt;return x}
function metric(label,value){const x=el("div","kzn-metric");x.append(el("small","",label),el("strong","",value));return x}
function chart(rows){const box=el("div","kzn-chart");if(!rows.length){box.append(el("div","kzn-empty","No listing data available for this view yet."));return box}const max=Math.max(1,...rows.map(r=>r.value));rows.slice(0,8).forEach(r=>{const line=el("div","kzn-bar-row");line.append(el("span","",r.label));const track=el("div","kzn-bar-track");const fill=el("div","kzn-bar-fill");fill.style.width=(r.value/max*100)+"%";track.append(fill);line.append(track,el("strong","",r.display??fmt(r.value)));box.append(line)});return box}
function table(rows){const wrap=el("div","kzn-table-wrap");if(!rows.length){wrap.append(el("div","kzn-empty","No active listings match these filters."));return wrap}const t=el("table","kzn-table"),head=el("thead"),hr=el("tr");["PRODUCT","DISTRICT","ASKING PRICE","AVAILABLE"].forEach(x=>hr.append(el("th","",x)));head.append(hr);const body=el("tbody");rows.slice(0,10).forEach(p=>{const tr=el("tr");tr.append(el("td","",p.name),el("td","",loc(p)),el("td","",money(p.price)+" / "+(p.unit||"unit")),el("td","",fmt(p.stock_quantity)+" "+(p.unit||"")));body.append(tr)});t.append(head,body);wrap.append(t);return wrap}
function render(){const s=specs[state.active],data=filtered(),all=state.products;[...nav.children].forEach((b,i)=>b.classList.toggle("active",i===state.active));panel.replaceChildren();const head=el("div","kzn-panel-head"),intro=el("div");intro.append(el("span","kzn-kicker",String(state.active+1).padStart(2,"0")+" / KIMZ LIVE CONSOLE"),el("h3","",s[0]),el("p","",s[2]));head.append(intro,el("span","kzn-state",s[3]));panel.append(head);
const totalStock=data.reduce((n,p)=>n+Math.max(0,Number(p.stock_quantity)||0),0),prices=data.map(p=>Number(p.price)).filter(n=>n>0),avg=prices.length?prices.reduce((a,b)=>a+b,0)/prices.length:0,districts=[...new Set(data.map(loc).filter(x=>x!=="Not specified"))];
const m=el("div","kzn-metrics");m.append(metric("ACTIVE LISTINGS",fmt(data.length)),metric("AVAILABLE STOCK",fmt(totalStock)),metric("DISTRICTS",fmt(districts.length)),metric("AVERAGE ASKING PRICE",avg?money(avg):"—"));panel.append(m);
const controls=el("div","kzn-controls");const q=el("input");q.type="search";q.placeholder="Search product or district";q.value=state.query;q.setAttribute("aria-label","Search product or district");q.addEventListener("change",()=>{state.query=q.value;render()});const d=el("select");d.setAttribute("aria-label","Filter district");d.append(new Option("All districts",""));[...new Set(all.map(loc).filter(x=>x!=="Not specified"))].sort().forEach(x=>d.add(new Option(x,x)));d.value=state.district;d.addEventListener("change",()=>{state.district=d.value;render()});const sort=el("select");sort.setAttribute("aria-label","Sort listings");[["stock","Highest stock"],["price","Lowest price"],["newest","Newest listings"]].forEach(([v,l])=>sort.add(new Option(l,v)));sort.value=state.sort;sort.addEventListener("change",()=>{state.sort=sort.value;render()});controls.append(q,d,sort);panel.append(controls);
let rows=[];
if([1,7,8,6].includes(state.active)){const groups={};data.forEach(p=>{const k=p.name||"Other";(groups[k]||(groups[k]=[])).push(p)});rows=Object.entries(groups).map(([label,ps])=>({label,value:ps.reduce((n,p)=>n+(Number(p.stock_quantity)||0),0),display:fmt(ps.length)+" listings · "+fmt(ps.reduce((n,p)=>n+(Number(p.stock_quantity)||0),0))+" stock"})).sort((a,b)=>b.value-a.value)}
else if([0,4,10,13].includes(state.active)){const groups={};data.forEach(p=>{const k=loc(p);groups[k]=(groups[k]||0)+1});rows=Object.entries(groups).map(([label,value])=>({label,value,display:fmt(value)+" listings"})).sort((a,b)=>b.value-a.value)}
else if(state.active===14){rows=[{label:"Active listings",value:data.length},{label:"Districts",value:districts.length},{label:"Total stock units",value:totalStock},{label:"Products with price",value:prices.length}]}
else {const groups={};data.forEach(p=>{const k=category(p);groups[k]=(groups[k]||0)+1});rows=Object.entries(groups).map(([label,value])=>({label,value,display:fmt(value)+" listings"})).sort((a,b)=>b.value-a.value)}
panel.append(el("h4","","Live activity breakdown"));panel.append(chart(rows));panel.append(el("h4","","Current marketplace listings"));panel.append(table(data));
panel.append(el("div","kzn-caveat",s[4]));panel.append(el("div","kzn-footer","Data source: active KIMZ marketplace product listings · "+(state.loadedAt?"Last successful refresh "+state.loadedAt.toLocaleString():"Waiting for first refresh")+"."));
}
async function load(){const client=window.kimzSupabase;const status=hub.querySelector("#kznConnection");if(!client){state.error="Marketplace connection is unavailable on this page.";status.textContent=state.error;render();return}status.textContent="Refreshing active marketplace listings…";try{const {data,error}=await client.from("products").select("id,name,description,price,unit,stock_quantity,region,district,created_at,category:categories(name),farmer:farmer_profiles(district,region)").eq("status","active").order("created_at",{ascending:false}).limit(1000);if(error)throw error;state.products=data||[];state.loadedAt=new Date();state.error=null;status.textContent="LIVE · "+fmt(state.products.length)+" active listings";hub.querySelector("#kznUpdated").textContent="Updated "+state.loadedAt.toLocaleTimeString();render()}catch(e){state.error="Could not retrieve live marketplace data. "+(e.message||"");status.textContent="DATA CONNECTION ISSUE";render();}}
hub.querySelector("#kznRefresh").addEventListener("click",load);
load();
const client=window.kimzSupabase;if(client?.channel){try{client.channel("kimz-nextgen-live-products").on("postgres_changes",{event:"*",schema:"public",table:"products"},()=>load()).subscribe()}catch(_){}}
setInterval(()=>{if(document.visibilityState==="visible")load()},60000);
})();