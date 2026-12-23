/**
 * ============================================================================
 * ShopSmart Ads Manager (Public Ad Slots + Hidden Admin Panel)
 * ============================================================================
 * - Shows Google AdSense ads and custom HTML ads on every public page.
 * - Ads use the same slots on all pages: top banner, product-grid card
 *   (styled like a product), in-feed banner, sidebar, footer banner.
 * - Hidden admin panel: click the footer heart (❤️) 5 times.
 *   The panel controls the AdSense Publisher ID, each slot on/off,
 *   AdSense Ad Slot IDs, and custom ad HTML.
 * - Settings are saved on the backend (POST /api/ads) so every visitor
 *   sees the same ads. If the backend is offline, settings are kept in
 *   this browser only (localStorage).
 * ============================================================================
 */
(function () {
  'use strict';

  var API_BASE = window.location.protocol === 'file:'
    ? 'http://localhost:5000/api'
    : '/api';
  var LS_KEY = 'shopsmart_ads_config_v1';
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

  var state = {
    loaded: false,
    liveServer: false,
    config: null,
    preview: false,
    loadPromise: null
  };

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

  // ==================== LOAD / SAVE ====================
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
    return fetch(API_BASE + '/ads', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(cfg)
    })
      .then(function (res) {
        if (!res.ok) throw new Error('HTTP ' + res.status);
        return res.json();
      })
      .then(function (out) {
        state.config = normalizeConfig(out && out.data ? out.data : cfg);
        state.liveServer = true;
        writeLocal(state.config);
        fillForm(state.config);
        updateConnBadge();
        renderAds();
        setStatus('Saved. Ads are live for all visitors.', 'ok');
      })
      .catch(function () {
        state.config = normalizeConfig(cfg);
        state.liveServer = false;
        writeLocal(state.config);
        updateConnBadge();
        renderAds();
        setStatus('Backend offline — saved in this browser only (other visitors will not see it).', 'warn');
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
    el.textContent = 'Preview: ' + (meta ? meta.name : key) + ' ad slot (empty — add an AdSense slot ID or custom HTML in the Admin Panel)';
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
      /* Heart trigger */
      '.ssad-heart{cursor:pointer;-webkit-user-select:none;user-select:none;transition:transform .12s ease}',
      '.ssad-heart:active{transform:scale(1.35)}',
      /* Admin panel */
      '.ssad-overlay{position:fixed;inset:0;z-index:9999;background:rgba(15,23,42,.65);backdrop-filter:blur(4px);display:flex;align-items:flex-start;justify-content:center;padding:16px;overflow-y:auto}',
      '.ssad-overlay[hidden]{display:none}',
      '.ssad-panel{width:100%;max-width:720px;margin:24px auto;background:#fff;color:#0f172a;border-radius:20px;box-shadow:0 25px 60px rgba(0,0,0,.35);overflow:hidden;font-family:Inter,system-ui,-apple-system,Segoe UI,Roboto,sans-serif}',
      'html.dark .ssad-panel{background:#0f172a;color:#e2e8f0;border:1px solid #1e293b}',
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
      '.ssad-field input[type=text],.ssad-field textarea{width:100%;box-sizing:border-box;font-size:13px;font-family:inherit;padding:9px 11px;border-radius:10px;border:1px solid #cbd5e1;background:#f8fafc;color:#0f172a;outline:none}',
      '.ssad-field input[type=text]:focus,.ssad-field textarea:focus{border-color:#6366f1;box-shadow:0 0 0 3px rgba(99,102,241,.2)}',
      '.ssad-field textarea{resize:vertical;min-height:52px;font-family:ui-monospace,SFMono-Regular,Menlo,Consolas,monospace;font-size:12px}',
      'html.dark .ssad-field input[type=text],html.dark .ssad-field textarea{background:#1e293b;border-color:#334155;color:#e2e8f0}',
      '.ssad-field small{font-size:11px;font-weight:500;color:#64748b;line-height:1.4}',
      'html.dark .ssad-field small{color:#94a3b8}',
      '.ssad-master{padding:12px;border-radius:14px;background:#eef2ff;border:1px solid #c7d2fe}',
      'html.dark .ssad-master{background:rgba(49,46,129,.35);border-color:#3730a3}',
      '.ssad-slot-card{border:1px solid #e2e8f0;border-radius:14px;padding:12px 14px;display:flex;flex-direction:column;gap:10px;background:#f8fafc}',
      'html.dark .ssad-slot-card{background:#111c33;border-color:#1e293b}',
      '.ssad-slot-tag{display:inline-block;font-size:9px;font-weight:800;letter-spacing:.08em;text-transform:uppercase;padding:2px 7px;border-radius:6px;background:#e0e7ff;color:#4338ca;margin-bottom:4px}',
      'html.dark .ssad-slot-tag{background:rgba(67,56,202,.4);color:#c7d2fe}',
      '.ssad-foot{display:flex;flex-wrap:wrap;gap:8px;padding:14px 20px 18px;border-top:1px solid #e2e8f0}',
      'html.dark .ssad-foot{border-top-color:#1e293b}',
      '.ssad-btn{border:1px solid #cbd5e1;background:#fff;color:#0f172a;font-size:13px;font-weight:700;padding:9px 14px;border-radius:11px;cursor:pointer}',
      '.ssad-btn:hover{background:#f1f5f9}',
      'html.dark .ssad-btn{background:#1e293b;border-color:#334155;color:#e2e8f0}',
      'html.dark .ssad-btn:hover{background:#334155}',
      '.ssad-btn-primary{background:#4f46e5;border-color:#4f46e5;color:#fff}',
      '.ssad-btn-primary:hover{background:#4338ca}',
      'html.dark .ssad-btn-primary{background:#4f46e5;border-color:#4f46e5;color:#fff}',
      'html.dark .ssad-btn-primary:hover{background:#4338ca}',
      '.ssad-btn-danger{color:#b91c1c;border-color:#fecaca}',
      'html.dark .ssad-btn-danger{color:#fca5a5;border-color:#7f1d1d}'
    ].join('\n');
    var style = document.createElement('style');
    style.id = 'ssadStyles';
    style.textContent = css;
    document.head.appendChild(style);
  }

  // ==================== ADMIN PANEL ====================
  var panel = null;

  function buildPanel() {
    var overlay = document.createElement('div');
    overlay.id = 'ssadAdminOverlay';
    overlay.className = 'ssad-overlay';
    overlay.hidden = true;

    var slotCards = SLOT_META.map(function (meta) {
      return '' +
        '<div class="ssad-slot-card" data-ssad-slot="' + meta.key + '">' +
          '<div class="ssad-slot-tag">' + escapeHtml(meta.name) + '</div>' +
          '<label class="ssad-row">' +
            '<input type="checkbox" data-ssad-slot-enabled />' +
            '<span><b>' + escapeHtml(meta.name) + '</b><small>' + escapeHtml(meta.desc) + '</small></span>' +
          '</label>' +
          '<div class="ssad-field">' +
            '<label>AdSense Ad Slot ID</label>' +
            '<input type="text" data-ssad-slot-unit inputmode="numeric" autocomplete="off" spellcheck="false" placeholder="e.g. 1234567890" />' +
          '</div>' +
          '<div class="ssad-field">' +
            '<label>Custom Ad HTML (shown when AdSense slot ID is empty)</label>' +
            '<textarea data-ssad-slot-html rows="2" spellcheck="false" placeholder="&lt;a href=&quot;https://example.com&quot; target=&quot;_blank&quot;&gt;&lt;img src=&quot;https://example.com/banner.jpg&quot; alt=&quot;Ad&quot; /&gt;&lt;/a&gt;"></textarea>' +
          '</div>' +
        '</div>';
    }).join('');

    overlay.innerHTML = '' +
      '<div class="ssad-panel" role="dialog" aria-modal="true" aria-label="ShopSmart Ads Admin Panel">' +
        '<div class="ssad-head">' +
          '<div>' +
            '<div class="ssad-title">Admin Panel — Ads Manager</div>' +
            '<div class="ssad-sub">Google AdSense &amp; custom ads • Hidden access: click the footer ❤️ 5 times</div>' +
          '</div>' +
          '<button type="button" class="ssad-close" id="ssadCloseBtn" aria-label="Close admin panel">✕</button>' +
        '</div>' +
        '<div class="ssad-content">' +
          '<div class="ssad-conn" id="ssadConn"></div>' +
          '<div class="ssad-msg" id="ssadSaveStatus" role="status" aria-live="polite"></div>' +
          '<label class="ssad-row ssad-master">' +
            '<input type="checkbox" id="ssadEnabled" />' +
            '<span><b>Show ads on the public website</b><small>Master switch. When off, no ad loads for any visitor.</small></span>' +
          '</label>' +
          '<div class="ssad-field">' +
            '<label for="ssadClient">Google AdSense Publisher ID</label>' +
            '<input type="text" id="ssadClient" autocomplete="off" spellcheck="false" placeholder="ca-pub-1234567890123456" />' +
            '<small>Find this in Google AdSense → Account → Settings → Account information. Leave empty to show only custom HTML ads.</small>' +
          '</div>' +
          '<label class="ssad-row">' +
            '<input type="checkbox" id="ssadPreview" />' +
            '<span><b>Preview empty slots</b><small>Shows blue dashed boxes in this browser while the panel is open. Visitors never see placeholders.</small></span>' +
          '</label>' +
          '<div style="display:flex;flex-direction:column;gap:10px">' + slotCards + '</div>' +
        '</div>' +
        '<div class="ssad-foot">' +
          '<button type="button" class="ssad-btn ssad-btn-primary" id="ssadSaveBtn">Save &amp; Apply</button>' +
          '<button type="button" class="ssad-btn" id="ssadReloadBtn">Reload from Server</button>' +
          '<button type="button" class="ssad-btn ssad-btn-danger" id="ssadDisableBtn">Turn All Ads Off</button>' +
        '</div>' +
      '</div>';

    document.body.appendChild(overlay);
    panel = overlay;

    overlay.addEventListener('click', function (e) {
      if (e.target === overlay) closeAdminPanel();
    });
    overlay.querySelector('#ssadCloseBtn').addEventListener('click', closeAdminPanel);

    overlay.querySelector('#ssadEnabled').addEventListener('change', function () {
      // Live toggle: immediately preview the master switch.
      state.config = normalizeConfig(collectForm());
      writeLocal(state.config);
      renderAds();
    });

    overlay.querySelector('#ssadPreview').addEventListener('change', function (e) {
      state.preview = e.target.checked;
      renderAds();
    });

    overlay.querySelector('#ssadSaveBtn').addEventListener('click', function () {
      saveConfig(collectForm());
    });

    overlay.querySelector('#ssadReloadBtn').addEventListener('click', function () {
      setStatus('Reloading from server...', 'info');
      loadConfig().then(function (cfg) {
        fillForm(cfg);
        renderAds();
        updateConnBadge();
        setStatus(state.liveServer ? 'Loaded latest settings from server.' : 'Backend offline — loaded saved settings from this browser.', state.liveServer ? 'ok' : 'warn');
      });
    });

    overlay.querySelector('#ssadDisableBtn').addEventListener('click', function () {
      var cfg = collectForm();
      cfg.enabled = false;
      fillForm(cfg);
      saveConfig(cfg);
    });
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
      el.textContent = '● Backend offline — saved in this browser only';
      el.className = 'ssad-conn ssad-conn-warn';
    }
  }

  function fillForm(cfg) {
    if (!panel) return;
    cfg = normalizeConfig(cfg);
    panel.querySelector('#ssadEnabled').checked = cfg.enabled;
    panel.querySelector('#ssadClient').value = cfg.adsenseClient;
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
    cfg.enabled = panel.querySelector('#ssadEnabled').checked;
    cfg.adsenseClient = panel.querySelector('#ssadClient').value.trim();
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
    updateConnBadge();

    var ready = state.loaded && state.config ? Promise.resolve(state.config) : loadConfig();
    ready.then(function (cfg) {
      fillForm(cfg);
      updateConnBadge();
      document.getElementById('ssadPreview').checked = false;
      state.preview = false;
      renderAds();
    });
  }

  function closeAdminPanel() {
    if (!panel) return;
    panel.hidden = true;
    document.body.style.overflow = '';
    state.preview = false;
    renderAds();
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
    startObserver();
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && panel && !panel.hidden) closeAdminPanel();
    });
    // Late grids (catalog import, seller products, etc.)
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
