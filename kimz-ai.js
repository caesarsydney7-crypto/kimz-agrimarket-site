(function () {
  "use strict";
  if (document.getElementById("kimzAiLauncher")) return;
  const css = document.createElement("style");
  css.textContent = `
  #kimzAiLauncher{position:fixed;right:22px;bottom:22px;z-index:10020;border:0;border-radius:999px;background:#123b2e;color:#fff;padding:13px 18px;box-shadow:0 10px 35px #102b2350;font:700 13px inherit;display:flex;align-items:center;gap:10px;cursor:pointer}
  #kimzAiLauncher .ai-spark{width:27px;height:27px;border-radius:50%;background:#c8a45d;color:#173528;display:grid;place-items:center;font-size:16px}
  #kimzAiPanel{position:fixed;right:22px;bottom:82px;width:min(390px,calc(100vw - 28px));height:min(590px,calc(100dvh - 112px));z-index:10021;background:#fbfcfa;border:1px solid #dfe8e0;border-radius:18px;box-shadow:0 22px 70px #102b2340;display:none;overflow:hidden;color:#20372b;font-family:inherit}
  #kimzAiPanel.open{display:flex;flex-direction:column}
  .kai-head{padding:17px 18px;background:#123b2e;color:white;display:flex;align-items:center;justify-content:space-between}
  .kai-brand{display:flex;gap:11px;align-items:center}.kai-mark{width:38px;height:38px;border-radius:12px;background:#c8a45d;color:#173528;display:grid;place-items:center;font-size:20px}
  .kai-brand strong{display:block;font-size:14px}.kai-brand small{display:block;color:#d1ded5;font-size:10px;margin-top:3px}
  .kai-close{border:0;background:#ffffff18;color:white;width:34px;height:34px;border-radius:9px;font-size:21px;cursor:pointer}
  .kai-notice{padding:9px 14px;background:#f4f0e5;color:#75613b;font-size:10px;line-height:1.5;border-bottom:1px solid #e9e2d2}
  .kai-messages{flex:1;overflow:auto;padding:15px;display:flex;flex-direction:column;gap:11px}
  .kai-msg{max-width:88%;padding:11px 13px;border-radius:13px;font-size:12px;line-height:1.6;white-space:pre-wrap;overflow-wrap:anywhere}
  .kai-msg.bot{align-self:flex-start;background:#edf2ed;border-bottom-left-radius:4px}
  .kai-msg.user{align-self:flex-end;background:#123b2e;color:#fff;border-bottom-right-radius:4px}
  .kai-typing{font-size:11px;color:#718078;padding:2px 4px}
  .kai-suggestions{display:flex;gap:7px;overflow:auto;padding:0 14px 10px}
  .kai-suggestions button{white-space:nowrap;border:1px solid #dce5dd;background:#fff;border-radius:30px;padding:7px 10px;font-size:10px;color:#315340;cursor:pointer}
  .kai-form{display:flex;gap:8px;padding:12px;border-top:1px solid #e6ebe6;background:white}
  .kai-form input{min-width:0;flex:1;border:1px solid #dce5dd;border-radius:11px;padding:12px;font:12px inherit;outline:none}
  .kai-form input:focus{border-color:#7e9b88}
  .kai-form button{border:0;border-radius:10px;background:#c8a45d;color:#173528;font-weight:800;padding:0 15px;cursor:pointer}
  .kai-form button:disabled{opacity:.5;cursor:wait}
  .kai-foot{text-align:center;font-size:9px;color:#89948d;padding:0 10px 9px;background:#fff}
  @media(max-width:480px){#kimzAiLauncher{right:13px;bottom:13px;padding:11px 14px}#kimzAiPanel{right:7px;bottom:67px;width:calc(100vw - 14px);height:calc(100dvh - 82px);border-radius:15px}}
  `;
  document.head.appendChild(css);
  const launcher = document.createElement("button");
  launcher.id = "kimzAiLauncher"; launcher.type = "button"; launcher.setAttribute("aria-label","Open KIMZ AI assistant");
  launcher.innerHTML = '<span class="ai-spark">✦</span><span>Ask KIMZ AI</span>';
  const panel = document.createElement("section"); panel.id = "kimzAiPanel"; panel.setAttribute("aria-label","KIMZ AI assistant");
  panel.innerHTML = '<header class="kai-head"><div class="kai-brand"><span class="kai-mark">✦</span><div><strong>KIMZ AI</strong><small>Your agricultural marketplace assistant</small></div></div><button class="kai-close" type="button" aria-label="Close assistant">×</button></header><div class="kai-notice">Helpful guidance for KIMZ. AI responses can make mistakes; check important account and transaction details in your dashboard.</div><div class="kai-messages" aria-live="polite"></div><div class="kai-suggestions"><button type="button">How do I buy produce?</button><button type="button">How can I sell on KIMZ?</button><button type="button">Farming advice</button></div><form class="kai-form"><input maxlength="1800" aria-label="Message KIMZ AI" placeholder="Ask anything about KIMZ…" required><button type="submit">Send</button></form><div class="kai-foot">Never share your password, PIN or one-time code.</div>';
  document.body.append(launcher,panel);
  const messagesEl=panel.querySelector(".kai-messages"), form=panel.querySelector("form"), input=form.querySelector("input"), send=form.querySelector("button");
  let history=[];
  function add(role,content){const bubble=document.createElement("div");bubble.className="kai-msg "+(role==="user"?"user":"bot");bubble.textContent=content;messagesEl.appendChild(bubble);messagesEl.scrollTop=messagesEl.scrollHeight;}
  function open(){panel.classList.add("open");launcher.style.display="none";if(!messagesEl.children.length)add("assistant","Hello! I’m KIMZ AI. I can help you use the marketplace, understand buying and selling, and answer general agricultural questions. What would you like help with?");input.focus();}
  function close(){panel.classList.remove("open");launcher.style.display="flex";launcher.focus();}
  launcher.addEventListener("click",open);panel.querySelector(".kai-close").addEventListener("click",close);
  panel.querySelectorAll(".kai-suggestions button").forEach(b=>b.addEventListener("click",()=>{input.value=b.textContent;form.requestSubmit();}));
  form.addEventListener("submit",async e=>{
    e.preventDefault();const text=input.value.trim();if(!text||send.disabled)return;
    history.push({role:"user",content:text});add("user",text);input.value="";send.disabled=true;send.textContent="…";
    const typing=document.createElement("div");typing.className="kai-typing";typing.textContent="KIMZ AI is thinking…";messagesEl.appendChild(typing);messagesEl.scrollTop=messagesEl.scrollHeight;
    try{
      const response=await fetch("/api/kimz-ai",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({page:location.pathname.split("/").pop()||"homepage",messages:history.slice(-12)})});
      const data=await response.json().catch(()=>({}));
      if(!response.ok)throw new Error(data.error||"KIMZ AI is temporarily unavailable.");
      history.push({role:"assistant",content:data.answer});add("assistant",data.answer);
    }catch(err){add("assistant",err.message||"Connection problem. Please try again.");history.pop();}
    finally{typing.remove();send.disabled=false;send.textContent="Send";input.focus();}
  });
})();