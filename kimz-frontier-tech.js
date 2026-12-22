/* KIMZ Frontier Technology Hub — 12 advanced agritech modules.
   Hardware and third-party integrations are explicitly marked until connected. */
(function(){
 "use strict";
 if(document.getElementById("kimzFrontierHub")) return;
 const modules=[
  ["Digital Product Passport","Traceability","Create a structured product-origin record with farmer, batch, harvest and quality details.","LIVE PREVIEW","A product passport preview can be prepared from verified listing details. QR distribution and independent certification require rollout."],
  ["Smart Farm Network","IoT","Bring soil, weather and crop-condition readings into one farm operations view.","HARDWARE REQUIRED","Connect supported soil, weather and field sensors before showing live readings."],
  ["Live Logistics Command Centre","Fleet intelligence","Coordinate deliveries with route progress, ETA, exceptions and proof-of-delivery.","GPS INTEGRATION","Live vehicle positions require transporter consent and connected GPS/mobile telemetry."],
  ["Digital Warehouse Twin","Warehouse systems","Visualise warehouse zones, inventory movement, capacity and batch locations.","DATA CONNECTION","A live twin needs verified warehouse locations, stock events and operator updates."],
  ["Commodity Exchange","Trading","Prepare buy offers and sell offers for agricultural commodities.","OFFER WORKSPACE","Offers created here are saved as local drafts only; publishing and matching need a verified exchange workflow."],
  ["Smart Contracts","Digital agreements","Prepare structured supply agreements with quantities, delivery terms and milestones.","DRAFT WORKSPACE","Drafts are not signed or legally executed. E-signature and payment integrations are separate."],
  ["Drone Farm Mapping","Aerial intelligence","Organise aerial surveys, field maps and crop-inspection reports.","OPERATOR REQUIRED","Upload verified drone survey outputs from authorised operators; no live drone feed is connected."],
  ["Green Score","Sustainability","Record farm practices, packaging and transport information for sustainability reporting.","ESTIMATE WORKSPACE","Scores are indicative until supported by verified measurements and a documented methodology."],
  ["NFC Smart Tags","Tap-to-open identity","Prepare batch identifiers for NFC labels that can open product information.","NFC HARDWARE REQUIRED","Writing tags requires compatible NFC hardware and a secure public passport destination."],
  ["Cold-Chain Intelligence","Sensor monitoring","Track temperature and humidity across cold storage and refrigerated deliveries.","SENSOR REQUIRED","Live alerts require connected calibrated sensors and defined product thresholds."],
  ["Digital Business Identity","Trust & verification","Organise business identity, credentials and verification status for marketplace partners.","VERIFICATION WORKFLOW","Only documents reviewed by authorised KIMZ staff should be marked verified."],
  ["Risk Intelligence Engine","Marketplace protection","Review unusual order, account and transaction patterns with explainable risk signals.","RULES WORKSPACE","Signals are decision support, not proof of fraud; human review is required."]
 ];
 const style=document.createElement("style");
 style.textContent=`
 #kimzFrontierHub{max-width:1500px;margin:38px auto;padding:30px 7%;color:#173d30}
 .kzf-hero{background:linear-gradient(120deg,#102f25,#1d5140);color:#fff;padding:30px;border-radius:4px;position:relative;overflow:hidden}
 .kzf-hero:after{content:"KIMZ / X";position:absolute;right:-10px;bottom:-35px;font-size:clamp(55px,10vw,120px);font-weight:900;color:#ffffff0b;pointer-events:none}
 .kzf-kicker{font-size:10px;letter-spacing:2px;color:#d2b777;font-weight:900}
 .kzf-hero h2{font:600 clamp(27px,4vw,42px) Georgia,serif;margin:10px 0}
 .kzf-hero p{max-width:680px;color:#d7e0d9;font-size:13px;line-height:1.7}
 .kzf-stats{display:flex;gap:9px;flex-wrap:wrap;margin-top:18px}.kzf-stats span{border:1px solid #ffffff35;padding:8px 11px;font-size:10px;color:#e6eee8}
 .kzf-grid{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:13px;margin-top:17px}
 .kzf-card{background:#fff;border:1px solid #e3e8e1;padding:18px;min-width:0;display:flex;flex-direction:column;gap:9px;transition:.2s}
 .kzf-card:hover{transform:translateY(-3px);box-shadow:0 12px 28px #173d3012;border-color:#c8d5c8}
 .kzf-num{font-size:10px;color:#9a8051;letter-spacing:1px;font-weight:900}
 .kzf-card h3{font:600 19px Georgia,serif;margin:0}.kzf-card p{font-size:11px;color:#718076;line-height:1.65;margin:0;flex:1}
 .kzf-status{align-self:flex-start;background:#f2f3ed;color:#52645a;padding:6px 8px;font-size:9px;font-weight:900;letter-spacing:.5px}
 .kzf-card button,.kzf-modal button{border:0;background:#173d30;color:#fff;padding:11px 13px;font-size:10px;font-weight:900;cursor:pointer}
 .kzf-modal-wrap{position:fixed;inset:0;background:#071b14c9;z-index:99999;display:none;align-items:center;justify-content:center;padding:18px}
 .kzf-modal-wrap.open{display:flex}.kzf-modal{background:#fff;color:#173d30;width:min(620px,100%);max-height:88vh;overflow:auto;padding:24px;box-shadow:0 24px 80px #0005}
 .kzf-modal-top{display:flex;justify-content:space-between;align-items:start;gap:12px}.kzf-modal h3{font:600 26px Georgia,serif;margin:7px 0}
 .kzf-modal p{font-size:12px;line-height:1.7;color:#657368}.kzf-modal label{display:grid;gap:6px;font-size:10px;font-weight:900;margin:12px 0}
 .kzf-modal input,.kzf-modal textarea,.kzf-modal select{width:100%;padding:12px;border:1px solid #dce3da;background:#fbfcfa;color:#173d30;font:inherit;font-size:12px;box-sizing:border-box}
 .kzf-modal textarea{min-height:75px;resize:vertical}.kzf-modal-actions{display:flex;gap:9px;flex-wrap:wrap;margin-top:15px}
 .kzf-modal button.secondary{background:#edf1eb;color:#173d30}.kzf-note{background:#f5f6f1;border-left:3px solid #b99a5c;padding:11px;font-size:10px;line-height:1.6;color:#627166;margin-top:13px}
 @media(max-width:850px){#kimzFrontierHub{padding-left:5%;padding-right:5%}.kzf-grid{grid-template-columns:repeat(2,minmax(0,1fr))}}
 @media(max-width:520px){.kzf-grid{grid-template-columns:1fr}.kzf-hero{padding:23px}}
 `;
 document.head.appendChild(style);
 const hub=document.createElement("section");hub.id="kimzFrontierHub";
 hub.innerHTML='<div class="kzf-hero"><span class="kzf-kicker">KIMZ FRONTIER TECHNOLOGY</span><h2>A smarter agricultural ecosystem.</h2><p>Explore the next technology layer for agricultural trade, logistics, traceability and farm operations. Each module shows what is available now and what requires a real-world integration.</p><div class="kzf-stats"><span>12 TECHNOLOGY MODULES</span><span>UGANDA-FIRST AGRITECH</span><span>INTEGRATION-READY ARCHITECTURE</span></div></div><div class="kzf-grid" id="kzfGrid"></div>';
 const anchor=document.querySelector(".marketplace-content"); if(anchor)anchor.parentNode.insertBefore(hub,anchor);
 const grid=hub.querySelector("#kzfGrid");
 modules.forEach((m,i)=>{const card=document.createElement("article");card.className="kzf-card";const num=document.createElement("span");num.className="kzf-num";num.textContent="MODULE "+String(i+1).padStart(2,"0")+" · "+m[1].toUpperCase();const h=document.createElement("h3");h.textContent=m[0];const p=document.createElement("p");p.textContent=m[2];const st=document.createElement("span");st.className="kzf-status";st.textContent=m[3];const b=document.createElement("button");b.type="button";b.textContent="Open technology console ↗";b.addEventListener("click",()=>openModule(i));card.append(num,h,p,st,b);grid.append(card)});
 const wrap=document.createElement("div");wrap.className="kzf-modal-wrap";wrap.id="kzfModal";wrap.innerHTML='<div class="kzf-modal" role="dialog" aria-modal="true" aria-labelledby="kzfTitle"><div class="kzf-modal-top"><span class="kzf-kicker">KIMZ TECHNOLOGY CONSOLE</span><button type="button" class="secondary" id="kzfClose" aria-label="Close">✕</button></div><h3 id="kzfTitle"></h3><p id="kzfDesc"></p><div id="kzfForm"></div><div class="kzf-note" id="kzfNote"></div></div>';document.body.append(wrap);
 const formHost=wrap.querySelector("#kzfForm");
 function field(label,name,placeholder,area){const l=document.createElement("label");l.textContent=label;const el=document.createElement(area?"textarea":"input");el.name=name;el.placeholder=placeholder;el.required=true;l.append(el);formHost.append(l)}
 function openModule(i){const m=modules[i];wrap.querySelector("#kzfTitle").textContent=m[0];wrap.querySelector("#kzfDesc").textContent=m[2];wrap.querySelector("#kzfNote").textContent=m[4];formHost.replaceChildren();const form=document.createElement("form");form.addEventListener("submit",e=>{e.preventDefault();const data=Object.fromEntries(new FormData(form).entries());const key="kimz_frontier_drafts_v1";let all={};try{all=JSON.parse(localStorage.getItem(key)||"{}")}catch(_){};(all[m[0]]||(all[m[0]]=[])).push({...data,savedAt:new Date().toISOString()});try{localStorage.setItem(key,JSON.stringify(all));}catch(_){};msg.textContent="Draft saved on this device. It has not been published or sent to KIMZ.";});
 const labels=[["Reference / batch / organisation","reference","Enter a reference"],["Details / observations","details","Add relevant details",true]];
 if(i===4){labels[0]=["Commodity","reference","e.g. maize, beans, coffee"];labels.push(["Quantity and unit","quantity","e.g. 2 tonnes"])}
 if(i===5){labels[0]=["Agreement title / parties","reference","Enter agreement title or parties"];labels.push(["Quantity, price and milestones","quantity","Enter proposed terms"])}
 if(i===6){labels[0]=["Farm / survey location","reference","Enter farm or district"]}
 if(i===7){labels[0]=["Farm / shipment reference","reference","Enter reference"];labels.push(["Practices / measurements","quantity","Describe evidence or measurements"])}
 if(i===10){labels[0]=["Business / account reference","reference","Enter reference"];labels.push(["Credential type / review notes","quantity","Describe the credential"])}
 if(i===11){labels[0]=["Order / account reference","reference","Enter reference"];labels.push(["Observed signal and evidence","quantity","Describe the event"])}
 labels.forEach(x=>field(x[0],x[1],x[2],!!x[3]));const actions=document.createElement("div");actions.className="kzf-modal-actions";const save=document.createElement("button");save.type="submit";save.textContent="Save local draft";const close=document.createElement("button");close.type="button";close.className="secondary";close.textContent="Close";close.addEventListener("click",closeModal);actions.append(save,close);form.append(actions);const msg=document.createElement("p");msg.setAttribute("aria-live","polite");msg.style.cssText="font-size:11px;color:#52645a";form.append(msg);formHost.append(form);wrap.classList.add("open");}
 function closeModal(){wrap.classList.remove("open")}wrap.querySelector("#kzfClose").addEventListener("click",closeModal);wrap.addEventListener("click",e=>{if(e.target===wrap)closeModal()});document.addEventListener("keydown",e=>{if(e.key==="Escape")closeModal()});
})();