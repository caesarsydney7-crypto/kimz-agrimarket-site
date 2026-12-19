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

    function element(tag, className, value) {
        const node = document.createElement(tag);
        if (className) node.className = className;
        if (value !== undefined) node.textContent = value;
        return node;
    }

    function money(value) {
        return "UGX " + new Intl.NumberFormat("en-UG").format(Number(value) || 0);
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
            imageWrap.append(image, element("span", "product-status", (product.category?.name || "AGRICULTURE").toUpperCase()));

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
                element("p", "product-farmer", "✓ Verified farmer · " + farmerName + (location ? " · " + location : "")),
                element("p", "product-description", product.description || "Quality agricultural produce from a verified KIMZ farmer."),
                element("div", "kimz-product-meta", stockLabel + (minimum > 0 ? " · Minimum order " + new Intl.NumberFormat("en-UG").format(minimum) + " " + product.unit : ""))
            );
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
            purchase.append(price, add);
            info.appendChild(purchase);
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
            return matchesText && matchesCategory;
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
            .select("id,name,description,price,unit,stock_quantity,minimum_order_quantity,region,district,category:categories(name,slug),farmer:farmer_profiles(farm_name,region,district),images:product_images(storage_path,alt_text,sort_order)")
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

        products = await Promise.all((data || []).map(async product => {
            const firstImage = (product.images || []).sort((a,b) => a.sort_order-b.sort_order)[0];
            if (firstImage?.storage_path) {
                const { data: signed, error: imageError } = await client.storage.from("product-images").createSignedUrl(firstImage.storage_path, 3600);
                if (!imageError && signed?.signedUrl) product.image_url = signed.signedUrl;
            }
            return product;
        }));
        applyFilters();
    }

    search?.addEventListener("input", applyFilters);
    categorySelect?.addEventListener("change", applyFilters);
    document.getElementById("productSort")?.addEventListener("change", applyFilters);
    Promise.all([loadCategories(), loadProducts()]);
})();
