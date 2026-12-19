(() => {
'use strict';
const sb=window.kimzSupabase;
if(!sb||document.getElementById('kimzSupportLauncher'))return;
const style=document.createElement('style');
style.textContent='\
#kimzSupportLauncher{position:fixed;right:22px;bottom:22px;z-index:9998;border:0;border-radius:30px;background:#123b2e;color:white;padding:14px 19px;font-weight:800;box-shadow:0 8px 28px #102b2240;cursor:pointer}\
#kimzSupportBox{position:fixed;right:22px;bottom:82px;width:min(410px,calc(100vw - 24px));height:min(600px,calc(100vh - 110px));z-index:9999;background:#fff;border:1px solid #dce5dd;border-radius:16px;box-shadow:0 18px 60px #102b2240;display:none;overflow:hidden;font:14px Arial,sans-serif;color:#1c2b22}\
#kimzSupportBox.open{display:flex;flex-direction:column}\
#kimzSupportHead{background:#123b2e;color:white;padding:14px 17px;display:flex;justify-content:space-between;align-items:center}\
#kimzSupportClose{border:0;background:transparent;color:white;font-size:25px;cursor:pointer}\
#kimzSupportStatus{padding:7px 12px;font-size:10px;color:#68776c;border-bottom:1px solid #edf0ed}\
#kimzSupportBody{display:flex;flex:1;min-height:0}\
#kimzSupportInbox{width:100%;overflow:auto;background:#fff}\
#kimzSupportInbox[hidden]{display:none}\
#kimzSupportInbox .kimz-inbox-search{padding:10px;border-bottom:1px solid #e8eee9}\
#kimzSupportInbox input{box-sizing:border-box;width:100%;border:0;border-radius:9px;background:#f1f4f2;padding:11px;font-size:12px;outline:none}\
#kimzSupportInbox button{display:flex;align-items:center;gap:10px;width:100%;text-align:left;border:0;border-bottom:1px solid #edf0ed;background:white;padding:12px;cursor:pointer;color:#26372d}\
#kimzSupportInbox button.active{background:#eaf2ec}\
.kimz-unread-count{display:inline-flex;align-items:center;justify-content:center;min-width:18px;height:18px;padding:0 5px;border-radius:12px;background:#16a34a;color:#fff;font-size:10px;font-weight:800;line-height:18px}\
.kimz-chat-avatar{width:39px;height:39px;flex:0 0 39px;border-radius:50%;display:grid;place-items:center;background:#dcebe0;color:#174832;font-weight:800;font-size:13px}\
.kimz-inbox-copy{min-width:0;flex:1}.kimz-inbox-name{font-size:13px;font-weight:700;display:block;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.kimz-inbox-preview{display:block;margin-top:4px;font-size:11px;color:#748078;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.kimz-inbox-time{font-size:9px;color:#89948d;white-space:nowrap}\
#kimzSupportChat{display:flex;flex:1;min-width:0;flex-direction:column}\
#kimzSupportSubject{padding:12px 14px;border-bottom:1px solid #edf0ed;font-size:13px;font-weight:700;color:#26372d}\
#kimzSupportMessages{flex:1;overflow:auto;padding:14px;background:#f5f7f5;display:flex;flex-direction:column;gap:9px}\
.kimz-chat-bubble{max-width:88%;padding:10px 12px;border-radius:12px;background:#fff;font-size:12px;line-height:1.5;overflow-wrap:anywhere;white-space:pre-wrap;box-shadow:0 1px 2px #0000000d}\
.kimz-chat-bubble.mine{align-self:flex-end;background:#dcebdd}.kimz-chat-bubble small{display:block;margin-top:5px;color:#718076;font-size:9px}\
#kimzSupportForm{display:flex;gap:7px;padding:10px;border-top:1px solid #e7eee8;background:#fff}\
#kimzSupportInput{min-width:0;flex:1;resize:none;border:1px solid #dce5dd;border-radius:20px;padding:11px 14px;font:12px Arial}\
#kimzSupportSend{border:0;border-radius:20px;background:#123b2e;color:white;padding:0 17px;font-weight:bold;cursor:pointer}\
#kimzSupportEmpty{margin:auto;text-align:center;color:#718076;padding:24px;font-size:13px;line-height:1.6}\
#kimzSupportBox.kimz-admin-box{right:2.5vw;bottom:2.5vh;width:min(1080px,95vw);height:min(760px,95vh);border-radius:12px}\
#kimzSupportBox.kimz-admin-box #kimzSupportBody{display:grid;grid-template-columns:340px minmax(0,1fr)}\
#kimzSupportBox.kimz-admin-box #kimzSupportInbox{display:block;border-right:1px solid #e6ece7}\
#kimzSupportBox.kimz-admin-box #kimzSupportChat{display:flex}\
#kimzSupportBox.kimz-admin-box #kimzSupportSubject{padding:16px 18px}\
@media(max-width:640px){#kimzSupportBox.kimz-admin-box{right:0;bottom:0;width:100vw;height:100dvh;border-radius:0}#kimzSupportBox.kimz-admin-box #kimzSupportBody{grid-template-columns: minmax(115px,36%) minmax(0,1fr)}#kimzSupportBox.kimz-admin-box #kimzSupportInbox button{padding:10px 6px;gap:6px}.kimz-chat-avatar{width:32px;height:32px;flex-basis:32px}}';
document.head.appendChild(style);
const launcher=document.createElement('button');launcher.id='kimzSupportLauncher';launcher.type='button';launcher.textContent='Chat with KIMZ';
const box=document.createElement('section');box.id='kimzSupportBox';box.setAttribute('aria-label','KIMZ support chat');
box.innerHTML='<header id="kimzSupportHead"><strong id="kimzSupportHeading">KIMZ Support</strong><button id="kimzSupportClose" type="button" aria-label="Close chat">×</button></header><div id="kimzSupportStatus">Connecting securely…</div><div id="kimzSupportBody"><aside id="kimzSupportInbox" aria-label="Conversations" hidden></aside><div id="kimzSupportChat"><div id="kimzSupportSubject">Your conversation with KIMZ Admin</div><div id="kimzSupportMessages" aria-live="polite"><div id="kimzSupportEmpty">Your private conversation with KIMZ Admin.</div></div><form id="kimzSupportForm"><textarea id="kimzSupportInput" rows="2" maxlength="5000" placeholder="Write a message…" required></textarea><button id="kimzSupportSend" type="submit">Send</button></form></div></div>';
document.body.append(launcher,box);
const $=id=>document.getElementById(id);
let user=null,role='',conversations=[],activeId=null,busy=false,channel=null;
const safe=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const stamp=s=>new Date(s).toLocaleString([],{dateStyle:'short',timeStyle:'short'});
const initials=s=>String(s||'K').trim().split(/\s+/).slice(0,2).map(x=>x[0]||'').join('').toUpperCase();
function status(s){$('kimzSupportStatus').textContent=s;}
function activeConversation(){return conversations.find(c=>c.id===activeId);}
async function drawInbox(){
 const inbox=$('kimzSupportInbox');inbox.hidden=role!=='admin';if(role!=='admin')return;
 const current=inbox.querySelector('input')?.value||'';
 inbox.innerHTML='<div class="kimz-inbox-search"><input id="kimzInboxSearch" type="search" placeholder="Search customers and farmers…" value="'+safe(current)+'"></div>';
 const search=$('kimzInboxSearch');
 search.addEventListener('input',()=>renderContacts(search.value));
 renderContacts(current);
}
function renderContacts(query){
 const inbox=$('kimzSupportInbox'),old=inbox.querySelectorAll('button');old.forEach(b=>b.remove());inbox.querySelector('#kimzInboxNone')?.remove();
 const q=String(query||'').toLowerCase();
 const filtered=conversations.filter(c=>(c.personName+' '+c.personRole+' '+c.subject).toLowerCase().includes(q));
 if(!filtered.length){const empty=document.createElement('div');empty.id='kimzInboxNone';empty.style.cssText='padding:22px 14px;color:#77837a;font-size:12px;text-align:center';empty.textContent=conversations.length?'No matching contacts.':'No messages yet.';inbox.appendChild(empty);return;}
 filtered.forEach(c=>{
  const b=document.createElement('button');b.className=c.id===activeId?'active':'';
  b.innerHTML='<span class="kimz-chat-avatar">'+safe(initials(c.personName))+'</span><span class="kimz-inbox-copy"><span class="kimz-inbox-name">'+safe(c.personName)+'</span><span class="kimz-inbox-preview">'+safe(c.personRole)+' · '+safe(c.lastMessage||c.subject)+'</span></span><span style="display:flex;flex-direction:column;align-items:center;gap:3px"><span class="kimz-inbox-time">'+(c.lastAt?stamp(c.lastAt):'')+'</span>'+(c.unreadCount?'<span class="kimz-unread-count" aria-label="'+c.unreadCount+' unread messages">'+(c.unreadCount>99?'99+':c.unreadCount)+'</span>':'')+'</span>';
  b.addEventListener('click',()=>openConversation(c.id));inbox.appendChild(b);
 });
}
async function loadConversations(){
 const {data,error}=await sb.from('support_conversations').select('id,customer_id,subject,status,created_at,updated_at').order('updated_at',{ascending:false});
 if(error){status('Unable to load support chat: '+error.message);return;}
 conversations=data||[];
 if(!conversations.length){activeId=null;await drawInbox();if(role!=='admin'){$('kimzSupportSubject').textContent='New support conversation';$('kimzSupportMessages').innerHTML='<div id="kimzSupportEmpty">Send your first message to start a private conversation with KIMZ Admin.</div>';}return;}
 const ids=[...new Set(conversations.map(c=>c.customer_id))];
 const [profiles,messages]=await Promise.all([
  sb.from('profiles').select('id,display_name,role').in('id',ids),
  sb.from('support_messages').select('conversation_id,message,created_at,sender_id,read_at').in('conversation_id',conversations.map(c=>c.id)).order('created_at',{ascending:false})
 ]);
 if(profiles.error){status('Could not load contact names: '+profiles.error.message);return;}
 const pmap=new Map((profiles.data||[]).map(p=>[p.id,p]));
 const mmap=new Map(),unreadMap=new Map();(messages.data||[]).forEach(m=>{if(!mmap.has(m.conversation_id))mmap.set(m.conversation_id,m);if(role==='admin'&&m.sender_id!==user.id&&!m.read_at)unreadMap.set(m.conversation_id,(unreadMap.get(m.conversation_id)||0)+1);});
 conversations=conversations.map(c=>{const p=pmap.get(c.customer_id)||{};const m=mmap.get(c.id);return {...c,personName:p.display_name||'KIMZ User',personRole:p.role==='farmer'?'Farmer':p.role==='customer'?'Customer':(p.role||'User'),lastMessage:m?.message||'No messages yet',lastAt:m?.created_at||c.updated_at,unreadCount:unreadMap.get(c.id)||0};}).sort((a,b)=>new Date(b.lastAt)-new Date(a.lastAt));
 if(role!=='admin'&&!activeId)activeId=conversations[0].id;
 if(activeId&&!conversations.some(c=>c.id===activeId))activeId=conversations[0].id;
 await drawInbox();
 if(activeId)await loadMessages();
}
async function loadMessages(){
 if(!activeId)return;
 const c=activeConversation();
 if(c)$('kimzSupportSubject').textContent=role==='admin'?c.personName+' · '+c.personRole:c.subject+' · '+c.status;
 const {data,error}=await sb.from('support_messages').select('id,sender_id,message,created_at,delivered_at,read_at').eq('conversation_id',activeId).order('created_at',{ascending:true});
 if(error){status('Could not load messages: '+error.message);return;}
 const incoming=(data||[]).filter(m=>m.sender_id!==user.id);
 if(incoming.length){
  const ids=incoming.map(m=>m.id),now=new Date().toISOString();
  await sb.from('support_messages').update({delivered_at:now}).in('id',ids).is('delivered_at',null);
  if(box.classList.contains('open'))await sb.from('support_messages').update({read_at:now,delivered_at:now}).in('id',ids).is('read_at',null);
 }
 $('kimzSupportMessages').innerHTML=(data||[]).map(m=>{
  const mine=m.sender_id===user.id,read=!!m.read_at,delivered=!!m.delivered_at;
  const receipt=mine?'<span title="'+(read?'Read':delivered?'Delivered':'Sent')+'" style="color:'+(read?'#1687d9':'#7b8980')+';font-weight:800;margin-left:5px">'+(delivered?'✓✓':'✓')+'</span>':'';
  return '<div class="kimz-chat-bubble '+(mine?'mine':'')+'">'+safe(m.message)+'<small>'+(mine?'You':role==='admin'?(c?.personName||'Customer / farmer'):'KIMZ Admin')+' · '+stamp(m.created_at)+receipt+'</small></div>';
 }).join('')||'<div id="kimzSupportEmpty">No messages yet. Send a message to begin.</div>';
 $('kimzSupportMessages').scrollTop=$('kimzSupportMessages').scrollHeight;
}
async function openConversation(id){activeId=id;await drawInbox();await loadMessages();}
async function init(){
 const {data:{user:u}}=await sb.auth.getUser();user=u;
 if(!user){status('Sign in to chat with KIMZ support.');$('kimzSupportForm').style.display='none';return;}
 const {data:p,error}=await sb.from('profiles').select('role').eq('id',user.id).single();
 if(error||!p){status('Your account profile could not be loaded.');return;}
 role=p.role;
 if(role==='admin'){box.classList.add('kimz-admin-box');$('kimzSupportHeading').textContent='KIMZ Admin · Messages';launcher.textContent='Open Support Inbox';}
 status(role==='admin'?'Select a customer or farmer to open the direct conversation.':'Private support chat · Only you and KIMZ administrators can read this');
 await loadConversations();
 channel=sb.channel('kimz-support-'+user.id).on('postgres_changes',{event:'*',schema:'public',table:'support_messages'},async payload=>{if(role==='admin')await loadConversations();else if(!activeId||payload.new?.conversation_id===activeId)await loadMessages();}).on('postgres_changes',{event:'*',schema:'public',table:'support_conversations'},loadConversations).subscribe();
}
launcher.addEventListener('click',()=>{box.classList.toggle('open');if(box.classList.contains('open'))loadConversations();});
$('kimzSupportClose').addEventListener('click',()=>box.classList.remove('open'));
$('kimzSupportForm').addEventListener('submit',async e=>{
 e.preventDefault();if(busy||!user)return;const message=$('kimzSupportInput').value.trim();if(!message)return;
 busy=true;$('kimzSupportSend').disabled=true;
 try{
  if(!activeId&&role!=='admin'){
   const {data:c,error}=await sb.from('support_conversations').insert({customer_id:user.id,subject:'General support'}).select('id,customer_id,subject,status,created_at,updated_at').single();
   if(error)throw error;conversations.unshift({...c,personName:'KIMZ Admin',personRole:'Support',lastMessage:message,lastAt:new Date().toISOString()});activeId=c.id;
  }
  if(!activeId){status('Select a conversation first.');return;}
  const {error}=await sb.from('support_messages').insert({conversation_id:activeId,sender_id:user.id,message});
  if(error)throw error;
  $('kimzSupportInput').value='';await loadConversations();await loadMessages();status('Message sent securely.');
 }catch(err){status('Message not sent: '+(err.message||'Please try again.'));}
 finally{busy=false;$('kimzSupportSend').disabled=false;}
});
init();
})();