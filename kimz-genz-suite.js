/* KIMZ Gen Z discovery suite: Fresh Drops + Budget Basket + shareable picks.
   Uses live approved marketplace listings; no fake popularity, prices or stock. */
(function () {
  "use strict";
  const sb = window.kimzSupabase;
  const list = document.getElementById("productList");
  if (!sb || !list || document.getElementById("kimzGenZSuite")) return;

  const style = document.createElement("style");
  style.id = "kimzGenZStyles";
  style.textContent = `
    .kz-genz{max-width:1500px;margin:0 auto;padding:26px 7%;color:#173d30}
    .kz-genz-head{display:flex;justify-content:space-between;align-items:end;gap:14px;margin-bottom:17px;flex-wrap:wrap}
    .kz-genz-head h2{font:600 clamp(24px,3vw,34px) Georgia,serif;margin:5px 0}
    .kz-genz-head p{font-size:12px;color:#778278;margin:0}
    .kz-drop-grid{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:13px}
    .kz-drop{background:#fff;border:1px solid #e5e8df;overflow:hidden;min-width:0}
    .kz-drop img{width:100%;height:130px;object-fit:cover;background:#eef0e8;display:block}
    .kz-drop-body{padding:12px}.kz-drop-body strong{display:block;font-size:13px}
    .kz-drop-body small{display:block;color:#7b857d;font-size:10px;margin:4px 0 9px}
    .kz-drop-body button,.kz-genz button{border:0;background:#173d30;color:white;padding:10px 13px;font-weight:800;font-size:11px;cursor:pointer}
    .kz-basket{margin-top:25px;background:#f0f3ed;border:1px solid #dce5d9;padding:22px}
    .kz-basket-controls{display:flex;gap:10px;flex-wrap:wrap;align-items:end}
    .kz-basket label{display:grid;gap:5px;font-size:10px;font-weight:800;color:#52645a}
    .kz-basket input,.kz-basket select{padding:12px;border:1px solid #d7dfd5;background:white;color:#173d30;min-width:140px}
    .kz-basket-results{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:10px;margin-top:15px}
    .kz-basket-item{background:#fff;border:1px solid #e1e6dd;padding:12px;display:flex;justify-content:space-between;gap:8px;align-items:center}
    .kz-basket-item strong{font-size:11px}.kz-basket-item small{display:block;color:#78837a;font-size:10px}
    .kz-basket-total{display:flex;justify-content:space-between;align-items:center;gap:12px;flex-wrap:wrap;margin-top:15px;padding-top:13px;border-top:1px solid #d7dfd5}
    .kz-basket-total strong{font-size:19px}
    .kz-genz-note{font-size:10px;color:#778278;line-height:1.6;margin-top:10px}
    @media(max-width:760px){.kz-drop-grid{grid-template-columns:repeat(2,minmax(0,1fr))}.kz-basket-results{grid-template-columns:1fr 1fr}}
    @media(max-width:460px){.kz-genz{padding:22px 5%}.kz-basket-results{grid-template-columns:1fr}.kz-drop img{height:105px}}
  `;
  document.head.appendChild(style);

  const section = document.createElement("section");
  section.id = "kimzGenZSuite";
  section.className = "kz-genz";
  section.innerHTML = `
    <div class="kz-genz-head"><div><span class="section-kicker">THE FRESH FEED</span><h2>Just landed. 🌱</h2><p>Newly listed produce from active KIMZ marketplace sellers.</p></div><a href="#productList" style="font-size:11px;font-weight:800;color:#967b4e">Explore all listings ↓</a></div>
    <div class="kz-drop-grid" id="kzFreshDrops"><p style="font-size:12px;color:#778278">Loading fresh listings…</p></div>
    <div class="kz-basket">
      <div class="kz-genz-head"><div><span class="section-kicker">SMART SHOPPING, YOUR WAY</span><h2>Build a basket on your budget. 🛒</h2><p>Choose a spend limit and let KIMZ find a mix of live listings that fits.</p></div></div>
      <div class="kz-basket-controls">
        <label>My budget (UGX)<input id="kzBudget" type="number" min="1000" step="1000" value="50000"></label>
        <label>How many picks?<select id="kzPickCount"><option value="2">2 picks</option><option value="3" selected>3 picks</option><option value="4">4 picks</option><option value="5">5 picks</option></select></label>
        <button type="button" id="kzBuildBasket">Build my basket ✨</button>
      </div>
      <div id="kzBasketResults" class="kz-basket-results" aria-live="polite"></div>
      <div class="kz-basket-total" id="kzBasketTotal" hidden><span>Estimated product subtotal <strong id="kzBasketAmount"></strong></span><div style="display:flex;gap:8px;flex-wrap:wrap"><button type="button" id="kzAddBasket">Add basket to cart</button><button type="button" id="kzShareBasket" style="background:#fff;color:#173d30;border:1px solid #173d30">Share my picks ↗</button></div></div>
      <p class="kz-genz-note">Suggestions use current listing prices and available stock. Delivery is separate; the final checkout rechecks stock and order eligibility. This is a shopping helper, not a price guarantee.</p>
    </div>`;
  const anchor = document.querySelector(".marketplace-content");
  if (anchor) anchor.parentNode.insertBefore(section, anchor);

  const money = n => "UGX " + new Intl.NumberFormat("en-UG").format(Number(n) || 0);
  const make = (tag, cls, value) => { const n=document.createElement(tag); if(cls)n.className=cls; if(value!==undefined)n.textContent=value; return n; };
  let liveProducts = [];
  let basket = [];

  function imageFor(p) {
    return p.image_url || "";
  }
  function addToCart(p) {
    if (typeof window.addToCart !== "function") { window.alert("Cart is still loading. Please try again in a moment."); return; }
    window.addToCart({id:p.id,name:p.name,price:Number(p.price),unit:p.unit||"unit"});
  }
  function renderDrops() {
    const wrap=document.getElementById("kzFreshDrops"); wrap.replaceChildren();
    const fresh=liveProducts.slice().sort((a,b)=>new Date(b.created_at)-new Date(a.created_at)).slice(0,4);
    if(!fresh.length){wrap.append(make("p","","No fresh listings yet. Check back soon."));return;}
    fresh.forEach(p=>{
      const card=make("article","kz-drop");
      const img=make("img"); img.src=imageFor(p)||"https://images.unsplash.com/photo-1542838132-92c53300491e?auto=format&fit=crop&w=600&q=75"; img.alt=p.name; img.loading="lazy";
      const body=make("div","kz-drop-body");body.append(make("strong","",p.name),make("small","",money(p.price)+" / "+(p.unit||"unit")+" · "+(p.district||"Uganda")));
      const btn=make("button","", "Quick add +");btn.type="button";btn.addEventListener("click",()=>addToCart(p));body.append(btn);card.append(img,body);wrap.append(card);
    });
  }
  function buildBasket() {
    const budget=Number(document.getElementById("kzBudget").value);
    const count=Number(document.getElementById("kzPickCount").value);
    const results=document.getElementById("kzBasketResults");
    const total=document.getElementById("kzBasketTotal");
    results.replaceChildren();basket=[];
    if(!Number.isFinite(budget)||budget<1000){results.textContent="Enter a budget of at least UGX 1,000.";total.hidden=true;return;}
    const candidates=liveProducts.filter(p=>Number(p.price)>0&&Number(p.stock_quantity)>0&&Number(p.price)<=budget).slice().sort((a,b)=>Number(a.price)-Number(b.price));
    // Spread the picks across the catalogue rather than presenting repeated products.
    const chosen=[];let spend=0;
    for(const p of candidates){if(chosen.length>=count)break;if(spend+Number(p.price)<=budget){chosen.push(p);spend+=Number(p.price);}}
    basket=chosen;
    if(!chosen.length){results.textContent="No current listings fit that budget. Try a higher budget.";total.hidden=true;return;}
    chosen.forEach(p=>{const item=make("div","kz-basket-item");const details=make("div");details.append(make("strong","",p.name),make("small","",money(p.price)+" / "+(p.unit||"unit")));const add=make("button","","Add");add.type="button";add.addEventListener("click",()=>addToCart(p));item.append(details,add);results.append(item);});
    document.getElementById("kzBasketAmount").textContent=money(spend);
    document.getElementById("kzBasketTotal").hidden=false;
  }
  document.getElementById("kzBuildBasket").addEventListener("click",buildBasket);
  document.getElementById("kzAddBasket").addEventListener("click",()=>basket.forEach(addToCart));
  document.getElementById("kzShareBasket").addEventListener("click",async()=>{
    if(!basket.length)return;
    const text="My KIMZ basket picks:\n"+basket.map(p=>"• "+p.name+" — "+money(p.price)+" / "+(p.unit||"unit")).join("\n")+"\nFind them on KIMZ Agrimarket: "+location.origin+"/products.html";
    try{if(navigator.share)await navigator.share({title:"My KIMZ basket",text,url:location.origin+"/products.html"});else if(navigator.clipboard?.writeText){await navigator.clipboard.writeText(text);window.alert("Basket details copied. Share them with your squad!");}else window.prompt("Copy your basket:",text);}catch(e){if(e?.name!=="AbortError")window.prompt("Copy your basket:",text);}
  });

  async function init(){
    const {data,error}=await sb.from("products").select("id,name,description,price,unit,stock_quantity,region,district,created_at,images:product_images(storage_path,sort_order)").eq("status","active").order("created_at",{ascending:false}).limit(60);
    if(error){document.getElementById("kzFreshDrops").textContent="Fresh listings are temporarily unavailable.";return;}
    liveProducts=(data||[]).filter(p=>Number(p.stock_quantity)>0);
    await Promise.all(liveProducts.map(async p=>{
      const img=(p.images||[]).slice().sort((a,b)=>(a.sort_order||0)-(b.sort_order||0))[0];
      if(img?.storage_path){
        const {data:signed,error:imageError}=await sb.storage.from("product-images").createSignedUrl(img.storage_path,3600);
        if(!imageError&&signed?.signedUrl)p.image_url=signed.signedUrl;
      }
    }));
    renderDrops();
    buildBasket();
  }
  init();
})();