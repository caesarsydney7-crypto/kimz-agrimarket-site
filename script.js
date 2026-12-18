
/* =========================================================
   KIMZ AGRIMARKET
   Core Marketplace Engine
   Version 3.0
   ========================================================= */

"use strict";

/* PLATFORM CONFIGURATION */

const KIMZ = {
    name: "KIMZ Agrimarket",
    country: "Uganda",
    currency: "UGX",
    commissionRate: 0.20,
    storageKey: "kimz_agri_cart_v1"
};


/* MONEY AND COMMISSION */

function formatUGX(amount) {
    return "UGX " + new Intl.NumberFormat("en-UG", {
        maximumFractionDigits: 0
    }).format(Number(amount) || 0);
}

function calculateCommission(productSubtotal) {
    const subtotal = Math.max(0, Math.round(Number(productSubtotal) || 0));
    const kimzCommission = Math.round(subtotal * KIMZ.commissionRate);

    return {
        productSubtotal: subtotal,
        kimzCommission,
        farmerEarnings: subtotal - kimzCommission
    };
}


/* CART STORAGE */

function loadCart() {
    try {
        const savedCart = localStorage.getItem(KIMZ.storageKey);
        const parsedCart = savedCart ? JSON.parse(savedCart) : [];

        if (!Array.isArray(parsedCart)) return [];

        return parsedCart.filter(item =>
            item && typeof item.name === "string" &&
            Number.isFinite(Number(item.price)) && Number(item.price) >= 0 &&
            Number.isInteger(Number(item.quantity)) && Number(item.quantity) > 0
        ).map(item => ({
            product_id: item.product_id || null,
            name: item.name,
            unit: item.unit || 'unit',
            price: Number(item.price),
            quantity: Number(item.quantity)
        }));

    } catch (error) {
        console.warn("KIMZ: Cart storage could not be loaded.", error);
        return [];
    }
}

let kimzCart = loadCart();

function saveCart() {
    try {
        localStorage.setItem(KIMZ.storageKey, JSON.stringify(kimzCart));
    } catch (error) {
        console.warn("KIMZ: Cart could not be saved.", error);
    }
}


/* CART CALCULATIONS */

function getCartSubtotal() {
    return kimzCart.reduce(
        (total, item) => total + item.price * item.quantity,
        0
    );
}

function getCartItemCount() {
    return kimzCart.reduce(
        (total, item) => total + item.quantity,
        0
    );
}


/* ADD PRODUCT TO CART */

function addToCart(productOrName, productPrice) {
    const product = (productOrName && typeof productOrName === 'object') ? productOrName : {
        name: productOrName, price: productPrice, product_id: null, unit: 'unit'
    };
    const name = String(product.name || '').trim();
    const price = Number(product.price);
    if (!name || !Number.isFinite(price) || price <= 0) {
        showKimzToast('This product cannot be added right now.'); return;
    }
    if (!product.id && !product.product_id) {
        showKimzToast('This sample listing is not orderable. Add a live approved listing.'); return;
    }
    const id = String(product.id || product.product_id);
    const existingProduct = kimzCart.find(item => item.product_id === id);
    if (existingProduct) existingProduct.quantity += 1;
    else kimzCart.push({ product_id:id, name, price, unit:product.unit || 'unit', quantity:1 });
    saveCart(); updateCartDisplay(); showKimzToast(name + ' added to your cart.');
}


/* CHANGE PRODUCT QUANTITY */

function changeCartQuantity(productName, change) {
    const item = kimzCart.find(product => product.product_id === productName || product.name === productName);

    if (!item) return;

    item.quantity += change;

    if (item.quantity <= 0) {
        kimzCart = kimzCart.filter(product => product.product_id !== productName && product.name !== productName);
    }

    saveCart();
    updateCartDisplay();
}


/* REMOVE PRODUCT */

function removeFromCart(productName) {
    kimzCart = kimzCart.filter(item => item.name !== productName);

    saveCart();
    updateCartDisplay();
}


/* CLEAR CART */

function clearCart() {
    kimzCart = [];
    saveCart();
    updateCartDisplay();
}


/* NOTIFICATION */

function showKimzToast(message) {
    let toast = document.getElementById("kimzToast");

    if (!toast) {
        toast = document.createElement("div");
        toast.id = "kimzToast";
        document.body.appendChild(toast);
    }

    toast.textContent = message;
    toast.classList.add("visible");

    clearTimeout(window.kimzToastTimeout);

    window.kimzToastTimeout = setTimeout(() => {
        toast.classList.remove("visible");
    }, 2600);
}


/* CART PANEL STYLES */

function installCartStyles() {
    if (document.getElementById("kimzCartStyles")) return;

    const styles = document.createElement("style");
    styles.id = "kimzCartStyles";

    styles.textContent = `
        .kimz-cart-trigger {
            border: 1px solid #d9dfd7;
            background: transparent;
            color: #173d30;
            padding: 11px 16px;
            font: inherit;
            font-size: 13px;
            font-weight: 700;
            cursor: pointer;
            display: inline-flex;
            align-items: center;
            gap: 9px;
        }

        .kimz-cart-count {
            display: inline-grid;
            place-items: center;
            min-width: 22px;
            height: 22px;
            padding: 0 5px;
            border-radius: 50px;
            background: #c9a45c;
            color: #173d30;
            font-size: 11px;
        }

        .kimz-cart-overlay {
            position: fixed;
            inset: 0;
            background: rgba(8, 24, 18, .48);
            z-index: 9998;
            opacity: 0;
            visibility: hidden;
            transition: .25s ease;
        }

        .kimz-cart-overlay.open {
            opacity: 1;
            visibility: visible;
        }

        .kimz-cart-panel {
            position: fixed;
            top: 0;
            right: 0;
            width: min(440px, 100%);
            height: 100%;
            background: #fbfaf6;
            z-index: 9999;
            transform: translateX(100%);
            transition: transform .3s ease;
            display: flex;
            flex-direction: column;
            box-shadow: -15px 0 50px rgba(0,0,0,.12);
            color: #173d30;
        }

        .kimz-cart-panel.open {
            transform: translateX(0);
        }

        .kimz-cart-header {
            padding: 27px 25px;
            border-bottom: 1px solid #e6e5dd;
            display: flex;
            align-items: center;
            justify-content: space-between;
        }

        .kimz-cart-header h2 {
            margin: 0;
            font-size: 22px;
        }

        .kimz-cart-close {
            border: 0;
            background: transparent;
            font-size: 28px;
            cursor: pointer;
            color: #173d30;
        }

        .kimz-cart-items {
            flex: 1;
            overflow-y: auto;
            padding: 10px 25px;
        }

        .kimz-cart-item {
            padding: 20px 0;
            border-bottom: 1px solid #e6e5dd;
            display: grid;
            grid-template-columns: 1fr auto;
            gap: 12px;
        }

        .kimz-cart-item h3 {
            margin: 0 0 6px;
            font-size: 15px;
        }

        .kimz-cart-item p {
            margin: 0;
            color: #777;
            font-size: 12px;
        }

        .kimz-cart-item-price {
            font-weight: 700;
            white-space: nowrap;
        }

        .kimz-cart-controls {
            display: flex;
            align-items: center;
            gap: 12px;
            margin-top: 13px;
        }

        .kimz-cart-controls button {
            border: 1px solid #d9dfd7;
            background: white;
            width: 30px;
            height: 30px;
            cursor: pointer;
            font-size: 17px;
        }

        .kimz-cart-remove {
            border: 0 !important;
            background: transparent !important;
            width: auto !important;
            color: #9b594b;
            font-size: 12px !important;
        }

        .kimz-cart-footer {
            border-top: 1px solid #e6e5dd;
            padding: 22px 25px 28px;
            background: white;
        }

        .kimz-cart-total {
            display: flex;
            justify-content: space-between;
            font-size: 17px;
            font-weight: 800;
            margin-bottom: 8px;
        }

        .kimz-cart-note {
            font-size: 11px;
            line-height: 1.6;
            color: #777;
            margin-bottom: 17px;
        }

        .kimz-checkout-button {
            width: 100%;
            padding: 16px;
            border: 0;
            background: #173d30;
            color: white;
            font-size: 13px;
            font-weight: 700;
            letter-spacing: .5px;
            cursor: pointer;
            opacity: 1;
        }

        .kimz-empty-cart {
            text-align: center;
            padding: 65px 15px;
            color: #777;
        }

        .kimz-empty-cart strong {
            display: block;
            color: #173d30;
            font-size: 18px;
            margin-bottom: 9px;
        }

        #kimzToast {
            position: fixed;
            bottom: 25px;
            left: 50%;
            transform: translate(-50%, 20px);
            background: #173d30;
            color: white;
            padding: 14px 22px;
            z-index: 10001;
            opacity: 0;
            visibility: hidden;
            transition: .25s ease;
            font-size: 13px;
            box-shadow: 0 8px 25px rgba(0,0,0,.18);
        }

        #kimzToast.visible {
            opacity: 1;
            visibility: visible;
            transform: translate(-50%, 0);
        }

        @media (max-width: 480px) {
            .kimz-cart-header,
            .kimz-cart-items,
            .kimz-cart-footer {
                padding-left: 18px;
                padding-right: 18px;
            }
        }
    `;

    document.head.appendChild(styles);
}


/* CREATE CART PANEL */

function createCartPanel() {
    if (document.getElementById("kimzCartPanel")) return;

    const overlay = document.createElement("div");
    overlay.className = "kimz-cart-overlay";
    overlay.id = "kimzCartOverlay";

    const panel = document.createElement("aside");
    panel.className = "kimz-cart-panel";
    panel.id = "kimzCartPanel";
    panel.setAttribute("aria-label", "Shopping cart");

    panel.innerHTML = `
        <div class="kimz-cart-header">
            <h2>Your shopping cart</h2>
            <button class="kimz-cart-close" id="kimzCartClose"
                aria-label="Close cart">&times;</button>
        </div>

        <div class="kimz-cart-items" id="kimzCartItems"></div>

        <div class="kimz-cart-footer">
            <div class="kimz-cart-total">
                <span>Product subtotal</span>
                <span id="kimzCartSubtotal">UGX 0</span>
            </div>

            <p class="kimz-cart-note">
                Prices and stock are checked again securely at checkout. Delivery is currently awaiting a confirmed quote. Payment is not collected at this stage.
            </p>

            <button class="kimz-checkout-button" id="kimzCheckoutButton" type="button" onclick="window.location.href='checkout.html'">
                PROCEED TO SECURE CHECKOUT →
            </button>
        </div>
    `;

    document.body.appendChild(overlay);
    document.body.appendChild(panel);

    overlay.addEventListener("click", closeCart);

    document.getElementById("kimzCartClose")
        .addEventListener("click", closeCart);

    panel.addEventListener("click", function(event) {
        const button = event.target.closest("[data-cart-action]");
        if (!button) return;

        const name = button.dataset.product;
        const action = button.dataset.cartAction;

        if (action === "increase") changeCartQuantity(name, 1);
        if (action === "decrease") changeCartQuantity(name, -1);
        if (action === "remove") removeFromCart(name);
    });
}


/* OPEN AND CLOSE CART */

function openCart() {
    document.getElementById("kimzCartOverlay").classList.add("open");
    document.getElementById("kimzCartPanel").classList.add("open");
    document.body.style.overflow = "hidden";
}

function closeCart() {
    const overlay = document.getElementById("kimzCartOverlay");
    const panel = document.getElementById("kimzCartPanel");

    if (!overlay || !panel) return;

    overlay.classList.remove("open");
    panel.classList.remove("open");
    document.body.style.overflow = "";
}


/* UPDATE CART DISPLAY */

function updateCartDisplay() {
    const count = getCartItemCount();

    document.querySelectorAll(".kimz-cart-count").forEach(element => {
        element.textContent = count;
    });

    const itemsContainer = document.getElementById("kimzCartItems");
    const subtotalElement = document.getElementById("kimzCartSubtotal");

    if (!itemsContainer || !subtotalElement) return;

    subtotalElement.textContent = formatUGX(getCartSubtotal());

    if (kimzCart.length === 0) {
        itemsContainer.innerHTML = `
            <div class="kimz-empty-cart">
                <strong>Your cart is empty.</strong>
                Explore the marketplace and discover quality products.
            </div>
        `;
        return;
    }

    itemsContainer.innerHTML = kimzCart.map(item => `
        <div class="kimz-cart-item">
            <div>
                <h3>${escapeHTML(item.name)}</h3>
                <p>${formatUGX(item.price)} / ${escapeHTML(item.unit || 'unit')}</p>

                <div class="kimz-cart-controls">
                    <button data-cart-action="decrease"
                        data-product="${escapeHTML(item.product_id || item.name)}">−</button>

                    <span>${item.quantity}</span>

                    <button data-cart-action="increase"
                        data-product="${escapeHTML(item.product_id || item.name)}">+</button>

                    <button class="kimz-cart-remove"
                        data-cart-action="remove"
                        data-product="${escapeHTML(item.product_id || item.name)}">Remove</button>
                </div>
            </div>

            <div class="kimz-cart-item-price">
                ${formatUGX(item.price * item.quantity)}
            </div>
        </div>
    `).join("");
}


/* SAFE HTML TEXT */

function escapeHTML(value) {
    return String(value).replace(/[&<>"']/g, character => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#039;"
    })[character]);
}


/* ADD CART BUTTON TO HEADER */

function installCartButton() {
    const headerActions = document.querySelector(".header-actions");

    if (!headerActions || document.getElementById("kimzCartTrigger")) return;

    const cartButton = document.createElement("button");
    cartButton.id = "kimzCartTrigger";
    cartButton.className = "kimz-cart-trigger";
    cartButton.type = "button";
    cartButton.innerHTML = `
        Cart <span class="kimz-cart-count">0</span>
    `;

    cartButton.addEventListener("click", openCart);

    headerActions.insertBefore(cartButton, headerActions.firstChild);
}


/* MARKETPLACE SEARCH AND FILTER */

function initialiseProductFilters() {
    const searchInput = document.getElementById("productSearch");
    const categoryFilter = document.getElementById("categoryFilter");
    const productList = document.getElementById("productList");

    if (!productList) return;

    const productCards = Array.from(
        productList.querySelectorAll(".market-card")
    );

    function filterProducts() {
        const searchTerm = searchInput
            ? searchInput.value.trim().toLowerCase()
            : "";

        const selectedCategory = categoryFilter
            ? categoryFilter.value.trim().toLowerCase()
            : "all";

        let visibleCount = 0;

        productCards.forEach(card => {
            const cardText = card.textContent.toLowerCase();
            const cardCategory = (
                card.dataset.category ||
                card.querySelector(".market-category")?.textContent ||
                ""
            ).trim().toLowerCase();

            const matchesSearch = cardText.includes(searchTerm);

            const matchesCategory =
                !selectedCategory ||
                selectedCategory === "all" ||
                selectedCategory === "all categories" ||
                cardCategory.includes(selectedCategory) ||
                selectedCategory.includes(cardCategory);

            const visible = matchesSearch && matchesCategory;

            card.style.display = visible ? "" : "none";

            if (visible) visibleCount++;
        });

        let emptyMessage = document.getElementById("kimzNoProducts");

        if (visibleCount === 0) {
            if (!emptyMessage) {
                emptyMessage = document.createElement("p");
                emptyMessage.id = "kimzNoProducts";
                emptyMessage.textContent =
                    "No matching products found. Try another search.";
                emptyMessage.style.cssText =
                    "padding:35px 10px;text-align:center;color:#777;";
                productList.appendChild(emptyMessage);
            }
        } else if (emptyMessage) {
            emptyMessage.remove();
        }
    }

    if (searchInput) {
        searchInput.addEventListener("input", filterProducts);
    }

    if (categoryFilter) {
        categoryFilter.addEventListener("change", filterProducts);
    }

    const requestedCategory = new URLSearchParams(
        window.location.search
    ).get("category");

    if (requestedCategory && categoryFilter) {
        const matchingOption = Array.from(categoryFilter.options).find(option =>
            option.value.toLowerCase() === requestedCategory.toLowerCase() ||
            option.textContent.toLowerCase() === requestedCategory.toLowerCase()
        );

        if (matchingOption) {
            categoryFilter.value = matchingOption.value;
        }
    }

    filterProducts();
}


/* FOOTER YEAR */

function updateFooterYear() {
    const yearElement = document.getElementById("currentYear");

    if (yearElement) {
        yearElement.textContent = new Date().getFullYear();
    }
}


/* INITIALISE KIMZ */

document.addEventListener("DOMContentLoaded", function() {
    installCartStyles();
    createCartPanel();
    installCartButton();
    initialiseProductFilters();
    updateCartDisplay();
    updateFooterYear();

    console.log("KIMZ Agrimarket marketplace engine initialized.");
    console.log("Commission configuration:", KIMZ.commissionRate * 100 + "%");
});


/* MAKE CART FUNCTIONS AVAILABLE TO HTML BUTTONS */

window.KIMZ = KIMZ;
window.formatUGX = formatUGX;
window.calculateCommission = calculateCommission;
window.addToCart = addToCart;
window.changeCartQuantity = changeCartQuantity;
window.removeFromCart = removeFromCart;
window.clearCart = clearCart;
window.openCart = openCart;
window.closeCart = closeCart;
