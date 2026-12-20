/* Customer and farmer portals for KIMZ enterprise services. */
(() => {
 'use strict';
 const sb=window.kimzSupabase;
 if(!sb||window.kimzEnterprisePortalLoaded)return;
 window.kimzEnterprisePortalLoaded=true;
 const $=s=>document.querySelector(s);
 const esc=v=>String(v??'—').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 const money=v=>'UGX '+new Intl.NumberFormat('en-UG').format(Number(v||0));
 const nice=v=>String(v||'pending').replace(/_/g,' ').replace(/\b\w/g,c=>c.toUpperCase());
 let user=null,role=null;
 function styles(){
  if($('#kepStyle'))return;
  const s=document.createElement('style');s.id='kepStyle';
  s.textContent='.kep-wrap{max-width:1200px;margin:0 auto;padding:22px 0}.kep-head{margin-bottom:18px}.kep-head small{letter-spacing:2px;color:#a17b35;font-size:10px;font-weight:800}.kep-head h1{font:800 25px Manrope;margin:7px 0}.kep-muted{color:#78847d;font-size:11px;line-height:1.6}.kep-card{background:#fff;border:1px solid #e7ece8;border-radius:13px;padding:17px;margin:13px 0}.kep-card h3{font:800 14px Manrope;margin:0 0 13px}.kep-form{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:11px}.kep-form label{display:grid;gap:5px;font-size:10px;font-weight:700;color:#65736a}.kep-form input,.kep-form select,.kep-form textarea{border:1px solid #dfe7e1;border-radius:8px;padding:10px;font:12px DM Sans,sans-serif;width:100%}.kep-form textarea,.kep-wide{grid-column:1/-1}.kep-btn{background:#123b2e;color:#fff;border:0;border-radius:8px;padding:10px 13px;font-size:11px;font-weight:800;cursor:pointer}.kep-row{display:flex;justify-content:space-between;gap:12px;padding:12px 0;border-bottom:1px solid #edf1ed;font-size:11px}.kep-row:last-child{border:0}.kep-pill{border-radius:20px;background:#edf3ee;padding:4px 8px;font-size:9px;font-weight:800;white-space:nowrap}.kep-empty{padding:20px;text-align:center;color:#78847d;font-size:12px}.kep-tabs{display:flex;gap:7px;flex-wrap:wrap;margin:14px 0}.kep-tabs button{border:1px solid #dfe7e1;background:white;padding:8px 12px;border-radius:8px;font-size:10px;font-weight:800}.kep-tabs button.active{background:#123b2e;color:white}@media(max-width:560px){.kep-form{grid-template-columns:1fr}.kep-head h1{font-size:22px}}';
  document.head.appendChild(s);
 }
 function header(title,desc){return '<div class="kep-head"><small>KIMZ ENTERPRISE SERVICES</small><h1>'+title+'</h1><div class="kep-muted">'+desc+'</div></div>';}
 function notice(t){return '<div class="kep-card kep-muted">'+t+'</div>';}
 function rows(data,fn,empty){return data.length?data.map(fn).join(''):('<div class="kep-empty">'+empty+'</div>');}
 function tabs(){return '<div class="kep-tabs">'+(role==='customer'?'<button data-kep-tab="business">Business Accounts</button><button data-kep-tab="demand">Supply Exchange</button><button data-kep-tab="disputes">Report a Dispute</button>':'<button data-kep-tab="insurance">Insurance Referrals</button><button data-kep-tab="performance">Supplier Performance</button>')+'<button data-kep-tab="auctions">Produce Auctions</button><button data-kep-tab="contracts">Supply Contracts</button><button data-kep-tab="forecasts">Market Outlook</button></div>';}
 function shell(){
  const side=$('.sidebar'),main=$('main.main');
  if(!side||!main||$('#enterprise'))return;
  const b=document.createElement('button');b.className='nav-item';b.dataset.section='enterprise';
  b.innerHTML='<span class="symbol">✦</span> '+(role==='customer'?'Business & Auctions':'Auctions & Bulk Supply');
  b.addEventListener('click',()=>{if(typeof window.showSection==='function')window.showSection('enterprise');load(role==='customer'?'business':'auctions');});
  const nav=side.querySelector('.nav-label')?.parentElement||side;nav.appendChild(b);
  const sec=document.createElement('section');sec.id='enterprise';sec.dataset.section='enterprise';sec.className=role==='customer'?'content-section':'section';
  sec.innerHTML='<div class="kep-wrap" id="kepRoot">Open your KIMZ enterprise workspace.</div>';main.appendChild(sec);
 }
 async function load(which){
  const root=$('#kepRoot');if(!root)return;
  root.innerHTML=header('KIMZ Enterprise Services','Loading your secure account records…')+notice('Please wait.');
  try{
   if(role==='customer'&&which==='business')await business(root);
   else if(which==='auctions')await auctions(root);
   else if(role==='customer'&&which==='disputes')await disputes(root);
   else if(role==='customer'&&which==='demand')await demand(root);
   else if(role==='farmer'&&which==='insurance')await insurance(root);
   else if(role==='farmer'&&which==='performance')await performance(root);
   else if(which==='forecasts')await forecasts(root);\n   else if(which==='contracts')await contracts(root);
  }catch(e){root.innerHTML=header('KIMZ Enterprise Services','A request could not be completed.')+notice(esc(e.message||e));}
 }
 async function business(root){
  const a=await sb.from('business_accounts').select('*').eq('user_id',user.id).order('created_at',{ascending:false}).limit(1);
  if(a.error)throw a.error;const account=a.data?.[0]||null;
  const po=account?await sb.from('business_purchase_orders').select('*').eq('business_account_id',account.id).order('created_at',{ascending:false}):{data:[]};
  if(po.error)throw po.error;
  const accountCard=account
   ?'<div class="kep-card"><div class="kep-row"><strong>'+esc(account.business_name)+'</strong><span class="kep-pill">'+esc(nice(account.status))+'</span></div><p class="kep-muted">Business type: '+esc(nice(account.business_type))+' · '+esc(account.district)+' · Credit terms: '+account.credit_terms_days+' days</p></div>'
   :'<div class="kep-card"><h3>Apply for a business account</h3><form class="kep-form" data-kep-form="business"><label>Business name<input name="business_name" required></label><label>Business type<select name="business_type"><option value="hotel">Hotel</option><option value="restaurant">Restaurant</option><option value="school">School</option><option value="supermarket">Supermarket</option><option value="processor">Processor</option><option value="retailer">Retailer</option><option value="institution">Institution</option><option value="other">Other</option></select></label><label>Contact name<input name="contact_name" required></label><label>Contact phone<input name="contact_phone" required></label><label>District<input name="district" required></label><div class="kep-wide"><button class="kep-btn">Submit business application</button></div></form></div>';
  const poForm=account?.status==='approved'
   ?'<div class="kep-card"><h3>Submit a bulk purchase order</h3><form class="kep-form" data-kep-form="po"><label>Commodity<input name="commodity" required></label><label>Quantity<input name="quantity" type="number" min="0.01" step="any" required></label><label>Unit<input name="unit" required placeholder="kg, bags, crates"></label><label>Target price per unit (UGX)<input name="target_price" type="number" min="0" step="any"></label><label>Required by<input name="required_by" type="date"></label><label>Delivery district<input name="delivery_district" required></label><label class="kep-wide">Requirements<textarea name="notes"></textarea></label><div class="kep-wide"><button class="kep-btn">Submit purchase order</button></div></form></div>'
   :'<div class="kep-card kep-muted">Bulk purchase orders become available after KIMZ approves the business account. Approval does not automatically provide credit.</div>';
  const history=rows(po.data||[],x=>'<div class="kep-row"><span><strong>'+esc(x.reference_code)+'</strong><br>'+esc(x.commodity)+' · '+esc(x.quantity)+' '+esc(x.unit)+'<br><small class="kep-muted">'+esc(x.delivery_district)+' · '+esc(x.required_by||'Date not set')+'</small></span><span class="kep-pill">'+esc(nice(x.status))+'</span></div>','No purchase orders yet.');
  root.innerHTML=header('KIMZ Business Accounts','A dedicated procurement workspace for hotels, restaurants, schools, supermarkets, processors and other institutions.')+tabs()+accountCard+poForm+'<div class="kep-card"><h3>Purchase order history</h3>'+history+'</div>'+notice('Business applications and orders are private to your account. KIMZ will confirm pricing, availability and delivery separately.');
 }
 async function auctions(root){
  const live=await sb.from('auction_listings').select('id,seller_id,commodity,quantity,unit,starting_price,starts_at,ends_at,status').eq('status','live').order('ends_at',{ascending:true}).limit(100);
  if(live.error)throw live.error;
  const mine=await sb.from('auction_bids').select('id,auction_id,bid_amount,quantity,status,created_at').eq('bidder_id',user.id).order('created_at',{ascending:false}).limit(100);
  if(mine.error)throw mine.error;
  let farmerSection='';
  if(role==='farmer'){
   const p=await sb.from('products').select('id,name,unit,stock_quantity,status').eq('farmer_id',user.id).eq('status','active').limit(100);if(p.error)throw p.error;
   const own=await sb.from('auction_listings').select('*').eq('seller_id',user.id).order('created_at',{ascending:false}).limit(100);if(own.error)throw own.error;
   const bids=own.data.length?await sb.from('auction_bids').select('*').in('auction_id',own.data.map(x=>x.id)).order('created_at',{ascending:false}):{data:[]};if(bids.error)throw bids.error;
   const options=p.data.map(x=>'<option value="'+x.id+'" data-stock="'+esc(x.stock_quantity)+'">'+esc(x.name)+' · '+esc(x.stock_quantity)+' '+esc(x.unit)+'</option>').join('');
   farmerSection='<div class="kep-card"><h3>Create an auction listing</h3><form class="kep-form" data-kep-form="auction"><label>Product<select name="product_id" required><option value="">Select your active product</option>'+options+'</select></label><label>Quantity<input name="quantity" type="number" min="0.01" step="any" required></label><label>Starting price per unit (UGX)<input name="starting_price" type="number" min="1" required></label><label>Reserve price per unit (UGX)<input name="reserve_price" type="number" min="1"></label><label>Starts at<input name="starts_at" type="datetime-local" required></label><label>Ends at<input name="ends_at" type="datetime-local" required></label><div class="kep-wide"><button class="kep-btn">Submit auction for review</button></div></form></div>'+
    '<div class="kep-card"><h3>Your auction lots</h3>'+rows(own.data,x=>'<div class="kep-row"><span><strong>'+esc(x.commodity)+'</strong><br>'+esc(x.quantity)+' '+esc(x.unit)+' · '+money(x.starting_price)+'/unit</span><span class="kep-pill">'+esc(nice(x.status))+'</span></div>','No auction lots created yet.')+'</div>'+
    '<div class="kep-card"><h3>Bids on your lots</h3>'+rows(bids.data||[],x=>'<div class="kep-row"><span>'+esc(x.bidder_id.slice(0,8))+' · '+money(x.bid_amount)+'</span><span class="kep-pill">'+esc(nice(x.status))+'</span></div>','No bids received yet.')+'</div>';
  }
  const liveRows=rows(live.data||[],x=>'<div class="kep-card"><div class="kep-row"><strong>'+esc(x.commodity)+' · '+esc(x.quantity)+' '+esc(x.unit)+'</strong><span class="kep-pill">'+esc(nice(x.status))+'</span></div><p class="kep-muted">Starting price: '+money(x.starting_price)+' per '+esc(x.unit)+' · Ends '+new Date(x.ends_at).toLocaleString('en-UG')+'</p><form class="kep-form" data-kep-form="bid"><input type="hidden" name="auction_id" value="'+x.id+'"><label>Your bid per unit (UGX)<input name="bid_amount" type="number" min="'+x.starting_price+'" step="any" required></label><label>Quantity<input name="quantity" type="number" min="0.01" max="'+x.quantity+'" step="any" required></label><div class="kep-wide"><button class="kep-btn">Place bid</button></div></form></div>','No live auctions at the moment. Check back soon.');
  const bidHistory=rows(mine.data||[],x=>'<div class="kep-row"><span>'+esc(x.auction_id.slice(0,8))+' · '+money(x.bid_amount)+' / unit · '+esc(x.quantity)+' units</span><span class="kep-pill">'+esc(nice(x.status))+'</span></div>','You have not placed any bids.');
  root.innerHTML=header('KIMZ Produce Auctions','Farmers can list produce lots for bidding. Buyers can submit competitive bids on live auctions.')+tabs()+farmerSection+'<div class="kep-card"><h3>Live auctions</h3>'+liveRows+'</div><div class="kep-card"><h3>Your submitted bids</h3>'+bidHistory+'</div>'+notice('Bids are not payments. The database checks auction timing, lot quantity and the current leading bid. KIMZ must confirm the winning offer and separately arrange payment, stock allocation and fulfilment.');
 }
 async function disputes(root){
  const r=await sb.from('kimz_disputes').select('*').eq('opened_by',user.id).order('created_at',{ascending:false}).limit(100);if(r.error)throw r.error;
  const history=rows(r.data||[],x=>'<div class="kep-row"><span><strong>'+esc(x.subject)+'</strong><br>'+esc(nice(x.category))+' · '+new Date(x.created_at).toLocaleDateString('en-UG')+'<br><small class="kep-muted">'+esc(x.resolution||'Awaiting review')+'</small></span><span class="kep-pill">'+esc(nice(x.status))+'</span></div>','No disputes submitted.');
  root.innerHTML=header('Dispute Resolution','Report delivery, quality, payment, quantity or conduct concerns linked to your KIMZ order.')+tabs()+'<div class="kep-card"><h3>Submit a dispute</h3><form class="kep-form" data-kep-form="dispute"><label>Order UUID (optional)<input name="order_id"></label><label>Category<select name="category"><option value="delivery">Delivery</option><option value="quality">Quality</option><option value="payment">Payment</option><option value="quantity">Quantity</option><option value="conduct">Conduct</option><option value="other">Other</option></select></label><label>Subject<input name="subject" required></label><label>Evidence reference<input name="evidence_reference" placeholder="Optional secure evidence reference"></label><label class="kep-wide">Describe the issue<textarea name="description" required></textarea></label><div class="kep-wide"><button class="kep-btn">Submit dispute</button></div></form></div><div class="kep-card"><h3>Your dispute history</h3>'+history+'</div>';
 }
 async function demand(root){
  const r=await sb.from('kimz_demand_signals').select('id,commodity,quantity,unit,preferred_district,target_price,needed_by,status,created_at').eq('buyer_id',user.id).order('created_at',{ascending:false}).limit(100);if(r.error)throw r.error;
  root.innerHTML=header('National Supply Exchange','Tell verified suppliers what your business needs. KIMZ can use these demand signals to identify potential supply matches.')+tabs()+'<div class="kep-card"><h3>Publish a procurement requirement</h3><form class="kep-form" data-kep-form="demand"><label>Commodity<input name="commodity" required placeholder="e.g. maize grain"></label><label>Quantity<input name="quantity" type="number" min="0.01" step="any" required></label><label>Unit<input name="unit" required placeholder="kg, bags, tonnes"></label><label>Preferred district<input name="preferred_district"></label><label>Target price per unit (UGX)<input name="target_price" type="number" min="0" step="any"></label><label>Required by<input name="needed_by" type="date"></label><label class="kep-wide">Quality and delivery requirements<textarea name="notes"></textarea></label><div class="kep-wide"><button class="kep-btn">Publish demand signal</button></div></form></div><div class="kep-card"><h3>Your demand signals</h3>'+rows(r.data||[],x=>'<div class="kep-row"><span><strong>'+esc(x.commodity)+'</strong><br>'+esc(x.quantity)+' '+esc(x.unit)+' · '+esc(x.preferred_district||'Any district')+'<br><small class="kep-muted">Target: '+money(x.target_price)+' · Needed: '+esc(x.needed_by||'Flexible')+'</small></span><span class="kep-pill">'+esc(nice(x.status))+'</span></div>','No procurement requirements yet.')+'</div>'+notice('A demand signal is not a purchase order or a binding offer. Confirm supplier identity, quality, quantity, price and delivery terms before agreeing to trade.');
 }
 async function insurance(root){
  const r=await sb.from('kimz_insurance_referrals').select('*').eq('farmer_id',user.id).order('created_at',{ascending:false}).limit(100);if(r.error)throw r.error;
  root.innerHTML=header('Agricultural Insurance Gateway','Record an insurance enquiry and follow its referral status. Insurance cover is provided only by the named insurer, not by KIMZ.')+tabs()+'<div class="kep-card"><h3>Request an insurer referral</h3><form class="kep-form" data-kep-form="insurance"><label>Insurer name<input name="insurer_name" required></label><label>Insurer contact (optional)<input name="insurer_contact"></label><label>Asset type<select name="product_type"><option value="crop">Crop</option><option value="livestock">Livestock</option><option value="equipment">Equipment</option><option value="other">Other</option></select></label><label>Commodity / asset<input name="commodity"></label><label>District<input name="insured_district"></label><label>Estimated insured value (UGX)<input name="estimated_insured_value" type="number" min="0" step="any"></label><div class="kep-wide"><button class="kep-btn">Submit referral request</button></div></form></div><div class="kep-card"><h3>Your insurance referrals</h3>'+rows(r.data||[],x=>'<div class="kep-row"><span><strong>'+esc(x.insurer_name)+'</strong><br>'+esc(x.product_type)+' · '+esc(x.commodity||'Asset not specified')+' · '+esc(x.insured_district||'District not specified')+'<br><small class="kep-muted">Value: '+money(x.estimated_insured_value)+' · Claim: '+esc(nice(x.claim_status))+'</small></span><span class="kep-pill">'+esc(nice(x.referral_status))+'</span></div>','No insurance referrals recorded.')+'</div>'+notice('KIMZ does not sell insurance, collect premiums, guarantee coverage or decide claims. Verify that the insurer is licensed and review the policy directly before paying.');
 }
 async function performance(root){
  const r=await sb.from('kimz_supplier_scorecards').select('*').eq('supplier_id',user.id).order('created_at',{ascending:false}).limit(100);if(r.error)throw r.error;
  root.innerHTML=header('Supplier Performance Index','Review your KIMZ supplier scorecards and the evidence recorded during each assessment.')+tabs()+'<div class="kep-card"><h3>Your performance reviews</h3>'+rows(r.data||[],x=>'<div class="kep-row"><span><strong>'+esc(nice(x.score_band))+' · '+x.score+'/100</strong><br>'+esc(x.supplier_role)+' · '+esc(x.review_period_start)+' to '+esc(x.review_period_end)+'<br><small class="kep-muted">Completed deliveries: '+x.completed_deliveries+' · On time: '+x.on_time_deliveries+' · Quality passes: '+x.quality_passes+' · Disputes: '+x.dispute_count+'<br>'+esc(x.evidence_summary||'No additional notes.')+'</small></span><span class="kep-pill">Reviewed</span></div>','No supplier scorecards have been issued to your account.')+'</div>'+notice('Scores are administrative assessments based on recorded platform evidence. They are not independent certification and do not automatically suspend an account.');
 }
 async function contracts(root){
  const r=await sb.from('kimz_supply_contracts').select('*').order('created_at',{ascending:false}).limit(100);if(r.error)throw r.error;
  const ids=(r.data||[]).map(x=>x.id);let milestones=[];
  if(ids.length){const m=await sb.from('kimz_contract_milestones').select('*').in('contract_id',ids).order('due_date',{ascending:true});if(m.error)throw m.error;milestones=m.data||[];}
  root.innerHTML=header('Supply Contract Register','Review formal supply agreements in which your account is the buyer or supplier.')+tabs()+'<div class="kep-card"><h3>Your supply contracts</h3>'+rows(r.data||[],x=>'<div class="kep-row"><span><strong>'+esc(x.contract_reference)+' · '+esc(x.commodity)+'</strong><br>'+esc(x.quantity)+' '+esc(x.unit)+' · '+money(x.total_value)+'<br><small class="kep-muted">Delivery: '+esc(x.delivery_district)+' · Deadline: '+esc(x.delivery_deadline||'Not set')+' · Payment terms: '+esc(x.payment_terms||'To be agreed')+'</small></span><span class="kep-pill">'+esc(nice(x.status))+'</span></div>','No supply contracts are linked to your account.')+'</div><div class="kep-card"><h3>Contract milestones</h3>'+rows(milestones,x=>'<div class="kep-row"><span><strong>'+esc(x.milestone_name)+'</strong><br><small class="kep-muted">Due: '+esc(x.due_date||'Not scheduled')+' · '+esc(x.notes||'')+'</small></span><span class="kep-pill">'+esc(nice(x.status))+'</span></div>','No contract milestones recorded.')+'</div>'+notice('Only the named buyer and supplier accounts can read a contract. Contact KIMZ to discuss changes, acceptance, fulfilment or a dispute; this page does not itself execute payments.');
 }
 async function forecasts(root){
  const r=await sb.from('kimz_market_forecasts').select('commodity,district,period_start,period_end,predicted_demand,predicted_supply,predicted_price,unit,confidence_percent,assumptions,limitations').eq('status','published').order('period_start',{ascending:false}).limit(100);if(r.error)throw r.error;
  root.innerHTML=header('Uganda Market Outlook','Published commodity outlooks recorded by KIMZ, with assumptions and confidence notes.')+tabs()+'<div class="kep-card"><h3>Published market forecasts</h3>'+rows(r.data||[],x=>'<div class="kep-row"><span><strong>'+esc(x.commodity)+' · '+esc(x.district||'National')+'</strong><br>'+esc(x.period_start)+' to '+esc(x.period_end)+' · Expected price: '+money(x.predicted_price)+'<br><small class="kep-muted">Demand: '+esc(x.predicted_demand)+' '+esc(x.unit)+' · Supply: '+esc(x.predicted_supply)+' '+esc(x.unit)+' · Confidence: '+esc(x.confidence_percent)+'%<br>Assumptions: '+esc(x.assumptions||'Not stated')+'<br>Limitations: '+esc(x.limitations||'Not stated')+'</small></span><span class="kep-pill">Outlook</span></div>','No market outlooks have been published yet.')+'</div>'+notice('Forecasts are estimates, not guaranteed prices or supply. Review the stated data sources, assumptions and limitations before making commercial decisions.');
 }
 async function submit(form){
  const x=Object.fromEntries(new FormData(form));let r;
  if(form.dataset.kepForm==='business')r=await sb.from('business_accounts').insert({user_id:user.id,business_name:x.business_name,business_type:x.business_type,contact_name:x.contact_name,contact_phone:x.contact_phone,district:x.district,status:'pending',credit_terms_days:0});
  else if(form.dataset.kepForm==='po'){
   const a=await sb.from('business_accounts').select('id').eq('user_id',user.id).eq('status','approved').maybeSingle();if(a.error)throw a.error;if(!a.data)throw new Error('Your business account is not approved yet.');
   r=await sb.from('business_purchase_orders').insert({business_account_id:a.data.id,customer_id:user.id,reference_code:'KZ-PO-'+Date.now(),commodity:x.commodity,quantity:Number(x.quantity),unit:x.unit,target_price:x.target_price?Number(x.target_price):null,required_by:x.required_by||null,delivery_district:x.delivery_district,notes:x.notes||null,status:'submitted'});
  }else if(form.dataset.kepForm==='auction'){
   const product=await sb.from('products').select('name,unit,stock_quantity').eq('id',x.product_id).eq('farmer_id',user.id).single();if(product.error)throw product.error;
   const quantity=Number(x.quantity);if(quantity>Number(product.data.stock_quantity))throw new Error('Auction quantity cannot exceed your available listed stock.');
   r=await sb.from('auction_listings').insert({seller_id:user.id,product_id:x.product_id,commodity:product.data.name,quantity,unit:product.data.unit,starting_price:Number(x.starting_price),reserve_price:x.reserve_price?Number(x.reserve_price):null,starts_at:new Date(x.starts_at).toISOString(),ends_at:new Date(x.ends_at).toISOString(),status:'scheduled'});
  }else if(form.dataset.kepForm==='bid')r=await sb.from('auction_bids').insert({auction_id:x.auction_id,bidder_id:user.id,bid_amount:Number(x.bid_amount),quantity:Number(x.quantity)});
  else if(form.dataset.kepForm==='dispute')r=await sb.from('kimz_disputes').insert({opened_by:user.id,order_id:x.order_id||null,category:x.category,subject:x.subject,description:x.description,evidence_reference:x.evidence_reference||null,status:'open',priority:'normal'});
  else if(form.dataset.kepForm==='demand')r=await sb.from('kimz_demand_signals').insert({buyer_id:user.id,commodity:x.commodity,quantity:Number(x.quantity),unit:x.unit,preferred_district:x.preferred_district||null,target_price:x.target_price?Number(x.target_price):null,needed_by:x.needed_by||null,notes:x.notes||null,status:'open'});
  else if(form.dataset.kepForm==='insurance')r=await sb.from('kimz_insurance_referrals').insert({farmer_id:user.id,insurer_name:x.insurer_name,insurer_contact:x.insurer_contact||null,product_type:x.product_type,commodity:x.commodity||null,insured_district:x.insured_district||null,estimated_insured_value:x.estimated_insured_value?Number(x.estimated_insured_value):null,referral_status:'submitted',claim_status:'not_filed'});
  if(r?.error)throw r.error;
  await load(({business:'business',po:'business',demand:'demand',insurance:'insurance',performance:'performance',dispute:'disputes',auction:'auctions',bid:'auctions'})[form.dataset.kepForm]||'auctions');
 }
 async function start(){
  const u=await sb.auth.getUser();user=u.data?.user;if(!user)return;
  const p=await sb.from('profiles').select('role').eq('id',user.id).maybeSingle();role=p.data?.role;
  if(!['customer','farmer'].includes(role))return;
  styles();shell();const root=$('#enterprise');if(!root||root.dataset.kepBound)return;root.dataset.kepBound='1';
  root.addEventListener('click',e=>{const b=e.target.closest('[data-kep-tab]');if(b)load(b.dataset.kepTab);});
  root.addEventListener('submit',async e=>{const f=e.target.closest('[data-kep-form]');if(!f)return;e.preventDefault();try{await submit(f);}catch(err){alert(err.message||String(err));}});
  root.addEventListener('change',e=>{if(e.target.matches('[name=product_id]')){const q=root.querySelector('[name=quantity]');if(q)q.max=e.target.selectedOptions[0]?.dataset.stock||'';}});
 }
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',start,{once:true});else start();
})();