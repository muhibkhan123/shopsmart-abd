/**
 * ============================================================================
 * ShopSmart Ads Manager + Full Admin Panel
 * ============================================================================
 * Public side:
 * - Renders Google AdSense ads and custom HTML ads on every public page.
 * - Renders the site announcement bar (managed from the admin panel).
 * Hidden admin panel:
 * - Click the footer heart (❤️) 5 times.
 * - Login required: username superadmin / password admin@12345 (server side).
 * - Tabs: Dashboard, Products, Stores, Users, Ads, Settings.
 * - Every admin API call uses the admin login token (POST /api/admin/login).
 * ============================================================================
 */
(function () {
  'use strict';

  var API_BASE = window.location.protocol === 'file:'
    ? 'http://localhost:5000/api'
    : '/api';
  var LS_KEY = 'shopsmart_ads_config_v1';
  var ADMIN_TOKEN_KEY = 'shopsmart_admin_token_v1';
  var ADMIN_USER_KEY = 'shopsmart_admin_user_v1';
  var SLOT_KEYS = ['top', 'grid', 'inline', 'sidebar', 'footer'];
  var HEART_CLICKS_NEEDED = 5;
  var HEART_CLICK_WINDOW_MS = 2500;

  var SLOT_META = [
    { key: 'top', name: 'Top Banner', desc: 'Full-width banner at the top of the page, below the header.' },
    { key: 'grid', name: 'Product-Grid Ad Card', desc: 'A card inside the product grid, styled like a product and marked "Sponsored".' },
    { key: 'inline', name: 'In-Feed Banner', desc: 'Banner after the product list, above the footer.' },
    { key: 'sidebar', name: 'Sidebar Ad', desc: 'Shown under the filters on the home page (desktop).' },
    { key: 'footer', name: 'Footer Banner', desc: 'Full-width banner just above the site footer.' }
  ];

  var SOURCE_LABELS = { curated: 'Curated', amazon: 'Amazon', seller: 'Seller', added: 'Admin' };

  function readStorage(key) {
    try { return sessionStorage.getItem(key); } catch (e) { return null; }
  }
  function writeStorage(key, value) {
    try { sessionStorage.setItem(key, value); } catch (e) { /* ignore */ }
  }
  function removeStorage(key) {
    try { sessionStorage.removeItem(key); } catch (e) { /* ignore */ }
  }

  var state = {
    loaded: false,
    liveServer: false,
    config: null,
    preview: false,
    loadPromise: null,
    publicSettings: null,
    settings: null,
    adminToken: readStorage(ADMIN_TOKEN_KEY),
    adminUser: readStorage(ADMIN_USER_KEY) || '',
    activeTab: 'dashboard',
    products: { q: '', source: 'all', category: 'All', page: 1, limit: 12, data: null },
    storesData: null,
    usersData: null,
    usersQuery: ''
  };

  var renderSeq = 0;

  // ==================== CONFIG HELPERS ====================
  function defaultConfig() {
    var slots = {};
    SLOT_KEYS.forEach(function (k) {
      slots[k] = { enabled: true, unitId: '', customHtml: '' };
    });
    return { enabled: false, adsenseClient: '', slots: slots };
  }

  function normalizeConfig(raw) {
    raw = raw && typeof raw === 'object' ? raw : {};
    var base = defaultConfig();
    var slots = {};
    SLOT_KEYS.forEach(function (k) {
      var s = raw.slots && raw.slots[k] && typeof raw.slots[k] === 'object' ? raw.slots[k] : base.slots[k];
      slots[k] = {
        enabled: s.enabled !== false,
        unitId: String(s.unitId || '').replace(/[^0-9]/g, '').slice(0, 20),
        customHtml: String(s.customHtml || '').slice(0, 5000)
      };
    });
    return {
      enabled: raw.enabled === true,
      adsenseClient: String(raw.adsenseClient || '').trim().slice(0, 40),
      slots: slots
    };
  }

  function isAdsenseClient(client) {
    return /^ca-pub-\d{10,20}$/.test(String(client || ''));
  }

  function slotHasContent(key, cfg) {
    var slot = cfg.slots[key];
    if (!slot) return false;
    var hasUnit = !!(slot.unitId && isAdsenseClient(cfg.adsenseClient));
    var hasCustom = !!String(slot.customHtml || '').trim();
    return hasUnit || hasCustom;
  }

  function escapeHtml(value) {
    return String(value === undefined || value === null ? '' : value)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function option(value, label, selected) {
    return '<option value="' + escapeHtml(value) + '"' + (String(selected) === String(value) ? ' selected' : '') + '>' + escapeHtml(label) + '</option>';
  }

  function fieldInput(label, name, value, type, attrs) {
    return '<div class="ssad-field"><label>' + escapeHtml(label) + '</label>' +
      '<input type="' + type + '" name="' + name + '" value="' +
      escapeHtml(value === undefined || value === null ? '' : String(value)) + '" ' + (attrs || '') + ' /></div>';
  }

  function formatTime(iso) {
    try {
      var d = new Date(iso);
      if (isNaN(d.getTime())) return String(iso || '');
      return d.toLocaleString();
    } catch (e) { return String(iso || ''); }
  }

  function formatDate(iso) {
    try {
      var d = new Date(iso);
      if (isNaN(d.getTime())) return '—';
      return d.toLocaleDateString();
    } catch (e) { return '—'; }
  }

  // ==================== LOAD / SAVE (ADS) ====================
  function readLocal() {
    try {
      var raw = localStorage.getItem(LS_KEY);
      if (raw) return normalizeConfig(JSON.parse(raw));
    } catch (e) { /* ignore */ }
    return null;
  }

  function writeLocal(cfg) {
    try { localStorage.setItem(LS_KEY, JSON.stringify(cfg)); } catch (e) { /* ignore */ }
  }

  function loadConfig() {
    return fetch(API_BASE + '/ads', { cache: 'no-store' })
      .then(function (res) {
        if (!res.ok) throw new Error('HTTP ' + res.status);
        return res.json();
      })
      .then(function (out) {
        if (!out || !out.data) throw new Error('Bad payload');
        state.config = normalizeConfig(out.data);
        state.liveServer = true;
        writeLocal(state.config);
        return state.config;
      })
      .catch(function () {
        state.liveServer = false;
        var local = readLocal();
        state.config = local || defaultConfig();
        return state.config;
      });
  }

  function saveConfig(cfg) {
    setStatus('Saving...', 'info');
    return apiFetch('/ads', { method: 'POST', body: cfg })
      .then(function (out) {
        state.config = normalizeConfig(out && out.data ? out.data : cfg);
        state.liveServer = true;
        writeLocal(state.config);
        fillForm(state.config);
        updateConnBadge();
        renderAds();
        setStatus('Saved. Ads are live for all visitors.', 'ok');
      })
      .catch(function (err) {
        if (!state.adminToken) return; // 401 already moved the user to the login screen
        setStatus(err.message || 'Could not save ads.', 'warn');
      });
  }

  // ==================== PUBLIC AD RENDERING ====================
  function ensureAdsenseScript(client) {
    if (!isAdsenseClient(client)) return;
    var existing = document.querySelector('script[data-ssad-adsense]');
    if (existing) {
      if (existing.getAttribute('data-ssad-client') === client) return;
      existing.remove();
    }
    var s = document.createElement('script');
    s.async = true;
    s.src = 'https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=' + encodeURIComponent(client);
    s.crossOrigin = 'anonymous';
    s.setAttribute('data-ssad-adsense', '1');
    s.setAttribute('data-ssad-client', client);
    document.head.appendChild(s);
  }

  function createUnitBody(slot, cfg, pushQueue) {
    if (slot.unitId && isAdsenseClient(cfg.adsenseClient)) {
      var ins = document.createElement('ins');
      ins.className = 'adsbygoogle';
      ins.style.display = 'block';
      ins.setAttribute('data-ad-client', cfg.adsenseClient);
      ins.setAttribute('data-ad-slot', slot.unitId);
      ins.setAttribute('data-ad-format', 'auto');
      ins.setAttribute('data-full-width-responsive', 'true');
      pushQueue.push(ins);
      return ins;
    }
    if (String(slot.customHtml || '').trim()) {
      var div = document.createElement('div');
      div.className = 'ssad-custom';
      div.innerHTML = slot.customHtml;
      return div;
    }
    return null;
  }

  function makePlaceholder(key) {
    var meta = SLOT_META.filter(function (m) { return m.key === key; })[0];
    var el = document.createElement('div');
    el.className = 'ssad-placeholder';
    el.textContent = 'Preview: ' + (meta ? meta.name : key) + ' ad slot (empty — add an AdSense slot ID or custom HTML in the Ads tab)';
    return el;
  }

  function buildBox(key, slot, cfg, pushQueue) {
    var body = createUnitBody(slot, cfg, pushQueue);
    if (!body) {
      if (!state.preview) return null;
      var ph = document.createElement('div');
      ph.className = 'ssad-box';
      ph.setAttribute('data-ss-ad', key);
      ph.appendChild(makePlaceholder(key));
      return ph;
    }
    var box = document.createElement('div');
    box.className = 'ssad-box';
    box.setAttribute('data-ss-ad', key);
    var label = document.createElement('div');
    label.className = 'ssad-label';
    label.textContent = 'Advertisement';
    var inner = document.createElement('div');
    inner.className = 'ssad-body';
    inner.appendChild(body);
    box.appendChild(label);
    box.appendChild(inner);
    return box;
  }

  function buildGridCard(slot, cfg, pushQueue) {
    var card = document.createElement('div');
    card.className = 'ssad-grid-card';
    card.setAttribute('data-ss-ad', 'grid');

    var badge = document.createElement('span');
    badge.className = 'ssad-badge';
    badge.textContent = 'Sponsored • Ad';
    card.appendChild(badge);

    var body = createUnitBody(slot, cfg, pushQueue);
    if (!body) {
      if (!state.preview) return null;
      card.appendChild(makePlaceholder('grid'));
      return card;
    }
    var bodyWrap = document.createElement('div');
    bodyWrap.className = 'ssad-grid-body';
    bodyWrap.appendChild(body);
    card.appendChild(bodyWrap);
    return card;
  }

  function getTargets() {
    return {
      main: document.getElementById('main-content') || document.querySelector('main'),
      sidebar: document.getElementById('filterSidebar'),
      grid: document.getElementById('productGrid') || document.getElementById('categoryProductsGrid') || document.getElementById('dealsGrid'),
      footer: document.querySelector('footer')
    };
  }

  function clearAds() {
    var nodes = document.querySelectorAll('[data-ss-ad]');
    for (var i = 0; i < nodes.length; i++) nodes[i].remove();
  }

  function renderAds() {
    clearAds();
    var cfg = normalizeConfig(state.config || defaultConfig());
    if (!cfg.enabled) return;

    ensureAdsenseScript(cfg.adsenseClient);
    var pushQueue = [];
    var t = getTargets();

    // 1. Top banner — first child of <main>
    if (cfg.slots.top.enabled && t.main) {
      var topEl = buildBox('top', cfg.slots.top, cfg, pushQueue);
      if (topEl) t.main.insertBefore(topEl, t.main.firstChild);
    }

    // 2. Sidebar — appended inside the filter sidebar
    if (cfg.slots.sidebar.enabled && t.sidebar) {
      var sideEl = buildBox('sidebar', cfg.slots.sidebar, cfg, pushQueue);
      if (sideEl) t.sidebar.appendChild(sideEl);
    }

    // 3. Grid card — looks like a product card inside the product grid
    if (cfg.slots.grid.enabled && t.grid) {
      var card = buildGridCard(cfg.slots.grid, cfg, pushQueue);
      if (card) t.grid.appendChild(card);
    }

    // 4. In-feed banner — after the grid (or at the end of <main>)
    if (cfg.slots.inline.enabled) {
      var inlineEl = buildBox('inline', cfg.slots.inline, cfg, pushQueue);
      if (inlineEl) {
        if (t.grid && t.grid.parentElement && t.grid.parentElement !== t.main) {
          t.grid.parentElement.insertAdjacentElement('afterend', inlineEl);
        } else if (t.main) {
          t.main.appendChild(inlineEl);
        } else if (t.footer) {
          t.footer.parentNode.insertBefore(inlineEl, t.footer);
        }
      }
    }

    // 5. Footer banner — just above <footer>
    if (cfg.slots.footer.enabled && t.footer) {
      var footEl = buildBox('footer', cfg.slots.footer, cfg, pushQueue);
      if (footEl) t.footer.parentNode.insertBefore(footEl, t.footer);
    }

    // Ask AdSense to fill every new unit
    pushQueue.forEach(function () {
      try {
        (window.adsbygoogle = window.adsbygoogle || []).push({});
      } catch (e) { /* ad blockers or offline */ }
    });
  }

  // Re-add ads if a page script re-renders a grid and removes them.
  function targetExists(key, t) {
    if (key === 'sidebar') return !!t.sidebar;
    if (key === 'grid') return !!t.grid;
    if (key === 'footer') return !!t.footer;
    if (key === 'top') return !!t.main;
    if (key === 'inline') return !!(t.main || t.footer);
    return false;
  }

  function needsRefresh() {
    var cfg = normalizeConfig(state.config || defaultConfig());
    if (!cfg.enabled) return false;
    var t = getTargets();
    for (var i = 0; i < SLOT_KEYS.length; i++) {
      var key = SLOT_KEYS[i];
      if (!cfg.slots[key].enabled) continue;
      if (!slotHasContent(key, cfg) && !state.preview) continue;
      if (!targetExists(key, t)) continue;
      if (!document.querySelector('[data-ss-ad="' + key + '"]')) return true;
    }
    return false;
  }

  var checkTimer = null;
  function scheduleCheck() {
    if (!state.loaded) return;
    clearTimeout(checkTimer);
    checkTimer = setTimeout(function () {
      if (needsRefresh()) renderAds();
    }, 150);
  }

  function startObserver() {
    if (!document.body || typeof MutationObserver === 'undefined') return;
    var mo = new MutationObserver(scheduleCheck);
    mo.observe(document.body, { childList: true, subtree: true });
  }

  // ==================== PUBLIC ANNOUNCEMENT BAR ====================
  function loadPublicSettings() {
    return fetch(API_BASE + '/settings', { cache: 'no-store' })
      .then(function (res) { return res.ok ? res.json() : null; })
      .then(function (out) {
        if (out && out.data) {
          state.publicSettings = out.data;
          renderAnnouncement();
        }
      })
      .catch(function () { /* offline: no announcement bar */ });
  }

  function renderAnnouncement() {
    var existing = document.getElementById('ssadAnnounce');
    if (existing) existing.remove();
    var s = state.publicSettings;
    if (!s || !s.announcementEnabled || !String(s.announcementText || '').trim()) return;
    var bar = document.createElement('div');
    bar.id = 'ssadAnnounce';
    bar.className = 'ssad-announce';
    if (s.announcementLink) {
      var a = document.createElement('a');
      a.href = s.announcementLink;
      a.target = '_blank';
      a.rel = 'noopener';
      a.textContent = s.announcementText;
      bar.appendChild(a);
    } else {
      bar.textContent = s.announcementText;
    }
    if (document.body) document.body.insertBefore(bar, document.body.firstChild);
  }

  // ==================== STYLES ====================
  function injectStyles() {
    if (document.getElementById('ssadStyles')) return;
    var css = [
      '.ssad-box{width:100%;margin:14px 0;padding:10px 12px;border-radius:14px;background:#fff;border:1px dashed #cbd5e1;box-shadow:0 1px 2px rgba(15,23,42,.04)}',
      'html.dark .ssad-box{background:#0f172a;border-color:#334155}',
      '.ssad-label{font-size:10px;font-weight:700;letter-spacing:.08em;text-transform:uppercase;color:#94a3b8;margin-bottom:6px}',
      '.ssad-body{min-height:60px;display:flex;flex-direction:column;justify-content:center;overflow:hidden}',
      '.ssad-custom img{max-width:100%;height:auto;display:block;border-radius:10px}',
      '.ssad-custom a{text-decoration:none}',
      '.ssad-placeholder{padding:18px 12px;border:2px dashed #93c5fd;border-radius:12px;color:#3b82f6;font-size:12px;font-weight:600;text-align:center;background:rgba(59,130,246,.06)}',
      'html.dark .ssad-placeholder{border-color:#1d4ed8;color:#93c5fd;background:rgba(59,130,246,.1)}',
      '.ssad-grid-card{display:flex;flex-direction:column;gap:8px;padding:12px;border-radius:16px;background:#fff;border:1px solid #e2e8f0;box-shadow:0 1px 3px rgba(15,23,42,.06);overflow:hidden;min-height:180px}',
      'html.dark .ssad-grid-card{background:#0f172a;border-color:#1e293b}',
      '.ssad-badge{align-self:flex-start;display:inline-flex;align-items:center;padding:3px 9px;border-radius:999px;font-size:10px;font-weight:800;letter-spacing:.05em;text-transform:uppercase;background:#fef3c7;color:#b45309;border:1px solid #fde68a}',
      'html.dark .ssad-badge{background:rgba(180,83,9,.25);color:#fcd34d;border-color:rgba(180,83,9,.5)}',
      '.ssad-grid-body{flex:1;display:flex;flex-direction:column;justify-content:center;overflow:hidden}',
      '#filterSidebar .ssad-box{margin:0}',
      '.ssad-heart{cursor:pointer;-webkit-user-select:none;user-select:none;transition:transform .12s ease}',
      '.ssad-heart:active{transform:scale(1.35)}',
      '.ssad-announce{width:100%;box-sizing:border-box;background:#4f46e5;color:#fff;text-align:center;font-size:13px;font-weight:600;padding:8px 14px;line-height:1.4;font-family:Inter,system-ui,-apple-system,Segoe UI,Roboto,sans-serif}',
      '.ssad-announce a{color:#fff;text-decoration:underline}',
      /* Admin panel shell */
      '.ssad-overlay{position:fixed;inset:0;z-index:9999;background:rgba(15,23,42,.65);backdrop-filter:blur(4px);display:flex;align-items:flex-start;justify-content:center;padding:16px;overflow-y:auto}',
      '.ssad-overlay[hidden]{display:none}',
      '.ssad-panel{width:100%;max-width:720px;margin:24px auto;background:#fff;color:#0f172a;border-radius:20px;box-shadow:0 25px 60px rgba(0,0,0,.35);overflow:hidden;font-family:Inter,system-ui,-apple-system,Segoe UI,Roboto,sans-serif}',
      '.ssad-panel.ssadmin-panel{max-width:1060px}',
      'html.dark .ssad-panel{background:#0f172a;color:#e2e8f0;border:1px solid #1e293b}',
      '.ssadmin-panel [hidden]{display:none}',
      '.ssad-head{display:flex;align-items:flex-start;justify-content:space-between;gap:12px;padding:18px 20px;border-bottom:1px solid #e2e8f0;background:linear-gradient(135deg,#312e81,#4f46e5)}',
      'html.dark .ssad-head{border-bottom-color:#1e293b}',
      '.ssad-title{font-size:17px;font-weight:800;color:#fff}',
      '.ssad-sub{font-size:11px;color:#c7d2fe;margin-top:3px}',
      '.ssad-close{border:0;background:rgba(255,255,255,.15);color:#fff;width:32px;height:32px;border-radius:10px;cursor:pointer;font-size:15px;line-height:1;flex-shrink:0}',
      '.ssad-close:hover{background:rgba(255,255,255,.28)}',
      '.ssad-content{padding:18px 20px;display:flex;flex-direction:column;gap:14px}',
      '.ssad-conn{font-size:11px;font-weight:700;padding:7px 10px;border-radius:10px}',
      '.ssad-conn-ok{background:#dcfce7;color:#166534}',
      'html.dark .ssad-conn-ok{background:rgba(22,101,52,.35);color:#86efac}',
      '.ssad-conn-warn{background:#fef3c7;color:#92400e}',
      'html.dark .ssad-conn-warn{background:rgba(146,64,14,.35);color:#fcd34d}',
      '.ssad-msg{font-size:12px;font-weight:600;padding:8px 10px;border-radius:10px;display:none}',
      '.ssad-msg-info{display:block;background:#e0e7ff;color:#3730a3}',
      '.ssad-msg-ok{display:block;background:#dcfce7;color:#166534}',
      '.ssad-msg-warn{display:block;background:#fef3c7;color:#92400e}',
      'html.dark .ssad-msg-info{background:rgba(55,48,163,.35);color:#c7d2fe}',
      'html.dark .ssad-msg-ok{background:rgba(22,101,52,.35);color:#86efac}',
      'html.dark .ssad-msg-warn{background:rgba(146,64,14,.35);color:#fcd34d}',
      '.ssad-row{display:flex;align-items:flex-start;gap:10px;font-size:13px;line-height:1.35;cursor:pointer}',
      '.ssad-row input[type=checkbox]{width:17px;height:17px;margin-top:1px;accent-color:#4f46e5;flex-shrink:0;cursor:pointer}',
      '.ssad-row small{display:block;font-size:11px;font-weight:500;color:#64748b;margin-top:2px}',
      'html.dark .ssad-row small{color:#94a3b8}',
      '.ssad-field{display:flex;flex-direction:column;gap:5px}',
      '.ssad-field label{font-size:11px;font-weight:700;text-transform:uppercase;letter-spacing:.05em;color:#64748b}',
      'html.dark .ssad-field label{color:#94a3b8}',
      '.ssad-field input[type=text],.ssad-field input[type=number],.ssad-field input[type=password],.ssad-field input[type=file],.ssad-field select,.ssad-field textarea,.ssadmin-input,.ssadmin-select{width:100%;box-sizing:border-box;font-size:13px;font-family:inherit;padding:9px 11px;border-radius:10px;border:1px solid #cbd5e1;background:#f8fafc;color:#0f172a;outline:none}',
      '.ssad-field input[type=text]:focus,.ssad-field input[type=number]:focus,.ssad-field input[type=password]:focus,.ssad-field select:focus,.ssad-field textarea:focus,.ssadmin-input:focus,.ssadmin-select:focus{border-color:#6366f1;box-shadow:0 0 0 3px rgba(99,102,241,.2)}',
      '.ssad-field textarea{resize:vertical;min-height:52px;font-family:ui-monospace,SFMono-Regular,Menlo,Consolas,monospace;font-size:12px}',
      'html.dark .ssad-field input,html.dark .ssad-field select,html.dark .ssad-field textarea,html.dark .ssadmin-input,html.dark .ssadmin-select{background:#1e293b;border-color:#334155;color:#e2e8f0}',
      '.ssad-field small{font-size:11px;font-weight:500;color:#64748b;line-height:1.4}',
      'html.dark .ssad-field small{color:#94a3b8}',
      '.ssad-master{padding:12px;border-radius:14px;background:#eef2ff;border:1px solid #c7d2fe}',
      'html.dark .ssad-master{background:rgba(49,46,129,.35);border-color:#3730a3}',
      '.ssad-slot-card{border:1px solid #e2e8f0;border-radius:14px;padding:12px 14px;display:flex;flex-direction:column;gap:10px;background:#f8fafc}',
      'html.dark .ssad-slot-card{background:#111c33;border-color:#1e293b}',
      '.ssad-slot-tag{display:inline-block;font-size:9px;font-weight:800;letter-spacing:.08em;text-transform:uppercase;padding:2px 7px;border-radius:6px;background:#e0e7ff;color:#4338ca;margin-bottom:4px}',
      'html.dark .ssad-slot-tag{background:rgba(67,56,202,.4);color:#c7d2fe}',
      '.ssad-btn{border:1px solid #cbd5e1;background:#fff;color:#0f172a;font-size:13px;font-weight:700;padding:9px 14px;border-radius:11px;cursor:pointer;font-family:inherit}',
      '.ssad-btn:hover{background:#f1f5f9}',
      '.ssad-btn:disabled{opacity:.5;cursor:not-allowed}',
      'html.dark .ssad-btn{background:#1e293b;border-color:#334155;color:#e2e8f0}',
      'html.dark .ssad-btn:hover{background:#334155}',
      '.ssad-btn-primary{background:#4f46e5;border-color:#4f46e5;color:#fff}',
      '.ssad-btn-primary:hover{background:#4338ca}',
      'html.dark .ssad-btn-primary{background:#4f46e5;border-color:#4f46e5;color:#fff}',
      'html.dark .ssad-btn-primary:hover{background:#4338ca}',
      '.ssad-btn-danger{color:#b91c1c;border-color:#fecaca}',
      'html.dark .ssad-btn-danger{color:#fca5a5;border-color:#7f1d1d}',
      /* Login */
      '.ssadmin-login{padding:30px 22px;display:flex;flex-direction:column;gap:14px;max-width:420px;width:100%;margin:0 auto;box-sizing:border-box}',
      '.ssadmin-login-title{font-size:18px;font-weight:800}',
      '.ssadmin-login-sub{font-size:12px;color:#64748b;margin-top:4px;line-height:1.45}',
      'html.dark .ssadmin-login-sub{color:#94a3b8}',
      /* Top bar + tabs */
      '.ssadmin-topbar{display:flex;align-items:center;justify-content:space-between;gap:10px;padding:10px 20px;border-bottom:1px solid #e2e8f0;flex-wrap:wrap;background:#f8fafc}',
      'html.dark .ssadmin-topbar{background:#0b1220;border-bottom-color:#1e293b}',
      '.ssadmin-tabs{display:flex;gap:6px;flex-wrap:wrap}',
      '.ssadmin-tab{border:1px solid transparent;background:transparent;color:#475569;font-size:12px;font-weight:700;padding:7px 12px;border-radius:9px;cursor:pointer;font-family:inherit}',
      '.ssadmin-tab:hover{background:#e2e8f0}',
      'html.dark .ssadmin-tab{color:#cbd5e1}',
      'html.dark .ssadmin-tab:hover{background:#1e293b}',
      '.ssadmin-tab.is-active{background:#4f46e5;color:#fff}',
      '.ssadmin-tab.is-active:hover{background:#4338ca}',
      '.ssadmin-user{display:flex;align-items:center;gap:8px;font-size:12px;color:#64748b}',
      'html.dark .ssadmin-user{color:#94a3b8}',
      /* Dashboard */
      '.ssadmin-stats{display:grid;grid-template-columns:repeat(auto-fit,minmax(140px,1fr));gap:10px}',
      '.ssadmin-stat{border:1px solid #e2e8f0;border-radius:14px;padding:12px;background:#f8fafc}',
      'html.dark .ssadmin-stat{background:#111c33;border-color:#1e293b}',
      '.ssadmin-stat b{display:block;font-size:22px;font-weight:800;line-height:1.2}',
      '.ssadmin-stat span{font-size:10.5px;font-weight:700;text-transform:uppercase;letter-spacing:.05em;color:#64748b}',
      'html.dark .ssadmin-stat span{color:#94a3b8}',
      '.ssadmin-section-title{font-size:12px;font-weight:800;text-transform:uppercase;letter-spacing:.06em;color:#64748b;margin-top:4px}',
      'html.dark .ssadmin-section-title{color:#94a3b8}',
      '.ssadmin-empty{padding:22px;text-align:center;font-size:12px;color:#64748b;border:1px dashed #cbd5e1;border-radius:12px}',
      'html.dark .ssadmin-empty{border-color:#334155;color:#94a3b8}',
      '.ssadmin-activity{display:flex;flex-direction:column;gap:6px}',
      '.ssadmin-activity-item{display:flex;gap:10px;flex-wrap:wrap;font-size:12px;padding:7px 9px;border:1px solid #e2e8f0;border-radius:10px}',
      'html.dark .ssadmin-activity-item{border-color:#1e293b}',
      '.ssadmin-time{color:#94a3b8;font-size:11px;white-space:nowrap}',
      /* Toolbar + table */
      '.ssadmin-toolbar{display:flex;flex-wrap:wrap;gap:8px;align-items:center}',
      '.ssadmin-search{flex:1;min-width:170px}',
      '.ssadmin-select{width:auto;min-width:120px}',
      '.ssadmin-table-wrap{overflow-x:auto;border:1px solid #e2e8f0;border-radius:12px}',
      'html.dark .ssadmin-table-wrap{border-color:#1e293b}',
      '.ssadmin-table{width:100%;border-collapse:collapse;font-size:12.5px;min-width:660px}',
      '.ssadmin-table th{text-align:left;padding:9px 10px;background:#f8fafc;color:#64748b;font-size:10.5px;font-weight:800;text-transform:uppercase;letter-spacing:.05em}',
      'html.dark .ssadmin-table th{background:#111c33;color:#94a3b8}',
      '.ssadmin-table td{padding:9px 10px;border-top:1px solid #e2e8f0;vertical-align:middle}',
      'html.dark .ssadmin-table td{border-top-color:#1e293b}',
      '.ssadmin-thumb{width:36px;height:36px;border-radius:8px;object-fit:cover;background:#e2e8f0;display:block}',
      '.ssadmin-pname{font-weight:700}',
      '.ssadmin-sub{font-size:11px;color:#64748b}',
      'html.dark .ssadmin-sub{color:#94a3b8}',
      '.ssadmin-nowrap{white-space:nowrap}',
      '.ssadmin-badge{display:inline-block;font-size:9.5px;font-weight:800;text-transform:uppercase;letter-spacing:.05em;padding:2px 7px;border-radius:999px;background:#e2e8f0;color:#475569}',
      '.ssadmin-badge.is-curated{background:#e0e7ff;color:#4338ca}',
      '.ssadmin-badge.is-amazon{background:#fef3c7;color:#b45309}',
      '.ssadmin-badge.is-seller{background:#dcfce7;color:#166534}',
      '.ssadmin-badge.is-added{background:#fce7f3;color:#9d174d}',
      'html.dark .ssadmin-badge{background:#1e293b;color:#cbd5e1}',
      '.ssadmin-pager{display:flex;align-items:center;justify-content:space-between;gap:10px;font-size:12px;color:#64748b;flex-wrap:wrap}',
      '.ssadmin-mini{border:1px solid #cbd5e1;background:#fff;color:#0f172a;font-size:11px;font-weight:700;padding:5px 9px;border-radius:8px;cursor:pointer;margin-right:4px;font-family:inherit}',
      '.ssadmin-mini:hover{background:#f1f5f9}',
      'html.dark .ssadmin-mini{background:#1e293b;border-color:#334155;color:#e2e8f0}',
      'html.dark .ssadmin-mini:hover{background:#334155}',
      '.ssadmin-mini.is-danger{color:#b91c1c;border-color:#fecaca}',
      'html.dark .ssadmin-mini.is-danger{color:#fca5a5;border-color:#7f1d1d}',
      '.ssadmin-actions{display:flex;flex-wrap:wrap;gap:8px}',
      '.ssadmin-slots{display:flex;flex-direction:column;gap:10px}',
      '.ssadmin-checks{display:flex;gap:18px;flex-wrap:wrap}',
      '.ssadmin-grid2{display:grid;grid-template-columns:1fr 1fr;gap:10px}',
      '@media (max-width:560px){.ssadmin-grid2{grid-template-columns:1fr}}',
      /* Modal */
      '.ssadmin-modal-overlay{position:fixed;inset:0;z-index:10050;background:rgba(15,23,42,.65);display:flex;align-items:flex-start;justify-content:center;padding:18px;overflow-y:auto;font-family:Inter,system-ui,-apple-system,Segoe UI,Roboto,sans-serif}',
      '.ssadmin-modal{width:100%;max-width:640px;margin:22px auto;background:#fff;color:#0f172a;border-radius:18px;box-shadow:0 25px 60px rgba(0,0,0,.4);overflow:hidden}',
      'html.dark .ssadmin-modal{background:#0f172a;color:#e2e8f0;border:1px solid #1e293b}',
      '.ssadmin-modal-head{display:flex;justify-content:space-between;align-items:center;gap:10px;padding:14px 16px;background:linear-gradient(135deg,#312e81,#4f46e5);color:#fff;font-size:14px}',
      '.ssadmin-modal-body{padding:16px;display:flex;flex-direction:column;gap:12px}',
      '.ssadmin-modal-foot{display:flex;justify-content:flex-end;gap:8px;margin-top:4px}'
    ].join('\n');
    var style = document.createElement('style');
    style.id = 'ssadStyles';
    style.textContent = css;
    document.head.appendChild(style);
  }

  // ==================== ADMIN API HELPERS ====================
  function apiFetch(path, options) {
    options = options || {};
    var headers = {};
    if (options.headers) {
      Object.keys(options.headers).forEach(function (k) { headers[k] = options.headers[k]; });
    }
    if (state.adminToken) headers['Authorization'] = 'Bearer ' + state.adminToken;
    var init = { method: options.method || 'GET', headers: headers, cache: 'no-store' };
    if (options.body !== undefined) {
      headers['Content-Type'] = 'application/json';
      init.body = JSON.stringify(options.body);
    }
    return fetch(API_BASE + path, init).then(function (res) {
      return res.json().catch(function () { return {}; }).then(function (out) {
        if (res.status === 401) {
          clearAdminSession();
          showLogin('Session expired. Sign in again.');
          throw new Error((out && out.error) || 'Admin login required.');
        }
        if (!res.ok) throw new Error((out && out.error) || ('Request failed (HTTP ' + res.status + ')'));
        return out;
      });
    }, function () {
      throw new Error('Backend offline. Start the server (node server.js) and try again.');
    });
  }

  function clearAdminSession() {
    state.adminToken = null;
    removeStorage(ADMIN_TOKEN_KEY);
    removeStorage(ADMIN_USER_KEY);
  }

  function readImageFile(file) {
    return new Promise(function (resolve, reject) {
      if (!file) return resolve('');
      if (file.size > 2 * 1024 * 1024) return reject(new Error('Image is larger than 2 MB. Choose a smaller image.'));
      var reader = new FileReader();
      reader.onload = function () { resolve(String(reader.result || '')); };
      reader.onerror = function () { reject(new Error('Could not read the image.')); };
      reader.readAsDataURL(file);
    });
  }

  // ==================== MODAL ====================
  var modal = null;

  function hideModal() {
    if (modal) {
      modal.remove();
      modal = null;
    }
  }

  function openModal(title, bodyHtml, onSave) {
    hideModal();
    var wrap = document.createElement('div');
    wrap.className = 'ssadmin-modal-overlay';
    wrap.innerHTML = '' +
      '<div class="ssadmin-modal" role="dialog" aria-modal="true">' +
        '<div class="ssadmin-modal-head"><b>' + escapeHtml(title) + '</b><button type="button" class="ssad-close" data-ssad-modal-close aria-label="Close">✕</button></div>' +
        '<form id="ssadModalForm" class="ssadmin-modal-body" novalidate="false">' +
          bodyHtml +
          '<div class="ssad-msg" id="ssadModalMsg"></div>' +
          '<div class="ssadmin-modal-foot">' +
            '<button type="button" class="ssad-btn" data-ssad-modal-close>Cancel</button>' +
            '<button type="submit" class="ssad-btn ssad-btn-primary" id="ssadModalSave">Save</button>' +
          '</div>' +
        '</form>' +
      '</div>';
    document.body.appendChild(wrap);
    modal = wrap;

    wrap.addEventListener('click', function (e) { if (e.target === wrap) hideModal(); });
    wrap.querySelectorAll('[data-ssad-modal-close]').forEach(function (btn) {
      btn.addEventListener('click', hideModal);
    });
    var form = wrap.querySelector('#ssadModalForm');
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var saveBtn = wrap.querySelector('#ssadModalSave');
      var msg = wrap.querySelector('#ssadModalMsg');
      saveBtn.disabled = true;
      saveBtn.textContent = 'Saving...';
      msg.textContent = '';
      msg.className = 'ssad-msg';
      Promise.resolve()
        .then(function () { return onSave(form); })
        .then(function () { hideModal(); })
        .catch(function (err) {
          if (!modal) return; // 401 closed the modal / moved to login
          saveBtn.disabled = false;
          saveBtn.textContent = 'Save';
          msg.textContent = (err && err.message) || 'Something went wrong.';
          msg.className = 'ssad-msg ssad-msg-warn';
        });
    });
    var first = form.querySelector('input:not([type=file]), select, textarea');
    if (first) first.focus();
  }

  // ==================== PANEL SHELL ====================
  var panel = null;

  function buildPanel() {
    var overlay = document.createElement('div');
    overlay.id = 'ssadAdminOverlay';
    overlay.className = 'ssad-overlay';
    overlay.hidden = true;

    overlay.innerHTML = '' +
      '<div class="ssad-panel ssadmin-panel" role="dialog" aria-modal="true" aria-label="ShopSmart Admin Panel">' +
        '<div class="ssad-head">' +
          '<div>' +
            '<div class="ssad-title">ShopSmart Admin Panel</div>' +
            '<div class="ssad-sub">Full project management • Hidden access: click the footer ❤️ 5 times</div>' +
          '</div>' +
          '<button type="button" class="ssad-close" id="ssadCloseBtn" aria-label="Close admin panel">✕</button>' +
        '</div>' +
        '<div id="ssadLoginView" hidden>' +
          '<form class="ssadmin-login" id="ssadLoginForm">' +
            '<div>' +
              '<div class="ssadmin-login-title">Admin Sign In</div>' +
              '<div class="ssadmin-login-sub">This area is private. Enter the admin username and password to manage the project.</div>' +
            '</div>' +
            '<div class="ssad-field"><label for="ssadLoginUser">Username</label><input class="ssadmin-input" type="text" id="ssadLoginUser" autocomplete="username" spellcheck="false" required /></div>' +
            '<div class="ssad-field"><label for="ssadLoginPass">Password</label><input class="ssadmin-input" type="password" id="ssadLoginPass" autocomplete="current-password" required /></div>' +
            '<div class="ssad-msg" id="ssadLoginError" role="alert"></div>' +
            '<button type="submit" class="ssad-btn ssad-btn-primary" id="ssadLoginBtn">Sign In</button>' +
          '</form>' +
        '</div>' +
        '<div id="ssadAppView" hidden>' +
          '<div class="ssadmin-topbar">' +
            '<nav class="ssadmin-tabs" id="ssadTabs" aria-label="Admin sections">' +
              '<button type="button" class="ssadmin-tab" data-ssad-tab="dashboard">Dashboard</button>' +
              '<button type="button" class="ssadmin-tab" data-ssad-tab="products">Products</button>' +
              '<button type="button" class="ssadmin-tab" data-ssad-tab="stores">Stores</button>' +
              '<button type="button" class="ssadmin-tab" data-ssad-tab="users">Users</button>' +
              '<button type="button" class="ssadmin-tab" data-ssad-tab="ads">Ads</button>' +
              '<button type="button" class="ssadmin-tab" data-ssad-tab="settings">Settings</button>' +
            '</nav>' +
            '<div class="ssadmin-user"><span id="ssadWho"></span><button type="button" class="ssadmin-mini" id="ssadLogoutBtn">Logout</button></div>' +
          '</div>' +
          '<div class="ssad-content">' +
            '<div class="ssad-msg" id="ssadSaveStatus" role="status" aria-live="polite"></div>' +
            '<div id="ssadTabContent"></div>' +
          '</div>' +
        '</div>' +
      '</div>';

    document.body.appendChild(overlay);
    panel = overlay;

    overlay.addEventListener('click', function (e) {
      if (e.target === overlay) closeAdminPanel();
    });
    overlay.querySelector('#ssadCloseBtn').addEventListener('click', closeAdminPanel);
    overlay.querySelector('#ssadLogoutBtn').addEventListener('click', function () {
      clearAdminSession();
      hideModal();
      showLogin('Signed out.');
    });
    overlay.querySelector('#ssadTabs').addEventListener('click', function (e) {
      var target = e.target;
      while (target && target !== overlay && !target.getAttribute('data-ssad-tab')) target = target.parentNode;
      if (!target || target === overlay) return;
      hideModal();
      renderTab(target.getAttribute('data-ssad-tab'));
    });
    overlay.querySelector('#ssadLoginForm').addEventListener('submit', function (e) {
      e.preventDefault();
      var btn = overlay.querySelector('#ssadLoginBtn');
      var userInput = overlay.querySelector('#ssadLoginUser');
      var passInput = overlay.querySelector('#ssadLoginPass');
      var err = overlay.querySelector('#ssadLoginError');
      var username = userInput.value.trim();
      var password = passInput.value;
      btn.disabled = true;
      btn.textContent = 'Signing in...';
      err.textContent = '';
      err.className = 'ssad-msg';
      fetch(API_BASE + '/admin/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username: username, password: password })
      })
        .then(function (res) {
          return res.json().catch(function () { return {}; }).then(function (out) {
            return { ok: res.ok, out: out };
          });
        })
        .then(function (r) {
          btn.disabled = false;
          btn.textContent = 'Sign In';
          if (!r.ok) {
            err.textContent = (r.out && r.out.error) || 'Could not sign in.';
            err.className = 'ssad-msg ssad-msg-warn';
            passInput.value = '';
            return;
          }
          state.adminToken = r.out.token;
          state.adminUser = r.out.username || username;
          writeStorage(ADMIN_TOKEN_KEY, state.adminToken);
          writeStorage(ADMIN_USER_KEY, state.adminUser);
          passInput.value = '';
          showApp();
        })
        .catch(function () {
          btn.disabled = false;
          btn.textContent = 'Sign In';
          err.textContent = 'Backend offline. Start the server (node server.js) and try again.';
          err.className = 'ssad-msg ssad-msg-warn';
        });
    });
  }

  function updateTabButtons() {
    if (!panel) return;
    var tabs = panel.querySelectorAll('[data-ssad-tab]');
    for (var i = 0; i < tabs.length; i++) {
      var isActive = tabs[i].getAttribute('data-ssad-tab') === state.activeTab;
      tabs[i].className = 'ssadmin-tab' + (isActive ? ' is-active' : '');
    }
  }

  function showLogin(message) {
    if (!panel) return;
    panel.querySelector('#ssadAppView').hidden = true;
    panel.querySelector('#ssadLoginView').hidden = false;
    var err = panel.querySelector('#ssadLoginError');
    err.textContent = message || '';
    err.className = 'ssad-msg' + (message ? ' ssad-msg-warn' : '');
    var pass = panel.querySelector('#ssadLoginPass');
    if (pass) pass.value = '';
    var userInput = panel.querySelector('#ssadLoginUser');
    if (userInput) setTimeout(function () { userInput.focus(); }, 30);
  }

  function showApp() {
    if (!panel) return;
    panel.querySelector('#ssadLoginView').hidden = true;
    panel.querySelector('#ssadAppView').hidden = false;
    var who = panel.querySelector('#ssadWho');
    if (who) who.textContent = state.adminUser ? 'Signed in as ' + state.adminUser : '';
    setStatus('', '');
    renderTab(state.activeTab || 'dashboard');
  }

  function setStatus(text, type) {
    var el = document.getElementById('ssadSaveStatus');
    if (!el) return;
    el.textContent = text || '';
    el.className = 'ssad-msg' + (type ? ' ssad-msg-' + type : '');
  }

  function updateConnBadge() {
    var el = document.getElementById('ssadConn');
    if (!el) return;
    if (state.liveServer) {
      el.textContent = '● Server connected — changes apply to all visitors';
      el.className = 'ssad-conn ssad-conn-ok';
    } else {
      el.textContent = '● Backend offline — ads loaded from this browser only';
      el.className = 'ssad-conn ssad-conn-warn';
    }
  }

  function fillForm(cfg) {
    if (!panel) return;
    cfg = normalizeConfig(cfg);
    var enabled = panel.querySelector('#ssadEnabled');
    if (enabled) enabled.checked = cfg.enabled;
    var client = panel.querySelector('#ssadClient');
    if (client) client.value = cfg.adsenseClient;
    SLOT_KEYS.forEach(function (key) {
      var card = panel.querySelector('[data-ssad-slot="' + key + '"]');
      if (!card) return;
      card.querySelector('[data-ssad-slot-enabled]').checked = cfg.slots[key].enabled;
      card.querySelector('[data-ssad-slot-unit]').value = cfg.slots[key].unitId;
      card.querySelector('[data-ssad-slot-html]').value = cfg.slots[key].customHtml;
    });
  }

  function collectForm() {
    var cfg = defaultConfig();
    if (!panel) return cfg;
    var enabled = panel.querySelector('#ssadEnabled');
    var client = panel.querySelector('#ssadClient');
    cfg.enabled = !!(enabled && enabled.checked);
    cfg.adsenseClient = client ? client.value.trim() : '';
    SLOT_KEYS.forEach(function (key) {
      var card = panel.querySelector('[data-ssad-slot="' + key + '"]');
      if (!card) return;
      cfg.slots[key] = {
        enabled: card.querySelector('[data-ssad-slot-enabled]').checked,
        unitId: card.querySelector('[data-ssad-slot-unit]').value,
        customHtml: card.querySelector('[data-ssad-slot-html]').value
      };
    });
    return normalizeConfig(cfg);
  }

  function openAdminPanel() {
    injectStyles();
    if (!panel) buildPanel();
    panel.hidden = false;
    document.body.style.overflow = 'hidden';
    setStatus('', '');
    if (state.adminToken) showApp();
    else showLogin('');
  }

  function closeAdminPanel() {
    if (!panel) return;
    hideModal();
    panel.hidden = true;
    document.body.style.overflow = '';
    state.preview = false;
    renderAds();
  }

  // ==================== TABS ====================
  function renderTab(tab) {
    if (!panel) return;
    state.activeTab = tab;
    updateTabButtons();
    var content = panel.querySelector('#ssadTabContent');
    if (!content) return;
    var requestId = ++renderSeq;
    setStatus('', '');
    if (tab === 'dashboard') renderDashboard(content, requestId);
    else if (tab === 'products') renderProducts(content, requestId);
    else if (tab === 'stores') renderStores(content, requestId);
    else if (tab === 'users') renderUsers(content, requestId);
    else if (tab === 'ads') renderAdsTab(content, requestId);
    else if (tab === 'settings') renderSettings(content, requestId);
  }

  // ----- Dashboard -----
  function renderDashboard(content, requestId) {
    content.innerHTML = '<div class="ssadmin-empty">Loading dashboard...</div>';
    Promise.all([apiFetch('/admin/stats'), apiFetch('/admin/activity')])
      .then(function (results) {
        if (requestId !== renderSeq) return;
        var stats = results[0].data;
        var activity = results[1].data || [];
        var cards = [
          ['Total products', stats.totalProducts],
          ['Curated', stats.sourceCounts.curated],
          ['Amazon catalog', stats.sourceCounts.amazon],
          ['Seller products', stats.sourceCounts.seller],
          ['Admin added', stats.sourceCounts.added],
          ['Hidden / deleted', stats.deletedCount],
          ['Registered users', stats.users],
          ['Stores', stats.stores],
          ['Ads', stats.ads.enabled ? 'ON' : 'OFF'],
          ['Ad slots filled', stats.ads.configuredSlots + ' / 5']
        ];
        var html = '<div class="ssadmin-stats">' + cards.map(function (c) {
          return '<div class="ssadmin-stat"><b>' + escapeHtml(c[1]) + '</b><span>' + escapeHtml(c[0]) + '</span></div>';
        }).join('') + '</div>';
        html += '<div class="ssadmin-section-title">Recent admin activity</div>';
        if (!activity.length) {
          html += '<div class="ssadmin-empty">No admin activity yet.</div>';
        } else {
          html += '<div class="ssadmin-activity">' + activity.map(function (item) {
            return '<div class="ssadmin-activity-item"><span class="ssadmin-time">' + escapeHtml(formatTime(item.time)) +
              '</span><b>' + escapeHtml(item.action) + '</b><span>' + escapeHtml(item.detail) + '</span></div>';
          }).join('') + '</div>';
        }
        content.innerHTML = html;
      })
      .catch(function (err) {
        if (requestId === renderSeq) content.innerHTML = '<div class="ssadmin-empty">' + escapeHtml(err.message) + '</div>';
      });
  }

  // ----- Products -----
  function renderProducts(content, requestId) {
    var p = state.products;
    content.innerHTML =
      '<div class="ssadmin-toolbar">' +
        '<input type="text" class="ssadmin-input ssadmin-search" id="ssadProdSearch" placeholder="Search name, brand, category or ID..." value="' + escapeHtml(p.q) + '" />' +
        '<select class="ssadmin-select" id="ssadProdSource">' +
          option('all', 'All sources', p.source) +
          option('curated', 'Curated', p.source) +
          option('amazon', 'Amazon', p.source) +
          option('seller', 'Seller', p.source) +
          option('added', 'Admin added', p.source) +
        '</select>' +
        '<select class="ssadmin-select" id="ssadProdCategory"></select>' +
        '<button type="button" class="ssad-btn ssad-btn-primary" id="ssadAddProduct">+ Add Product</button>' +
      '</div>' +
      '<div id="ssadProdArea"><div class="ssadmin-empty">Loading products...</div></div>';

    var search = content.querySelector('#ssadProdSearch');
    var sourceSel = content.querySelector('#ssadProdSource');
    var catSel = content.querySelector('#ssadProdCategory');
    var debounce = null;
    search.addEventListener('input', function () {
      clearTimeout(debounce);
      debounce = setTimeout(function () {
        p.q = search.value.trim();
        p.page = 1;
        refreshProducts(content, requestId);
      }, 300);
    });
    sourceSel.addEventListener('change', function () {
      p.source = sourceSel.value;
      p.page = 1;
      refreshProducts(content, requestId);
    });
    catSel.addEventListener('change', function () {
      p.category = catSel.value;
      p.page = 1;
      refreshProducts(content, requestId);
    });
    content.querySelector('#ssadAddProduct').addEventListener('click', function () {
      openProductEditor(null, content, requestId);
    });
    refreshProducts(content, requestId);
  }

  function refreshProducts(content, requestId) {
    if (requestId !== renderSeq) return;
    var p = state.products;
    var url = '/admin/products?page=' + p.page + '&limit=' + p.limit +
      '&source=' + encodeURIComponent(p.source) +
      '&category=' + encodeURIComponent(p.category) +
      (p.q ? '&q=' + encodeURIComponent(p.q) : '');
    apiFetch(url).then(function (out) {
      if (requestId !== renderSeq) return;
      p.data = out.data;
      var catSel = content.querySelector('#ssadProdCategory');
      if (catSel) {
        var current = p.category;
        catSel.innerHTML = (out.data.categories || ['All']).map(function (c) {
          return option(c, c === 'All' ? 'All categories' : c, current);
        }).join('');
      }
      renderProductTable(content, requestId);
    }).catch(function (err) {
      if (requestId !== renderSeq) return;
      var area = content.querySelector('#ssadProdArea');
      if (area) area.innerHTML = '<div class="ssadmin-empty">' + escapeHtml(err.message) + '</div>';
    });
  }

  function renderProductTable(content, requestId) {
    var area = content.querySelector('#ssadProdArea');
    if (!area) return;
    var data = state.products.data;
    if (!data || !data.items.length) {
      area.innerHTML = '<div class="ssadmin-empty">No products found.</div>';
      return;
    }
    var rows = data.items.map(function (item) {
      return '<tr>' +
        '<td><img class="ssadmin-thumb" src="' + escapeHtml(item.image) + '" alt="" loading="lazy" /></td>' +
        '<td><div class="ssadmin-pname">' + escapeHtml(item.name) + '</div><div class="ssadmin-sub">' + escapeHtml(item.brand) + ' • ' + escapeHtml(item.id) + '</div></td>' +
        '<td>' + escapeHtml(item.category) + '</td>' +
        '<td>$' + escapeHtml(Number(item.price).toFixed(2)) + '<div class="ssadmin-sub">' + escapeHtml(item.storeName) + '</div></td>' +
        '<td><span class="ssadmin-badge is-' + escapeHtml(item.source) + '">' + escapeHtml(SOURCE_LABELS[item.source] || item.source) + '</span></td>' +
        '<td>' + (item.inStock ? 'In stock' : 'Out') + '</td>' +
        '<td class="ssadmin-nowrap">' +
          '<button type="button" class="ssadmin-mini" data-prod-edit="' + escapeHtml(item.id) + '">Edit</button>' +
          '<button type="button" class="ssadmin-mini is-danger" data-prod-del="' + escapeHtml(item.id) + '" data-prod-name="' + escapeHtml(item.name) + '">Delete</button>' +
        '</td>' +
      '</tr>';
    }).join('');
    area.innerHTML =
      '<div class="ssadmin-table-wrap"><table class="ssadmin-table"><thead><tr>' +
        '<th>Image</th><th>Product</th><th>Category</th><th>Price</th><th>Source</th><th>Stock</th><th>Actions</th>' +
      '</tr></thead><tbody>' + rows + '</tbody></table></div>' +
      '<div class="ssadmin-pager">' +
        '<button type="button" class="ssad-btn" id="ssadProdPrev"' + (data.page <= 1 ? ' disabled' : '') + '>← Prev</button>' +
        '<span>Page ' + data.page + ' of ' + data.totalPages + ' • ' + data.total + ' product(s)</span>' +
        '<button type="button" class="ssad-btn" id="ssadProdNext"' + (data.page >= data.totalPages ? ' disabled' : '') + '>Next →</button>' +
      '</div>';

    area.querySelectorAll('[data-prod-edit]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        openProductEditor(btn.getAttribute('data-prod-edit'), content, requestId);
      });
    });
    area.querySelectorAll('[data-prod-del]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var id = btn.getAttribute('data-prod-del');
        var name = btn.getAttribute('data-prod-name');
        if (!window.confirm('Delete product "' + name + '"? This removes it from the public website.')) return;
        apiFetch('/admin/products/' + encodeURIComponent(id), { method: 'DELETE' })
          .then(function () {
            setStatus('Product deleted: ' + name, 'ok');
            refreshProducts(content, requestId);
          })
          .catch(function (err) { setStatus(err.message, 'warn'); });
      });
    });
    var prev = area.querySelector('#ssadProdPrev');
    var next = area.querySelector('#ssadProdNext');
    if (prev) prev.addEventListener('click', function () {
      state.products.page = Math.max(1, state.products.page - 1);
      refreshProducts(content, requestId);
    });
    if (next) next.addEventListener('click', function () {
      state.products.page += 1;
      refreshProducts(content, requestId);
    });
  }

  function openProductEditor(id, content, requestId) {
    var categories = (state.products.data && state.products.data.categories) || ['All'];
    var catDatalist = '<datalist id="ssadCatList">' + categories.filter(function (c) { return c !== 'All'; }).map(function (c) {
      return '<option value="' + escapeHtml(c) + '"></option>';
    }).join('') + '</datalist>';

    function buildForm(product) {
      var bestStore = null;
      if (product && product.stores && product.stores.length) {
        bestStore = product.stores.filter(function (s) { return s.name === product.bestStore; })[0] || product.stores[0];
      }
      var description = product && Array.isArray(product.details) && product.details.length
        ? product.details.join(' ')
        : (product ? (product.ecoNote || '') : '');
      var inStock = !product || (Array.isArray(product.stores) && product.stores.some(function (s) { return s.inStock; }));
      return catDatalist +
        '<div class="ssadmin-grid2">' +
          fieldInput('Product name *', 'name', product ? product.name : '', 'text', 'required') +
          fieldInput('Brand', 'brand', product ? product.brand : '', 'text', '') +
          '<div class="ssad-field"><label>Category *</label><input type="text" name="category" list="ssadCatList" value="' + escapeHtml(product ? product.category : '') + '" required /></div>' +
          fieldInput('Price ($) *', 'price', bestStore ? bestStore.price : '', 'number', 'required min="0.01" step="0.01"') +
          fieldInput('Shipping ($)', 'shipping', bestStore ? (bestStore.shipping || 0) : 0, 'number', 'min="0" step="0.01"') +
          fieldInput('Store name', 'storeName', bestStore ? bestStore.name : '', 'text', '') +
          fieldInput('Store link', 'storeUrl', bestStore && bestStore.url && bestStore.url !== '#' ? bestStore.url : '', 'text', 'placeholder="https://..."') +
          fieldInput('Picture link', 'image', product ? (product.image || '') : '', 'text', 'placeholder="https://..."') +
          fieldInput('Popularity (0-100)', 'popularity', product && product.popularity !== undefined ? product.popularity : 75, 'number', 'min="0" max="100"') +
          '<div class="ssad-field"><label>Picture upload (optional)</label><input type="file" name="imageFile" accept="image/png,image/jpeg,image/gif,image/webp" /></div>' +
        '</div>' +
        '<div class="ssad-field"><label>Description</label><textarea name="description" rows="3">' + escapeHtml(description) + '</textarea></div>' +
        '<div class="ssadmin-checks">' +
          '<label class="ssad-row"><input type="checkbox" name="inStock"' + (inStock ? ' checked' : '') + ' /><span><b>In stock</b></span></label>' +
          '<label class="ssad-row"><input type="checkbox" name="ecoFriendly"' + (product && product.ecoFriendly ? ' checked' : '') + ' /><span><b>Eco friendly</b></span></label>' +
        '</div>';
    }

    function save(form) {
      var fd = new FormData(form);
      var body = {
        name: String(fd.get('name') || '').trim(),
        brand: String(fd.get('brand') || '').trim(),
        category: String(fd.get('category') || '').trim(),
        price: fd.get('price'),
        shipping: fd.get('shipping') === null ? '' : fd.get('shipping'),
        storeName: String(fd.get('storeName') || '').trim(),
        storeUrl: String(fd.get('storeUrl') || '').trim(),
        description: String(fd.get('description') || '').trim(),
        popularity: fd.get('popularity'),
        inStock: form.querySelector('[name=inStock]').checked,
        ecoFriendly: form.querySelector('[name=ecoFriendly]').checked
      };
      var image = String(fd.get('image') || '').trim();
      if (image) body.image = image;
      var fileInput = form.querySelector('[name=imageFile]');
      var file = fileInput && fileInput.files && fileInput.files[0];
      return readImageFile(file).then(function (dataUrl) {
        if (dataUrl) body.imageData = dataUrl;
        var request = id
          ? apiFetch('/admin/products/' + encodeURIComponent(id), { method: 'PUT', body: body })
          : apiFetch('/admin/products', { method: 'POST', body: body });
        return request.then(function () {
          setStatus(id ? 'Product updated.' : 'Product added.', 'ok');
          if (state.activeTab === 'products') refreshProducts(content, requestId);
        });
      });
    }

    if (id) {
      apiFetch('/admin/products/' + encodeURIComponent(id)).then(function (out) {
        openModal('Edit product', buildForm(out.data.product), save);
      }).catch(function (err) { setStatus(err.message, 'warn'); });
    } else {
      openModal('Add product', buildForm(null), save);
    }
  }

  // ----- Stores -----
  function renderStores(content, requestId) {
    content.innerHTML = '<div class="ssadmin-empty">Loading stores...</div>';
    apiFetch('/admin/stores').then(function (out) {
      if (requestId !== renderSeq) return;
      var stores = out.data || [];
      state.storesData = stores;
      if (!stores.length) {
        content.innerHTML = '<div class="ssadmin-section-title">Seller stores</div><div class="ssadmin-empty">No seller stores yet.</div>';
        return;
      }
      var rows = stores.map(function (s) {
        return '<tr>' +
          '<td><div class="ssadmin-pname">' + escapeHtml(s.name) + '</div><div class="ssadmin-sub">' + escapeHtml(s.id) + '</div></td>' +
          '<td>' + escapeHtml(s.ownerName || '—') + '<div class="ssadmin-sub">' + escapeHtml(s.ownerEmail || '') + '</div></td>' +
          '<td>' + escapeHtml(s.location || '—') + '</td>' +
          '<td>' + escapeHtml(s.productCount) + '</td>' +
          '<td class="ssadmin-nowrap">' +
            '<button type="button" class="ssadmin-mini" data-store-edit="' + escapeHtml(s.id) + '">Edit</button>' +
            '<button type="button" class="ssadmin-mini is-danger" data-store-del="' + escapeHtml(s.id) + '">Delete</button>' +
          '</td>' +
        '</tr>';
      }).join('');
      content.innerHTML =
        '<div class="ssadmin-section-title">Seller stores (' + stores.length + ')</div>' +
        '<div class="ssadmin-table-wrap"><table class="ssadmin-table"><thead><tr>' +
          '<th>Store</th><th>Owner</th><th>Location</th><th>Products</th><th>Actions</th>' +
        '</tr></thead><tbody>' + rows + '</tbody></table></div>';

      content.querySelectorAll('[data-store-edit]').forEach(function (btn) {
        btn.addEventListener('click', function () {
          var store = stores.filter(function (s) { return s.id === btn.getAttribute('data-store-edit'); })[0];
          if (!store) return;
          var html =
            fieldInput('Store name *', 'name', store.name, 'text', 'required') +
            fieldInput('Location', 'location', store.location || '', 'text', '') +
            '<div class="ssad-field"><label>Description</label><textarea name="description" rows="3">' + escapeHtml(store.description || '') + '</textarea></div>';
          openModal('Edit store', html, function (form) {
            var fd = new FormData(form);
            return apiFetch('/admin/stores/' + encodeURIComponent(store.id), {
              method: 'PUT',
              body: { name: fd.get('name'), location: fd.get('location'), description: fd.get('description') }
            }).then(function () {
              setStatus('Store updated.', 'ok');
              renderTab('stores');
            });
          });
        });
      });
      content.querySelectorAll('[data-store-del]').forEach(function (btn) {
        btn.addEventListener('click', function () {
          var store = stores.filter(function (s) { return s.id === btn.getAttribute('data-store-del'); })[0];
          if (!store) return;
          if (!window.confirm('Delete store "' + store.name + '" and all its products?')) return;
          apiFetch('/admin/stores/' + encodeURIComponent(store.id), { method: 'DELETE' })
            .then(function () {
              setStatus('Store deleted.', 'ok');
              renderTab('stores');
            })
            .catch(function (err) { setStatus(err.message, 'warn'); });
        });
      });
    }).catch(function (err) {
      if (requestId === renderSeq) content.innerHTML = '<div class="ssadmin-empty">' + escapeHtml(err.message) + '</div>';
    });
  }

  // ----- Users -----
  function renderUsers(content, requestId) {
    content.innerHTML =
      '<div class="ssadmin-toolbar">' +
        '<input type="text" class="ssadmin-input ssadmin-search" id="ssadUserSearch" placeholder="Search name or email..." value="' + escapeHtml(state.usersQuery) + '" />' +
      '</div>' +
      '<div id="ssadUsersArea"><div class="ssadmin-empty">Loading users...</div></div>';
    var search = content.querySelector('#ssadUserSearch');
    var debounce = null;
    search.addEventListener('input', function () {
      clearTimeout(debounce);
      debounce = setTimeout(function () {
        state.usersQuery = search.value.trim();
        refreshUsers(content, requestId);
      }, 300);
    });
    refreshUsers(content, requestId);
  }

  function refreshUsers(content, requestId) {
    var area = content.querySelector('#ssadUsersArea');
    if (requestId !== renderSeq || !area) return;
    apiFetch('/admin/users' + (state.usersQuery ? '?q=' + encodeURIComponent(state.usersQuery) : '')).then(function (out) {
      if (requestId !== renderSeq) return;
      var usersList = out.data || [];
      state.usersData = usersList;
      if (!usersList.length) {
        area.innerHTML = '<div class="ssadmin-empty">No users found.</div>';
        return;
      }
      var rows = usersList.map(function (u) {
        return '<tr>' +
          '<td><div class="ssadmin-pname">' + escapeHtml(u.name) + '</div><div class="ssadmin-sub">' + escapeHtml(u.id) + '</div></td>' +
          '<td>' + escapeHtml(u.email) + '</td>' +
          '<td>' + escapeHtml((u.preferredCategories || []).join(', ') || '—') + '</td>' +
          '<td>' + escapeHtml(u.storeName || '—') + '</td>' +
          '<td>' + escapeHtml(formatDate(u.createdAt)) + '</td>' +
          '<td class="ssadmin-nowrap">' +
            '<button type="button" class="ssadmin-mini" data-user-edit="' + escapeHtml(u.id) + '">Edit</button>' +
            '<button type="button" class="ssadmin-mini" data-user-pass="' + escapeHtml(u.id) + '">Password</button>' +
            '<button type="button" class="ssadmin-mini is-danger" data-user-del="' + escapeHtml(u.id) + '">Delete</button>' +
          '</td>' +
        '</tr>';
      }).join('');
      area.innerHTML =
        '<div class="ssadmin-table-wrap"><table class="ssadmin-table"><thead><tr>' +
          '<th>User</th><th>Email</th><th>Categories</th><th>Store</th><th>Joined</th><th>Actions</th>' +
        '</tr></thead><tbody>' + rows + '</tbody></table></div>';

      area.querySelectorAll('[data-user-edit]').forEach(function (btn) {
        btn.addEventListener('click', function () {
          var user = usersList.filter(function (u) { return u.id === btn.getAttribute('data-user-edit'); })[0];
          if (!user) return;
          var html =
            fieldInput('Name *', 'name', user.name, 'text', 'required') +
            fieldInput('Email *', 'email', user.email, 'text', 'required') +
            fieldInput('Preferred categories (comma separated)', 'categories', (user.preferredCategories || []).join(', '), 'text', '');
          openModal('Edit user', html, function (form) {
            var fd = new FormData(form);
            var cats = String(fd.get('categories') || '').split(',').map(function (c) { return c.trim(); }).filter(Boolean);
            return apiFetch('/admin/users/' + encodeURIComponent(user.id), {
              method: 'PUT',
              body: { name: fd.get('name'), email: fd.get('email'), preferredCategories: cats }
            }).then(function () {
              setStatus('User updated.', 'ok');
              refreshUsers(content, requestId);
            });
          });
        });
      });
      area.querySelectorAll('[data-user-pass]').forEach(function (btn) {
        btn.addEventListener('click', function () {
          var user = usersList.filter(function (u) { return u.id === btn.getAttribute('data-user-pass'); })[0];
          if (!user) return;
          var html =
            '<div class="ssad-field"><label>New password for ' + escapeHtml(user.email) + ' *</label>' +
            '<input type="password" name="password" minlength="6" autocomplete="new-password" required /></div>' +
            '<div class="ssad-field"><small>At least 6 characters. The user can sign in with this new password right away.</small></div>';
          openModal('Reset user password', html, function (form) {
            var fd = new FormData(form);
            return apiFetch('/admin/users/' + encodeURIComponent(user.id) + '/password', {
              method: 'PUT',
              body: { password: fd.get('password') }
            }).then(function () {
              setStatus('Password updated for ' + user.email, 'ok');
            });
          });
        });
      });
      area.querySelectorAll('[data-user-del]').forEach(function (btn) {
        btn.addEventListener('click', function () {
          var user = usersList.filter(function (u) { return u.id === btn.getAttribute('data-user-del'); })[0];
          if (!user) return;
          if (!window.confirm('Delete user "' + user.email + '"? Their store and products will also be deleted.')) return;
          apiFetch('/admin/users/' + encodeURIComponent(user.id), { method: 'DELETE' })
            .then(function () {
              setStatus('User deleted.', 'ok');
              refreshUsers(content, requestId);
            })
            .catch(function (err) { setStatus(err.message, 'warn'); });
        });
      });
    }).catch(function (err) {
      if (requestId !== renderSeq) return;
      area.innerHTML = '<div class="ssadmin-empty">' + escapeHtml(err.message) + '</div>';
    });
  }

  // ----- Ads -----
  function renderAdsTab(content, requestId) {
    var slotCards = SLOT_META.map(function (meta) {
      return '<div class="ssad-slot-card" data-ssad-slot="' + meta.key + '">' +
        '<div class="ssad-slot-tag">' + escapeHtml(meta.name) + '</div>' +
        '<label class="ssad-row"><input type="checkbox" data-ssad-slot-enabled /><span><b>' + escapeHtml(meta.name) + '</b><small>' + escapeHtml(meta.desc) + '</small></span></label>' +
        '<div class="ssad-field"><label>AdSense Ad Slot ID</label><input type="text" data-ssad-slot-unit inputmode="numeric" autocomplete="off" spellcheck="false" placeholder="e.g. 1234567890" /></div>' +
        '<div class="ssad-field"><label>Custom Ad HTML (shown when AdSense slot ID is empty)</label><textarea data-ssad-slot-html rows="2" spellcheck="false" placeholder="&lt;a href=&quot;https://example.com&quot; target=&quot;_blank&quot;&gt;&lt;img src=&quot;https://example.com/banner.jpg&quot; alt=&quot;Ad&quot; /&gt;&lt;/a&gt;"></textarea></div>' +
      '</div>';
    }).join('');

    content.innerHTML =
      '<div class="ssad-conn" id="ssadConn"></div>' +
      '<label class="ssad-row ssad-master"><input type="checkbox" id="ssadEnabled" /><span><b>Show ads on the public website</b><small>Master switch. When off, no ad loads for any visitor.</small></span></label>' +
      '<div class="ssad-field"><label for="ssadClient">Google AdSense Publisher ID</label><input type="text" id="ssadClient" autocomplete="off" spellcheck="false" placeholder="ca-pub-1234567890123456" /><small>Find this in Google AdSense → Account → Settings → Account information. Leave empty to show only custom HTML ads.</small></div>' +
      '<label class="ssad-row"><input type="checkbox" id="ssadPreview" /><span><b>Preview empty slots</b><small>Shows blue dashed boxes in this browser while the panel is open. Visitors never see placeholders.</small></span></label>' +
      '<div class="ssadmin-slots">' + slotCards + '</div>' +
      '<div class="ssadmin-actions">' +
        '<button type="button" class="ssad-btn ssad-btn-primary" id="ssadSaveBtn">Save &amp; Apply</button>' +
        '<button type="button" class="ssad-btn" id="ssadReloadBtn">Reload from Server</button>' +
        '<button type="button" class="ssad-btn ssad-btn-danger" id="ssadDisableBtn">Turn All Ads Off</button>' +
      '</div>';

    content.querySelector('#ssadEnabled').addEventListener('change', function () {
      state.config = normalizeConfig(collectForm());
      writeLocal(state.config);
      renderAds();
    });
    content.querySelector('#ssadPreview').addEventListener('change', function (e) {
      state.preview = e.target.checked;
      renderAds();
    });
    content.querySelector('#ssadSaveBtn').addEventListener('click', function () {
      saveConfig(collectForm());
    });
    content.querySelector('#ssadReloadBtn').addEventListener('click', function () {
      setStatus('Reloading from server...', 'info');
      loadConfig().then(function (cfg) {
        if (state.activeTab !== 'ads') return;
        fillForm(cfg);
        renderAds();
        updateConnBadge();
        setStatus('Loaded latest ad settings from server.', 'ok');
      });
    });
    content.querySelector('#ssadDisableBtn').addEventListener('click', function () {
      var cfg = collectForm();
      cfg.enabled = false;
      fillForm(cfg);
      saveConfig(cfg);
    });

    var ready = state.loaded && state.config ? Promise.resolve(state.config) : loadConfig();
    ready.then(function (cfg) {
      if (state.activeTab !== 'ads' || requestId !== renderSeq) return;
      fillForm(cfg);
      updateConnBadge();
      var previewBox = content.querySelector('#ssadPreview');
      if (previewBox) previewBox.checked = false;
      state.preview = false;
      renderAds();
    });
  }

  // ----- Settings -----
  function renderSettings(content, requestId) {
    content.innerHTML = '<div class="ssadmin-empty">Loading settings...</div>';
    apiFetch('/admin/settings').then(function (out) {
      if (requestId !== renderSeq) return;
      var s = out.data || {};
      state.settings = s;
      content.innerHTML =
        '<div class="ssadmin-section-title">Site settings</div>' +
        '<div class="ssadmin-grid2">' +
          fieldInput('Site name', 'siteName', s.siteName || '', 'text', '') +
          fieldInput('Tagline', 'tagline', s.tagline || '', 'text', '') +
          fieldInput('Support email', 'supportEmail', s.supportEmail || '', 'text', 'placeholder="support@example.com"') +
          fieldInput('Support phone', 'supportPhone', s.supportPhone || '', 'text', 'placeholder="03xx-xxxxxxx"') +
        '</div>' +
        '<div class="ssad-field"><label>Announcement bar</label>' +
          '<label class="ssad-row"><input type="checkbox" id="ssadAnnounceEnabled"' + (s.announcementEnabled ? ' checked' : '') + ' /><span><b>Show announcement bar on all public pages</b><small>A slim colored bar at the very top of every page.</small></span></label>' +
        '</div>' +
        '<div class="ssadmin-grid2">' +
          fieldInput('Announcement text', 'announcementText', s.announcementText || '', 'text', 'placeholder="e.g. Winter Sale: up to 40% off!"') +
          fieldInput('Announcement link (optional)', 'announcementLink', s.announcementLink || '', 'text', 'placeholder="https://..."') +
        '</div>' +
        '<div class="ssadmin-actions"><button type="button" class="ssad-btn ssad-btn-primary" id="ssadSettingsSave">Save Settings</button></div>';

      content.querySelector('#ssadSettingsSave').addEventListener('click', function () {
        function val(name) {
          var el = content.querySelector('[name="' + name + '"]');
          return el ? el.value.trim() : '';
        }
        var body = {
          siteName: val('siteName'),
          tagline: val('tagline'),
          supportEmail: val('supportEmail'),
          supportPhone: val('supportPhone'),
          announcementEnabled: content.querySelector('#ssadAnnounceEnabled').checked,
          announcementText: val('announcementText'),
          announcementLink: val('announcementLink')
        };
        setStatus('Saving settings...', 'info');
        apiFetch('/admin/settings', { method: 'PUT', body: body }).then(function (res) {
          state.settings = res.data;
          state.publicSettings = res.data;
          renderAnnouncement();
          setStatus('Settings saved. Announcement bar updated.', 'ok');
        }).catch(function (err) { setStatus(err.message, 'warn'); });
      });
    }).catch(function (err) {
      if (requestId === renderSeq) content.innerHTML = '<div class="ssadmin-empty">' + escapeHtml(err.message) + '</div>';
    });
  }

  // ==================== HEART 5-CLICK TRIGGER ====================
  function findFooterHearts() {
    var hearts = [];
    var spans = document.querySelectorAll('footer span');
    for (var i = 0; i < spans.length; i++) {
      var txt = spans[i].textContent || '';
      if (txt.indexOf('❤') !== -1 && txt.length <= 4) hearts.push(spans[i]);
    }
    return hearts;
  }

  function bindHeartTrigger() {
    var clicks = 0;
    var timer = null;
    var hearts = findFooterHearts();
    hearts.forEach(function (heart) {
      heart.classList.add('ssad-heart');
      heart.addEventListener('click', function () {
        clicks++;
        clearTimeout(timer);
        if (clicks >= HEART_CLICKS_NEEDED) {
          clicks = 0;
          openAdminPanel();
        } else {
          timer = setTimeout(function () { clicks = 0; }, HEART_CLICK_WINDOW_MS);
        }
      });
    });
  }

  // ==================== INIT ====================
  function init() {
    injectStyles();
    bindHeartTrigger();
    state.loadPromise = loadConfig().then(function (cfg) {
      state.loaded = true;
      renderAds();
      return cfg;
    });
    loadPublicSettings();
    startObserver();
    document.addEventListener('keydown', function (e) {
      if (e.key !== 'Escape') return;
      if (modal) { hideModal(); return; }
      if (panel && !panel.hidden) closeAdminPanel();
    });
    document.addEventListener('shopsmart:catalog-ready', function () { setTimeout(scheduleCheck, 50); });
    window.addEventListener('load', function () { setTimeout(scheduleCheck, 300); });
    setTimeout(scheduleCheck, 1500);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
