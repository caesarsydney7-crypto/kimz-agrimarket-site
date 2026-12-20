/* KIMZ opt-in location sharing. Exact coordinates are shared only with authorised KIMZ admins. */
(() => {
 'use strict';
 const sb=window.kimzSupabase;if(!sb)return;
 let watchId=null,lastWrite=0,enabled=false,user=null;
 const panel=document.createElement('section');panel.id='kimzLocationConsent';
 panel.style.cssText='position:fixed;z-index:9998;right:14px;bottom:134px;width:min(330px,calc(100vw - 28px));background:#fff;border:1px solid #dce5dd;border-radius:14px;box-shadow:0 12px 38px #10271d25;padding:15px;font:13px system-ui;color:#20382b';
 panel.innerHTML='<div style="display:flex;justify-content:space-between;gap:12px;align-items:center"><strong style="font-size:14px">KIMZ location sharing</strong><button type="button" id="kimzLocClose" aria-label="Close" style="border:0;background:#edf2ee;border-radius:7px;padding:5px 9px">×</button></div><p style="font-size:11px;line-height:1.5;color:#64746a">Optional. If enabled, your device shares your current location with authorised KIMZ administrators for marketplace operations. Other customers and farmers cannot view it. You can stop sharing at any time.</p><div id="kimzLocStatus" style="font-size:11px;color:#66756b;margin:8px 0">Checking account…</div><button type="button" id="kimzLocToggle" style="width:100%;border:0;border-radius:9px;background:#174b35;color:white;padding:11px;font-weight:700">Enable location sharing</button>';
 document.body.appendChild(panel);
 const status=panel.querySelector('#kimzLocStatus'),toggle=panel.querySelector('#kimzLocToggle');
 const reopen=document.createElement('button');reopen.type='button';reopen.textContent='Location sharing';reopen.style.cssText='position:fixed;z-index:9998;right:14px;bottom:134px;border:0;border-radius:24px;background:#174b35;color:white;padding:12px 16px;font:700 12px system-ui;box-shadow:0 8px 24px #10271d35;display:none';document.body.appendChild(reopen);panel.querySelector('#kimzLocClose').onclick=()=>{panel.style.display='none';reopen.style.display='block';};reopen.onclick=()=>{panel.style.display='block';reopen.style.display='none';};
 const setStatus=t=>{if(status)status.textContent=t;};
 async function stop(){
  enabled=false;if(watchId!==null)navigator.geolocation.clearWatch(watchId);watchId=null;toggle.textContent='Enable location sharing';
  if(user)await sb.from('user_location_shares').upsert({user_id:user.id,latitude:0,longitude:0,accuracy_m:null,sharing_enabled:false,updated_at:new Date().toISOString(),expires_at:new Date().toISOString()},{onConflict:'user_id'});
  setStatus('Location sharing is off.');
 }
 async function start(){
  if(!navigator.geolocation){setStatus('This device or browser does not support location services.');return;}
  toggle.disabled=true;setStatus('Waiting for device location permission…');
  navigator.geolocation.getCurrentPosition(async pos=>{
   enabled=true;toggle.textContent='Stop sharing location';toggle.disabled=false;
   const write=async p=>{
    if(!enabled||!user)return;
    const now=Date.now();if(now-lastWrite<12000)return;lastWrite=now;
    const {error}=await sb.from('user_location_shares').upsert({user_id:user.id,latitude:p.coords.latitude,longitude:p.coords.longitude,accuracy_m:p.coords.accuracy,sharing_enabled:true,updated_at:new Date().toISOString(),expires_at:new Date(Date.now()+5*60*1000).toISOString()},{onConflict:'user_id'});
    if(error)setStatus('Could not update location. Check your connection and account permissions.');else setStatus('Sharing is on. Last update: '+new Date().toLocaleTimeString()+'.');
   };
   await write(pos);
   watchId=navigator.geolocation.watchPosition(write,err=>setStatus('Location update paused: '+err.message),{enableHighAccuracy:true,maximumAge:10000,timeout:20000});
  },err=>{toggle.disabled=false;setStatus('Location permission was not granted or location is unavailable: '+err.message);},{enableHighAccuracy:true,timeout:20000,maximumAge:0});
 }
 toggle.onclick=async()=>{if(!user){setStatus('Sign in to manage location sharing.');return;}if(enabled)await stop();else await start();};
 sb.auth.getUser().then(async({data})=>{user=data?.user;if(user){const {data:row}=await sb.from('user_location_shares').select('sharing_enabled,expires_at').eq('user_id',user.id).maybeSingle();if(row?.sharing_enabled&&new Date(row.expires_at)>new Date()){setStatus('Sharing is enabled. Tap below to resume device updates.');toggle.textContent='Resume location sharing';}else setStatus('Location sharing is currently off.');}else setStatus('Sign in to enable optional location sharing.');});
 window.addEventListener('pagehide',()=>{if(watchId!==null)navigator.geolocation.clearWatch(watchId);});
})();