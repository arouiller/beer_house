/*
 * dc-runtime.js — motor mínimo para ejecutar los prototipos en cualquier navegador,
 * sin servidor ni dependencias.
 *
 * Cada pantalla trae:
 *   - <script type="text/x-dc-template" id="dc-template">  la plantilla con {{huecos}}, <sc-if> y <sc-for>
 *   - <script type="text/x-dc" data-props='…'>               la clase Component extends DCLogic
 *   - <div id="dc-root">                                     donde se dibuja
 *
 * Las propiedades (Tweaks) toman su valor por defecto de data-props y se pueden
 * cambiar por la URL, por ejemplo: Comandas.html?sector=cocina
 */
(function () {
  'use strict';

  class DCLogic {
    constructor(props) {
      this.props = props || {};
      this.state = {};
    }
    setState(patch) {
      const p = typeof patch === 'function' ? patch(this.state, this.props) : patch;
      this.state = Object.assign({}, this.state, p);
      schedule();
    }
    forceUpdate() { schedule(); }
    renderVals() { return {}; }
  }
  window.DCLogic = DCLogic;

  let inst = null;
  let tpl = null;
  let root = null;
  let pending = false;

  function schedule() {
    if (pending) return;
    pending = true;
    Promise.resolve().then(() => { pending = false; render(); });
  }

  const WHOLE = /^\s*\{\{([^}]+)\}\}\s*$/;
  const ANY = /\{\{([^}]+)\}\}/g;

  function lookup(expr, scope) {
    expr = expr.trim();
    if (expr === 'true') return true;
    if (expr === 'false') return false;
    if (expr === 'null') return null;
    if (/^-?\d+(\.\d+)?$/.test(expr)) return Number(expr);
    if (/^(['"]).*\1$/.test(expr)) return expr.slice(1, -1);
    let cur = scope;
    for (const part of expr.split('.')) {
      if (cur == null) return undefined;
      cur = cur[part];
    }
    return cur;
  }

  function interp(str, scope) {
    return str.replace(ANY, (_, e) => {
      const v = lookup(e, scope);
      return v == null || v === false ? '' : String(v);
    });
  }

  function attrValue(raw, scope) {
    if (raw == null) return undefined;
    const m = WHOLE.exec(raw);
    return m ? lookup(m[1], scope) : raw;
  }

  const BOOL_ATTRS = { disabled: 1, checked: 1, selected: 1, hidden: 1, readonly: 1, required: 1 };

  function proc(node, scope, parent) {
    if (node.nodeType === 3) {
      const t = node.nodeValue;
      parent.appendChild(document.createTextNode(t.indexOf('{{') >= 0 ? interp(t, scope) : t));
      return;
    }
    if (node.nodeType !== 1) return;

    if (node.tagName === 'TEMPLATE' && node.hasAttribute('data-scif')) {
      if (attrValue(node.getAttribute('value'), scope)) {
        node.content.childNodes.forEach((c) => proc(c, scope, parent));
      }
      return;
    }
    if (node.tagName === 'TEMPLATE' && node.hasAttribute('data-scfor')) {
      const list = attrValue(node.getAttribute('list'), scope) || [];
      const as = node.getAttribute('as') || 'item';
      Array.prototype.forEach.call(list, (item, i) => {
        const child = Object.assign({}, scope, { [as]: item, $index: i });
        node.content.childNodes.forEach((c) => proc(c, child, parent));
      });
      return;
    }

    const el = document.importNode(node, false);
    let valueToSet;
    let hasValue = false;

    Array.from(el.attributes).forEach((a) => {
      const name = a.name;
      const raw = a.value;
      if (raw.indexOf('{{') < 0) return;
      const m = WHOLE.exec(raw);

      if (name.indexOf('on') === 0) {
        el.removeAttribute(name);
        const fn = m ? lookup(m[1], scope) : null;
        if (typeof fn !== 'function') return;
        let evt = name.slice(2);
        const textual = el.tagName === 'TEXTAREA' ||
          (el.tagName === 'INPUT' && !/^(checkbox|radio)$/i.test(el.type));
        if (evt === 'change' && textual) evt = 'input';
        el.addEventListener(evt, fn);
        return;
      }

      if (!m) { el.setAttribute(name, interp(raw, scope)); return; }

      const v = lookup(m[1], scope);
      if (name === 'value') {
        el.removeAttribute('value');
        valueToSet = v == null ? '' : v;
        hasValue = true;
      } else if (BOOL_ATTRS[name]) {
        if (v) el.setAttribute(name, ''); else el.removeAttribute(name);
      } else if (v == null || v === false) {
        el.removeAttribute(name);
      } else {
        el.setAttribute(name, String(v));
      }
    });

    node.childNodes.forEach((c) => proc(c, scope, el));
    parent.appendChild(el);
    if (hasValue) el.value = valueToSet;
  }

  function render() {
    const vals = inst.renderVals() || {};

    // Conserva foco, cursor y desplazamiento entre redibujos.
    const before = root.querySelectorAll('*');
    const scrolls = [];
    before.forEach((e, i) => { if (e.scrollTop || e.scrollLeft) scrolls.push([i, e.scrollTop, e.scrollLeft]); });
    const ae = document.activeElement;
    let fIdx = -1;
    let sel = null;
    if (ae && root.contains(ae)) {
      fIdx = Array.prototype.indexOf.call(before, ae);
      try { sel = [ae.selectionStart, ae.selectionEnd]; } catch (_) { sel = null; }
    }
    const winY = window.scrollY;

    const frag = document.createDocumentFragment();
    tpl.content.childNodes.forEach((c) => proc(c, vals, frag));
    root.replaceChildren(frag);

    const after = root.querySelectorAll('*');
    scrolls.forEach(([i, t, l]) => { if (after[i]) { after[i].scrollTop = t; after[i].scrollLeft = l; } });
    if (fIdx >= 0 && after[fIdx] && typeof after[fIdx].focus === 'function') {
      const e = after[fIdx];
      e.focus({ preventScroll: true });
      if (sel && sel[0] != null) { try { e.setSelectionRange(sel[0], sel[1]); } catch (_) { /* no aplica */ } }
    }
    window.scrollTo(0, winY);
  }

  function addIndexLink() {
    if (document.body.hasAttribute('data-no-index-link')) return;
    const a = document.createElement('a');
    a.href = 'index.html';
    a.textContent = '← Índice de pantallas';
    a.setAttribute('style', 'position:fixed;left:12px;bottom:12px;z-index:9999;padding:8px 12px;border-radius:10px;' +
      'background:rgba(34,28,23,.92);border:1px solid #40362D;color:#F2A93B;font:600 13px Inter,system-ui,sans-serif;text-decoration:none');
    document.body.appendChild(a);
  }

  function init() {
    const src = document.getElementById('dc-template').textContent;
    const html = src
      .replace(/<sc-(for|if)\b/g, (_, t) => '<template data-sc' + t)
      .replace(/<\/sc-(for|if)>/g, '</template>');
    tpl = document.createElement('template');
    tpl.innerHTML = html;
    root = document.getElementById('dc-root');

    const s = document.querySelector('script[type="text/x-dc"]');
    let defs = {};
    try { defs = JSON.parse(s.getAttribute('data-props') || '{}'); } catch (_) { defs = {}; }
    const props = {};
    Object.keys(defs).forEach((k) => {
      if (k[0] !== '$' && defs[k] && Object.prototype.hasOwnProperty.call(defs[k], 'default')) props[k] = defs[k].default;
    });
    new URLSearchParams(location.search).forEach((v, k) => {
      props[k] = v === 'true' ? true : v === 'false' ? false : v;
    });

    const Comp = new Function('DCLogic', s.textContent + '\n;return Component;')(DCLogic);
    inst = new Comp(props);
    if (!inst.state) inst.state = {};
    render();
    addIndexLink();
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
