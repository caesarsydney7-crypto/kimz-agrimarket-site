/* KIMZ Agrimarket - public marketplace data from Supabase */
(function () {
    "use strict";
    const client = window.kimzSupabase;
    const list = document.getElementById("productList");
    if (!client || !list) return;

    const count = document.getElementById("productCount");
    const search = document.querySelector(".marketplace-tools input");
    const categorySelect = document.querySelector(".marketplace-tools select");
    let products = [];
    let groupBuyProgress = {};
    let farmerRatings = {};
    let qualityBadges = {};
    const savedKey = "kimz_saved_products_v1";
    const compareKey = "kimz_compare_products_v1";
    let savedIds = readIds(savedKey);
    let compareIds = readIds(compareKey);
    let savedOnly = false;
    let verifiedFarmersOnly = false;
    const recentlyViewedKey = "kimz_recently_viewed_v1";
    let recentlyViewedIds = readIds(recentlyViewedKey).slice(0, 8);

    function readIds(key) {
        try { const value = JSON.parse(localStorage.getItem(key) || "[]"); return Array.isArray(value) ? value.map(String) : []; }
        catch (_) { return []; }
    }
    function writeIds(key, values) {
        try { localStorage.setItem(key, JSON.stringify(values)); } catch (_) {}
    }

    const style = document.createElement("style");
    style.id = "kimzDiscoveryStyles";
    style.textContent = `
      .kimz-discovery-tools{max-width:1500px;margin:14px auto 0;display:flex;align-items:center;justify-content:space-between;gap:12px;color:#66756b;font-size:12px}
      .kimz-discovery-tools button{border:1px solid #d8dfd6;background:#fff;color:#173d30;padding:11px 15px;font-weight:750;cursor:pointer}
      .kimz-discovery-tools button.active{background:#173d30;color:#fff}
      .kimz-discovery-tools button span{display:inline-grid;place-items:center;min-width:20px;height:20px;margin-left:6px;border-radius:30px;background:#d2b777;color:#173d30}
      .kimz-recently-viewed{max-width:1500px;margin:24px auto 28px;padding:18px 0;border-top:1px solid #e8e9e2;border-bottom:1px solid #e8e9e2}
      .kimz-recent-heading{display:flex;align-items:center;justify-content:space-between;gap:12px;margin-bottom:13px}
      .kimz-recent-heading h2{font:600 23px Georgia,serif;color:#173d30;margin:0}
      .kimz-recent-heading span{font-size:11px;color:#778278}
      .kimz-recent-list{display:flex;gap:12px;overflow-x:auto;padding:2px 1px 10px;scroll-snap-type:x mandatory}
      .kimz-recent-card{flex:0 0 185px;min-width:0;background:#fff;border:1px solid #e8e9e2;scroll-snap-align:start;cursor:pointer}
      .kimz-recent-card img{width:100%;height:105px;object-fit:cover;display:block}
      .kimz-recent-card div{padding:10px}
      .kimz-recent-card strong{display:block;color:#173d30;font-size:12px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
      .kimz-recent-card small{display:block;color:#967b4e;font-weight:800;margin-top:5px}
      .kimz-card-actions{position:absolute;right:12px;top:12px;display:flex;gap:7px;z-index:2}
      .kimz-card-actions button{border:0;padding:9px 11px;background:rgba(255,255,255,.96);color:#173d30;font-size:11px;font-weight:800;box-shadow:0 2px 9px #0002;cursor:pointer}
      .kimz-card-actions button[aria-pressed=true]{background:#173d30;color:#fff}
      .kimz-compare-tray{position:fixed;z-index:9900;left:50%;bottom:18px;transform:translate(-50%,20px);opacity:0;visibility:hidden;display:flex;align-items:center;gap:12px;background:#123c2f;color:#fff;padding:12px 16px;box-shadow:0 12px 35px #0003;transition:.2s;max-width:calc(100% - 24px)}
      .kimz-compare-tray.visible{opacity:1;visibility:visible;transform:translate(-50%,0)}
      .kimz-compare-tray button{border:0;padding:9px 12px;background:#d2b777;color:#173d30;font-weight:800;cursor:pointer}
      .kimz-compare-tray button:disabled{opacity:.45;cursor:not-allowed}
      .kimz-compare-tray #kimzCompareClear{background:transparent;color:#fff;border:1px solid #ffffff55}
      .kimz-compare-modal{position:fixed;inset:0;z-index:10020;background:#071b14b8;display:none;align-items:center;justify-content:center;padding:18px}
      .kimz-compare-modal.open{display:flex}
      .kimz-compare-dialog{background:#fbfaf6;color:#173d30;width:min(900px,100%);max-height:85vh;overflow:auto;padding:28px;box-shadow:0 25px 80px #0005}
      .kimz-compare-dialog h2{font-family:Georgia,serif;font-size:30px;margin:0 0 22px}
      .kimz-compare-close{float:right;border:0;background:transparent;font-size:30px;color:#173d30;cursor:pointer}
      .kimz-compare-grid{display:grid;grid-template-columns:130px repeat(3,minmax(130px,1fr));gap:0;border-top:1px solid #e1e3da}
      .kimz-compare-labels,.kimz-compare-column{padding:12px;border-bottom:1px solid #e1e3da}
      .kimz-compare-labels{font-size:10px;font-weight:800;letter-spacing:1px;color:#9a7b43}
      .kimz-compare-column h3{font-size:16px;min-height:38px;margin:0 0 14px}
      .kimz-compare-column p{font-size:12px;line-height:1.5;padding:9px 0;border-top:1px solid #e9e8e1;margin:0}
      .kimz-compare-column p:before{content:attr(data-label);display:block;color:#8a9189;font-size:9px;text-transform:uppercase;letter-spacing:.7px;margin-bottom:3px}
      .kimz-group-buy{margin-top:15px;padding:13px;background:#f5f4ee;border:1px solid #e6e2d6;display:grid;gap:8px}.kimz-group-buy strong{font-size:12px;color:#173d30}.kimz-group-buy>span{font-size:10px;color:#6e786f}.kimz-group-track{height:6px;background:#deded4;overflow:hidden}.kimz-group-track span{display:block;height:100%;background:#b99a5c;transition:width .25s}.kimz-group-join{border:0;background:#173d30;color:#fff;padding:10px;font-size:11px;font-weight:800;cursor:pointer}.kimz-group-join:disabled{opacity:.65;cursor:default}
      @media(max-width:620px){.kimz-discovery-tools{align-items:flex-start;flex-direction:column}.kimz-compare-tray{width:calc(100% - 20px);justify-content:space-between;gap:6px;font-size:11px}.kimz-compare-tray button{padding:8px}.kimz-compare-dialog{padding:18px}.kimz-compare-grid{grid-template-columns:95px repeat(3,minmax(115px,1fr));overflow-x:auto}.kimz-compare-labels,.kimz-compare-column{padding:8px}}
    `;
    document.head.appendChild(style);

    function injectDiscoveryTools() {
        if (document.getElementById("kimzDiscoveryTools")) return;
        const tools = document.querySelector(".marketplace-tools-inner");
        if (!tools) return;
        const bar = element("div", "kimz-discovery-tools");
        bar.id = "kimzDiscoveryTools";
        bar.innerHTML = '<div style="display:flex;gap:8px;flex-wrap:wrap"><button type="button" id="kimzSavedFilter" aria-pressed="false">♡ Saved products <span id="kimzSavedCount">0</span></button><button type="button" id="kimzVerifiedFilter" aria-pressed="false">✓ Verified farmers only</button></div><span>Shop confidently from KIMZ-approved farmers.</span>';
        tools.parentElement.appendChild(bar);
        document.getElementById("kimzSavedFilter").addEventListener("click", () => {
            savedOnly = !savedOnly;
            document.getElementById("kimzSavedFilter").setAttribute("aria-pressed", String(savedOnly));
            applyFilters();
        });
        document.getElementById("kimzVerifiedFilter").addEventListener("click", () => {
            verifiedFarmersOnly = !verifiedFarmersOnly;
            document.getElementById("kimzVerifiedFilter").setAttribute("aria-pressed", String(verifiedFarmersOnly));
            applyFilters();
        });
        const tray = element("div", "kimz-compare-tray");
        tray.id = "kimzCompareTray";
        tray.innerHTML = '<span id="kimzCompareLabel">Compare products</span><button type="button" id="kimzCompareOpen">Compare now</button><button type="button" id="kimzCompareClear" aria-label="Clear comparison">Clear</button>';
        document.body.appendChild(tray);
        document.getElementById("kimzCompareOpen").addEventListener("click", openComparison);
        document.getElementById("kimzCompareClear").addEventListener("click", () => { compareIds = []; writeIds(compareKey, compareIds); updateDiscoveryTools(); applyFilters(); });
        const modal = element("div", "kimz-compare-modal");
        modal.id = "kimzCompareModal";
        modal.innerHTML = '<div class="kimz-compare-dialog" role="dialog" aria-modal="true" aria-labelledby="kimzCompareTitle"><button type="button" class="kimz-compare-close" aria-label="Close comparison">×</button><h2 id="kimzCompareTitle">Compare products</h2><div id="kimzCompareContent"></div></div>';
        document.body.appendChild(modal);
        modal.addEventListener("click", event => { if (event.target === modal || event.target.closest(".kimz-compare-close")) modal.classList.remove("open"); });
        updateDiscoveryTools();
    }
    function updateDiscoveryTools() {
        const savedCount = document.getElementById("kimzSavedCount");
        if (savedCount) savedCount.textContent = String(savedIds.length);
        const filter = document.getElementById("kimzSavedFilter");
        if (filter) filter.classList.toggle("active", savedOnly);
        const verified = document.getElementById("kimzVerifiedFilter");
        if (verified) verified.classList.toggle("active", verifiedFarmersOnly);
        const tray = document.getElementById("kimzCompareTray");
        const label = document.getElementById("kimzCompareLabel");
        if (tray) tray.classList.toggle("visible", compareIds.length > 0);
        if (label) label.textContent = compareIds.length + " of 3 products selected";
        const open = document.getElementById("kimzCompareOpen");
        if (open) open.disabled = compareIds.length < 2;
    }
    function toggleSaved(product) {
        const id = String(product.id);
        savedIds = savedIds.includes(id) ? savedIds.filter(item => item !== id) : [...savedIds, id];
        writeIds(savedKey, savedIds);
        updateDiscoveryTools();
        applyFilters();
    }
    function toggleCompare(product) {
        const id = String(product.id);
        if (compareIds.includes(id)) compareIds = compareIds.filter(item => item !== id);
        else if (compareIds.length >= 3) { window.alert("You can compare up to 3 products at a time. Remove one first."); return; }
        else compareIds.push(id);
        writeIds(compareKey, compareIds);
        updateDiscoveryTools();
        applyFilters();
    }
    function openComparison() {
        const selected = compareIds.map(id => products.find(product => String(product.id) === id)).filter(Boolean);
        if (selected.length < 2) return;
        const content = document.getElementById("kimzCompareContent");
        content.replaceChildren();
        const table = element("div", "kimz-compare-grid");
        const labels = ["Price", "Farmer", "Location", "Available stock", "Minimum order"];
        const values = product => [
            money(product.price) + " / " + product.unit,
            product.farmer?.farm_name || "KIMZ farmer",
            [product.district || product.farmer?.district, product.region || product.farmer?.region].filter(Boolean).join(", ") || "Not specified",
            new Intl.NumberFormat("en-UG").format(Number(product.stock_quantity) || 0) + " " + product.unit,
            new Intl.NumberFormat("en-UG").format(Number(product.minimum_order_quantity) || 0) + " " + product.unit
        ];
        table.appendChild(element("div", "kimz-compare-labels", "PRODUCT DETAILS"));
        selected.forEach(product => {
            const col = element("section", "kimz-compare-column");
            col.append(element("h3", "", product.name));
            values(product).forEach((value, index) => {
                const line = element("p", "", value);
                line.dataset.label = labels[index];
                col.appendChild(line);
            });
            table.appendChild(col);
        });
        content.appendChild(table);
        document.getElementById("kimzCompareModal").classList.add("open");
    }

    function ensureFarmerStorefront() {
        if (document.getElementById("kimzFarmerStorefront")) return;
        const css = document.createElement("style");
        css.textContent = ".kimz-farm-store{position:fixed;inset:0;z-index:10040;display:none;align-items:center;justify-content:center;padding:16px;background:#071b14bb}.kimz-farm-store.open{display:flex}.kimz-farm-dialog{width:min(760px,100%);max-height:88vh;overflow:auto;background:#fff;color:#173d30;padding:28px;box-shadow:0 25px 80px #0005}.kimz-farm-head{display:flex;justify-content:space-between;gap:16px;align-items:flex-start;border-bottom:1px solid #e8e9e2;padding-bottom:18px}.kimz-farm-head h2{font:600 28px Georgia,serif;margin:6px 0}.kimz-farm-head p{font-size:12px;color:#738076;margin:5px 0}.kimz-farm-close{border:0;background:#f1f2ed;color:#173d30;width:38px;height:38px;font-size:24px;cursor:pointer}.kimz-farm-products{display:grid;gap:9px;margin-top:18px}.kimz-farm-product{display:flex;justify-content:space-between;align-items:center;gap:12px;padding:13px;background:#f7f7f2;border:1px solid #e8e9e2}.kimz-farm-product strong,.kimz-farm-product small{display:block}.kimz-farm-product strong{font-size:13px}.kimz-farm-product small{font-size:10px;color:#788278;margin-top:4px}.kimz-farm-product button{border:0;background:#173d30;color:#fff;padding:10px 12px;font-size:10px;font-weight:800;cursor:pointer}@media(max-width:520px){.kimz-farm-dialog{padding:19px}.kimz-farm-head h2{font-size:23px}.kimz-farm-product{align-items:flex-start;flex-direction:column;width:100%}}";
        document.head.appendChild(css);
        const modal = element("div", "kimz-farm-store");
        modal.id = "kimzFarmerStorefront";
        modal.innerHTML = '<section class="kimz-farm-dialog" role="dialog" aria-modal="true" aria-labelledby="kimzFarmStoreTitle"><header class="kimz-farm-head"><div><span class="section-kicker">MEET THE PRODUCER</span><h2 id="kimzFarmStoreTitle">Farmer storefront</h2><p id="kimzFarmStoreLocation"></p></div><button type="button" class="kimz-farm-close" aria-label="Close farmer storefront">×</button></header><div id="kimzFarmStoreProducts" class="kimz-farm-products"></div></section>';
        document.body.appendChild(modal);
        modal.addEventListener("click", event => { if (event.target === modal || event.target.closest(".kimz-farm-close")) modal.classList.remove("open"); });
        document.addEventListener("keydown", event => { if (event.key === "Escape") modal.classList.remove("open"); });
    }
    function openFarmerStorefront(product) {
        ensureFarmerStorefront();
        const farmerId = product.farmer_id;
        const farmer = product.farmer || {};
        const name = farmer.farm_name || "KIMZ farmer";
        const isVerified = farmer.verification_status === "approved";
        document.getElementById("kimzFarmStoreTitle").textContent = name;
        const verificationLine = element("p", "", isVerified ? "✓ KIMZ VERIFIED FARMER · Identity documents reviewed and farmer application approved by KIMZ." : "Verification status has not been confirmed.");
        verificationLine.style.cssText = "margin:12px 0 0;padding:12px;background:" + (isVerified ? "#edf5ee;color:#24633d;border:1px solid #d8e7d9" : "#f7f3e8;color:#80652d;border:1px solid #e9dfc5") + ";font-size:11px;font-weight:750;line-height:1.5";
        document.getElementById("kimzFarmStoreLocation").textContent = [farmer.district || product.district, farmer.region || product.region].filter(Boolean).join(" · ") || "Uganda";
        const target = document.getElementById("kimzFarmStoreProducts");
        target.replaceChildren(verificationLine);
        const listings = products.filter(item => farmerId && item.farmer_id === farmerId);
        const heading = element("p", "", listings.length + (listings.length === 1 ? " active listing" : " active listings") + " on KIMZ");
        heading.style.cssText = "font-size:11px;color:#788278;margin:0 0 4px";
        target.appendChild(heading);
        listings.forEach(item => {
            const row = element("div", "kimz-farm-product");
            const details = element("div");
            details.append(element("strong", "", item.name), element("small", "", money(item.price) + " / " + item.unit + " · " + (Number(item.stock_quantity) > 0 ? "In stock" : "Currently unavailable")));
            const view = element("button", "", "View product");
            view.type = "button";
            view.addEventListener("click", () => { document.getElementById("kimzFarmerStorefront").classList.remove("open"); openQuickView(item, item.image_url || ""); });
            row.append(details, view);
            target.appendChild(row);
        });
        if (!listings.length) target.appendChild(element("p", "", "This farmer's other listings are not available to display yet."));
        document.getElementById("kimzFarmerStorefront").classList.add("open");
    }

    function element(tag, className, value) {
        const node = document.createElement(tag);
        if (className) node.className = className;
        if (value !== undefined) node.textContent = value;
        return node;
    }

    function money(value) {
        return "UGX " + new Intl.NumberFormat("en-UG").format(Number(value) || 0);
    }

    function ensureQuickView() {
        if (document.getElementById("kimzQuickView")) return;
        const style = document.createElement("style");
        style.textContent = ".kimz-quick-view{position:fixed;inset:0;z-index:10030;display:none;align-items:center;justify-content:center;padding:16px;background:#071b14bb}.kimz-quick-view.open{display:flex}.kimz-quick-dialog{position:relative;display:grid;grid-template-columns:1fr 1fr;width:min(850px,100%);max-height:88vh;overflow:auto;background:#fff;color:#173d30}.kimz-quick-dialog img{width:100%;height:100%;min-height:340px;object-fit:cover}.kimz-quick-info{padding:32px;display:flex;flex-direction:column;align-items:flex-start}.kimz-quick-info small{font-size:9px;letter-spacing:2px;font-weight:800;color:#b99a62}.kimz-quick-info h2{font:600 30px Georgia,serif;margin:12px 0}.kimz-quick-price{font-size:21px;font-weight:850;margin:5px 0 15px}.kimz-quick-info p{font-size:13px;line-height:1.8;color:#69756d;margin:0 0 12px}.kimz-quick-facts{width:100%;display:grid;grid-template-columns:1fr 1fr;gap:8px;margin:10px 0 20px}.kimz-quick-facts div{padding:10px;background:#f4f5f0}.kimz-quick-facts span{display:block;font-size:9px;color:#89938b;text-transform:uppercase}.kimz-quick-facts strong{font-size:12px}.kimz-quick-actions{display:grid;grid-template-columns:1fr 1.2fr;gap:9px;width:100%;margin-top:8px}.kimz-quick-share{border:1px solid #173d30;background:#fff;color:#173d30;padding:14px 12px;font-weight:800;cursor:pointer}.kimz-quick-buy{border:0;background:#173d30;color:#fff;padding:14px 20px;font-weight:800;width:100%}.kimz-quick-buy:disabled{opacity:.5}.kimz-quick-close{position:absolute;right:12px;top:12px;z-index:2;width:38px;height:38px;border:0;border-radius:50%;background:#fff;color:#173d30;font-size:25px}@media(max-width:620px){.kimz-quick-dialog{grid-template-columns:1fr;max-height:92vh}.kimz-quick-dialog img{height:210px;min-height:210px}.kimz-quick-info{padding:22px}.kimz-quick-info h2{font-size:25px}}";
        style.textContent += ".kimz-reviews{width:100%;border-top:1px solid #e8e9e2;margin:12px 0;padding-top:14px}.kimz-reviews h3{font:600 19px Georgia,serif;margin:0 0 8px}.kimz-review-summary{font-size:11px;color:#8a7040;font-weight:800}.kimz-review-list{display:grid;gap:8px;margin:10px 0}.kimz-review-item{background:#f7f7f2;padding:10px}.kimz-review-item strong{font-size:11px;color:#a47c38}.kimz-review-item p{font-size:11px;margin:5px 0 0}.kimz-review-item small{font-size:9px;color:#89938b}.kimz-review-form{display:grid;gap:8px;background:#f3f5ef;padding:12px;margin-top:12px}.kimz-review-form label{display:grid;gap:5px;font-size:10px;font-weight:800;color:#52645a}.kimz-review-form select,.kimz-review-form textarea{width:100%;padding:9px;border:1px solid #dce3da;background:white;font:inherit;font-size:11px;color:#173d30}.kimz-review-form button{border:0;background:#173d30;color:white;padding:11px;font-size:11px;font-weight:800}.kimz-review-form p{font-size:10px;color:#66756b;margin:0}.kimz-review-form[hidden]{display:none}";
        document.head.appendChild(style);
        const modal = element("div", "kimz-quick-view");
        modal.id = "kimzQuickView";
        modal.innerHTML = '<section class="kimz-quick-dialog" role="dialog" aria-modal="true" aria-labelledby="kimzQuickTitle"><button class="kimz-quick-close" type="button" aria-label="Close">×</button><img id="kimzQuickImage" alt=""><div class="kimz-quick-info"><small id="kimzQuickCategory"></small><h2 id="kimzQuickTitle"></h2><div class="kimz-quick-price" id="kimzQuickPrice"></div><p id="kimzQuickDescription"></p><p id="kimzQuickFarmer"></p><div class="kimz-quick-facts" id="kimzQuickFacts"></div><section class="kimz-reviews"><h3>Customer reviews</h3><div id="kimzReviewSummary" class="kimz-review-summary">Loading verified reviews…</div><div id="kimzReviewList" class="kimz-review-list"></div><form id="kimzReviewForm" class="kimz-review-form" hidden><label>Your rating<select name="rating" required><option value="5">★★★★★ — Excellent</option><option value="4">★★★★☆ — Very good</option><option value="3">★★★☆☆ — Good</option><option value="2">★★☆☆☆ — Fair</option><option value="1">★☆☆☆☆ — Poor</option></select></label><label>Your review<textarea name="comment" maxlength="800" rows="3" placeholder="Share your experience (optional)"></textarea></label><button type="submit">Submit verified review</button><p id="kimzReviewStatus" role="status"></p></form></section><div class="kimz-quick-actions"><button class="kimz-quick-share" id="kimzQuickShare" type="button">↗ Share product</button><button class="kimz-quick-buy" id="kimzQuickBuy" type="button">Add to cart</button></div></div></section>';
        document.body.appendChild(modal);
        modal.addEventListener("click", event => { if (event.target === modal || event.target.closest(".kimz-quick-close")) modal.classList.remove("open"); });
        document.addEventListener("keydown", event => { if (event.key === "Escape") modal.classList.remove("open"); });
    }
    function rememberViewed(product) {
        const id = String(product.id);
        recentlyViewedIds = [id, ...recentlyViewedIds.filter(item => item !== id)].slice(0, 8);
        writeIds(recentlyViewedKey, recentlyViewedIds);
        renderRecentlyViewed();
        renderFreshArrivals();
    }
    function renderRecentlyViewed() {
        let section = document.getElementById("kimzRecentlyViewed");
        if (!section) {
            section = element("section", "kimz-recently-viewed");
            section.id = "kimzRecentlyViewed";
            section.innerHTML = '<div class="kimz-recent-heading"><h2>Recently viewed</h2><span>Pick up where you left off</span></div><div class="kimz-recent-list" id="kimzRecentList"></div>';
            list.parentElement.insertBefore(section, list);
        }
        const recent = recentlyViewedIds.map(id => products.find(product => String(product.id) === id)).filter(Boolean);
        section.hidden = recent.length === 0;
        const rail = section.querySelector("#kimzRecentList");
        rail.replaceChildren();
        recent.forEach(product => {
            const card = element("button", "kimz-recent-card");
            card.type = "button";
            const image = element("img");
            image.src = product.image_url || "";
            image.alt = product.name;
            image.loading = "lazy";
            const details = element("div");
            details.append(element("strong", "", product.name), element("small", "", money(product.price) + " / " + product.unit));
            card.append(image, details);
            card.addEventListener("click", () => openQuickView(product, product.image_url || image.src));
            rail.appendChild(card);
        });
    }

    async function shareProduct(product) {
        const url = new URL(window.location.href);
        url.searchParams.set("product", String(product.id));
        const shareData = { title: product.name + " | KIMZ Agrimarket", text: "See " + product.name + " on KIMZ Agrimarket — " + money(product.price) + " per " + product.unit + ".", url: url.toString() };
        try {
            if (navigator.share) await navigator.share(shareData);
            else if (navigator.clipboard?.writeText) {
                await navigator.clipboard.writeText(shareData.url);
                window.alert("Product link copied. You can now share it.");
            } else window.prompt("Copy this product link:", shareData.url);
        } catch (error) {
            if (error?.name !== "AbortError") window.prompt("Copy this product link:", shareData.url);
        }
    }

    function openQuickView(product, imageUrl) {
        window.kimzCurrentProduct = product;
        rememberViewed(product);
        ensureQuickView();
        const modal = document.getElementById("kimzQuickView");
        const stock = Math.max(0, Number(product.stock_quantity) || 0);
        const minimum = Math.max(0, Number(product.minimum_order_quantity) || 0);
        document.getElementById("kimzQuickImage").src = imageUrl;
        document.getElementById("kimzQuickImage").alt = product.name;
        document.getElementById("kimzQuickCategory").textContent = (product.category?.name || "KIMZ MARKETPLACE").toUpperCase();
        document.getElementById("kimzQuickTitle").textContent = product.name;
        document.getElementById("kimzQuickPrice").textContent = money(product.price) + " / " + product.unit;
        document.getElementById("kimzQuickDescription").textContent = product.description || "Quality agricultural produce listed by a KIMZ farmer.";
        document.getElementById("kimzQuickFarmer").textContent = "Farmer: " + (product.farmer?.farm_name || "KIMZ farmer");
        const facts = document.getElementById("kimzQuickFacts");
        facts.replaceChildren();
        [["Available stock",new Intl.NumberFormat("en-UG").format(stock)+" "+product.unit],["Minimum order",new Intl.NumberFormat("en-UG").format(minimum)+" "+product.unit],["District",product.district||product.farmer?.district||"Not specified"],["Region",product.region||product.farmer?.region||"Not specified"]].forEach(([label,value]) => {
            const item = element("div");
            item.append(element("span","",label),element("strong","",value));
            facts.appendChild(item);
        });
        document.getElementById("kimzQuickShare").onclick = () => shareProduct(product);\n        const buy = document.getElementById("kimzQuickBuy");
        buy.disabled = stock <= 0 || (minimum > 0 && stock < minimum);
        buy.textContent = buy.disabled ? "Currently unavailable" : "Add to cart";
        buy.onclick = () => {
            if (typeof window.addToCart === "function" && !buy.disabled) {
                window.addToCart({id:product.id,name:product.name,price:Number(product.price),unit:product.unit,minimum_order_quantity:minimum,available_stock:stock});
                modal.classList.remove("open");
            }
        };
        modal.classList.add("open");
        loadProductReviews(product);
    }

    async function loadProductReviews(product) {
        const summary = document.getElementById("kimzReviewSummary");
        const reviewList = document.getElementById("kimzReviewList");
        const form = document.getElementById("kimzReviewForm");
        const status = document.getElementById("kimzReviewStatus");
        form.hidden = true;
        status.textContent = "";
        reviewList.replaceChildren();
        summary.textContent = "Loading verified reviews…";
        const { data, error } = await client.from("reviews").select("rating,comment,created_at").eq("product_id", product.id).eq("status", "published").order("created_at", {ascending:false}).limit(8);
        if (error) { summary.textContent = "Reviews are temporarily unavailable."; return; }
        const reviews = data || [];
        const average = reviews.length ? (reviews.reduce((sum,item)=>sum+Number(item.rating),0)/reviews.length).toFixed(1) : null;
        summary.textContent = reviews.length ? "★ " + average + " / 5 · " + reviews.length + (reviews.length === 1 ? " review shown" : " reviews shown") + " · Verified purchases" : "No customer reviews yet. Be the first verified buyer to review this product.";
        reviews.forEach(review => {
            const item = element("article","kimz-review-item");
            item.append(element("strong","", "★".repeat(Number(review.rating)) + "☆".repeat(5-Number(review.rating))));
            if (review.comment) item.appendChild(element("p","",review.comment));
            item.appendChild(element("small","",new Date(review.created_at).toLocaleDateString("en-UG",{year:"numeric",month:"short",day:"numeric"})+" · Verified purchase"));
            reviewList.appendChild(item);
        });
        const { data: auth } = await client.auth.getUser();
        if (!auth?.user) return;
        const { data: eligible, error: eligibilityError } = await client.rpc("get_kimz_reviewable_order_items",{p_product_id:product.id});
        if (eligibilityError) { status.textContent = "Review eligibility could not be checked right now."; return; }
        if (!eligible?.length) return;
        form.hidden = false;
        form.onsubmit = async event => {
            event.preventDefault();
            const button = form.querySelector("button[type=submit]");
            const values = new FormData(form);
            button.disabled = true;
            status.textContent = "Submitting your verified review…";
            const { error: insertError } = await client.from("reviews").insert({order_item_id:eligible[0].order_item_id,product_id:product.id,customer_id:auth.user.id,rating:Number(values.get("rating")),comment:String(values.get("comment")||"").trim()||null,status:"published"});
            button.disabled = false;
            if (insertError) { status.textContent = insertError.code === "23505" ? "You have already reviewed this purchase." : "Your review could not be submitted. Please try again."; return; }
            status.textContent = "Thank you. Your verified review is now published.";
            form.hidden = true;
            loadProductReviews(product);
            await loadFarmerRatings();
            applyFilters();
        };
    }

    async function loadFarmerRatings() {
        const { data, error } = await client.rpc("get_kimz_farmer_ratings");
        if (error) { console.warn("KIMZ farmer ratings unavailable:",error.message); return; }
        farmerRatings = {};
        (data || []).forEach(row => { farmerRatings[String(row.farmer_id)] = row; });
    }

    function render(items) {
        list.replaceChildren();
        if (!items.length) {
            const empty = element("div", "kimz-empty-state");
            empty.style.cssText = "grid-column:1/-1;padding:48px 24px;text-align:center;background:#fff;border:1px solid #e9e8e1;color:#52645a;";
            const title = element("h3", "", "No approved products are listed yet");
            title.style.cssText = "font-family:Georgia,serif;color:#173d30;font-size:25px;";
            empty.append(title, element("p", "", "Farmer listings will appear here after KIMZ reviews and approves them."));
            list.appendChild(empty);
        }

        items.forEach(product => {
            const card = element("article", "market-card");
            card.dataset.price = String(product.price);
            card.dataset.name = product.name.toLowerCase();
            card.dataset.category = product.category?.slug || "";
            card.dataset.stock = String(Number(product.stock_quantity) || 0);

            const imageWrap = element("div", "market-image");
            const actions = element("div", "kimz-card-actions");
            const saved = element("button", "kimz-save-button", savedIds.includes(String(product.id)) ? "♥ Saved" : "♡ Save");
            saved.type = "button";
            saved.setAttribute("aria-pressed", String(savedIds.includes(String(product.id))));
            saved.addEventListener("click", () => toggleSaved(product));
            const compare = element("button", "kimz-compare-button", compareIds.includes(String(product.id)) ? "✓ Comparing" : "+ Compare");
            compare.type = "button";
            compare.setAttribute("aria-pressed", String(compareIds.includes(String(product.id))));
            compare.addEventListener("click", () => toggleCompare(product));
            actions.append(saved, compare);
            const image = element("img");
            const categorySlug = product.category?.slug || 'fresh-produce';
            const categoryImages = {
                'fresh-produce':'https://images.unsplash.com/photo-1542838132-92c53300491e?auto=format&fit=crop&w=900&q=80',
                'grains-cereals':'https://images.unsplash.com/photo-1574323347407-f5e1ad6d020b?auto=format&fit=crop&w=900&q=80',
                'livestock':'https://images.unsplash.com/photo-1516467508483-a7212fbbe31a?auto=format&fit=crop&w=900&q=80',
                'fish-seafood':'https://images.unsplash.com/photo-1510130387422-82bed34b37e9?auto=format&fit=crop&w=900&q=80',
                'dairy-eggs':'https://images.unsplash.com/photo-1563636619-e9143da7973b?auto=format&fit=crop&w=900&q=80',
                'poultry':'https://images.unsplash.com/photo-1548550023-2bdb3c5beed7?auto=format&fit=crop&w=900&q=80',
                'farm-inputs':'https://images.unsplash.com/photo-1416879595882-3373a0480b5b?auto=format&fit=crop&w=900&q=80',
                'processed-foods':'https://images.unsplash.com/photo-1608198093002-ad4e005484a0?auto=format&fit=crop&w=900&q=80'
            };
            const fruitMatch = /mango|pineapple|avocado|pawpaw|papaya|watermelon|passion|orange|lemon|lime|guava|jackfruit|coconut|strawberr|grape|banana|matooke/i.test(product.name);
            image.src = product.image_url || (fruitMatch ? 'https://images.unsplash.com/photo-1610832958506-aa56368176cf?auto=format&fit=crop&w=900&q=80' : (categoryImages[categorySlug] || categoryImages['fresh-produce']));
            image.alt = product.name;
            image.loading = "lazy";
            imageWrap.append(image, element("span", "product-status", (product.category?.name || "AGRICULTURE").toUpperCase()), actions);
            image.style.cursor = "pointer";
            image.addEventListener("click", () => openQuickView(product, image.src));

            const info = element("div", "market-info");
            const farmerName = product.farmer?.farm_name || "Verified KIMZ farmer";
            const location = [product.district || product.farmer?.district, product.region || product.farmer?.region].filter(Boolean).join(" · ");
            const stock = Math.max(0, Number(product.stock_quantity) || 0);
            const minimum = Math.max(0, Number(product.minimum_order_quantity) || 0);
            const stockLabel = stock <= 0 ? "Currently unavailable" : "Available: " + new Intl.NumberFormat("en-UG").format(stock) + " " + product.unit;
            const stockClass = stock <= 0 ? "kimz-stock-out" : "kimz-stock-in";
            info.append(
                element("span", "market-category", (product.category?.name || "AGRICULTURE").toUpperCase()),
                element("h3", "", product.name),
                element("p", "product-farmer", (product.farmer?.verification_status === "approved" ? "✓ KIMZ Verified Farmer · " : "KIMZ Farmer · ") + farmerName + (location ? " · " + location : "")),
                element("p", "product-description", product.description || "Quality agricultural produce from a verified KIMZ farmer."),
                element("div", "kimz-product-meta", stockLabel + (minimum > 0 ? " · Minimum order " + new Intl.NumberFormat("en-UG").format(minimum) + " " + product.unit : ""))
            );
            const farmerLine = info.querySelector(".product-farmer");
            const quality = qualityBadges[String(product.id)];
            if (quality) {
                const badge = element("span", "kimz-quality-badge", "✦ KIMZ QUALITY REVIEWED · GRADE " + quality.quality_grade);
                badge.title = "An authorised KIMZ administrator recorded a quality inspection. This is not a government, laboratory or third-party certification.";
                badge.style.cssText = "display:inline-flex;width:max-content;max-width:100%;margin:7px 0 2px;padding:6px 9px;border:1px solid #d8e7d9;border-radius:20px;background:#edf5ee;color:#24633d;font-size:9px;font-weight:850;letter-spacing:.35px";
                info.insertBefore(badge, info.querySelector(".product-description"));
            }
            const rating = farmerRatings[String(product.farmer_id)];
            if (rating && Number(rating.review_count) > 0) farmerLine.textContent += " · ★ " + Number(rating.average_rating).toFixed(1) + " (" + rating.review_count + " reviews)";
            else farmerLine.textContent += " · New to KIMZ";
            farmerLine.style.cursor = "pointer";
            farmerLine.title = "View this farmer's KIMZ storefront";
            farmerLine.setAttribute("role", "button");
            farmerLine.setAttribute("tabindex", "0");
            farmerLine.addEventListener("click", () => openFarmerStorefront(product));
            farmerLine.addEventListener("keydown", event => { if (event.key === "Enter" || event.key === " ") { event.preventDefault(); openFarmerStorefront(product); } });
            const stockMeta = info.querySelector(".kimz-product-meta");
            stockMeta.classList.add(stockClass);
            stockMeta.setAttribute("aria-label", stockLabel);

            const purchase = element("div", "product-purchase");
            const price = element("strong", "market-price", money(product.price) + " ");
            price.append(element("small", "market-unit", "/ " + product.unit));
            const add = element("button", "", stock <= 0 ? "Out of Stock" : "Add to Cart +");
            add.type = "button";
            add.disabled = stock <= 0 || (minimum > 0 && stock < minimum);
            if (add.disabled) {
                add.setAttribute("aria-label", product.name + " is currently unavailable");
                add.style.opacity = ".55";
                add.style.cursor = "not-allowed";
            }
            add.addEventListener("click", () => {
                if (add.disabled) return;
                if (typeof window.addToCart === "function") window.addToCart({ id: product.id, name: product.name, price: Number(product.price), unit: product.unit, minimum_order_quantity: minimum, available_stock: stock });
            });
            const quick = element("button", "kimz-quick-button", "Quick view");
            quick.type = "button";
            quick.addEventListener("click", () => openQuickView(product, image.src));
            purchase.append(price, quick, add);
            info.appendChild(purchase);
            const group = groupBuyProgress[String(product.id)];
            const groupBox = element("div", "kimz-group-buy");
            const groupHeading = element("strong", "", "🤝 Buy together & save");
            const groupDetail = element("span", "", group ? group.participants + " of " + group.target_participants + " shoppers joined" : "Team up with other shoppers to unlock a group offer.");
            const groupTrack = element("div", "kimz-group-track");
            const groupFill = element("span", ""); 
            groupFill.style.width = group ? Math.min(100, Number(group.participants) / Number(group.target_participants) * 100) + "%" : "0%";
            groupTrack.appendChild(groupFill);
            const groupButton = element("button", "kimz-group-join", group?.campaign_status === "review" ? "Offer being reviewed" : "Join group buy ↗");
            groupButton.type = "button";
            groupButton.disabled = group?.campaign_status === "review";
            groupButton.addEventListener("click", () => joinGroupBuy(product, groupButton, groupDetail, groupFill));
            groupBox.append(groupHeading, groupDetail, groupTrack, groupButton);
            info.appendChild(groupBox);
            card.append(imageWrap, info);
            list.appendChild(card);
        });

        if (count) count.textContent = items.length + (items.length === 1 ? " live product" : " live products");
        list.setAttribute("aria-busy", "false");
    }

    function applyFilters() {
        const term = (search?.value || "").trim().toLowerCase();
        const category = categorySelect?.value || "";
        let filtered = products.filter(product => {
            const matchesText = !term || [product.name, product.description, product.district, product.region, product.farmer?.farm_name, product.category?.name].filter(Boolean).join(" ").toLowerCase().includes(term);
            const matchesCategory = !category || category === "all" || product.category?.slug === category;
            const matchesVerification = !verifiedFarmersOnly || product.farmer?.verification_status === "approved";
            return matchesText && matchesCategory && matchesVerification && (!savedOnly || savedIds.includes(String(product.id)));
        });
        const sort = document.getElementById("productSort")?.value;
        if (sort === "price-low") filtered.sort((a,b) => a.price-b.price);
        if (sort === "price-high") filtered.sort((a,b) => b.price-a.price);
        if (sort === "name") filtered.sort((a,b) => a.name.localeCompare(b.name));
        render(filtered);
    }

    async function loadCategories() {
        if (!categorySelect) return;
        const { data, error } = await client.from("categories")
            .select("name,slug").eq("is_active", true).order("sort_order");
        if (error || !data) return;
        categorySelect.replaceChildren();
        const all = element("option", "", "All categories");
        all.value = "all";
        categorySelect.appendChild(all);
        data.forEach(category => {
            const option = element("option", "", category.name);
            option.value = category.slug;
            categorySelect.appendChild(option);
        });
        const requestedCategory = new URLSearchParams(window.location.search).get("category");
        if (requestedCategory && data.some(category => category.slug === requestedCategory)) {
            categorySelect.value = requestedCategory;
        }
    }

    async function loadProducts() {
        list.setAttribute("aria-busy", "true");
        const { data, error } = await client
            .from("products")
            .select("id,farmer_id,name,description,price,unit,stock_quantity,minimum_order_quantity,region,district,created_at,category:categories(name,slug),farmer:farmer_profiles(farm_name,region,district,verification_status),images:product_images(storage_path,alt_text,sort_order)")
            .eq("status", "active")
            .order("created_at", { ascending: false });

        list.removeAttribute("aria-busy");
        if (error) {
            console.error("KIMZ marketplace could not load:", error);
            list.replaceChildren();
            const message = element("p", "", "We couldn't load marketplace listings right now. Please refresh and try again.");
            message.style.cssText = "grid-column:1/-1;padding:35px;text-align:center;color:#8b3434;";
            list.appendChild(message);
            if (count) count.textContent = "Marketplace temporarily unavailable";
            return;
        }

        const { data: qualityData } = await client.rpc("get_kimz_public_quality_badges");
        qualityBadges = Object.fromEntries((qualityData || []).map(item => [String(item.product_id), item]));
        await Promise.all([loadGroupBuyProgress(), loadFarmerRatings()]);
        products = await Promise.all((data || []).map(async product => {
            const firstImage = (product.images || []).sort((a,b) => a.sort_order-b.sort_order)[0];
            if (firstImage?.storage_path) {
                const { data: signed, error: imageError } = await client.storage.from("product-images").createSignedUrl(firstImage.storage_path, 3600);
                if (!imageError && signed?.signedUrl) product.image_url = signed.signedUrl;
            }
            return product;
        }));
        renderMarketPulse();
        applyFilters();
        renderRecentlyViewed();
    }



    async function loadGroupBuyProgress() {
        const { data, error } = await client.rpc("get_kimz_group_buy_progress");
        if (error) { console.warn("KIMZ group-buy progress unavailable:", error.message); return; }
        groupBuyProgress = {};
        (data || []).forEach(row => { groupBuyProgress[String(row.product_id)] = row; });
    }
    async function joinGroupBuy(product, button, detail, fill) {
        const { data: authData, error: authError } = await client.auth.getUser();
        if (authError || !authData?.user) {
            window.location.href = "account.html?next=products.html";
            return;
        }
        const min = Math.max(Number(product.minimum_order_quantity) || 1, 0.01);
        const raw = window.prompt("How much " + product.name + " would you like to join the group order for? Enter quantity in " + product.unit + ".", String(min));
        if (raw === null) return;
        const quantity = Number(raw);
        if (!Number.isFinite(quantity) || quantity <= 0) { window.alert("Enter a valid quantity."); return; }
        button.disabled = true;
        button.textContent = "Joining…";
        const { data, error } = await client.rpc("join_kimz_group_buy", {p_product_id:product.id,p_quantity:quantity});
        if (error) {
            window.alert(error.message || "We couldn't join that group buy. Please try again.");
            button.disabled = false;
            button.textContent = "Join group buy ↗";
            return;
        }
        const progress = data || {};
        detail.textContent = progress.participants + " of " + progress.target + " shoppers joined";
        fill.style.width = Math.min(100, Number(progress.participants) / Number(progress.target) * 100) + "%";
        if (progress.status === "review") {
            button.textContent = "Offer being reviewed";
            button.disabled = true;
            window.alert("Great! The group has reached its target. KIMZ will review the group and confirm the offer before anyone pays.");
        } else {
            button.textContent = "Joined ✓";
            window.alert("You're in! Your group-buy interest has been recorded. No payment has been taken.");
        }
        await loadGroupBuyProgress();
    }

    function injectMarketplaceExtras() {
        if (document.getElementById("kimzMarketplaceExtras")) return;
        const anchor = document.querySelector(".marketplace-content");
        if (!anchor) return;
        const section = document.createElement("section");
        section.id = "kimzMarketplaceExtras";
        section.innerHTML = `
          <div class="kimz-pulse-panel"><div class="kimz-pulse-head"><div><span class="section-kicker">UGANDA AGRICULTURAL MARKETPLACE DATA</span><h2>KIMZ Market Pulse</h2><p>See indicative asking prices from active KIMZ farmer listings. Compare offers before you buy or sell.</p></div><div class="kimz-pulse-live"><i></i> MARKETPLACE DATA</div></div><div class="kimz-pulse-stats"><div><small>ACTIVE LISTINGS</small><strong id="kimzPulseListings">—</strong></div><div><small>COMMODITIES TRACKED</small><strong id="kimzPulseCommodities">—</strong></div><div><small>DISTRICTS REPRESENTED</small><strong id="kimzPulseDistricts">—</strong></div></div><div class="kimz-pulse-controls"><label for="kimzPulseSearch">Find a commodity</label><input id="kimzPulseSearch" type="search" placeholder="Search e.g. beans, tomatoes, maize"><label for="kimzPulseDistrict">District</label><select id="kimzPulseDistrict"><option value="">All districts</option></select></div><div id="kimzPulseGrid" class="kimz-pulse-grid"><p>Preparing marketplace price insights…</p></div><p class="kimz-pulse-note">Important: figures are calculated from current KIMZ listings, not official national market quotations. Prices can vary by quality, quantity, location and delivery. A commodity with one listing has no market comparison.</p></div>
          <div class="kimz-fresh-panel"><div><span class="section-kicker">STRAIGHT FROM THE FARM</span><h2>Fresh from Uganda's farms.</h2><p>Discover recently listed produce from KIMZ farmers.</p></div><div id="kimzFreshList" class="kimz-fresh-list"><span>Loading fresh arrivals…</span></div></div>
          <div class="kimz-request-panel"><div><span class="section-kicker">CAN'T FIND WHAT YOU NEED?</span><h2>Tell us what you're looking for.</h2><p>Send a product request and KIMZ can help connect your demand with farmers.</p></div>
            <form id="kimzProductRequestForm" class="kimz-request-form">
              <label>Product needed<input name="product_name" required minlength="2" maxlength="100" placeholder="e.g. 50 kg of fresh beans"></label>
              <div class="kimz-request-fields"><label>Quantity<input name="quantity" type="number" min="0.01" step="0.01" required placeholder="e.g. 50"></label><label>Unit<select name="unit" required><option value="kg">Kilograms (kg)</option><option value="tonnes">Tonnes</option><option value="bags">Bags</option><option value="crates">Crates</option><option value="pieces">Pieces</option><option value="litres">Litres</option></select></label></div>
              <label>District<input name="district" required minlength="2" maxlength="80" placeholder="Where do you need it?"></label>
              <label>Additional details (optional)<textarea name="notes" maxlength="1000" rows="3" placeholder="Quality, delivery timing or other requirements"></textarea></label>
              <button type="submit">Submit product request ↗</button><p id="kimzRequestStatus" role="status" aria-live="polite"></p>
            </form>
          </div>`;
        anchor.parentNode.insertBefore(section, anchor);
        document.getElementById("kimzProductRequestForm").addEventListener("submit", submitProductRequest);
    }
    function renderMarketPulse() {
        const grid = document.getElementById("kimzPulseGrid");
        if (!grid) return;
        const listings = products.filter(p => Number(p.price) > 0 && p.name && p.unit);
        const districts = [...new Set(listings.map(p => String(p.district || p.farmer?.district || "").trim()).filter(Boolean))].sort((a,b) => a.localeCompare(b));
        const districtSelect = document.getElementById("kimzPulseDistrict");
        const currentDistrict = districtSelect?.value || "";
        if (districtSelect) {
            districtSelect.replaceChildren(new Option("All districts", ""));
            districts.forEach(name => districtSelect.add(new Option(name, name)));
            districtSelect.value = currentDistrict;
        }
        const selectedDistrict = districtSelect?.value || "";
        const term = (document.getElementById("kimzPulseSearch")?.value || "").trim().toLowerCase();
        const filtered = listings.filter(p => {
            const district = String(p.district || p.farmer?.district || "").trim();
            return (!selectedDistrict || district === selectedDistrict) && (!term || p.name.toLowerCase().includes(term));
        });
        const groups = new Map();
        filtered.forEach(p => {
            const key = p.name.trim().toLowerCase() + "|" + String(p.unit).toLowerCase();
            if (!groups.has(key)) groups.set(key, {name:p.name.trim(),unit:p.unit,prices:[],districts:new Set(),count:0});
            const g = groups.get(key); g.prices.push(Number(p.price)); g.count++;
            const district = String(p.district || p.farmer?.district || "").trim(); if (district) g.districts.add(district);
        });
        const ranked = [...groups.values()].sort((a,b) => b.count-a.count || a.name.localeCompare(b.name));
        const average = values => values.reduce((sum,n)=>sum+n,0)/values.length;
        const fmt = value => "UGX " + new Intl.NumberFormat("en-UG",{maximumFractionDigits:0}).format(Math.round(value));
        const listingStat = document.getElementById("kimzPulseListings");
        const commodityStat = document.getElementById("kimzPulseCommodities");
        const districtStat = document.getElementById("kimzPulseDistricts");
        if (listingStat) listingStat.textContent = new Intl.NumberFormat("en-UG").format(listings.length);
        if (commodityStat) commodityStat.textContent = String(new Set(listings.map(p=>p.name.trim().toLowerCase())).size);
        if (districtStat) districtStat.textContent = String(districts.length);
        grid.replaceChildren();
        if (!ranked.length) { grid.appendChild(element("p","kimz-pulse-empty","No matching active listings yet. Try another commodity or district.")); return; }
        ranked.slice(0,12).forEach(g => {
            const low = Math.min(...g.prices), high = Math.max(...g.prices), avg = average(g.prices);
            const card = element("article","kimz-pulse-card");
            const top = element("div","kimz-pulse-card-top");
            top.append(element("span","kimz-pulse-tag",g.count > 1 ? g.count+" KIMZ offers" : "Single listing"));
            top.append(element("span","kimz-pulse-unit","per "+g.unit));
            card.append(top,element("h3","",g.name),element("strong","kimz-pulse-average",fmt(avg)));
            card.appendChild(element("small","kimz-pulse-caption",g.count > 1 ? "Average listed price" : "Current listed price"));
            const range = element("div","kimz-pulse-range");
            range.append(element("span","",fmt(low)),element("span","",fmt(high)));
            card.appendChild(range);
            const bar = element("div","kimz-pulse-bar");
            const fill = element("span","");
            fill.style.width = g.count > 1 ? "100%" : "18%";
            bar.appendChild(fill); card.appendChild(bar);
            card.appendChild(element("p","kimz-pulse-meta",g.districts.size+" district"+(g.districts.size===1?"":"s")+" · "+g.count+" listing"+(g.count===1?"":"s")));
            if(g.count===1) card.appendChild(element("p","kimz-pulse-single","More listings needed for a meaningful price comparison."));
            grid.appendChild(card);
        });
    }
    function renderFreshArrivals() {
        const target = document.getElementById("kimzFreshList");
        if (!target) return;
        const fresh = products.slice().sort((a,b) => new Date(b.created_at || 0)-new Date(a.created_at || 0)).slice(0,4);
        target.replaceChildren();
        if (!fresh.length) { target.textContent = "New farmer listings will appear here."; return; }
        fresh.forEach(product => {
            const item = element("button","kimz-fresh-item");
            item.type = "button";
            const image = document.createElement("img");
            image.src = product.image_url || "";
            image.alt = "";
            const details = element("span","");
            details.append(element("strong","",product.name),element("small","",money(product.price)+" / "+product.unit));
            item.append(image,details);
            item.addEventListener("click", () => {
                const card = Array.from(list.querySelectorAll(".market-card")).find(node => node.dataset.productId === String(product.id));
                if (card) card.scrollIntoView({behavior:"smooth",block:"center"});
                else { search.value = product.name; applyFilters(); }
            });
            target.appendChild(item);
        });
    }
    async function submitProductRequest(event) {
        event.preventDefault();
        const form = event.currentTarget;
        const status = document.getElementById("kimzRequestStatus");
        const button = form.querySelector("button[type=submit]");
        button.disabled = true;
        status.textContent = "Submitting your request…";
        try {
            const { data: authData, error: authError } = await client.auth.getUser();
            if (authError || !authData?.user) {
                status.textContent = "Please sign in to submit a product request.";
                window.location.href = "account.html?next=products.html";
                return;
            }
            const values = new FormData(form);
            const payload = {customer_id:authData.user.id,product_name:String(values.get("product_name")).trim(),quantity:Number(values.get("quantity")),unit:String(values.get("unit")),district:String(values.get("district")).trim(),notes:String(values.get("notes") || "").trim() || null};
            const { error } = await client.from("product_requests").insert(payload);
            if (error) throw error;
            form.reset();
            status.textContent = "Request received. KIMZ will review it and follow up through your account contact details.";
        } catch (error) {
            console.error("KIMZ product request failed:",error);
            status.textContent = "We couldn't submit that request. Please sign in and try again.";
        } finally { button.disabled = false; }
    }
    const extrasStyle = document.createElement("style");
    extrasStyle.textContent = `
      .kimz-pulse-panel{max-width:1500px;margin:0 auto 28px;padding:clamp(19px,3vw,30px);background:linear-gradient(135deg,#102f25,#174637);color:#fff;border:1px solid #244d3e;box-shadow:0 16px 42px #102f2512}.kimz-pulse-head{display:flex;justify-content:space-between;align-items:flex-start;gap:20px}.kimz-pulse-head h2{font:600 clamp(26px,3vw,38px) Georgia,serif;margin:8px 0;color:#fff}.kimz-pulse-head p{font-size:12px;line-height:1.7;color:#d0ded4;max-width:580px}.kimz-pulse-live{display:flex;align-items:center;gap:8px;font-size:9px;font-weight:850;letter-spacing:1px;color:#e4d3a6;white-space:nowrap}.kimz-pulse-live i{width:7px;height:7px;border-radius:50%;background:#9bd4a5;box-shadow:0 0 0 4px #9bd4a522}.kimz-pulse-stats{display:grid;grid-template-columns:repeat(3,1fr);gap:10px;margin:20px 0}.kimz-pulse-stats>div{padding:14px;background:#ffffff0d;border:1px solid #ffffff1b}.kimz-pulse-stats small,.kimz-pulse-stats strong{display:block}.kimz-pulse-stats small{font-size:9px;letter-spacing:1px;color:#b9cbbd}.kimz-pulse-stats strong{font-size:25px;margin-top:6px;color:#fff}.kimz-pulse-controls{display:grid;grid-template-columns:auto minmax(180px,1fr) auto minmax(160px,.7fr);align-items:center;gap:10px;margin:16px 0}.kimz-pulse-controls label{font-size:10px;font-weight:800;color:#e5eade}.kimz-pulse-controls input,.kimz-pulse-controls select{min-width:0;padding:11px 12px;border:1px solid #ffffff35;background:#fff;color:#173d30;font:inherit;font-size:12px}.kimz-pulse-grid{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:12px}.kimz-pulse-card{padding:16px;background:#fff;color:#173d30;border:1px solid #e5e8df;min-width:0}.kimz-pulse-card-top{display:flex;justify-content:space-between;gap:8px;align-items:center}.kimz-pulse-tag{font-size:9px;font-weight:850;color:#1c6245;background:#e9f3eb;padding:5px 7px}.kimz-pulse-unit{font-size:9px;color:#778278}.kimz-pulse-card h3{font:600 18px Georgia,serif;margin:13px 0 5px;text-transform:capitalize}.kimz-pulse-average{font-size:23px;color:#173d30}.kimz-pulse-caption{display:block;font-size:9px;color:#788278;margin-top:2px}.kimz-pulse-range{display:flex;justify-content:space-between;gap:8px;margin-top:14px;font-size:10px;font-weight:750;color:#6c796e}.kimz-pulse-bar{height:5px;background:#e8ece6;margin-top:7px;overflow:hidden}.kimz-pulse-bar span{display:block;height:100%;background:#b89b61}.kimz-pulse-meta{font-size:10px;color:#788278;margin:10px 0 0}.kimz-pulse-single{font-size:9px;color:#98733d;margin:6px 0 0}.kimz-pulse-empty{grid-column:1/-1;padding:22px;background:#ffffff12;color:#fff;font-size:12px}.kimz-pulse-note{font-size:10px;line-height:1.7;color:#c8d8cc;margin:18px 0 0;border-top:1px solid #ffffff25;padding-top:13px}
      #kimzMarketplaceExtras{padding:26px 7% 8px;background:#f7f6f1}
      .kimz-fresh-panel,.kimz-request-panel{max-width:1500px;margin:0 auto 28px;padding:26px;background:#fff;border:1px solid #e7e5dc}
      .kimz-fresh-panel h2,.kimz-request-panel h2{font:600 clamp(25px,3vw,36px) Georgia,serif;color:#173d30;margin:7px 0}
      .kimz-fresh-panel p,.kimz-request-panel>div p{font-size:12px;color:#778278}
      .kimz-fresh-list{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:12px;margin-top:20px}
      .kimz-fresh-item{display:flex;align-items:center;gap:12px;text-align:left;border:1px solid #e8e9e2;background:#fbfaf6;padding:9px;min-width:0;cursor:pointer}
      .kimz-fresh-item img{width:66px;height:58px;object-fit:cover;background:#e8ece6}
      .kimz-fresh-item span{min-width:0}.kimz-fresh-item strong,.kimz-fresh-item small{display:block;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.kimz-fresh-item strong{font-size:12px;color:#173d30}.kimz-fresh-item small{font-size:10px;color:#967b4e;font-weight:800;margin-top:5px}
      .kimz-request-panel{display:grid;grid-template-columns:1fr 1.15fr;gap:30px;background:#123c2f;color:#fff}
      .kimz-request-panel h2{color:#fff}.kimz-request-panel>div p{color:#d5e0d7;max-width:380px;line-height:1.7}
      .kimz-request-form{display:grid;gap:11px}.kimz-request-form label{display:grid;gap:5px;color:#e9eee9;font-size:10px;font-weight:800;letter-spacing:.4px}
      .kimz-request-form input,.kimz-request-form select,.kimz-request-form textarea{width:100%;padding:11px;border:1px solid #ffffff38;background:#fff;color:#173d30;font:inherit;font-size:12px;min-width:0}
      .kimz-request-fields{display:grid;grid-template-columns:1fr 1fr;gap:10px}.kimz-request-form button{border:0;background:#d2b777;color:#173d30;padding:13px 16px;font-weight:800;font-size:11px}.kimz-request-form button:disabled{opacity:.6}.kimz-request-form #kimzRequestStatus{min-height:18px;color:#f3dfad;font-size:11px}
      @media(max-width:760px){.kimz-pulse-head{flex-direction:column}.kimz-pulse-grid{grid-template-columns:repeat(2,minmax(0,1fr))}.kimz-pulse-controls{grid-template-columns:1fr 1fr}.kimz-pulse-controls label{align-self:end}.kimz-pulse-stats strong{font-size:21px}#kimzMarketplaceExtras{padding-left:5%;padding-right:5%}.kimz-fresh-list{grid-template-columns:repeat(2,minmax(0,1fr))}.kimz-request-panel{grid-template-columns:1fr;padding:20px}}
      @media(max-width:460px){.kimz-pulse-grid{grid-template-columns:1fr}.kimz-pulse-stats{gap:6px}.kimz-pulse-stats>div{padding:10px}.kimz-pulse-stats small{font-size:8px}.kimz-pulse-stats strong{font-size:18px}.kimz-pulse-controls{grid-template-columns:1fr}.kimz-fresh-list{grid-template-columns:1fr}.kimz-fresh-panel{padding:19px}}
    `;
    document.head.appendChild(extrasStyle);

    injectMarketplaceExtras();
    injectDiscoveryTools();
    ensureQuickView();
    search?.addEventListener("input", applyFilters);
    categorySelect?.addEventListener("change", applyFilters);
    document.getElementById("productSort")?.addEventListener("change", applyFilters);
    Promise.all([loadCategories(), loadProducts()]);
})();
