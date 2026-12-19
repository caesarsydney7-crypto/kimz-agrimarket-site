(() => {
'use strict';
const sb=window.kimzSupabase,root=document.getElementById('passportContent');
const params=new URLSearchParams(location.search),token=params.get('batch');
const labels={harvested:'Harvest recorded',quality_checked:'Quality checked',packed:'Packed',collected:'Collected',dispatched:'Dispatched',delivered:'Delivered',note:'Journey update'};
const el=(tag,cls,txt)=>{const n=document.createElement(tag);if(cls)n.className=cls;if(txt!==undefined)n.textContent=txt;return n;};
const fmt=v=>v?new Date(v).toLocaleString('en-UG',{dateStyle:'medium',timeStyle:'short'}):'Not recorded';
function fact(label,value){const d=el('div','fact');d.append(el('small','',label),el('strong','',value||'Not recorded'));return d;}
async function start(){
 if(!sb||!token){root.replaceChildren(el('div','state','This batch passport link is invalid or incomplete.'));return;}
 const {data:b,error}=await sb.from('produce_batches').select('id,public_token,product_name,batch_reference,quantity,unit,harvest_date,district,region,quality_grade,notes,created_at,farmer_id,status').eq('public_token',token).eq('status','active').maybeSingle();
 if(error||!b){root.replaceChildren(el('div','state','This batch passport could not be found, is no longer active, or is unavailable.'));document.getElementById('batchTitle').textContent='Passport unavailable';return;}
 document.getElementById('batchTitle').textContent=b.product_name;
 document.getElementById('batchSubtitle').textContent='Batch '+b.batch_reference+' · A recorded journey from '+b.district+', Uganda.';
 const [farmerResult,eventResult]=await Promise.all([
  sb.from('farmer_profiles').select('farm_name,district,region').eq('farmer_id',b.farmer_id).maybeSingle(),
  sb.from('produce_batch_events').select('event_type,description,location,event_at,created_at').eq('batch_id',b.id).order('event_at',{ascending:true})
 ]);
 const farm=farmerResult.data||{},events=eventResult.data||[];
 const grid=el('div','grid'),details=el('section','card'),journey=el('section','card');
 details.append(el('h2','','Batch details'));const facts=el('div','facts');
 facts.append(fact('Batch reference',b.batch_reference),fact('Quantity',new Intl.NumberFormat('en-UG').format(Number(b.quantity))+' '+b.unit),fact('Farm / producer',farm.farm_name||'KIMZ farmer'),fact('Origin district',b.district),fact('Region',b.region||farm.region||'Not recorded'),fact('Harvest date',b.harvest_date?new Date(b.harvest_date+'T12:00:00').toLocaleDateString('en-UG',{dateStyle:'medium'}):'Not recorded'),fact('Quality grade',b.quality_grade),fact('Passport created',fmt(b.created_at)));
 details.append(facts);if(b.notes)details.append(el('p','',b.notes));
 journey.append(el('h2','','Produce journey'));
 if(eventResult.error)journey.append(el('p','','Journey updates are temporarily unavailable.'));
 else if(!events.length)journey.append(el('p','','No journey updates have been recorded yet.'));
 else {const ol=el('ol','timeline');events.forEach(ev=>{const li=el('li');li.append(el('strong','',labels[ev.event_type]||'Journey update'),el('p','',ev.description),el('small','',fmt(ev.event_at)+(ev.location?' · '+ev.location:'')));ol.append(li);});journey.append(ol);}
 grid.append(details,journey);root.replaceChildren(grid);
}
start().catch(()=>root.replaceChildren(el('div','state','We could not load this passport right now. Please try again later.')));
})();