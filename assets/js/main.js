/* ============================================================
   ENTRE Patitas — main.js
   Módulos: componentLoader · cart · auth · ui · carousel · products
   ============================================================ */

'use strict';

/* ══════════════════════════════════════════════════════════════
   MÓDULO: Componentes dinámicos
   ══════════════════════════════════════════════════════════════ */
const ComponentLoader = (() => {

  // Metadatos por página
  const PAGE_META = {
    '/index.html':              { title: 'Entre Patitas — Tu tienda de mascotas favorita', desc: 'Encuentra los mejores productos para tu mascota: alimentos, accesorios y más. Envío a todo el país.' },
    '/':                        { title: 'Entre Patitas — Tu tienda de mascotas favorita', desc: 'Encuentra los mejores productos para tu mascota: alimentos, accesorios y más. Envío a todo el país.' },
    '/pages/productos.html':    { title: 'Productos para mascotas — Entre Patitas',          desc: 'Explora nuestra amplia selección de productos para perros, gatos y más. Precios increíbles.' },
    '/pages/nosotros.html':     { title: 'Nosotros — Entre Patitas',                          desc: 'Conoce la historia, misión y equipo de Entre Patitas, tu tienda de confianza para mascotas.' },
    '/pages/contacto.html':     { title: 'Contacto — Entre Patitas',                          desc: 'Comunícate con nosotros. Estamos aquí para ayudarte con todo lo que necesitas para tu mascota.' },
  };

  function getPageKey() {
    const p = window.location.pathname;
    if (PAGE_META[p]) return p;
    // fallback: buscar por la parte final
    for (const key in PAGE_META) {
      if (p.endsWith(key.replace('/', ''))) return key;
    }
    return '/';
  }

  async function fetchComponent(path) {
    try {
      const base = window.location.pathname.includes('/pages/') ? '../' : './';
      const response = await fetch(base + path);
      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      return await response.text();
    } catch (e) {
      console.warn(`No se pudo cargar ${path}:`, e.message);
      return '';
    }
  }

  async function loadHeader() {
    const html = await fetchComponent('components/header.html');
    const placeholder = document.getElementById('header-placeholder');
    if (placeholder && html) {
      placeholder.outerHTML = html;
      UI.initHeader();
      Cart.updateCounter();
      Auth.updateHeaderUI();
    }
  }

  async function loadFooter() {
    const html = await fetchComponent('components/footer.html');
    const placeholder = document.getElementById('footer-placeholder');
    if (placeholder && html) {
      placeholder.outerHTML = html;
    }
  }

  function applyMeta() {
    const key  = getPageKey();
    const meta = PAGE_META[key] || PAGE_META['/'];
    document.title = meta.title;
    let desc = document.querySelector('meta[name="description"]');
    if (!desc) { desc = document.createElement('meta'); desc.name = 'description'; document.head.appendChild(desc); }
    desc.content = meta.desc;
  }

  async function init() {
    applyMeta();
    await Promise.all([loadHeader(), loadFooter()]);
    // Marcar enlace activo
    document.querySelectorAll('.nav__links a, .mobile-menu a').forEach(a => {
      if (a.href === window.location.href) a.classList.add('active');
    });
  }

  return { init };
})();

/* ══════════════════════════════════════════════════════════════
   MÓDULO: Carrito
   ══════════════════════════════════════════════════════════════ */
const Cart = (() => {
  const CART_KEY = () => {
    const user = Auth.getSession();
    return user ? `cart_${user.email}` : 'cart_guest';
  };

  function getCart() {
    try { return JSON.parse(localStorage.getItem(CART_KEY())) || []; }
    catch { return []; }
  }

  function saveCart(cart) {
    localStorage.setItem(CART_KEY(), JSON.stringify(cart));
    updateCounter();
  }

  function addProduct(product) {
    const cart = getCart();
    const existing = cart.find(i => i.id === product.id);
    if (existing) {
      existing.qty++;
    } else {
      cart.push({ ...product, qty: 1 });
    }
    saveCart(cart);
    UI.showToast(`🛒 ${product.name} añadido al carrito`);
  }

  function removeProduct(id) {
    const cart = getCart().filter(i => i.id !== id);
    saveCart(cart);
  }

  function changeQty(id, delta) {
    const cart = getCart();
    const item = cart.find(i => i.id === id);
    if (!item) return;
    item.qty += delta;
    if (item.qty <= 0) { removeProduct(id); return; }
    saveCart(cart);
  }

  function clearCart() {
    localStorage.removeItem(CART_KEY());
    updateCounter();
  }

  function getTotal() {
    return getCart().reduce((sum, i) => sum + i.price * i.qty, 0);
  }

  function getTotalItems() {
    return getCart().reduce((sum, i) => sum + i.qty, 0);
  }

  function updateCounter() {
    const count = getTotalItems();

    // Desktop badge
    const badge = document.querySelector('.cart-btn__badge');
    if (badge) { badge.textContent = count; badge.classList.toggle('hidden', count === 0); }

    // Mobile cart badge inside menu
    const mobileBadge = document.getElementById('mobile-cart-badge');
    if (mobileBadge) { mobileBadge.textContent = count; mobileBadge.classList.toggle('hidden', count === 0); }

    // Hamburger dot indicator
    const dot = document.getElementById('hamburger-dot');
    if (dot) dot.classList.toggle('visible', count > 0);
  }

  function renderCartModal() {
    const cart = getCart();
    const body = document.getElementById('cart-modal-body');
    if (!body) return;

    if (cart.length === 0) {
      body.innerHTML = `
        <div class="cart-empty">
          <div class="cart-empty__icon">🛒</div>
          <p>Tu carrito está vacío</p>
          <a href="${window.location.pathname.includes('/pages/') ? '../' : ''}pages/productos.html" class="btn btn-primary btn-sm" style="margin-top:1rem;">Ver productos</a>
        </div>`;
      return;
    }

    let html = cart.map(item => `
      <div class="cart-item" data-id="${item.id}">
        <img src="${item.image}" alt="${item.name}" loading="lazy" />
        <div class="cart-item__info">
          <div class="cart-item__name">${item.name}</div>
          <div class="cart-item__price">S/ ${(item.price * item.qty).toFixed(2)}</div>
          <div class="qty-control" style="margin-top:.35rem;">
            <button class="qty-btn" onclick="Cart.changeQty('${item.id}', -1); Cart.renderCartModal();" aria-label="Reducir cantidad">−</button>
            <span class="qty-value">${item.qty}</span>
            <button class="qty-btn" onclick="Cart.changeQty('${item.id}', 1); Cart.renderCartModal();" aria-label="Aumentar cantidad">+</button>
          </div>
        </div>
        <button class="cart-remove" onclick="Cart.removeProduct('${item.id}'); Cart.renderCartModal();" aria-label="Eliminar">✕</button>
      </div>
    `).join('');

    html += `
      <div class="cart-total">
        <span class="cart-total__label">Total</span>
        <span class="cart-total__value">S/ ${getTotal().toFixed(2)}</span>
      </div>
      <button class="btn btn-primary btn-block btn-lg" onclick="Cart.checkout()">Finalizar compra 🐾</button>
    `;
    body.innerHTML = html;
  }

  function checkout() {
    const user = Auth.getSession();
    if (!user) { UI.showToast('⚠️ Inicia sesión para comprar', 'error'); Auth.openAuthModal(); return; }
    const cart = getCart();
    if (cart.length === 0) return;
    // Guardar historial
    const users = Auth.getUsers();
    const u = users.find(u => u.email === user.email);
    if (u) {
      u.history = u.history || [];
      u.history.push({ date: new Date().toLocaleDateString('es-PE'), items: cart, total: getTotal() });
      localStorage.setItem('ep_users', JSON.stringify(users));
    }
    clearCart();
    UI.closeModal('cart-modal');
    renderCartModal();
    UI.showToast('🎉 ¡Compra realizada con éxito!', 'success');
  }

  return { getCart, addProduct, removeProduct, changeQty, clearCart, getTotal, getTotalItems, updateCounter, renderCartModal, checkout };
})();

/* ══════════════════════════════════════════════════════════════
   MÓDULO: Autenticación
   ══════════════════════════════════════════════════════════════ */
const Auth = (() => {
  const USERS_KEY   = 'ep_users';
  const SESSION_KEY = 'ep_session';

  function getUsers() {
    try { return JSON.parse(localStorage.getItem(USERS_KEY)) || []; }
    catch { return []; }
  }

  function getSession() {
    try { return JSON.parse(sessionStorage.getItem(SESSION_KEY)) || null; }
    catch { return null; }
  }

  function register(name, email, password) {
    const users = getUsers();
    if (users.find(u => u.email === email)) return { ok: false, msg: 'El email ya está registrado.' };
    users.push({ name, email, password, history: [] });
    localStorage.setItem(USERS_KEY, JSON.stringify(users));
    login(email, password);
    return { ok: true };
  }

  function login(email, password) {
    const user = getUsers().find(u => u.email === email && u.password === password);
    if (!user) return { ok: false, msg: 'Credenciales incorrectas.' };
    sessionStorage.setItem(SESSION_KEY, JSON.stringify({ name: user.name, email: user.email }));
    updateHeaderUI();
    Cart.updateCounter();
    return { ok: true };
  }

  function logout() {
    sessionStorage.removeItem(SESSION_KEY);
    updateHeaderUI();
    Cart.updateCounter();
    UI.showToast('👋 Sesión cerrada');
  }

  function updateHeaderUI() {
    const user = getSession();

    // Shared HTML builders
    function loggedInHTML(areaId, isMobile) {
      const logoutBtn = isMobile
        ? `<button class="mobile-menu__logout" onclick="Auth.logout()">Cerrar sesión 👋</button>`
        : `<div class="user-dropdown">
             <button class="user-btn" id="user-menu-btn" aria-haspopup="true" aria-expanded="false">
               👤 ${user.name.split(' ')[0]}<span style="font-size:.7rem;opacity:.7;">▾</span>
             </button>
             <div class="user-dropdown__menu" id="user-dropdown-menu" role="menu">
               <button onclick="Auth.logout()" role="menuitem">Cerrar sesión</button>
             </div>
           </div>`;
      return logoutBtn;
    }

    function loggedOutHTML(isMobile) {
      const style = isMobile
        ? 'width:100%;justify-content:center;border-radius:var(--radius-md);padding:.75rem 1rem;'
        : '';
      return `<button class="user-btn" style="${style}" onclick="Auth.openAuthModal()" aria-label="Iniciar sesión">👤 Iniciar sesión</button>`;
    }

    // Desktop auth area
    const loginArea = document.getElementById('auth-area');
    if (loginArea) {
      loginArea.innerHTML = user ? loggedInHTML('auth-area', false) : loggedOutHTML(false);
      if (user) {
        document.getElementById('user-menu-btn')?.addEventListener('click', () => {
          document.getElementById('user-dropdown-menu')?.classList.toggle('open');
        });
      }
    }

    // Mobile auth area
    const mobileAuth = document.getElementById('mobile-auth-area');
    if (mobileAuth) {
      mobileAuth.innerHTML = user ? loggedInHTML('mobile-auth-area', true) : loggedOutHTML(true);
    }
  }

  function openAuthModal() {
    // Close mobile menu if open
    document.getElementById('mobile-menu')?.classList.remove('open');
    document.getElementById('hamburger')?.classList.remove('open');
    document.getElementById('hamburger')?.setAttribute('aria-expanded', 'false');
    UI.openModal('auth-modal');
  }

  return { getUsers, getSession, register, login, logout, updateHeaderUI, openAuthModal };
})();

/* ══════════════════════════════════════════════════════════════
   MÓDULO: UI — modales, toast, eventos header
   ══════════════════════════════════════════════════════════════ */
const UI = (() => {
  let toastTimer;

  function openModal(id) {
    const overlay = document.getElementById(id);
    if (overlay) overlay.classList.add('open');
    document.body.style.overflow = 'hidden';
  }

  function closeModal(id) {
    const overlay = document.getElementById(id);
    if (overlay) overlay.classList.remove('open');
    document.body.style.overflow = '';
  }

  function closeAllModals() {
    document.querySelectorAll('.modal-overlay').forEach(m => m.classList.remove('open'));
    document.body.style.overflow = '';
  }

  function showToast(message, type = '') {
    let toast = document.getElementById('ep-toast');
    if (!toast) {
      toast = document.createElement('div');
      toast.id = 'ep-toast';
      toast.className = 'toast';
      toast.setAttribute('role', 'status');
      document.body.appendChild(toast);
    }
    toast.textContent = message;
    toast.className = `toast ${type}`;
    void toast.offsetWidth;
    toast.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toast.classList.remove('show'), 3000);
  }

  function initHeader() {
    // Hamburger toggle
    const ham = document.getElementById('hamburger');
    const mobileMenu = document.getElementById('mobile-menu');
    ham?.addEventListener('click', () => {
      const isOpen = mobileMenu?.classList.toggle('open');
      ham.classList.toggle('open', isOpen);
      ham.setAttribute('aria-expanded', String(isOpen));
    });

    // Desktop cart button opens cart modal
    document.querySelector('.cart-btn')?.addEventListener('click', () => {
      Cart.renderCartModal();
      openModal('cart-modal');
    });

    // Close modals on overlay click
    document.querySelectorAll('.modal-overlay').forEach(overlay => {
      overlay.addEventListener('click', e => {
        if (e.target === overlay) closeModal(overlay.id);
      });
    });

    // Escape key closes modals
    document.addEventListener('keydown', e => {
      if (e.key === 'Escape') closeAllModals();
    });

    // Click outside user dropdown closes it
    document.addEventListener('click', e => {
      const menu = document.getElementById('user-dropdown-menu');
      if (menu && !menu.closest('.user-dropdown')?.contains(e.target)) {
        menu.classList.remove('open');
      }
    });
  }

  return { openModal, closeModal, closeAllModals, showToast, initHeader };
})();

/* ══════════════════════════════════════════════════════════════
   MÓDULO: Carrusel
   ══════════════════════════════════════════════════════════════ */
const Carousel = (() => {
  function init(selector) {
    const carousel = document.querySelector(selector);
    if (!carousel) return;

    const track  = carousel.querySelector('.carousel__track');
    const slides = carousel.querySelectorAll('.carousel__slide');
    const dots   = carousel.querySelectorAll('.carousel__dot');
    const prev   = carousel.querySelector('.carousel__arrow--prev');
    const next   = carousel.querySelector('.carousel__arrow--next');
    let current  = 0;
    let autoPlay;

    function goTo(n) {
      current = (n + slides.length) % slides.length;
      track.style.transform = `translateX(-${current * 100}%)`;
      dots.forEach((d, i) => d.classList.toggle('active', i === current));
    }

    function startAuto() { autoPlay = setInterval(() => goTo(current + 1), 5000); }
    function stopAuto()  { clearInterval(autoPlay); }

    prev?.addEventListener('click', () => { goTo(current - 1); stopAuto(); startAuto(); });
    next?.addEventListener('click', () => { goTo(current + 1); stopAuto(); startAuto(); });
    dots.forEach((d, i) => d.addEventListener('click', () => { goTo(i); stopAuto(); startAuto(); }));

    carousel.addEventListener('mouseenter', stopAuto);
    carousel.addEventListener('mouseleave', startAuto);

    // Touch swipe
    let startX = 0;
    carousel.addEventListener('touchstart', e => { startX = e.touches[0].clientX; }, { passive: true });
    carousel.addEventListener('touchend', e => {
      const diff = startX - e.changedTouches[0].clientX;
      if (Math.abs(diff) > 50) goTo(diff > 0 ? current + 1 : current - 1);
    });

    goTo(0);
    startAuto();
  }

  return { init };
})();

/* ══════════════════════════════════════════════════════════════
   MÓDULO: Productos
   ══════════════════════════════════════════════════════════════ */
const Products = (() => {
  const data = [
    { id: 'p01', name: 'Alimento Premium Perros Adultos',    price: 89.90,  cat: 'Perros',     image: '../assets/images/alimento-premium.webp',  desc: 'Fórmula completa y balanceada.' },
    { id: 'p02', name: 'Collar LED Anti-pérdida',            price: 35.00,  cat: 'Perros',     image: '../assets/images/collar-led.webp',  desc: 'Visible de noche hasta 150m.' },
    { id: 'p03', name: 'Cama Ortopédica Mediana',            price: 149.90, cat: 'Perros',     image: '../assets/images/cama-ortopedica.webp',  desc: 'Soporte para articulaciones.' },
    { id: 'p04', name: 'Snacks Naturales Sin Gluten',        price: 22.50,  cat: 'Perros',     image: '../assets/images/snacks-naturales.webp',  desc: 'Premios saludables de pollo.' },
    { id: 'p05', name: 'Alimento Húmedo Gatos Atún',        price: 12.90,  cat: 'Gatos',      image: '../assets/images/alimento-humedo-gatos.webp',  desc: 'Con omega-3 para pelaje brillante.' },
    { id: 'p06', name: 'Árbol Rascador Deluxe 1.5m',        price: 199.00, cat: 'Gatos',      image: '../assets/images/arbol-rascador.webp',  desc: 'Plataformas, cueva y hamaca.' },
    { id: 'p07', name: 'Juguete Interactivo Láser',          price: 45.00,  cat: 'Gatos',      image: '../assets/images/juguete-laser.webp',  desc: 'Modo automático 30 min.' },
    { id: 'p08', name: 'Arena Sanitaria Aglutinante 10kg',   price: 39.90,  cat: 'Gatos',      image: '../assets/images/arena-sanitaria.webp',  desc: 'Control de olores 7 días.' },
    { id: 'p09', name: 'Transportadora Plegable',            price: 85.00,  cat: 'Accesorios', image: '../assets/images/transportadora-plegable.webp',  desc: 'Aprobada para vuelos nacionales.' },
    { id: 'p10', name: 'Bebedero Automático 2L',             price: 69.90,  cat: 'Accesorios', image: '../assets/images/bebedero-automatico.webp',  desc: 'Filtro de carbón activo.' },
    { id: 'p11', name: 'Kit Aseo Completo',                  price: 55.00,  cat: 'Accesorios', image: '../assets/images/kit-aseo-completo.webp',  desc: 'Cepillo, cortaúñas y champú.' },
    { id: 'p12', name: 'Fuente Decorativa Pet Fountain',     price: 120.00, cat: 'Accesorios', image: '../assets/images/fuente-decorativa.webp',  desc: 'Cerámica premium, silencioso.' },
  ];

  // ── State ──────────────────────────────────────────────────
  let currentCat   = 'all';
  let currentQuery = '';
  let debounceTimer;

  // ── Helpers ────────────────────────────────────────────────

  /** Escape special regex chars in the search term */
  function escapeRegex(str) {
    return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  }

  /** Wrap matched text with highlight span */
  function highlight(text, query) {
    if (!query) return text;
    const regex = new RegExp(`(${escapeRegex(query)})`, 'gi');
    return text.replace(regex, '<mark class="search-highlight">$1</mark>');
  }

  /** Get filtered + searched subset */
  function getFiltered() {
    const q = currentQuery.trim().toLowerCase();
    return data.filter(p => {
      const catMatch  = currentCat === 'all' || p.cat === currentCat;
      const nameMatch = !q || p.name.toLowerCase().includes(q);
      return catMatch && nameMatch;
    });
  }

  // ── Renderers ──────────────────────────────────────────────

  function createCard(p, query = '') {
    const displayName = highlight(p.name, query);
    return `
      <article class="product-card fade-in-up" role="article">
        <div class="product-card__img-wrap">
          <img src="${p.image}" alt="${p.name}" loading="lazy" />
        </div>
        <div class="product-card__body">
          <span class="product-card__category">${p.cat}</span>
          <h3 class="product-card__name">${displayName}</h3>
          <span class="product-card__price">S/ ${p.price.toFixed(2)}</span>
        </div>
        <div class="product-card__footer">
          <button class="btn btn-primary btn-sm"
            onclick="Cart.addProduct({id:'${p.id}',name:'${p.name.replace(/'/g,'&#39;')}',price:${p.price},image:'${p.image}'})"
            aria-label="Añadir ${p.name} al carrito">
            🛒 Añadir al carrito
          </button>
        </div>
      </article>`;
  }

  function renderGrid() {
    const grid       = document.getElementById('products-grid');
    const emptyState = document.getElementById('search-empty');
    const status     = document.getElementById('search-status');
    const emptyMsg   = document.getElementById('search-empty-msg');
    if (!grid) return;

    const filtered = getFiltered();
    const q        = currentQuery.trim();

    // Grid
    grid.innerHTML = filtered.map(p => createCard(p, q)).join('');

    // Grid & empty state visibility
    const isEmpty = filtered.length === 0;
    grid.style.display                         = isEmpty ? 'none'  : '';
    if (emptyState) emptyState.style.display   = isEmpty ? 'flex'  : 'none';

    if (isEmpty && emptyMsg) {
      if (q && currentCat !== 'all') {
        emptyMsg.textContent = `No hay productos de "${currentCat}" que coincidan con "${q}".`;
      } else if (q) {
        emptyMsg.textContent = `No encontramos productos con el nombre "${q}".`;
      } else {
        emptyMsg.textContent = `No hay productos en la categoría "${currentCat}".`;
      }
    }

    // Status text
    if (status) {
      if (!q && currentCat === 'all') {
        status.innerHTML = '';
      } else if (filtered.length > 0) {
        const catLabel = currentCat === 'all' ? '' : ` en <strong>${currentCat}</strong>`;
        const qLabel   = q ? ` para <strong>"${q}"</strong>` : '';
        status.innerHTML = `${filtered.length} resultado${filtered.length !== 1 ? 's' : ''}${qLabel}${catLabel}`;
      } else {
        status.innerHTML = '';
      }
    }
  }

  function renderFeatured(containerId, count = 4) {
    const el = document.getElementById(containerId);
    if (!el) return;
    el.innerHTML = data.slice(0, count).map(p => {
      const card = createCard(p);
      // Inject description after name for featured cards
      return card.replace(
        `<span class="product-card__price">`,
        `<p style="font-size:.85rem;color:var(--neutral-400);margin-top:-.2rem;">${p.desc}</p><span class="product-card__price">`
      );
    }).join('');
  }

  function renderAll(containerId) {
    const el = document.getElementById(containerId);
    if (!el) return;
    el.innerHTML = data.map(p => createCard(p)).join('');
  }

  // ── Search init ────────────────────────────────────────────

  function initSearch() {
    const input    = document.getElementById('product-search');
    const clearBtn = document.getElementById('search-clear');
    if (!input) return;

    // Live search with debounce
    input.addEventListener('input', () => {
      currentQuery = input.value;
      clearBtn?.toggleAttribute('hidden', !currentQuery);

      clearTimeout(debounceTimer);
      debounceTimer = setTimeout(() => {
        renderGrid();
      }, 220);
    });

    // Clear button
    clearBtn?.addEventListener('click', () => {
      input.value  = '';
      currentQuery = '';
      clearBtn.setAttribute('hidden', '');
      input.focus();
      renderGrid();
    });

    // Submit (Enter key) — just prevent default, search is live
    input.closest('form')?.addEventListener('submit', e => e.preventDefault());
  }

  // ── Filter pills ───────────────────────────────────────────

  function initFilters() {
    const pills = document.querySelectorAll('.filter-pill');
    if (!pills.length) return;

    pills.forEach(pill => {
      pill.addEventListener('click', () => {
        pills.forEach(p => { p.classList.remove('active'); p.setAttribute('aria-pressed', 'false'); });
        pill.classList.add('active');
        pill.setAttribute('aria-pressed', 'true');
        currentCat = pill.dataset.cat;
        renderGrid();
      });
    });
  }

  // ── Reset (called from empty state button) ─────────────────

  function resetSearch() {
    const input    = document.getElementById('product-search');
    const clearBtn = document.getElementById('search-clear');
    const pills    = document.querySelectorAll('.filter-pill');
    currentQuery   = '';
    currentCat     = 'all';
    if (input)    { input.value = ''; }
    if (clearBtn) { clearBtn.setAttribute('hidden', ''); }
    pills.forEach(p => { p.classList.remove('active'); p.setAttribute('aria-pressed', 'false'); });
    document.querySelector('.filter-pill[data-cat="all"]')?.classList.add('active');
    document.querySelector('.filter-pill[data-cat="all"]')?.setAttribute('aria-pressed', 'true');
    renderGrid();
  }

  return { data, renderFeatured, renderAll, renderGrid, initFilters, initSearch, resetSearch };
})();

/* ══════════════════════════════════════════════════════════════
   MÓDULO: Formulario de autenticación (modales en DOM)
   ══════════════════════════════════════════════════════════════ */
function initAuthForm() {
  // Tab switching
  document.querySelectorAll('.modal__tab').forEach(tab => {
    tab.addEventListener('click', () => {
      const target = tab.dataset.tab;
      document.querySelectorAll('.modal__tab').forEach(t => t.classList.remove('active'));
      tab.classList.add('active');
      document.querySelectorAll('.auth-panel').forEach(p => {
        p.style.display = p.id === target ? 'block' : 'none';
      });
    });
  });

  // Login
  document.getElementById('login-form')?.addEventListener('submit', e => {
    e.preventDefault();
    const email = document.getElementById('login-email').value.trim();
    const pass  = document.getElementById('login-pass').value;
    const res   = Auth.login(email, pass);
    if (res.ok) { UI.closeModal('auth-modal'); UI.showToast('✅ ¡Bienvenido/a de vuelta!', 'success'); }
    else { document.getElementById('login-error').textContent = res.msg; }
  });

  // Register
  document.getElementById('register-form')?.addEventListener('submit', e => {
    e.preventDefault();
    const name  = document.getElementById('reg-name').value.trim();
    const email = document.getElementById('reg-email').value.trim();
    const pass  = document.getElementById('reg-pass').value;
    if (pass.length < 6) { document.getElementById('reg-error').textContent = 'La contraseña debe tener mínimo 6 caracteres.'; return; }
    const res = Auth.register(name, email, pass);
    if (res.ok) { UI.closeModal('auth-modal'); UI.showToast(`🎉 ¡Bienvenido/a, ${name}!`, 'success'); }
    else { document.getElementById('reg-error').textContent = res.msg; }
  });
}

/* ══════════════════════════════════════════════════════════════
   MÓDULO: Formulario de contacto
   ══════════════════════════════════════════════════════════════ */
function initContactForm() {
  document.getElementById('contact-form')?.addEventListener('submit', e => {
    e.preventDefault();
    const name = document.getElementById('cf-name').value.trim();
    alert(`¡Gracias, ${name}! Tu mensaje fue recibido. Nos pondremos en contacto contigo pronto. 🐾`);
    e.target.reset();
  });
}

/* ══════════════════════════════════════════════════════════════
   INICIALIZACIÓN
   ══════════════════════════════════════════════════════════════ */
document.addEventListener('DOMContentLoaded', async () => {
  // Loader
  const loader = document.getElementById('page-loader');

  // Cargar componentes header/footer
  await ComponentLoader.init();

  // Inicializar por página
  const path = window.location.pathname;

  if (path === '/' || path.endsWith('index.html')) {
    Carousel.init('.carousel');
    Products.renderFeatured('featured-products', 4);
  }

  if (path.includes('/productos') || path.endsWith('productos.html')) {
    Products.renderGrid();
    Products.initFilters();
    Products.initSearch();
  }

  if (path.includes('/contacto') || path.endsWith('contacto.html')) {
    initContactForm();
  }

  initAuthForm();

  // Ocultar loader
  if (loader) {
    loader.classList.add('hidden');
    setTimeout(() => loader.remove(), 500);
  }
});
