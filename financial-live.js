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
    const {error}=await sb.from('profiles').update({display_name:name||null,phone:phone||null,updated_at:new Date().toISOString()}).eq('id',user.id);
    if(button){button.disabled=false;button.textContent='Save Profile';}
    if(error){message('profileMessage','Profile could not be saved: '+error.message,true);return;}
    message('profileMessage','Your profile details have been saved.');
  }
  async function loadCustomerProfile(){
    const {data:p,error}=await sb.from('profiles').select('display_name,phone').eq('id',user.id).maybeSingle();
    if(error){message('profileMessage','Profile could not be loaded: '+error.message,true);return;}
    if($('customerName'))$('customerName').value=p?.display_name||'';
    if($('customerPhone'))$('customerPhone').value=p?.phone||'';
    const {data:{user:u}}=await sb.auth.getUser();
    if($('customerEmail')){$('customerEmail').value=u?.email||'';$('customerEmail').readOnly=true;$('customerEmail').title='Email changes require a verified account email update.';}
  }

  async function start(){
    const hasCustomer=$('walletDepositForm');const hasFarmer=$('withdrawalForm')&&$('farmerAvailableBalance');
    if(!hasCustomer&&!hasFarmer)return;
    const p=await identity();if(!p)return;
    if(hasCustomer&&p.role==='customer'){
      const profileForm=$('profileForm');
      if(profileForm&&!$('profileMessage')){const m=document.createElement('p');m.id='profileMessage';m.setAttribute('role','status');profileForm.appendChild(m);}
      await loadCustomerProfile();
      if(profileForm&&!profileForm.dataset.kimzBound){profileForm.dataset.kimzBound='1';profileForm.addEventListener('submit',saveCustomerProfile,true);}

      $('walletDepositForm').addEventListener('submit',deposit);
      $('walletRefresh')?.addEventListener('click',loadCustomerWallet);
      await loadCustomerWallet();
    }
    if(hasFarmer&&p.role==='farmer'){
      $('withdrawalForm').addEventListener('submit',payout);
      await loadFarmerWallet();
    }
  }
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',start);else start();
})();
