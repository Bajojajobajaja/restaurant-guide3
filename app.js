// app.js — обновлённая версия с регистрацией, авторизацией и заказами
let currentUser = null;
let cart = [];

const restaurantsList = document.getElementById("restaurantsList");
const menuModal = document.getElementById("menuModal");
const cartModal = document.getElementById("cartModal");
const authModal = document.getElementById("authModal");
const checkoutModal = document.getElementById("checkoutModal");
const menuItemsDiv = document.getElementById("menuItems");
const cartItemsDiv = document.getElementById("cartItems");
const cartCount = document.getElementById("cartCount");
const cartTotal = document.getElementById("cartTotal");
const authBtn = document.getElementById("authBtn");

let restaurants = [];

document.addEventListener("DOMContentLoaded", () => {
  loadRestaurants();
  setupEvents();
  updateAuthUI();
});

async function loadRestaurants() {
  const res = await fetch("/api/restaurants");
  restaurants = await res.json();
  renderRestaurants();
}

function setupEvents() {
  document.getElementById("closeMenu").onclick = () => menuModal.classList.add("hidden");
  document.getElementById("closeCart").onclick = () => cartModal.classList.add("hidden");
  document.getElementById("closeAuth").onclick = () => authModal.classList.add("hidden");
  document.getElementById("closeCheckout").onclick = () => checkoutModal.classList.add("hidden");

  authBtn.onclick = () => authModal.classList.remove("hidden");
  document.getElementById("openCartBtn").onclick = () => {
    updateCartUI();
    cartModal.classList.remove("hidden");
  };

  document.getElementById("authForm").addEventListener("submit", handleAuth);
  document.getElementById("authSwitchLink").addEventListener("click", toggleAuthMode);
  document.getElementById("checkoutBtn").addEventListener("click", openCheckoutModal);
  document.getElementById("confirmOrderBtn").addEventListener("click", confirmOrder);
}

function renderRestaurants() {
  restaurantsList.innerHTML = restaurants
    .map(r => `
      <div class='card' onclick='openMenu(${r.id})'>
        <img src='${r.img}' alt='${r.name}'>
        <h4>${r.name}</h4>
        <p>${r.cuisine}</p>
      </div>`)
    .join("");
}

async function openMenu(id) {
  const res = await fetch(`/api/restaurants/${id}/menu`);
  const menu = await res.json();
  document.getElementById("menuTitle").textContent = restaurants.find(r => r.id === id).name;
  menuItemsDiv.innerHTML = menu.map(i => `
    <div class="menu-item">
      <img src="${i.img}" alt="${i.name}">
      <h4>${i.name}</h4>
      <p>${i.price} ₽</p>
      <button onclick='addToCart(${id}, ${JSON.stringify(i).replace(/'/g, "&#39;")})' class='btn-accent'>Добавить</button>
    </div>`).join("");
  menuModal.classList.remove("hidden");
}

function addToCart(restId, item) {
  const existing = cart.find(c => c.name === item.name);
  if (existing) existing.qty++;
  else cart.push({ ...item, qty: 1, restaurantId: restId });
  updateCartUI();
}

function updateCartUI() {
  cartCount.textContent = cart.reduce((s, i) => s + i.qty, 0);
  const total = cart.reduce((s, i) => s + i.price * i.qty, 0);
  cartTotal.textContent = total;
  cartItemsDiv.innerHTML = cart.length
    ? cart.map(i => `
        <div class='cart-item'>
          <div>
            <h4>${i.name}</h4>
            <p>${i.price} ₽ × ${i.qty}</p>
          </div>
          <button onclick='changeQty("${i.name}", -1)'>−</button>
          <button onclick='changeQty("${i.name}", 1)'>+</button>
        </div>`).join("")
    : "<p>Корзина пуста</p>";
}

function changeQty(name, delta) {
  const item = cart.find(i => i.name === name);
  if (!item) return;
  item.qty += delta;
  if (item.qty <= 0) cart = cart.filter(i => i.name !== name);
  updateCartUI();
}

// ==== Авторизация / регистрация ====
function toggleAuthMode(e) {
  e.preventDefault();
  const regFields = document.getElementById("registerFields");
  const loginFields = document.getElementById("loginFields");
  const title = document.getElementById("authTitle");
  const submitBtn = document.getElementById("authSubmit");
  const switchText = document.getElementById("authSwitchText");

  const isLoginMode = regFields.classList.contains("hidden");

  if (isLoginMode) {
    // Переключаем на регистрацию
    regFields.classList.remove("hidden");
    loginFields.classList.add("hidden");
    title.textContent = "Регистрация";
    submitBtn.textContent = "Зарегистрироваться";
    switchText.innerHTML = `Уже есть аккаунт? <a href="#" id="authSwitchLink">Войти</a>`;

    // Сделать поля регистрации обязательными
    document.getElementById("regName").required = true;
    document.getElementById("regPhone").required = true;
    document.getElementById("regEmail").required = true;
    document.getElementById("regAddress").required = true;
    document.getElementById("authPassword").required = true;
    
    // Сделать поля входа необязательными
    document.getElementById("authPhone").required = false;
  } else {
    // Переключаем на вход
    regFields.classList.add("hidden");
    loginFields.classList.remove("hidden");
    title.textContent = "Вход в аккаунт";
    submitBtn.textContent = "Войти";
    switchText.innerHTML = `Нет аккаунта? <a href="#" id="authSwitchLink">Зарегистрироваться</a>`;

    // Сделать поля входа обязательными
    document.getElementById("authPhone").required = true;
    document.getElementById("authPassword").required = true;
    
    // Сделать поля регистрации необязательными
    document.getElementById("regName").required = false;
    document.getElementById("regPhone").required = false;
    document.getElementById("regEmail").required = false;
    document.getElementById("regAddress").required = false;
  }

  document.getElementById("authSwitchLink").addEventListener("click", toggleAuthMode);
}

async function handleAuth(e) {
  e.preventDefault();
  const isRegisterMode = !document.getElementById("registerFields").classList.contains("hidden");
  
  if (isRegisterMode) {
    // Регистрация
    const name = document.getElementById("regName").value;
    const phone = document.getElementById("regPhone").value;
    const email = document.getElementById("regEmail").value;
    const address = document.getElementById("regAddress").value;
    const password = document.getElementById("authPassword").value;

    const res = await fetch("/api/register", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name, phone, email, password, address }),
    });
    const data = await res.json();
    if (data.success) {
      showNotification("Регистрация успешна! Теперь войдите.");
      toggleAuthMode(e);
    } else {
      showNotification(data.error || "Ошибка регистрации");
    }
  } else {
    // Вход
    const phone = document.getElementById("authPhone").value;
    const password = document.getElementById("authPassword").value;

    const res = await fetch("/api/login", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ phone, password }),
    });
    
    if (res.ok) {
      currentUser = await res.json();
      updateAuthUI();
      authModal.classList.add("hidden");
      showNotification("Вход выполнен!");
    } else {
      showNotification("Ошибка входа");
    }
  }
}

function updateAuthUI() {
  authBtn.textContent = currentUser ? `👤 ${currentUser.name}` : "👤 Войти";
}

// ==== Оформление заказа ====
function openCheckoutModal() {
  if (!currentUser) return showNotification("Сначала войдите в аккаунт!");
  if (cart.length === 0) return showNotification("Корзина пуста!");

  const total = cart.reduce((sum, i) => sum + i.qty * i.price, 0);
  document.getElementById("orderSummary").innerHTML = cart.map(i =>
    `<div class='order-item'><span>${i.name} × ${i.qty}</span><span>${i.qty * i.price} ₽</span></div>`
  ).join("");
  document.getElementById("orderTotal").textContent = total;
  checkoutModal.classList.remove("hidden");
}

async function confirmOrder() {
  try {
    const total = cart.reduce((sum, i) => sum + i.qty * i.price, 0);
    const payment_method = document.querySelector('input[name="payment"]:checked').value;
    const comment = document.getElementById("checkoutComment").value;

    const res = await fetch("/api/orders", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        user_id: currentUser.id,
        total,
        payment_method,
        items: cart,
        comment,
      }),
    });
    
    const data = await res.json();
    if (data.success) {
      showNotification(`✅ Заказ №${data.orderId} оформлен!`);
      cart = [];
      updateCartUI();
      checkoutModal.classList.add("hidden");
    } else {
      showNotification(data.error || "Ошибка при оформлении заказа");
    }
  } catch (error) {
    console.error("Ошибка:", error);
    showNotification("Ошибка при оформлении заказа");
  }
}

// ==== Вспомогательное ====
function showNotification(text) {
  const div = document.createElement("div");
  div.className = "notification";
  div.textContent = text;
  document.body.appendChild(div);
  setTimeout(() => div.remove(), 3000);
}