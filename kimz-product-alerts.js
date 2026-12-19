/* KIMZ product alerts and customer notification centre. */
(function () {
  "use strict";
  const sb = window.kimzSupabase;
  if (!sb) return;
  const $ = (id) => document.getElementById(id);
  let activeProductId = null;
  let lastModalState = false;

  function make(tag, text, cls) {
    const node = document.createElement(tag);
    if (text !== undefined) node.textContent = text;
    if (cls) node.className = cls;
    return node;
  }
  async function signedInUser() {
    const { data, error } = await sb.auth.getUser();
    if (error || !data?.user) {
      window.location.href = "account.html?next=" + encodeURIComponent(location.pathname + location.search);
      return null;
    }
    return data.user;
  }
  function ensureProductAlertControls() {
    const modal = $("kimzQuickView");
    if (!modal || !modal.classList.contains("open") || !window.kimzCurrentProduct) return;
    const product = window.kimzCurrentProduct;
    if (activeProductId === String(product.id) && $("kimzProductAlertMount")) return;
    activeProductId = String(product.id);
    let mount = $("kimzProductAlertMount");
    if (!mount) {
      mount = make("section", undefined, "kimz-product-alerts");
      mount.id = "kimzProductAlertMount";
      mount.style.cssText = "width:100%;margin:12px 0;padding:14px;background:#f4f5f0;border:1px solid #e3e7de;display:grid;gap:9px";
      const actions = modal.querySelector(".kimz-quick-actions");
      if (actions) actions.before(mount);
      else modal.querySelector(".kimz-quick-info")?.append(mount);
    }
    mount.replaceChildren();
    mount.append(make("strong", "Price & availability alerts"));
    mount.append(make("small", "Follow this product to know when its stock changes or it becomes available again. You can also set a target price.", ""));
    const actions = make("div");
    actions.style.cssText = "display:flex;gap:8px;flex-wrap:wrap";
    const follow = make("button", "Loading alert settings");
    follow.type = "button";
    follow.style.cssText = "border:0;background:#173d30;color:white;padding:11px 13px;font-weight:800;cursor:pointer";
    const target = make("button", "Set target price");
    target.type = "button";
    target.style.cssText = "border:1px solid #173d30;background:white;color:#173d30;padding:11px 13px;font-weight:800;cursor:pointer";
    const status = make("p", "");
    status.style.cssText = "font-size:11px;color:#68766d;margin:0";
    actions.append(follow, target);
    mount.append(actions, status);

    (async () => {
      const user = await signedInUser();
      if (!user) { follow.textContent = "Sign in to follow"; target.textContent = "Sign in to set price"; return; }
      const { data, error } = await sb.from("product_alert_subscriptions")
        .select("id,target_price,notify_stock").eq("user_id", user.id).eq("product_id", product.id).maybeSingle();
      if (error) { status.textContent = "Alert settings could not be loaded. Please try again."; follow.textContent = "Follow product"; return; }
      let subscription = data;
      follow.textContent = subscription?.notify_stock ? "✓ Following product" : "Follow for stock alerts";
      target.textContent = subscription?.target_price ? "Target: UGX " + Number(subscription.target_price).toLocaleString("en-UG") : "Set target price";
      follow.onclick = async () => {
        follow.disabled = true;
        if (subscription?.notify_stock) {
          const { error: removeError } = await sb.from("product_alert_subscriptions").delete().eq("id", subscription.id).eq("user_id", user.id);
          if (removeError) status.textContent = "Could not stop following: " + removeError.message;
          else { subscription = null; follow.textContent = "Follow for stock alerts"; target.textContent = "Set target price"; status.textContent = "You are no longer following this product."; }
        } else {
          const { data: saved, error: saveError } = await sb.from("product_alert_subscriptions")
            .upsert({user_id:user.id,product_id:product.id,notify_stock:true,target_price:subscription?.target_price ?? null},{onConflict:"user_id,product_id"})
            .select("id,target_price,notify_stock").single();
          if (saveError) status.textContent = "Could not follow product: " + saveError.message;
          else { subscription = saved; follow.textContent = "✓ Following product"; status.textContent = "You'll receive an in-app alert when availability changes."; }
        }
        follow.disabled = false;
      };
      target.onclick = async () => {
        const current = subscription?.target_price || "";
        const raw = window.prompt("Notify you when " + product.name + " reaches this price or lower (UGX per " + product.unit + "):", current);
        if (raw === null) return;
        const price = Number(String(raw).replace(/,/g, "").trim());
        if (!Number.isFinite(price) || price <= 0) { status.textContent = "Enter a valid target price greater than zero."; return; }
        target.disabled = true;
        const { data: saved, error: saveError } = await sb.from("product_alert_subscriptions")
          .upsert({user_id:user.id,product_id:product.id,target_price:price,notify_stock:subscription?.notify_stock ?? false},{onConflict:"user_id,product_id"})
          .select("id,target_price,notify_stock").single();
        target.disabled = false;
        if (saveError) status.textContent = "Could not save target price: " + saveError.message;
        else { subscription = saved; target.textContent = "Target: UGX " + price.toLocaleString("en-UG"); follow.textContent = subscription.notify_stock ? "✓ Following product" : "Follow for stock alerts"; status.textContent = "We'll notify you in KIMZ when the listed price falls to your target or lower."; }
      };
    })();
  }

  function initNotificationCentre() {
    const main = document.querySelector("main.main");
    const sidebar = document.querySelector(".sidebar");
    if (!main || !sidebar || $("notifications")) return;
    let navButton = sidebar.querySelector('[data-section="notifications"]');
    if (!navButton) {
      navButton = make("button", undefined, "nav-item");
      navButton.type = "button";
      navButton.dataset.section = "notifications";
      navButton.innerHTML = '<span class="symbol">♧</span> Price & Stock Alerts <span id="kimzUnreadBadge" style="display:none;margin-left:6px;background:#b33;color:white;border-radius:20px;padding:2px 7px;font-size:10px"></span>';
      const anchor = sidebar.querySelector('[data-section="orders"]');
      if (anchor) anchor.after(navButton);
    } else if (!$("kimzUnreadBadge")) {
      navButton.insertAdjacentHTML("beforeend", ' <span id="kimzUnreadBadge" style="display:none;margin-left:6px;background:#b33;color:white;border-radius:20px;padding:2px 7px;font-size:10px"></span>');
    }
    const section = make("section");
    section.id = "notifications";
    section.className = "content-section";
    section.innerHTML = '<div class="section-title"><h2>Price & Stock Alerts</h2><button type="button" id="kimzMarkAllRead" class="primary-btn">Mark all as read</button></div><div class="panel"><p style="font-size:12px;color:#738076">Updates for products you follow, target-price matches and stock availability changes.</p><div id="kimzNotificationList">Loading your alerts…</div></div>';
    main.append(section);
    navButton.addEventListener("click", () => {
      if (typeof window.showSection === "function") window.showSection("notifications");
      loadNotifications();
    });
    $("kimzMarkAllRead").addEventListener("click", markAllRead);
    loadNotifications();
    updateUnreadCount();
    window.setInterval(() => {
      if ($("notifications")?.classList.contains("active")) loadNotifications();
      updateUnreadCount();
    }, 30000);
  }

  async function loadNotifications() {
    const list = $("kimzNotificationList");
    if (!list) return;
    const user = await signedInUser();
    if (!user) return;
    const { data, error } = await sb.from("notifications")
      .select("id,title,body,notification_type,is_read,created_at")
      .eq("user_id", user.id).order("created_at", {ascending:false}).limit(60);
    list.replaceChildren();
    if (error) { list.textContent = "Your alerts could not be loaded: " + error.message; return; }
    if (!data?.length) { list.append(make("p", "No alerts yet. Follow a product in the marketplace to receive price and availability updates.")); return; }
    data.forEach(item => {
      const row = make("article");
      row.style.cssText = "padding:15px 4px;border-bottom:1px solid #e8e9e2;display:flex;justify-content:space-between;gap:14px;align-items:flex-start";
      const content = make("div");
      content.append(make("strong", item.title || "KIMZ update"));
      content.append(make("p", item.body || "", ""));
      const date = make("small", new Date(item.created_at).toLocaleString("en-UG"));
      date.style.color = "#849087";
      content.append(date);
      if (!item.is_read) content.style.borderLeft = "3px solid #b99a5c";
      const button = make("button", item.is_read ? "Read" : "Mark read");
      button.type = "button";
      button.disabled = item.is_read;
      button.style.cssText = "border:1px solid #dce2d9;background:white;color:#173d30;padding:8px 10px;white-space:nowrap;cursor:pointer";
      button.onclick = async () => {
        const { error: updateError } = await sb.from("notifications").update({is_read:true,read_at:new Date().toISOString()}).eq("id",item.id).eq("user_id",user.id);
        if (!updateError) { item.is_read = true; button.textContent = "Read"; button.disabled = true; content.style.borderLeft = "0"; updateUnreadCount(); }
      };
      row.append(content,button);
      list.append(row);
    });
    updateUnreadCount();
  }
  async function markAllRead() {
    const user = await signedInUser();
    if (!user) return;
    const { error } = await sb.from("notifications").update({is_read:true,read_at:new Date().toISOString()}).eq("user_id",user.id).eq("is_read",false);
    if (error) window.alert("Could not mark alerts as read: " + error.message);
    else loadNotifications();
  }
  async function updateUnreadCount() {
    const badge = $("kimzUnreadBadge");
    if (!badge) return;
    const { data: auth } = await sb.auth.getUser();
    if (!auth?.user) return;
    const { count, error } = await sb.from("notifications").select("id",{count:"exact",head:true}).eq("user_id",auth.user.id).eq("is_read",false);
    if (error) return;
    badge.textContent = String(count || 0);
    badge.style.display = count ? "inline-block" : "none";
  }

  const observer = new MutationObserver(() => {
    const modal = $("kimzQuickView");
    const open = !!modal?.classList.contains("open");
    if (open && (!lastModalState || activeProductId !== String(window.kimzCurrentProduct?.id))) ensureProductAlertControls();
    lastModalState = open;
  });
  observer.observe(document.documentElement, {subtree:true,attributes:true,attributeFilter:["class"],childList:true});
  document.addEventListener("DOMContentLoaded", initNotificationCentre);
  if (document.readyState !== "loading") initNotificationCentre();
})();