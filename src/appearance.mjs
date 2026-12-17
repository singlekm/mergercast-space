/* Mergercast shared Appearance — domain defaults, browser-local preferences. */
export function installAppearance(button, onThemeChange) {
  'use strict';
  const origin = 'https://backgrounds.mergercast.com';
  const host = location.hostname.toLowerCase().replace(/\.$/, '');
  // Netlify previews of the apex use the production domain's default.
  const site = host.endsWith('.netlify.app') || host === 'localhost' || host === '127.0.0.1'
    ? ('mergercast.space') : host;
  const key = 'mergercast.appearance.v1';
  const defaultPrefs = { background: 'auto', foreground: 'space', accent: 'gold', opacity: 50 };
  const themes = ['parchment', 'obsidian', 'space'];
  const accents = ['crimson', 'indigo', 'gold', 'green', 'grey'];
  const fallback = {
  "assets": [
    {
      "id": "emerald",
      "name": "Emerald Canyon",
      "path": "/canyons/emerald.webp"
    },
    {
      "id": "golden",
      "name": "Golden Canyon",
      "path": "/canyons/golden.webp"
    },
    {
      "id": "tree-of-life",
      "name": "Tree of Life Canyon",
      "path": "/canyons/tree-of-life.webp"
    },
    {
      "id": "alpine",
      "name": "Alpine Canyon",
      "path": "/canyons/alpine.webp"
    },
    {
      "id": "celestial",
      "name": "Celestial Canyon",
      "path": "/canyons/celestial.webp"
    },
    {
      "id": "dry-village",
      "name": "Dry Village Canyon",
      "path": "/canyons/dry-village.webp"
    }
  ],
  "domainDefaults": {
    ".com": "emerald",
    ".group": "golden",
    ".org": "tree-of-life",
    ".pro": "alpine",
    ".space": "celestial"
  },
  "siteOverrides": {
    "frinstazone.com": "dry-village"
  }
};
  let catalog = fallback;
  let prefs = { ...defaultPrefs };
  try {
    const stored = JSON.parse(localStorage.getItem(key) || 'null');
    if (stored && typeof stored === 'object') {
      if (typeof stored.background === 'string' && /^[a-z0-9-]+$/.test(stored.background)) prefs.background = stored.background;
      if (themes.includes(stored.foreground)) prefs.foreground = stored.foreground;
      if (accents.includes(stored.accent)) prefs.accent = stored.accent;
      if (typeof stored.opacity === 'number' && Number.isFinite(stored.opacity)) prefs.opacity = Math.max(0, Math.min(100, Math.round(stored.opacity)));
    } else if (localStorage.getItem('mergercast.background.hidden') === '1') prefs.background = 'none';
  } catch {}
  const root = document.documentElement;
  if (!button) return;
  const dialog = document.createElement('dialog');
  dialog.className = 'appearance-panel';
  dialog.id = 'appearance-panel';
  dialog.setAttribute('aria-labelledby', 'appearance-title');
  dialog.innerHTML = '<div class="appearance-title"><h2 id="appearance-title">Appearance</h2><button type="button" data-action="close" aria-label="Close appearance settings">✕</button></div>'+
    '<label for="appearance-background">Background</label><select id="appearance-background"></select>'+
    '<div class="appearance-preview" aria-hidden="true"></div>'+
    '<label for="appearance-foreground">Foreground</label><select id="appearance-foreground"><option value="parchment">Parchment</option><option value="obsidian">Obsidian</option><option value="space">Space</option></select>'+
    '<label for="appearance-accent">Accent</label><select id="appearance-accent"><option value="crimson">Crimson</option><option value="indigo">Indigo</option><option value="gold">Gold</option><option value="green">Green</option><option value="grey">Grey</option></select>'+
    '<div class="appearance-range-label"><label for="appearance-opacity">Foreground opacity</label><output for="appearance-opacity">50%</output></div>'+
    '<input id="appearance-opacity" type="range" min="0" max="100" step="1" value="50">'+
    '<div class="appearance-actions"><button type="button" data-action="reset">Reset to defaults</button><button type="button" data-action="done">Done</button></div>';
  document.body.append(dialog);
  const background = dialog.querySelector('#appearance-background');
  const foreground = dialog.querySelector('#appearance-foreground');
  const accent = dialog.querySelector('#appearance-accent');
  const opacity = dialog.querySelector('#appearance-opacity');
  const output = dialog.querySelector('output');
  const preview = dialog.querySelector('.appearance-preview');
  function safeAsset(a) {
    return a && typeof a.id === 'string' && /^[a-z0-9-]+$/.test(a.id) &&
      !['none','auto'].includes(a.id) && typeof a.name === 'string' && a.name.length < 120 &&
      typeof a.path === 'string' && /^\/[a-z0-9-]+(?:\/[a-z0-9-]+)*\.(?:webp|png|jpe?g|avif)$/i.test(a.path);
  }
  function defaultAsset() {
    const override = Object.keys(catalog.siteOverrides || {}).sort((a,b)=>b.length-a.length).find(k=>site === k || site.endsWith('.'+k));
    const family = Object.keys(catalog.domainDefaults || {}).sort((a,b)=>b.length-a.length).find(k=>site.endsWith(k));
    const id = override ? catalog.siteOverrides[override] : catalog.domainDefaults?.[family];
    const fallbackFamily = Object.keys(fallback.domainDefaults).find(k=>site.endsWith(k));
    const fallbackOverride = Object.keys(fallback.siteOverrides).find(k=>site === k || site.endsWith('.'+k));
    const backupId = fallback.siteOverrides[fallbackOverride] || fallback.domainDefaults[fallbackFamily] || 'celestial';
    return catalog.assets.find(a=>a.id === id) || catalog.assets.find(a=>a.id === backupId) || catalog.assets[0] || fallback.assets.find(a=>a.id === backupId);
  }
  function selectedAsset() {
    return prefs.background === 'none' ? null : prefs.background === 'auto' ? defaultAsset() :
      catalog.assets.find(a=>a.id === prefs.background) || defaultAsset();
  }
  function save() { try { localStorage.setItem(key, JSON.stringify(prefs)); } catch {} }
  function populateBackground() {
    background.replaceChildren();
    const items = [['auto','Domain default · '+defaultAsset().name], ...catalog.assets.map(a=>[a.id,a.name]), ['none','No background']];
    for (const [value,label] of items) {
      const option = document.createElement('option');
      option.value = value; option.textContent = label; background.append(option);
    }
    background.value = items.some(([id])=>id===prefs.background) ? prefs.background : 'auto';
  }
  function apply() {
    root.dataset.foreground = prefs.foreground;
    root.dataset.accent = prefs.accent;
    root.dataset.theme = prefs.foreground;
    document.body.dataset.theme = prefs.foreground;
    onThemeChange(prefs.foreground);
    root.style.setProperty('--foreground-opacity', String(prefs.opacity / 100));
    document.body.classList.toggle('appearance-clear', prefs.opacity === 0);
    const asset = selectedAsset();
    if (asset && safeAsset(asset)) {
      const url = new URL(asset.path, origin);
      if (url.origin === origin) {
        const value = 'url(' + JSON.stringify(url.href) + ')';
        root.style.setProperty('--central-background', value);
        preview.style.backgroundImage = value;
      }
    } else {
      root.style.setProperty('--central-background', 'none');
      preview.style.backgroundImage = 'none';
    }
    document.body.classList.toggle('background-hidden', !asset);
    foreground.value = prefs.foreground;
    accent.value = prefs.accent;
    opacity.value = prefs.opacity;
    opacity.setAttribute('aria-valuetext', prefs.opacity + '%');
    output.value = prefs.opacity + '%';
  }
  function change(prop,value) { prefs[prop] = value; apply(); save(); }
  background.addEventListener('change',()=>change('background',background.value));
  foreground.addEventListener('change',()=>change('foreground',foreground.value));
  accent.addEventListener('change',()=>change('accent',accent.value));
  opacity.addEventListener('input',()=>change('opacity',Number(opacity.value)));
  const open = ()=>{ if (!dialog.open) dialog.showModal(); };
  button.addEventListener('click',open);
  dialog.addEventListener('close',()=>button.focus());
  dialog.querySelector('[data-action="close"]').addEventListener('click',()=>dialog.close());
  dialog.querySelector('[data-action="done"]').addEventListener('click',()=>dialog.close());
  dialog.querySelector('[data-action="reset"]').addEventListener('click',()=>{
    prefs = { ...defaultPrefs }; populateBackground(); apply(); save();
  });
  dialog.addEventListener('click',e=>{
    if (e.target !== dialog) return;
    const r=dialog.getBoundingClientRect();
    if(e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) dialog.close();
  });
  populateBackground(); apply();
  const request = new AbortController();
  fetch(origin + '/registry.json', { mode: 'cors', credentials: 'omit', signal: request.signal })
    .then(r=>{ if (!r.ok) throw Error('Registry unavailable'); return r.json(); })
    .then(reg=>{
      if (request.signal.aborted) return;
      if (!Array.isArray(reg.assets)) throw Error('Invalid registry');
      const valid = reg.assets.filter(safeAsset);
      const unique = valid.filter((a,i)=>valid.findIndex(b=>b.id===a.id)===i);
      if (!unique.length) throw Error('Empty registry');
      catalog = { assets: unique, siteOverrides: reg.siteOverrides && typeof reg.siteOverrides === 'object' ? reg.siteOverrides : {}, domainDefaults: reg.domainDefaults && typeof reg.domainDefaults === 'object' ? reg.domainDefaults : {} };
      populateBackground(); apply();
    }).catch(()=>{ /* The verified central registry snapshot remains usable. */ });
  return ()=>{ request.abort(); button.removeEventListener('click',open); dialog.remove(); };
}
