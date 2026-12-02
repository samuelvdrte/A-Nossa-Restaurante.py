const STORAGE_KEYS = {
  CART: "a_nossa_cart_v1",
  ORDERS: "a_nossa_orders_v1",
  CONTRAST: "a_nossa_high_contrast_v1",
};

const CATEGORIES = ["Todos", "Lanches", "Acompanhamentos", "Bebidas"];

let menuItems = [];
let activeCategory = "Todos";
let cart = loadJSON(STORAGE_KEYS.CART, []);
let orders = loadJSON(STORAGE_KEYS.ORDERS, []);

function loadJSON(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
}

function saveJSON(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Ignora falha de armazenamento em contexto restrito
  }
}

function formatBRL(value) {
  return Number(value || 0).toLocaleString("pt-BR", {
    style: "currency",
    currency: "BRL",
  });
}

function applyContrastPreference() {
  const enabled = localStorage.getItem(STORAGE_KEYS.CONTRAST) === "1";
  document.body.classList.toggle("high-contrast", enabled);
}

function toggleContrast() {
  const next = !document.body.classList.contains("high-contrast");
  document.body.classList.toggle("high-contrast", next);
  localStorage.setItem(STORAGE_KEYS.CONTRAST, next ? "1" : "0");
}

function renderFilters() {
  const container = document.getElementById("categoryFilters");
  container.innerHTML = "";

  CATEGORIES.forEach((cat) => {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.textContent = cat;
    btn.className = `btn ${cat === activeCategory ? "btn-primary" : "btn-secondary"}`;
    btn.addEventListener("click", () => {
      activeCategory = cat;
      renderFilters();
      renderMenu();
    });
    container.appendChild(btn);
  });
}

function renderMenu() {
  const grid = document.getElementById("menuGrid");
  grid.innerHTML = "";

  const filtered =
    activeCategory === "Todos"
      ? menuItems
      : menuItems.filter((item) => item.category === activeCategory);

  filtered.forEach((item) => {
    const card = document.createElement("article");
    card.className = "card";

    const allergensHtml =
      item.allergens && item.allergens.length
        ? item.allergens.map((a) => `<span class="badge">Alergênico: ${a}</span>`).join("")
        : `<span class="badge">Sem alergênicos listados</span>`;

    card.innerHTML = `
      <div>
        <h3>${item.name}</h3>
        <p>${item.description}</p>
        <div class="allergens">${allergensHtml}</div>
      </div>
      <div class="card-footer">
        <strong>${formatBRL(item.price)}</strong>
        <button type="button" class="btn btn-primary" data-add-id="${item.id}">Adicionar</button>
      </div>
    `;

    card.querySelector("[data-add-id]").addEventListener("click", () => addToCart(item.id));
    grid.appendChild(card);
  });
}

function addToCart(itemId) {
  const item = menuItems.find((m) => m.id === itemId);
  if (!item) return;

  const existing = cart.find((c) => c.id === item.id);
  if (existing) {
    existing.quantity += 1;
  } else {
    cart.push({ id: item.id, name: item.name, price: item.price, quantity: 1 });
  }

  saveJSON(STORAGE_KEYS.CART, cart);
  renderCart();
}

function changeQuantity(itemId, delta) {
  const idx = cart.findIndex((c) => c.id === itemId);
  if (idx === -1) return;

  cart[idx].quantity += delta;
  if (cart[idx].quantity <= 0) {
    cart.splice(idx, 1);
  }

  saveJSON(STORAGE_KEYS.CART, cart);
  renderCart();
}

function getCartTotal() {
  return cart.reduce((sum, item) => sum + item.price * item.quantity, 0);
}

function buildWhatsappScript(customerName, notes) {
  const lines = ["*NOVO PEDIDO — A NOSSA*"];
  lines.push(`Cliente: ${customerName || "Não informado"}`);
  lines.push("");
  lines.push("*Itens:*");

  cart.forEach((item) => {
    lines.push(
      `- ${item.quantity}x ${item.name} (${formatBRL(item.price * item.quantity)})`
    );
  });

  lines.push("");
  lines.push(`*Total:* ${formatBRL(getCartTotal())}`);

  if (notes) {
    lines.push(`*Observações:* ${notes}`);
  }

  return lines.join("\n");
}

function renderCart() {
  const container = document.getElementById("cartItems");
  const totalEl = document.getElementById("cartTotal");
  const previewEl = document.getElementById("whatsappPreview");

  container.innerHTML = "";

  if (!cart.length) {
    container.innerHTML = `<p class="subtitle">Seu carrinho está vazio.</p>`;
    totalEl.textContent = formatBRL(0);
    previewEl.textContent = "";
    return;
  }

  cart.forEach((item) => {
    const row = document.createElement("div");
    row.className = "cart-item";
    row.innerHTML = `
      <div>
        <strong>${item.name}</strong><br />
        <span class="subtitle">${item.quantity}x ${formatBRL(item.price)}</span>
      </div>
      <div class="actions">
        <button type="button" class="btn btn-secondary" data-dec="${item.id}">-</button>
        <button type="button" class="btn btn-secondary" data-inc="${item.id}">+</button>
      </div>
    `;

    row.querySelector("[data-dec]").addEventListener("click", () => changeQuantity(item.id, -1));
    row.querySelector("[data-inc]").addEventListener("click", () => changeQuantity(item.id, 1));
    container.appendChild(row);
  });

  totalEl.textContent = formatBRL(getCartTotal());

  const customerName = document.getElementById("customerName").value.trim();
  const notes = document.getElementById("orderNotes").value.trim();
  previewEl.textContent = buildWhatsappScript(customerName, notes);
}

function renderOrdersHistory() {
  const container = document.getElementById("ordersHistory");
  container.innerHTML = "";

  if (!orders.length) {
    container.innerHTML = `<p class="subtitle">Nenhum pedido registrado neste navegador ainda.</p>`;
    return;
  }

  orders.forEach((order) => {
    const div = document.createElement("div");
    div.className = "order-card";
    div.innerHTML = `
      <strong>#${order.id}</strong> — ${order.customerName} (${order.createdAt})<br />
      <span>Total: <strong>${formatBRL(order.total)}</strong></span><br />
      <pre class="whatsapp-preview">${order.script}</pre>
    `;
    container.appendChild(div);
  });
}

async function handleSendWhatsapp() {
  if (!cart.length) {
    alert("Adicione pelo menos um item ao carrinho.");
    return;
  }

  const customerName = document.getElementById("customerName").value.trim() || "Cliente";
  const notes = document.getElementById("orderNotes").value.trim();
  const phoneDigits = document.getElementById("whatsappPhone").value.replace(/\D/g, "");
  const script = buildWhatsappScript(customerName, notes);

  try {
    await fetch("/api/orders", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        customer_name: customerName,
        notes,
        items: cart,
      }),
    });
  } catch {
    // Mantém o fluxo local mesmo se a chamada de API falhar
  }

  const record = {
    id: Date.now().toString().slice(-6),
    customerName,
    total: getCartTotal(),
    createdAt: new Date().toLocaleString("pt-BR"),
    script,
  };

  orders.unshift(record);
  saveJSON(STORAGE_KEYS.ORDERS, orders);
  renderOrdersHistory();

  const encoded = encodeURIComponent(script);
  const url = phoneDigits
    ? `https://wa.me/${phoneDigits}?text=${encoded}`
    : `https://wa.me/?text=${encoded}`;

  window.open(url, "_blank", "noopener,noreferrer");
}

async function loadMenu() {
  try {
    const res = await fetch("/api/menu");
    const data = await res.json();
    menuItems = Array.isArray(data.items) ? data.items : [];
  } catch {
    menuItems = [];
  }
  renderFilters();
  renderMenu();
}

document.getElementById("contrastToggle").addEventListener("click", toggleContrast);
document.getElementById("adminToggle").addEventListener("click", () => {
  document.getElementById("adminPanel").classList.toggle("hidden");
  renderOrdersHistory();
});
document.getElementById("customerName").addEventListener("input", renderCart);
document.getElementById("orderNotes").addEventListener("input", renderCart);
document.getElementById("sendWhatsappBtn").addEventListener("click", handleSendWhatsapp);
document.getElementById("clearCartBtn").addEventListener("click", () => {
  cart = [];
  saveJSON(STORAGE_KEYS.CART, cart);
  renderCart();
});
document.getElementById("clearHistoryBtn").addEventListener("click", () => {
  orders = [];
  saveJSON(STORAGE_KEYS.ORDERS, orders);
  renderOrdersHistory();
});

applyContrastPreference();
loadMenu();
renderCart();
renderOrdersHistory();
