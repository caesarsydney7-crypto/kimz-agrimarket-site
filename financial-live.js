/* KIMZ wallet and farmer payout interface. Money-changing actions are server-side RPCs/Edge Functions. */
(() => {
  'use strict';
  const sb = window.kimzSupabase;
  if (!sb) return;
  const $ = id => document.getElementById(id);
  const money = value => 'UGX ' + new Intl.NumberFormat('en-UG',{maximumFractionDigits:0}).format(Number(value || 0));
  const safe = value => String(value ?? '—').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const date = value => value ? new Date(value).toLocaleString('en-UG',{dateStyle:'medium',timeStyle:'short'}) : '—';
  let user = null, profile = null;
  function message(id, text, error=false){const el=$(id);if(el){el.textContent=text;el.style.color=error?'#a33e3b':'#286448';}}
  async function identity(){
    const {data:{user:u},error}=await sb.auth.getUser();
    if(error||!u)return null;
    const {data:p}=await sb.from('profiles').select('id,role,is_active').eq('id',u.id).maybeSingle();
    user=u;profile=p;return p;
  }
  async function loadCustomerWallet(){
    const {data:w,error}=await sb.from('wallets').select('id,balance,status,currency').eq('user_id',user.id).maybeSingle();
    if(error){message('walletDepositMessage','Could not load wallet: '+error.message,true);return;}
    if($('customerWalletBalance'))$('customerWalletBalance').textContent=money(w?.balance);
    if($('customerWalletStatus'))$('customerWalletStatus').textContent=w?.status==='active'?'ACTIVE':String(w?.status||'UNAVAILABLE').toUpperCase();
    const {data:tx,error:te}=await sb.from('wallet_transactions').select('transaction_type,amount,description,reference,created_at').eq('wallet_id',w?.id||'00000000-0000-0000-0000-000000000000').order('created_at',{ascending:false}).limit(30);
    if(te){message('walletDepositMessage','Wallet history could not be loaded: '+te.message,true);return;}
    const body=$('customerWalletTransactions');if(body){body.innerHTML=(tx||[]).map(t=>`<tr><td>${safe(date(t.created_at))}</td><td>${safe((t.description||t.transaction_type||'Activity'))}</td><td>${safe(t.reference||'—')}</td><td>${money(t.amount)}</td></tr>`).join('');}
    if($('customerWalletEmpty'))$('customerWalletEmpty').style.display=tx?.length?'none':'block';
  }
  async function loadFarmerWallet(){
    const {data:w,error}=await sb.from('wallets').select('id,balance,pending_balance,status').eq('user_id',user.id).maybeSingle();
    if(error){message('farmerWalletEmpty','Could not load earnings: '+error.message,true);return;}
    if($('farmerAvailableBalance'))$('farmerAvailableBalance').textContent=money(w?.balance);
    if($('farmerPendingBalance'))$('farmerPendingBalance').textContent=money(w?.pending_balance);
    const {data:tx,error:te}=await sb.from('wallet_transactions').select('transaction_type,amount,description,reference,created_at').eq('wallet_id',w?.id||'00000000-0000-0000-0000-000000000000').order('created_at',{ascending:false}).limit(50);
    if(te){message('farmerWalletEmpty','Could not load transactions: '+te.message,true);return;}
    const body=$('farmerWalletTransactions');if(body)body.innerHTML=(tx||[]).map(t=>`<tr><td>${safe(date(t.created_at))}</td><td>${safe(t.description||t.transaction_type)}</td><td>${safe(t.reference||'—')}</td><td>${money(t.amount)}</td></tr>`).join('');
    if($('farmerWalletEmpty'))$('farmerWalletEmpty').style.display=tx?.length?'none':'block';
  }
  async function loadFarmerTransferRecipients(){
    const select=$('farmerTransferRecipient');if(!select)return;
    const search=$('farmerTransferSearch')?.value.trim()||'';
    const status=$('farmerTransferRecipientStatus');
    select.replaceChildren(new Option('Loading approved farmers…',''));
    if(status)status.textContent='';
    const {data,error}=await sb.rpc('list_kimz_farmer_transfer_recipients',{p_search:search||null});
    select.replaceChildren();
    if(error){
      select.add(new Option('Farmer list unavailable',''));
      if(status)status.textContent='Could not load farmers: '+error.message;
      return;
    }
    if(!data?.length){
      select.add(new Option('No matching approved farmers found',''));
      if(status)status.textContent='Only active, verified KIMZ farmers with active wallets can receive transfers.';
      return;
    }
    select.add(new Option('Select a recipient farmer',''));
    data.forEach(f=>{
      const label=(f.farm_name||'KIMZ farmer')+(f.district?' · '+f.district:'');
      select.add(new Option(label,f.farmer_id));
    });
    if(status)status.textContent=data.length+' approved farmer'+(data.length===1?'':'s')+' available.';
  }
  async function farmerWalletTransfer(event){
    event.preventDefault();
    const form=event.currentTarget;
    const button=$('farmerTransferSubmit');
    const recipient=$('farmerTransferRecipient')?.value;
    const amount=Number($('farmerTransferAmount')?.value);
    const recipientLabel=$('farmerTransferRecipient')?.selectedOptions?.[0]?.textContent||'the selected farmer';
    if(!recipient){message('farmerTransferMessage','Select a recipient farmer first.',true);return;}
    if(!Number.isSafeInteger(amount)||amount<=0){message('farmerTransferMessage','Enter a valid whole amount in UGX.',true);return;}
    if(!confirm('Send '+money(amount)+' to '+recipientLabel+'? This moves money from your available KIMZ wallet balance and cannot be cancelled after confirmation.'))return;
    if(button){button.disabled=true;button.textContent='PROCESSING TRANSFER…';}
    message('farmerTransferMessage','Processing your secure wallet transfer…');
    const requestKey='farmer-transfer-'+crypto.randomUUID();
    const {data,error}=await sb.rpc('transfer_kimz_farmer_wallet',{
      p_recipient_farmer_id:recipient,
      p_amount:amount,
      p_request_key:requestKey
    });
    if(button){button.disabled=false;button.textContent='Review and Send Money';}
    if(error||!data?.ok){
      message('farmerTransferMessage','Transfer was not completed: '+(error?.message||data?.error||'Please try again.'),true);
      return;
    }
    form.reset();
    message('farmerTransferMessage',(data.duplicate?'This transfer request was already processed. ':'Transfer successful. ')+money(amount)+' was sent to '+recipientLabel+'. Reference: '+data.reference);
    await loadFarmerWallet();
    await loadFarmerTransferRecipients();
  }
  async function deposit(event){
    event.preventDefault();
    const button=$('walletDepositSubmit');if(button)button.disabled=true;
    message('walletDepositMessage','Connecting securely to IntesaPay TEST…');
    const amount=Number($('walletDepositAmount')?.value);
    const method=$('walletDepositMethod')?.value;
    const msisdn=$('walletDepositPhone')?.value?.trim();
    const idempotency='kimz-deposit-'+crypto.randomUUID();
    const {data,error}=await sb.functions.invoke('initiate-kimz-wallet-deposit',{body:{amount,payment_method:method,msisdn,idempotency_key:idempotency}});
    if(button)button.disabled=false;
    if(error||!data?.ok){message('walletDepositMessage',data?.error||error?.message||'Deposit could not be started. Try again.',true);return;}
    message('walletDepositMessage',`Payment request sent for ${money(amount)}. Approve the prompt on your phone. Your wallet will receive the full amount after provider confirmation. Reference: ${data.reference||'pending'}.`);
    $('walletDepositForm')?.reset();
    await loadCustomerWallet();
  }
  async function loadCustomerWithdrawals(){
    const box=$('customerWithdrawalHistory');if(!box)return;
    const {data,error}=await sb.from('wallet_withdrawal_requests').select('id,amount,payout_method,status,created_at,admin_note').eq('customer_id',user.id).order('created_at',{ascending:false}).limit(20);
    if(error){box.textContent='Withdrawal history unavailable: '+error.message;return;}
    box.replaceChildren();
    if(!data?.length){box.textContent='No withdrawal requests yet.';return;}
    data.forEach(x=>{const p=document.createElement('p');p.textContent=money(x.amount)+' · '+x.payout_method.replace(/_/g,' ')+' · '+x.status.toUpperCase()+' · '+date(x.created_at)+(x.admin_note?' · '+x.admin_note:'');box.append(p);});
  }
  async function customerWithdrawal(event){
    event.preventDefault();const form=event.currentTarget;const button=form.querySelector('button[type="submit"]');if(button){button.disabled=true;button.textContent='SUBMITTING…';}
    const amount=Number($('customerWithdrawAmount')?.value);const method=$('customerWithdrawMethod')?.value;const destination=$('customerWithdrawDestination')?.value.trim();
    const {data,error}=await sb.rpc('request_kimz_customer_withdrawal',{p_amount:amount,p_payout_method:method,p_destination_reference:destination,p_request_key:'kimz-customer-withdrawal-'+crypto.randomUUID()});
    if(button){button.disabled=false;button.textContent='Request withdrawal';}
    if(error){message('customerWithdrawalMessage','Withdrawal request failed: '+error.message,true);return;}
    form.reset();message('customerWithdrawalMessage','Withdrawal request recorded. The amount is reserved while KIMZ reviews and executes the transfer. Request: '+data.request_id);await loadCustomerWallet();await loadCustomerWithdrawals();
  }
  async function transporterPayout(event){
    event.preventDefault();const form=event.currentTarget;const button=form.querySelector('button[type="submit"]');if(button){button.disabled=true;button.textContent='SUBMITTING…';}
    const amount=Number($('payoutAmount')?.value);const method=$('payoutChannel')?.value;const destination=$('payoutDestination')?.value.trim();
    const {data,error}=await sb.rpc('request_kimz_transporter_payout',{p_amount:amount,p_payout_method:method,p_destination_reference:destination,p_request_key:'kimz-transporter-payout-'+crypto.randomUUID()});
    if(button){button.disabled=false;button.textContent='Submit Payout Request';}
    if(error){message('transporterPayoutMessage','Payout request failed: '+error.message,true);return;}
    form.reset();message('transporterPayoutMessage','Payout request recorded and funds reserved. KIMZ will review it and execute the transfer manually. Request: '+data.request_id);await loadTransporterPayouts();
  }
  async function loadTransporterPayouts(){
    const box=$('transporterPayoutHistory');if(!box)return;
    const {data,error}=await sb.from('transporter_payout_requests').select('id,amount,payout_method,status,created_at,admin_note').eq('transporter_id',user.id).order('created_at',{ascending:false}).limit(20);
    if(error){box.textContent='Payout history unavailable: '+error.message;return;}
    box.replaceChildren();if(!data?.length){box.textContent='No payout requests yet.';return;}
    data.forEach(x=>{const p=document.createElement('p');p.textContent=money(x.amount)+' · '+x.payout_method.replace(/_/g,' ')+' · '+x.status.toUpperCase()+' · '+date(x.created_at)+(x.admin_note?' · '+x.admin_note:'');box.append(p);});
  }

  async function payout(event){
    event.preventDefault();
    const button=$('withdrawSubmit');if(button)button.disabled=true;
    const amount=Number($('withdrawAmount')?.value);
    const method=$('withdrawChannel')?.value;
    const destination=$('withdrawAccount')?.value?.trim();
    const requestKey='kimz-payout-'+crypto.randomUUID();
    const {data,error}=await sb.rpc('request_kimz_farmer_payout',{p_amount:amount,p_payout_method:method,p_destination_reference:destination,p_request_key:requestKey});
    if(button)button.disabled=false;
    if(error){alert('Payout request was not submitted: '+error.message);return;}
    alert('Your payout request has been recorded. KIMZ will review it and execute the transfer manually through the approved provider console. Request: '+data.request_id);
    $('withdrawalForm')?.reset();await loadFarmerWallet();
  }

  async function saveCustomerProfile(event){
    event.preventDefault();event.stopImmediatePropagation();
    const button=event.currentTarget.querySelector('button[type="submit"]');
    if(button){button.disabled=true;button.textContent='SAVING…';}
    const name=$('customerName')?.value.trim()||'';
    const phone=$('customerPhone')?.value.trim()||'';
    const {error}=await sb.from('profiles').update({display_name:name||null,phone:phone||null,district:$('customerDistrict')?.value.trim()||null,updated_at:new Date().toISOString()}).eq('id',user.id);
    if(button){button.disabled=false;button.textContent='Save Profile';}
    if(error){message('profileMessage','Profile could not be saved: '+error.message,true);return;}
    message('profileMessage','Your profile details have been saved.');
  }
  async function loadCustomerProfile(){
    const {data:p,error}=await sb.from('profiles').select('display_name,phone,district').eq('id',user.id).maybeSingle();
    if(error){message('profileMessage','Profile could not be loaded: '+error.message,true);return;}
    if($('customerName'))$('customerName').value=p?.display_name||'';
    if($('customerPhone'))$('customerPhone').value=p?.phone||'';
    if($('customerDistrict'))$('customerDistrict').value=p?.district||'';
    const {data:{user:u}}=await sb.auth.getUser();
    if($('customerEmail')){$('customerEmail').value=u?.email||'';$('customerEmail').readOnly=true;$('customerEmail').title='Email changes require a verified account email update.';}
  }


  async function loadSupportHistory(){
    const box=$('customerSupportHistory');if(!box)return;
    const {data,error}=await sb.from('support_requests').select('id,category,message,status,created_at,admin_note').eq('customer_id',user.id).order('created_at',{ascending:false}).limit(30);
    if(error){box.textContent='Could not load support requests: '+error.message;return;}
    box.replaceChildren();
    if(!data?.length){box.textContent='No support requests submitted yet.';return;}
    data.forEach(t=>{const item=document.createElement('div');item.style.cssText='padding:10px 0;border-bottom:1px solid #e8ece7';
      const title=document.createElement('strong');title.textContent=t.category.replace(/_/g,' ').toUpperCase()+' · '+t.status.toUpperCase();
      const detail=document.createElement('p');detail.textContent=t.message;detail.style.margin='5px 0';
      const date=document.createElement('small');date.textContent=new Date(t.created_at).toLocaleString('en-UG');
      item.append(title,detail,date);if(t.admin_note){const note=document.createElement('p');note.textContent='KIMZ response: '+t.admin_note;item.append(note);}box.append(item);
    });
  }
  async function submitSupportRequest(event){
    event.preventDefault();const form=event.currentTarget;const btn=form.querySelector('button[type="submit"]');if(btn){btn.disabled=true;btn.textContent='SUBMITTING…';}
    const labels={'Order issue':'order_issue','Refund request':'refund_request','Delivery assistance':'delivery_assistance','General enquiry':'general_enquiry'};
    const category=labels[$('supportCategory')?.value]||'general_enquiry';const messageText=$('supportMessage')?.value.trim()||'';
    if(messageText.length<10){message('customerSupportHistory','Please describe the issue in at least 10 characters.',true);if(btn){btn.disabled=false;btn.textContent='Submit Request';}return;}
    let orderId=null;const orderRef=$('supportOrder')?.value.trim()||'';
    if(orderRef){const {data:o,error}=await sb.from('orders').select('id').eq('order_number',orderRef).eq('customer_id',user.id).maybeSingle();if(error||!o){message('customerSupportHistory','That order number was not found on your account. Check it and try again.',true);if(btn){btn.disabled=false;btn.textContent='Submit Request';}return;}orderId=o.id;}
    const {error}=await sb.from('support_requests').insert({customer_id:user.id,order_id:orderId,category,message:messageText,status:'open'});
    if(btn){btn.disabled=false;btn.textContent='Submit Request';}
    if(error){message('customerSupportHistory','Request could not be submitted: '+error.message,true);return;}
    form.reset();message('customerSupportHistory','Your request has been sent to KIMZ support.');await loadSupportHistory();
  }

  async function start(){
    const hasCustomer=$('walletDepositForm');const hasFarmer=$('withdrawalForm')&&$('farmerAvailableBalance');const hasTransporter=$('payoutForm');
    if(!hasCustomer&&!hasFarmer&&!hasTransporter)return;
    const p=await identity();if(!p)return;
    if(hasCustomer&&p.role==='customer'){
      const profileForm=$('profileForm');
      if(profileForm&&!$('profileMessage')){const m=document.createElement('p');m.id='profileMessage';m.setAttribute('role','status');profileForm.appendChild(m);}
      await loadCustomerProfile();
      if(profileForm&&!profileForm.dataset.kimzBound){profileForm.dataset.kimzBound='1';profileForm.addEventListener('submit',saveCustomerProfile,true);}

      $('walletDepositForm').addEventListener('submit',deposit);
      $('walletRefresh')?.addEventListener('click',loadCustomerWallet);
      await loadCustomerWallet();
      $('customerWithdrawalForm')?.addEventListener('submit',customerWithdrawal);await loadCustomerWithdrawals();
      const supportForm=$('supportForm');if(supportForm&&!supportForm.dataset.kimzBound){supportForm.dataset.kimzBound='1';supportForm.addEventListener('submit',submitSupportRequest);}
      await loadSupportHistory();
    }
    if(hasFarmer&&p.role==='farmer'){
      $('withdrawalForm').addEventListener('submit',payout);
      const farmerTransferForm=$('farmerTransferForm');
      if(farmerTransferForm&&!farmerTransferForm.dataset.kimzBound){
        farmerTransferForm.dataset.kimzBound='1';
        farmerTransferForm.addEventListener('submit',farmerWalletTransfer);
      }
      $('farmerTransferSearchButton')?.addEventListener('click',loadFarmerTransferRecipients);
      $('farmerTransferSearch')?.addEventListener('keydown',e=>{if(e.key==='Enter'){e.preventDefault();loadFarmerTransferRecipients();}});
      await loadFarmerTransferRecipients();
      await loadFarmerWallet();
    }
    if(hasTransporter&&p.role==='transporter'){
      $('payoutForm').addEventListener('submit',transporterPayout);await loadTransporterPayouts();
      const method=$('payoutChannel');if(method){method.innerHTML='<option value="mtn_momo">MTN Mobile Money</option><option value="airtel_money">Airtel Money</option><option value="bank_transfer">Bank Transfer</option>';}
    }
  }
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',start);else start();
})();
