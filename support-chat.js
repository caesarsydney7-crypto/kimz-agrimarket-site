(() => {
  'use strict';
  const sb = window.kimzSupabase;
  if (!sb || document.getElementById('kimzSupportLauncher')) return;
  const style = document.createElement('style');
  style.textContent = \`
  #kimzSupportLauncher{position:fixed;right:22px;bottom:22px;z-index:9998;border:0;border-radius:30px;background:#123b2e;color:#fff;padding:14px 19px;font-weight:800;box-shadow:0 8px 28px #102b2240;cursor:pointer}
  #kimzSupportBox{position:fixed;right:22px;bottom:82px;width:min(390px,calc(100vw - 24px));height:min(560px,calc(100vh - 115px));z-index:9999;background:#fff;border:1px solid #dce5dd;border-radius:16px;box-shadow:0 18px 60px #102b2240;display:none;overflow:hidden;font:14px Arial,sans-serif;color:#1c2b22}
  #kimzSupportBox.open{display:flex;flex-direction:column}#kimzSupportHead{background:#123b2e;color:white;padding:16px;display:flex;justify-content:space-between;align-items:center}
  #kimzSupportHead strong{font-size:15px}#kimzSupportClose{border:0;background:transparent;color:white;font-size:25px;cursor:pointer}
  #kimzSupportBody{display:flex;flex:1;min-height:0}#kimzSupportInbox{width:125px;border-right:1px solid #e7eee8;overflow:auto;background:#f7f9f7}
  #kimzSupportInbox button{display:block;width:100%;text-align:left;border:0;border-bottom:1px solid #e7eee8;background:transparent;padding:12px 9px;font-size:11px;color:#26372d;cursor:pointer}
  #kimzSupportInbox button.active{background:#e6f0e8;font-weight:bold}
  #kimzSupportChat{display:flex;flex:1;min-width:0;flex-direction:column}
  #kimzSupportSubject{padding:10px 12px;border-bottom:1px solid #edf0ed;font-size:11px;color:#65746a}
  #kimzSupportMessages{flex:1;overflow:auto;padding:12px;background:#fbfcfb;display:flex;flex-direction:column;gap:9px}
  .kimz-chat-bubble{max-width:88%;padding:10px 12px;border-radius:12px;background:#eaf0eb;font-size:12px;line-height:1.5;overflow-wrap:anywhere;white-space:pre-wrap}
  .kimz-chat-bubble.mine{align-self:flex-end;background:#dcebdd}.kimz-chat-bubble small{display:block;margin-top:5px;color:#718076;font-size:9px}
  #kimzSupportForm{display:flex;gap:7px;padding:10px;border-top:1px solid #e7eee8}
  #kimzSupportInput{min-width:0;flex:1;resize:none;border:1px solid #dce5dd;border-radius:9px;padding:10px;font:12px Arial}
  #kimzSupportSend{border:0;border-radius:9px;background:#123b2e;color:white;padding:0 13px;font-weight:bold;cursor:pointer}
  #kimzSupportStatus{padding:7px 12px;font-size:10px;color:#68776c}
  @media(max-width:480px){#kimzSupportLauncher{right:12px;bottom:12px}#kimzSupportBox{right:12px;bottom:70px;height:calc(100vh - 90px)}#kimzSupportInbox{width:105px}}
  \`;
  document.head.appendChild(style);
  const launcher=document.createElement('button');launcher.id='kimzSupportLauncher';launcher.type='button';launcher.textContent='Chat with KIMZ';
  const box=document.createElement('section');box.id='kimzSupportBox';box.setAttribute('aria-label','KIMZ support chat');
  box.innerHTML='<header id="kimzSupportHead"><strong>KIMZ Support</strong><button id="kimzSupportClose" type="button" aria-label="Close chat">×</button></header><div id="kimzSupportStatus">Connecting securely…</div><div id="kimzSupportBody"><aside id="kimzSupportInbox" aria-label="Conversations" hidden></aside><div id="kimzSupportChat"><div id="kimzSupportSubject">Your conversation with KIMZ Admin</div><div id="kimzSupportMessages" aria-live="polite"></div><form id="kimzSupportForm"><textarea id="kimzSupportInput" rows="2" maxlength="5000" placeholder="Write a message…" required></textarea><button id="kimzSupportSend" type="submit">Send</button></form></div></div>';
  document.body.append(launcher,box);
  const $=id=>document.getElementById(id);
  let user=null,role='',conversations=[],activeId=null,channel=null,busy=false;
  const safe=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const stamp=s=>new Date(s).toLocaleString([], {dateStyle:'short',timeStyle:'short'});
  function status(s){$('kimzSupportStatus').textContent=s;}
  function drawInbox(){
    const inbox=$('kimzSupportInbox');inbox.hidden=role!=='admin';if(role!=='admin')return;
    inbox.innerHTML=conversations.length?'':'<p style="padding:10px;font-size:10px;color:#68776c">No conversations yet.</p>';
    conversations.forEach(c=>{const b=document.createElement('button');b.className=c.id===activeId?'active':'';b.textContent=(c.subject||'Support')+' · '+c.status;b.onclick=()=>openConversation(c.id);inbox.appendChild(b);});
  }
  async function loadConversations(){
    const {data,error}=await sb.from('support_conversations').select('id,customer_id,subject,status,created_at').order('created_at',{ascending:false});
    if(error){status('Unable to load support chat. Please sign in again.');return;}
    conversations=data||[];
    if(role!=='admin'&&conversations.length===0){status('Start a private conversation with the KIMZ admin team.');$('kimzSupportSubject').textContent='New support conversation';$('kimzSupportMessages').innerHTML='<p style="font-size:12px;color:#68776c">Send your first message and our team will respond here.</p>';return;}
    if(!activeId&&conversations.length)activeId=conversations[0].id;
    drawInbox();if(activeId)await loadMessages();
  }
  async function loadMessages(){
    if(!activeId)return;
    const {data,error}=await sb.from('support_messages').select('id,sender_id,message,created_at').eq('conversation_id',activeId).order('created_at',{ascending:true});
    if(error){status('Could not load messages.');return;}
    $('kimzSupportMessages').innerHTML=(data||[]).map(m=>'<div class="kimz-chat-bubble '+(m.sender_id===user.id?'mine':'')+'">'+safe(m.message)+'<small>'+(m.sender_id===user.id?'You':role==='admin'?'Customer / farmer':'KIMZ Admin')+' · '+stamp(m.created_at)+'</small></div>').join('')||'<p style="font-size:12px;color:#68776c">No messages yet. Send a message to begin.</p>';
    $('kimzSupportMessages').scrollTop=$('kimzSupportMessages').scrollHeight;
  }
  async function openConversation(id){activeId=id;drawInbox();const c=conversations.find(x=>x.id===id);$('kimzSupportSubject').textContent=(c?.subject||'Support')+' · '+(c?.status||'open');await loadMessages();}
  async function init(){
    const {data:{user:u}}=await sb.auth.getUser();user=u;
    if(!user){status('Sign in to chat with KIMZ support.');$('kimzSupportForm').style.display='none';return;}
    const {data:p,error}=await sb.from('profiles').select('role').eq('id',user.id).single();
    if(error||!p){status('Your account profile could not be loaded.');return;}
    role=p.role;
    status(role==='admin'?'Administrator inbox · Private customer and farmer messages':'Private support chat · Only you and KIMZ administrators can read this');
    await loadConversations();
    channel=sb.channel('kimz-support-'+user.id).on('postgres_changes',{event:'*',schema:'public',table:'support_messages'},async payload=>{if(!activeId||payload.new?.conversation_id===activeId)await loadMessages();if(role==='admin')await loadConversations();}).on('postgres_changes',{event:'*',schema:'public',table:'support_conversations'},loadConversations).subscribe();
  }
  launcher.addEventListener('click',()=>{box.classList.toggle('open');if(box.classList.contains('open'))loadConversations();});
  $('kimzSupportClose').addEventListener('click',()=>box.classList.remove('open'));
  $('kimzSupportForm').addEventListener('submit',async e=>{
    e.preventDefault();if(busy||!user)return;const message=$('kimzSupportInput').value.trim();if(!message)return;
    busy=true;$('kimzSupportSend').disabled=true;
    try{
      if(!activeId&&role!=='admin'){
        const {data:c,error}=await sb.from('support_conversations').insert({customer_id:user.id,subject:'General support'}).select('id,customer_id,subject,status,created_at').single();
        if(error)throw error;conversations.unshift(c);activeId=c.id;
      }
      if(!activeId){status('Select a conversation first.');return;}
      const {error}=await sb.from('support_messages').insert({conversation_id:activeId,sender_id:user.id,message});
      if(error)throw error;
      $('kimzSupportInput').value='';await loadMessages();status('Message sent securely.');
      if(role==='admin')await loadConversations();
    }catch(err){status('Message not sent: '+(err.message||'Please try again.'));}
    finally{busy=false;$('kimzSupportSend').disabled=false;}
  });
  init();
})();