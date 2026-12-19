/* KIMZ Agrimarket live dashboards: read-only, RLS-enforced data layer. */
(() => {
  'use strict';
  const sb = window.kimzSupabase;
  const page = location.pathname.split('/').pop();
  const expected = ({'farmer.html':'farmer','customer.html':'customer','transporter.html':'transporter','admin.html':'admin'})[page];
  const $ = (id) => document.getElementById(id);
  const money = (v) => 'UGX ' + new Intl.NumberFormat('en-UG').format(Number(v || 0));
  const date = (v) => v ? new Date(v).toLocaleDateString('en-UG',{day:'2-digit',month:'short',year:'numeric'}) : '—';
  const set = (id, value) => { const el=$(id); if(el) el.textContent=value; };
  const cell = (tr, value) => { const td=document.createElement('td'); td.textContent=(value===null||value===undefined||value==='')?'—':String(value); tr.appendChild(td); };
  const row = (tbody, values) => { const tr=document.createElement('tr'); values.forEach(v=>cell(tr,v)); tbody.appendChild(tr); };
  const clear = (id) => { const el=$(id); if(el) el.replaceChildren(); return el; };
  const statusText = (v) => String(v||'pending').replace(/_/g,' ').toUpperCase();
  function addPanel(sectionId, heading, headers, rows) {
    const section=$(sectionId); if(!section) return;
    let panel=section.querySelector('[data-live-panel]');
    if(!panel){ panel=document.createElement('div'); panel.className='panel table-wrap'; panel.dataset.livePanel='true'; const h=document.createElement('h3'); h.textContent=heading; h.style.margin='0 0 14px'; panel.appendChild(h); const table=document.createElement('table'); const thead=document.createElement('thead'); const hr=document.createElement('tr'); headers.forEach(x=>cell(hr,x)); thead.appendChild(hr); table.appendChild(thead); const body=document.createElement('tbody'); body.dataset.liveRows='true'; table.appendChild(body); panel.appendChild(table); section.appendChild(panel); }
    const body=panel.querySelector('[data-live-rows]'); body.replaceChildren();
    if(!rows.length){ const tr=document.createElement('tr'); const td=document.createElement('td'); td.colSpan=headers.length; td.textContent='No live records yet.'; tr.appendChild(td); body.appendChild(tr); }
    else rows.forEach(values=>row(body,values));
  }
  function showError(message){ let box=$('kimzLiveError'); if(!box){box=document.createElement('div');box.id='kimzLiveError';box.style.cssText='margin:16px 0;padding:13px 16px;border:1px solid #efd9a9;background:#fff8e8;color:#70551f;border-radius:9px;font:12px/1.6 Arial'; document.querySelector('main')?.prepend(box);} box.textContent=message; }
  async function start(){
    const nav=document.querySelector('.header-links,.header-right');
    if(nav&&!$('kimzSignOut')){
      const out=document.createElement('button');out.id='kimzSignOut';out.type='button';out.textContent='Sign out';
      out.style.cssText='border:1px solid currentColor;background:transparent;color:inherit;padding:9px 13px;border-radius:7px;font:inherit;font-size:12px;font-weight:700;cursor:pointer;margin-left:8px';
      out.addEventListener('click',async()=>{out.disabled=true;out.textContent='Signing out…';const {error}=await sb.auth.signOut();if(error){out.disabled=false;out.textContent='Sign out';showError('Sign out failed: '+error.message);return;}location.replace('account.html');});
      nav.appendChild(out);
    }
    document.body.style.visibility='hidden';
    if(!sb){document.body.style.visibility='visible';showError('KIMZ could not load its secure database connection. Refresh while connected to the internet.');return;}
    const {data:{user},error:authError}=await sb.auth.getUser();
    if(authError||!user){location.replace('account.html');return;}
    const {data:profile,error:profileError}=await sb.from('profiles').select('id,role,display_name,phone,is_active').eq('id',user.id).maybeSingle();
    if(profileError||!profile){document.body.style.visibility='visible';showError('Your account profile could not be loaded. Please sign out and sign in again.');return;}
    if(profile.role!==expected){location.replace(({farmer:'farmer.html',customer:'customer.html',transporter:'transporter.html',admin:'admin.html'})[profile.role]||'account.html');return;}
    if(profile.is_active===false){document.body.style.visibility='visible';showError('This account is currently inactive. Contact KIMZ support.');return;}
    document.body.style.visibility='visible';
    if(expected==='admin'){
      if(window.initKimzAdminConsole) await window.initKimzAdminConsole(user,profile);
      else showError('The administrator console module could not be loaded. Refresh the page.');
      return;
    }
    if(expected==='farmer') await farmer(user,profile);
    if(expected==='customer') await customer(user,profile);
    if(expected==='transporter') await transporter(user,profile);
  }
  async function farmer(user,profile){
    const [{data:fp,error:fe},{data:products,error:pe},{data:wallet},{data:items,error:ie}]=await Promise.all([
      sb.from('farmer_profiles').select('farm_name,region,district,verification_status').eq('farmer_id',user.id).maybeSingle(),
      sb.from('products').select('id,name,unit,price,stock_quantity,status,created_at,categories(name)').eq('farmer_id',user.id).order('created_at',{ascending:false}),
      sb.from('wallets').select('id,balance').eq('user_id',user.id).maybeSingle(),
      sb.from('order_items').select('id,product_name_snapshot,quantity,line_total,created_at,order_id').eq('farmer_id',user.id).order('created_at',{ascending:false}).limit(30)
    ]);
    const {data:tx,error:txError}=await sb.from('wallet_transactions').select('id,transaction_type,amount,description,created_at,wallet_id').eq('wallet_id',wallet?.id||'00000000-0000-0000-0000-000000000000').order('created_at',{ascending:false}).limit(15);
    if(txError)showError('Farmer wallet activity could not be loaded: '+txError.message);
    if(fe) showError('Farmer profile could not be read: '+fe.message);
    if(pe) showError('Product records could not be read: '+pe.message);
    const accountName=profile.display_name||user.email?.split('@')[0]||'Farmer'; set('sideFarmName',accountName); set('sideFarmLabel',fp?.farm_name||'Farmer account');
    set('verificationBadge',statusText(fp?.verification_status));
    if($('verificationBadge')) $('verificationBadge').className='verify';
    const list=products||[]; set('productCount',list.length); set('stockCount',list.reduce((n,p)=>n+Number(p.stock_quantity||0),0));
    const statH3=$('overview')?.querySelectorAll('.stats .stat h3'); if(statH3?.[1]) statH3[1].textContent=(items||[]).length;
    if(statH3?.[2]) statH3[2].textContent=money(wallet?.balance);
    if(statH3?.[3]) statH3[3].textContent=list.reduce((n,p)=>n+Number(p.stock_quantity||0),0).toLocaleString('en-UG');
    const pbody=clear('productRows'); if(pbody){list.forEach(p=>row(pbody,[p.name,p.categories?.name||'—',money(p.price)+' / '+p.unit,p.stock_quantity,statusText(p.status)]));}
    if($('productEmpty')) $('productEmpty').style.display=list.length?'none':'block';
    const ibody=clear('inventoryRows'); if(ibody) list.forEach(p=>row(ibody,[p.name,p.stock_quantity,p.unit,Number(p.stock_quantity)<=0?'OUT OF STOCK':Number(p.stock_quantity)<=10?'LOW STOCK':'AVAILABLE','Managed in product listing']));
    set('inventoryProducts',list.length);set('inventoryUnits',list.reduce((n,p)=>n+Number(p.stock_quantity||0),0));set('lowStock',list.filter(p=>Number(p.stock_quantity)>0&&Number(p.stock_quantity)<=10).length);set('outStock',list.filter(p=>Number(p.stock_quantity)<=0).length);
    const orderRows=(items||[]).map(i=>[i.product_name_snapshot, i.quantity, money(i.line_total),date(i.created_at)]); addPanel('orders','Live order items',['Product','Quantity','Product value','Date'],orderRows);
    const orderEmpty=$('#orders .empty');if(orderEmpty)orderEmpty.style.display=orderRows.length?'none':'block';
    addPanel('transactions','Wallet activity',['Type','Amount','Description','Date'],(tx||[]).filter(t=>t.wallet_id).map(t=>[statusText(t.transaction_type),money(t.amount),t.description,date(t.created_at)]));
    const earn=document.querySelector('#earnings .earning-card h2'); if(earn) earn.textContent=money(wallet?.balance);
    if(ie) showError('Some farmer order records could not be loaded: '+ie.message);
    if(fp?.verification_status!=='approved') showError('Your farmer account is '+statusText(fp?.verification_status||'pending')+'. Product selling is unavailable until KIMZ approves your verification.');
    if (window.initKimzFarmerProducts) await window.initKimzFarmerProducts(user, fp);
    await initKimzTraceability(user, fp, list);
  }

  async function initKimzTraceability(user, fp, products){
    if(!$('kimzBatchForm'))return;
    const form=$('kimzBatchForm'),status=$('kimzBatchStatus'),list=$('kimzBatchList'),productInput=$('kimzBatchProduct'),datalist=$('kimzBatchProducts');
    (products||[]).forEach(p=>{const o=document.createElement('option');o.value=p.name;datalist.appendChild(o);});
    if(fp?.district&&!$('kimzBatchDistrict').value)$('kimzBatchDistrict').value=fp.district;
    const regions={Central:'Central',Eastern:'Eastern',Northern:'Northern',Western:'Western'};
    if(fp?.region&&regions[fp.region])$('kimzBatchRegion').value=regions[fp.region];
    const passportUrl=token=>location.origin+'/trace.html?batch='+encodeURIComponent(token);
    let activeBatch=null,dialog=$('kimzJourneyDialog');
    if(!dialog){
      const css=document.createElement('style');
      css.textContent='.kimz-journey-dialog{width:min(540px,calc(100% - 24px));border:0;border-radius:15px;padding:0;box-shadow:0 24px 80px #071b1450;color:#173d30}.kimz-journey-dialog::backdrop{background:#071b14b8}.kimz-journey-head{padding:19px 21px;background:#123d2d;color:white;display:flex;justify-content:space-between;align-items:flex-start}.kimz-journey-head h3{margin:5px 0;font:600 22px Georgia,serif}.kimz-journey-head small{font-size:9px;letter-spacing:1px;color:#e4c68e}.kimz-journey-close{border:0;background:#ffffff20;color:white;border-radius:7px;width:34px;height:34px;font-size:22px}.kimz-journey-form{padding:20px;display:grid;gap:12px}.kimz-journey-form label{display:grid;gap:6px;font-size:11px;font-weight:750;color:#56665b}.kimz-journey-form input,.kimz-journey-form select,.kimz-journey-form textarea{width:100%;padding:11px;border:1px solid #dce5dd;border-radius:7px;background:white;color:#173d30;font:inherit;font-size:12px}.kimz-journey-actions,.kimz-batch-actions{display:flex;gap:8px;flex-wrap:wrap}.kimz-journey-actions{justify-content:flex-end}.kimz-batch-actions{margin-top:12px}.kimz-batch-qr{width:112px;height:112px;object-fit:contain;border:1px solid #e5e9e3;padding:5px;background:white}.kimz-journey-status{font-size:10px;color:#68756b;min-height:16px}';
      document.head.appendChild(css);
      dialog=document.createElement('dialog');dialog.id='kimzJourneyDialog';dialog.className='kimz-journey-dialog';
      dialog.innerHTML='<div class="kimz-journey-head"><div><small>KIMZ BATCH PASSPORT</small><h3>Record a journey update</h3></div><button type="button" class="kimz-journey-close" aria-label="Close">×</button></div><form class="kimz-journey-form" id="kimzJourneyForm"><label>Journey stage<select id="kimzJourneyType" required><option value="quality_checked">Quality checked</option><option value="packed">Packed</option><option value="collected">Collected</option><option value="dispatched">Dispatched</option><option value="delivered">Delivered</option><option value="note">General update</option></select></label><label>What happened?<textarea id="kimzJourneyDescription" rows="3" minlength="3" maxlength="500" required placeholder="Describe this stage of the produce journey…"></textarea></label><label>Location (optional)<input id="kimzJourneyLocation" maxlength="120" placeholder="e.g. Mukono collection centre"></label><label>Date and time<input id="kimzJourneyAt" type="datetime-local" required></label><p class="kimz-journey-status" id="kimzJourneyStatus" role="status" aria-live="polite"></p><div class="kimz-journey-actions"><button type="button" class="secondary" id="kimzJourneyCancel">Cancel</button><button type="submit" class="primary" id="kimzJourneySave">Save journey update</button></div></form>';
      document.body.appendChild(dialog);
      dialog.querySelector('.kimz-journey-close').addEventListener('click',()=>dialog.close());
      $('kimzJourneyCancel').addEventListener('click',()=>dialog.close());
      dialog.addEventListener('click',e=>{if(e.target===dialog)dialog.close();});
      $('kimzJourneyForm').addEventListener('submit',async e=>{
        e.preventDefault();if(!activeBatch)return;
        const button=$('kimzJourneySave'),message=$('kimzJourneyStatus');button.disabled=true;button.textContent='Saving securely…';message.textContent='';
        try{
          const payload={batch_id:activeBatch.id,event_type:$('kimzJourneyType').value,description:$('kimzJourneyDescription').value.trim(),location:$('kimzJourneyLocation').value.trim()||null,event_at:new Date($('kimzJourneyAt').value).toISOString(),created_by:user.id};
          const {error}=await sb.from('produce_batch_events').insert(payload);if(error)throw error;
          dialog.close();$('kimzJourneyForm').reset();await load();
        }catch(error){message.textContent=error.message||'Could not save this journey update.';}
        finally{button.disabled=false;button.textContent='Save journey update';}
      });
    }
    function openJourney(batch){activeBatch=batch;$('kimzJourneyForm').reset();$('kimzJourneyAt').value=new Date(Date.now()-new Date().getTimezoneOffset()*60000).toISOString().slice(0,16);$('kimzJourneyStatus').textContent='';dialog.showModal();}
    async function load(){
      list.replaceChildren();
      const {data,error}=await sb.from('produce_batches').select('id,public_token,product_name,batch_reference,quantity,unit,harvest_date,district,region,quality_grade,status,created_at').eq('farmer_id',user.id).order('created_at',{ascending:false});
      if(error){list.textContent='Could not load traceability records: '+error.message;return;}
      if(!data?.length){const empty=document.createElement('div');empty.className='empty';empty.textContent='No produce batches registered yet. Create your first batch passport above.';list.appendChild(empty);return;}
      data.forEach(batch=>{
        const card=document.createElement('article');card.className='product-card';
        const link=passportUrl(batch.public_token),qr='https://api.qrserver.com/v1/create-qr-code/?size=240x240&margin=10&data='+encodeURIComponent(link);
        const badge=document.createElement('span');badge.className='pill green';badge.textContent='TRACEABLE BATCH';
        const ref=document.createElement('span');ref.className='muted';ref.style.fontSize='9px';ref.textContent=batch.batch_reference;
        const top=document.createElement('div');top.style.cssText='display:flex;justify-content:space-between;gap:10px';top.append(badge,ref);
        const title=document.createElement('h3');title.style.marginTop='12px';title.textContent=batch.product_name;
        const meta=document.createElement('p');meta.textContent=Number(batch.quantity).toLocaleString('en-UG')+' '+batch.unit+' · '+batch.district+(batch.region?' · '+batch.region:'');
        const harvest=document.createElement('p');harvest.textContent='Harvest: '+(batch.harvest_date||'Not recorded')+' · '+batch.quality_grade;
        const qrRow=document.createElement('div');qrRow.style.cssText='display:flex;align-items:center;gap:13px;flex-wrap:wrap;margin:12px 0';
        const image=document.createElement('img');image.className='kimz-batch-qr';image.src=qr;image.alt='QR code for '+batch.batch_reference;image.loading='lazy';
        const linkBox=document.createElement('div');linkBox.style.cssText='min-width:0;flex:1';
        const caption=document.createElement('small');caption.className='muted';caption.textContent='PUBLIC BATCH PASSPORT';
        const url=document.createElement('p');url.style.cssText='overflow-wrap:anywhere;font-size:10px';url.textContent=link;
        const copy=document.createElement('button');copy.type='button';copy.className='secondary';copy.textContent='Copy passport link';copy.addEventListener('click',async()=>{try{await navigator.clipboard.writeText(link);copy.textContent='Copied ✓';}catch(_){window.prompt('Copy this passport link',link);}});
        linkBox.append(caption,url,copy);qrRow.append(image,linkBox);
        const actions=document.createElement('div');actions.className='kimz-batch-actions';
        const update=document.createElement('button');update.type='button';update.className='primary';update.textContent='Add journey update';update.addEventListener('click',()=>openJourney(batch));
        const view=document.createElement('a');view.className='secondary';view.href=link;view.target='_blank';view.rel='noopener';view.textContent='View passport ↗';
        const share=document.createElement('button');share.type='button';share.className='secondary';share.textContent='Share batch';share.addEventListener('click',async()=>{if(navigator.share){try{await navigator.share({title:'KIMZ Produce Passport · '+batch.product_name,text:'View the recorded journey for batch '+batch.batch_reference, url:link});}catch(e){if(e.name!=='AbortError')window.alert('Sharing was unavailable. Copy the passport link instead.');}}else{try{await navigator.clipboard.writeText(link);share.textContent='Link copied ✓';}catch(_){window.prompt('Copy this passport link',link);}}});
        actions.append(update,view,share);card.append(top,title,meta,harvest,qrRow,actions);list.appendChild(card);
      });
    }
    if(!form.dataset.bound){
      form.dataset.bound='true';
      form.addEventListener('submit',async e=>{
        e.preventDefault();const button=$('kimzBatchSubmit');button.disabled=true;button.textContent='Creating secure batch…';status.textContent='';
        try{
          if(fp?.verification_status!=='approved')throw new Error('Only KIMZ-approved farmer accounts can create public batch passports.');
          const productName=productInput.value.trim(),product=(products||[]).find(p=>p.name.toLowerCase()===productName.toLowerCase());
          const payload={farmer_id:user.id,product_id:product?.id||null,product_name:productName,batch_reference:$('kimzBatchReference').value.trim(),quantity:Number($('kimzBatchQuantity').value),unit:$('kimzBatchUnit').value,harvest_date:$('kimzBatchHarvest').value||null,district:$('kimzBatchDistrict').value.trim(),region:$('kimzBatchRegion').value,quality_grade:$('kimzBatchGrade').value,notes:$('kimzBatchNotes').value.trim()||null};
          const {data,error}=await sb.from('produce_batches').insert(payload).select('id,public_token,harvest_date').single();if(error)throw error;
          if(data.harvest_date){const {error:eventError}=await sb.from('produce_batch_events').insert({batch_id:data.id,event_type:'harvested',description:'Harvest date recorded by the farmer.',event_at:data.harvest_date+'T12:00:00',created_by:user.id});if(eventError)throw new Error('Batch was created, but the harvest event could not be saved: '+eventError.message);}
          form.reset();status.textContent='Batch passport created. Its QR code is ready below.';await load();
        }catch(error){status.textContent=error.message||'Could not create batch passport.';}
        finally{button.disabled=false;button.textContent='Create batch passport & QR ↗';}
      });
      $('kimzBatchRefresh').addEventListener('click',load);
    }
    await load();
  }

  async function customer(user,profile){
    const accountName=profile.display_name||user.email?.split('@')[0]||'Customer';
    set('customerAccountName',accountName);
    set('customerAvatar',(accountName.trim()[0]||'U').toUpperCase());
    const [{data:orders,error:oe},{data:wallet},{data:addresses}]=await Promise.all([
      sb.from('orders').select('id,order_number,status,total_amount,created_at,order_items(product_name_snapshot,quantity),deliveries(tracking_code,status,delivery_mode,delivery_fee,assigned_at,picked_up_at,delivered_at)').eq('customer_id',user.id).order('created_at',{ascending:false}).limit(50),
      sb.from('wallets').select('id,balance').eq('user_id',user.id).maybeSingle(),
      sb.from('addresses').select('id').eq('user_id',user.id)
    ]);
    const {data:tx,error:txError}=await sb.from('wallet_transactions').select('id,transaction_type,amount,description,created_at,wallet_id').eq('wallet_id',wallet?.id||'00000000-0000-0000-0000-000000000000').order('created_at',{ascending:false}).limit(20);
    if(txError)showError('Customer wallet activity could not be loaded: '+txError.message);
    if(oe) showError('Your order history could not be loaded: '+oe.message);
    const list=orders||[];set('totalOrders',list.length);set('addressCount',(addresses||[]).length);
    const active=list.filter(o=>!['delivered','cancelled','refunded'].includes(String(o.status).toLowerCase()));set('activeOrders',active.length);
    const deliveryTotal=document.querySelector('#overview .stats .stat:nth-child(3) h3');if(deliveryTotal)deliveryTotal.textContent=money(wallet?.balance);
    const refundResult=list.length?await sb.from('refund_requests').select('order_id,status').in('order_id',list.map(o=>o.id)):({data:[],error:null});
    const refundMap=new Map((refundResult.data||[]).map(x=>[x.order_id,x.status]));
    if(refundResult.error)showError('Refund request status could not be loaded: '+refundResult.error.message);
    window.__kimzCustomerOrders=list;
    const recent=clear('recentOrders');if(recent)list.slice(0,5).forEach(o=>{const tr=document.createElement('tr');[o.order_number,date(o.created_at),money(o.total_amount),statusText(o.status)].forEach(v=>cell(tr,v));const td=document.createElement('td');const track=document.createElement('button');track.type='button';track.className='secondary-btn';track.textContent='Track order';track.dataset.trackOrder=o.id;track.style.cssText='padding:7px 10px;font-size:11px';td.appendChild(track);tr.appendChild(td);recent.appendChild(tr);});
    if(recent&&!recent.dataset.trackingBound){recent.dataset.trackingBound='true';recent.addEventListener('click',e=>{const b=e.target.closest('[data-track-order]');if(!b)return;const target=document.querySelector('#allOrders [data-track-order="'+b.dataset.trackOrder+'"]');target?.click();});}
    const all=clear('allOrders');if(all)list.forEach(o=>{
      const tr=document.createElement('tr');
      const names=(o.order_items||[]).map(i=>i.product_name_snapshot+' × '+i.quantity).join(', ')||'Order items';
      [o.order_number,names,date(o.created_at),money(o.total_amount),statusText(o.status)].forEach(v=>cell(tr,v));
      const action=document.createElement('td');
      const track=document.createElement('button');track.type='button';track.textContent='Track order';track.dataset.trackOrder=o.id;track.className='secondary-btn';track.style.cssText='padding:7px 10px;font-size:11px;margin:2px';action.appendChild(track);
      const existing=refundMap.get(o.id);
      if(existing){const note=document.createElement('small');note.textContent='Refund '+statusText(existing);note.style.display='block';action.appendChild(note);}
      else if(['paid','confirmed','processing'].includes(String(o.status).toLowerCase())){
        const b=document.createElement('button');b.type='button';b.textContent='Request refund';b.dataset.requestRefund=o.id;b.className='secondary-btn';b.style.cssText='padding:7px 10px;font-size:11px;margin:2px';action.appendChild(b);
      }
      tr.appendChild(action);all.appendChild(tr);
    });
    if(all&&!all.dataset.customerActionsBound){
      all.dataset.customerActionsBound='true';
      all.addEventListener('click',async e=>{
        const track=e.target.closest('[data-track-order]');
        if(track){
          const order=(window.__kimzCustomerOrders||[]).find(x=>x.id===track.dataset.trackOrder);if(!order)return;
          let dialog=document.getElementById('kimzOrderTrackingDialog');
          if(!dialog){
            const trackingStyle=document.createElement('style');trackingStyle.textContent='.kimz-tracking-dialog{width:min(560px,calc(100% - 24px));max-width:560px;border:0;border-radius:16px;padding:0;color:#20372a;box-shadow:0 24px 80px #071b1450}.kimz-tracking-dialog::backdrop{background:#071b14b8}.kimz-tracking-head{padding:20px 22px;background:#123d2d;color:#fff;display:flex;justify-content:space-between;align-items:center;gap:12px}.kimz-tracking-head small{font-size:9px;letter-spacing:1.4px;color:#e4c68e}.kimz-tracking-head h2{font:normal 22px Georgia,serif;margin:7px 0 0}.kimz-tracking-close{border:0;border-radius:8px;background:#ffffff20;color:#fff;width:36px;height:36px;font-size:22px}.kimz-tracking-summary{margin:18px 20px;padding:12px;background:#f0f5ef;border-radius:9px;font-size:12px;line-height:1.6}.kimz-tracking-timeline{list-style:none;margin:8px 22px 24px;padding:0 0 0 23px;border-left:2px solid #dce7dd}.kimz-tracking-timeline li{position:relative;padding:0 0 22px 13px;display:grid;gap:5px}.kimz-tracking-timeline li:before{content:"";position:absolute;left:-30px;top:2px;width:12px;height:12px;border-radius:50%;background:#cbd5cc;border:3px solid #fff;box-shadow:0 0 0 1px #cbd5cc}.kimz-tracking-timeline li.done:before{background:#286448;box-shadow:0 0 0 1px #286448}.kimz-tracking-timeline li.current:before{background:#c49a50;box-shadow:0 0 0 1px #c49a50}.kimz-tracking-timeline strong{font-size:13px}.kimz-tracking-timeline span,.kimz-tracking-timeline small{font-size:11px;color:#718075;line-height:1.5}.kimz-tracking-cancelled{margin:0 20px 18px;padding:12px;background:#fff2ef;color:#9b4439;border-radius:8px;font-size:12px}@media(max-width:520px){.kimz-tracking-dialog{max-height:90vh;overflow:auto}.kimz-tracking-head{padding:17px}.kimz-tracking-timeline{margin-left:18px;margin-right:18px}}';document.head.appendChild(trackingStyle);
            dialog=document.createElement('dialog');dialog.id='kimzOrderTrackingDialog';dialog.className='kimz-tracking-dialog';
            dialog.innerHTML='<div class="kimz-tracking-head"><div><small>KIMZ ORDER TRACKING</small><h2 id="kimzTrackingTitle">Order progress</h2></div><button type="button" class="kimz-tracking-close" aria-label="Close tracking">×</button></div><div id="kimzTrackingBody"></div>';
            document.body.appendChild(dialog);
            dialog.querySelector('.kimz-tracking-close').addEventListener('click',()=>dialog.close());
            dialog.addEventListener('click',ev=>{if(ev.target===dialog)dialog.close();});
          }
          const d=order.deliveries?.[0]||{};
          const status=String(d.status||order.status||'pending_payment').toLowerCase();
          const cancelled=['cancelled','refunded'].includes(status)||['cancelled','refunded'].includes(String(order.status).toLowerCase());
          const stages=[
            {key:'placed',label:'Order placed',detail:'KIMZ received your order.',done:true,time:order.created_at},
            {key:'paid',label:'Payment confirmed',detail:'Payment has been confirmed.',done:!['pending_payment','payment_pending'].includes(String(order.status).toLowerCase()),time:null},
            {key:'preparing',label:'Farmer preparing order',detail:'The order is being prepared for collection.',done:['processing','ready_for_pickup','assigned','picked_up','in_transit','delivered','completed'].includes(String(order.status).toLowerCase())||!!d.assigned_at,time:null},
            {key:'assigned',label:'Delivery arranged',detail:'A delivery partner has been assigned.',done:!!d.assigned_at,time:d.assigned_at},
            {key:'picked',label:'Picked up',detail:'Your goods have left the collection point.',done:!!d.picked_up_at,time:d.picked_up_at},
            {key:'transit',label:'On the way',detail:'Your delivery is travelling to the destination.',done:['in_transit','delivered','completed'].includes(status),time:status==='in_transit'?d.picked_up_at:null},
            {key:'delivered',label:'Delivered',detail:'Your order has been marked as delivered.',done:!!d.delivered_at||['delivered','completed'].includes(status),time:d.delivered_at}
          ];
          const current=stages.findIndex(s=>!s.done);
          const fmt=v=>v?new Date(v).toLocaleString('en-UG',{dateStyle:'medium',timeStyle:'short'}):'';
          document.getElementById('kimzTrackingTitle').textContent='Order '+order.order_number;
          const body=document.getElementById('kimzTrackingBody');body.replaceChildren();
          const summary=document.createElement('p');summary.className='kimz-tracking-summary';summary.textContent='Current status: '+statusText(order.status)+(d.tracking_code?' · Tracking code: '+d.tracking_code:'');body.appendChild(summary);
          if(cancelled){const note=document.createElement('p');note.className='kimz-tracking-cancelled';note.textContent='This order is '+statusText(order.status)+'. Contact KIMZ support if you need assistance.';body.appendChild(note);}
          const timeline=document.createElement('ol');timeline.className='kimz-tracking-timeline';
          stages.forEach((stage,index)=>{
            const item=document.createElement('li');item.className=stage.done?'done':(!cancelled&&index===current?'current':'');
            const title=document.createElement('strong');title.textContent=stage.label;
            const detail=document.createElement('span');detail.textContent=stage.detail;
            const time=document.createElement('small');time.textContent=fmt(stage.time);
            item.append(title,detail,time);timeline.appendChild(item);
          });
          body.appendChild(timeline);dialog.showModal();return;
        }
        const b=e.target.closest('[data-request-refund]');if(!b)return;
        const reason=prompt('Tell KIMZ why you are requesting a refund (at least 5 characters):');
        if(!reason||reason.trim().length<5)return;
        if(!confirm('Submit a full-order refund request? If approved, the refund will be credited to your KIMZ wallet.'))return;
        b.disabled=true;
        const {data,error}=await sb.rpc('request_kimz_refund',{p_order_id:b.dataset.requestRefund,p_reason:reason.trim()});
        if(error){alert('Refund request could not be submitted: '+error.message);b.disabled=false;return;}
        alert('Your refund request has been submitted. Status: '+(data?.status||'requested')+'.');
        await customer(user,profile);
      });
    }
    if($('noOrders'))$('noOrders').style.display=list.length?'none':'block';
    const cards=document.querySelectorAll('#wallet .wallet-card');if(cards[0]?.querySelector('h2'))cards[0].querySelector('h2').textContent=money(wallet?.balance);if(cards[1]?.querySelector('h2'))cards[1].querySelector('h2').textContent=(tx||[]).length+' transactions';
    addPanel('wallet','Recent wallet transactions',['Type','Amount','Description','Date'],(tx||[]).map(t=>[statusText(t.transaction_type),money(t.amount),t.description,date(t.created_at)]));
    if(!window.__kimzCustomerOrderRealtime){
      window.__kimzCustomerOrderRealtime=sb.channel('kimz-customer-order-updates-'+user.id)
        .on('postgres_changes',{event:'*',schema:'public',table:'orders',filter:'customer_id=eq.'+user.id},()=>customer(user,profile))
        .on('postgres_changes',{event:'*',schema:'public',table:'deliveries'},payload=>{const changed=payload.new||payload.old;if(changed?.order_id&&(window.__kimzCustomerOrders||[]).some(o=>o.id===changed.order_id))customer(user,profile);})
        .subscribe();
    }
    if($('profileForm')){const name=$('profileForm').querySelector('input');if(name&&profile.display_name)name.value=profile.display_name;}
  }
  async function transporter(user,profile){
    const [{data:tp,error:te},{data:deliveries,error:de},{data:wallet}]=await Promise.all([
      sb.from('transporter_profiles').select('business_name,vehicle_type,vehicle_registration,service_regions,verification_status').eq('transporter_id',user.id).maybeSingle(),
      sb.from('deliveries').select('id,order_id,status,delivery_fee,tracking_code,assigned_at,picked_up_at,delivered_at,delivery_mode').eq('transporter_id',user.id).order('created_at',{ascending:false}).limit(100),
      sb.from('wallets').select('id,balance').eq('user_id',user.id).maybeSingle()
    ]);
    const {data:tx,error:txError}=await sb.from('wallet_transactions').select('id,transaction_type,amount,description,created_at,wallet_id').eq('wallet_id',wallet?.id||'00000000-0000-0000-0000-000000000000').order('created_at',{ascending:false}).limit(20);
    if(txError)showError('Transporter wallet activity could not be loaded: '+txError.message);
    if(te)showError('Transporter profile could not be loaded: '+te.message);if(de)showError('Assigned deliveries could not be loaded: '+de.message);
    const list=deliveries||[];const done=list.filter(d=>['delivered','completed'].includes(String(d.status).toLowerCase()));const active=list.filter(d=>!['delivered','completed','cancelled'].includes(String(d.status).toLowerCase()));
    set('totalDeliveries',done.length);set('activeDeliveries',active.length);
    const stats=document.querySelectorAll('#overview .stats .stat h3');if(stats[2])stats[2].textContent=money(wallet?.balance);if(stats[3])stats[3].textContent=tp?.verification_status==='approved'?'Verified':'Pending';
    addPanel('assignments','Assigned delivery jobs',['Tracking code','Delivery mode','Fee','Status','Assigned'],active.map(d=>[d.tracking_code||d.id.slice(0,8),d.delivery_mode,money(d.delivery_fee),statusText(d.status),date(d.assigned_at)]));
    const actionSection=$('assignments');
    if(actionSection){
      let actionPanel=actionSection.querySelector('[data-transporter-actions]');
      if(!actionPanel){actionPanel=document.createElement('div');actionPanel.className='panel table-wrap';actionPanel.dataset.transporterActions='true';const h=document.createElement('h3');h.textContent='Update delivery progress';h.style.margin='0 0 14px';actionPanel.appendChild(h);const table=document.createElement('table');const head=document.createElement('thead');const hr=document.createElement('tr');['Tracking code','Current stage','Next action'].forEach(v=>cell(hr,v));head.appendChild(hr);table.appendChild(head);const body=document.createElement('tbody');body.dataset.transporterActionRows='true';table.appendChild(body);actionPanel.appendChild(table);actionSection.appendChild(actionPanel);}
      const body=actionPanel.querySelector('[data-transporter-action-rows]');body.replaceChildren();
      const actionable=active.filter(d=>['assigned','picked_up','in_transit'].includes(d.status));
      if(!actionable.length){const tr=document.createElement('tr');const td=document.createElement('td');td.colSpan=3;td.textContent='No assigned deliveries require an update.';tr.appendChild(td);body.appendChild(tr);}
      actionable.forEach(d=>{const tr=document.createElement('tr');cell(tr,d.tracking_code||d.id.slice(0,8));cell(tr,statusText(d.status));const td=document.createElement('td');const b=document.createElement('button');b.type='button';b.className='secondary-btn';b.textContent=d.status==='assigned'?'Confirm pickup':d.status==='picked_up'?'Start transit':'Confirm delivery';b.addEventListener('click',async()=>{const next=d.status==='assigned'?'picked_up':d.status==='picked_up'?'in_transit':'delivered';const promptText=next==='delivered'?'Confirm that the customer has received the order. This releases eligible farmer earnings.':'Confirm update to '+next.replace('_',' ')+'?';if(!confirm(promptText))return;b.disabled=true;const {data,error}=await sb.rpc('transporter_update_kimz_delivery',{p_delivery_id:d.id,p_next_status:next});if(error){alert('Delivery update failed: '+error.message);b.disabled=false;return;}alert('Delivery updated: '+statusText(next));await transporter(user,profile);});td.appendChild(b);tr.appendChild(td);body.appendChild(tr);});
    }
    addPanel('active','Current deliveries',['Tracking code','Delivery mode','Status','Pickup date'],active.map(d=>[d.tracking_code||d.id.slice(0,8),d.delivery_mode,statusText(d.status),date(d.picked_up_at)]));
    addPanel('history','Completed deliveries',['Tracking code','Delivery mode','Completed','Fee'],done.map(d=>[d.tracking_code||d.id.slice(0,8),d.delivery_mode,date(d.delivered_at),money(d.delivery_fee)]));
    const cards=document.querySelectorAll('#earnings .earning-card h2');if(cards[0])cards[0].textContent=money(wallet?.balance);if(cards[1])cards[1].textContent=money(done.reduce((n,d)=>n+Number(d.delivery_fee||0),0));
    addPanel('payouts','Wallet activity',['Type','Amount','Description','Date'],(tx||[]).map(t=>[statusText(t.transaction_type),money(t.amount),t.description,date(t.created_at)]));
    if($('businessName'))$('businessName').value=tp?.business_name||'';
    if($('vehicleType'))$('vehicleType').value=tp?.vehicle_type||'';
    if($('vehicleRegistration'))$('vehicleRegistration').value=tp?.vehicle_registration||'';
    if($('serviceRegions'))$('serviceRegions').value=(tp?.service_regions||[]).join(', ');
    const profileForm=$('transporterProfileForm');
    if(profileForm&&!profileForm.dataset.bound){profileForm.dataset.bound='true';profileForm.addEventListener('submit',async e=>{e.preventDefault();const businessName=$('businessName').value.trim();const vehicleType=$('vehicleType').value.trim();const vehicleRegistration=$('vehicleRegistration').value.trim();const regions=$('serviceRegions').value.split(',').map(x=>x.trim()).filter(Boolean);if(!businessName||!vehicleType||!vehicleRegistration||!regions.length){alert('Complete all transporter and vehicle details. Separate service areas with commas.');return;}const b=profileForm.querySelector('button[type="submit"]');b.disabled=true;b.textContent='SUBMITTING…';const {data,error}=await sb.rpc('submit_kimz_transporter_profile',{p_business_name:businessName,p_vehicle_type:vehicleType,p_vehicle_registration:vehicleRegistration,p_service_regions:regions});if(error){alert('Application could not be saved: '+error.message);b.disabled=false;b.textContent='SUBMIT / UPDATE APPLICATION';return;}alert('Transporter details saved. Your application is '+statusText(data?.verification_status||'pending')+'. KIMZ must verify your supporting documents before assignments are enabled.');await transporter(user,profile);});}
    if(tp?.verification_status!=='approved')showError('Your transporter account is '+statusText(tp?.verification_status||'pending')+'. Submit your vehicle details and wait for KIMZ approval before receiving assignments.');
  }
  document.addEventListener('DOMContentLoaded',start);
})();
