(() => {
'use strict';
const sb=window.kimzSupabase,root=document.getElementById('passportContent');
const params=new URLSearchParams(location.search),token=params.get('batch');
const labels={harvested:'Harvest recorded',quality_checked:'Quality checked',packed:'Packed',collected:'Collected',dispatched:'Dispatched',delivered:'Delivered',note:'Journey update'};
const el=(tag,cls,txt)=>{const n=document.createElement(tag);if(cls)n.className=cls;if(txt!==undefined)n.textContent=txt;return n;};
const fmt=v=>v?new Date(v).toLocaleString('en-UG',{dateStyle:'medium',timeStyle:'short'}):'Not recorded';
function fact(label,value){const d=el('div','fact');d.append(el('small','',label),el('strong','',value||'Not recorded'));return d;}
function actionButton(label,kind,handler){const b=el('button','passport-action '+(kind||''),label);b.type='button';b.addEventListener('click',handler);return b;}
async function start(){
 if(!sb||!token){root.replaceChildren(el('div','state','This batch passport link is invalid or incomplete.'));return;}
 const {data:b,error}=await sb.from('produce_batches').select('id,public_token,product_name,batch_reference,quantity,unit,harvest_date,district,region,quality_grade,notes,created_at,farmer_id,status').eq('public_token',token).eq('status','active').maybeSingle();
 if(error||!b){root.replaceChildren(el('div','state','This batch passport could not be found, is no longer active, or is unavailable.'));document.getElementById('batchTitle').textContent='Passport unavailable';document.getElementById('batchSubtitle').textContent='Check the QR code or ask the farmer for a current passport link.';return;}
 document.getElementById('batchTitle').textContent=b.product_name;
 document.getElementById('batchSubtitle').textContent='Batch '+b.batch_reference+' · A recorded journey from '+b.district+', Uganda.';
 const [farmerResult,eventResult]=await Promise.all([
  sb.from('farmer_profiles').select('farm_name,district,region').eq('farmer_id',b.farmer_id).maybeSingle(),
  sb.from('produce_batch_events').select('event_type,description,location,event_at,created_at').eq('batch_id',b.id).order('event_at',{ascending:true})
 ]);
 const farm=farmerResult.data||{},events=eventResult.data||[];
 const current=events.length?labels[events[events.length-1].event_type]||'Journey update':'Passport created';
 const actions=el('div','passport-actions');
 actions.append(actionButton('Share passport','primary',async()=>{const url=location.href;if(navigator.share){try{await navigator.share({title:'KIMZ Produce Passport · '+b.product_name,text:'View the recorded journey for batch '+b.batch_reference,url});}catch(e){if(e.name!=='AbortError')alert('Sharing is unavailable. Use Copy link instead.');}}else{try{await navigator.clipboard.writeText(url);actions.querySelector('[data-copy-feedback]')?.remove();const note=el('span','passport-feedback','Link copied');note.dataset.copyFeedback='true';actions.append(note);}catch(_){window.prompt('Copy this passport link',url);}}}));
 actions.append(actionButton('Copy link','',async()=>{try{await navigator.clipboard.writeText(location.href);const note=el('span','passport-feedback','Link copied');actions.append(note);setTimeout(()=>note.remove(),2500);}catch(_){window.prompt('Copy this passport link',location.href);}}));
 root.replaceChildren(actions);
 const summary=el('div','passport-status');summary.append(el('span','passport-status-dot'),el('div','', 'LATEST RECORDED STAGE'),el('strong','',current));
 root.append(summary);
 const grid=el('div','grid'),details=el('section','card'),journey=el('section','card');
 details.append(el('h2','','Batch details'));const facts=el('div','facts');
 facts.append(fact('Batch reference',b.batch_reference),fact('Quantity',new Intl.NumberFormat('en-UG').format(Number(b.quantity))+' '+b.unit),fact('Farm / producer',farm.farm_name||'KIMZ farmer'),fact('Origin district',b.district),fact('Region',b.region||farm.region||'Not recorded'),fact('Harvest date',b.harvest_date?new Date(b.harvest_date+'T12:00:00').toLocaleDateString('en-UG',{dateStyle:'medium'}):'Not recorded'),fact('Quality grade',b.quality_grade),fact('Passport created',fmt(b.created_at)));
 details.append(facts);if(b.notes)details.append(el('p','passport-notes',b.notes));
 journey.append(el('h2','','Farm-to-buyer journey'));
 if(eventResult.error)journey.append(el('p','','Journey updates are temporarily unavailable.'));
 else if(!events.length)journey.append(el('p','','No journey updates have been recorded yet. The farmer can add the first update from their KIMZ Farmer Centre.'));
 else {const ol=el('ol','timeline');events.forEach((ev,index)=>{const li=el('li',index===events.length-1?'latest':'');li.append(el('strong','',labels[ev.event_type]||'Journey update'),el('p','',ev.description),el('small','',fmt(ev.event_at)+(ev.location?' · '+ev.location:'')));ol.append(li);});journey.append(ol);}
 grid.append(details,journey);root.append(grid);
}
start().catch(()=>root.replaceChildren(el('div','state','We could not load this passport right now. Please try again later.')));
})();