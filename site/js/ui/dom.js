// DOM helpers. Text is only ever inserted with textContent.
import { isValidHttpUrl } from '../core/text.js';

export function el(tag, attrs = {}, children = []) {
  const node = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs || {})) {
    if (v === undefined || v === null || v === false) continue;
    if (k === 'class') node.className = v;
    else if (k === 'text') node.textContent = v;
    else if (k === 'dataset') Object.entries(v).forEach(([dk, dv]) => { node.dataset[dk] = dv; });
    else if (v === true) node.setAttribute(k, '');
    else node.setAttribute(k, String(v));
  }
  for (const c of [].concat(children)) {
    if (c === undefined || c === null || c === false) continue;
    node.append(c instanceof Node ? c : document.createTextNode(String(c)));
  }
  return node;
}

// Returns an anchor for a valid http(s) URL, otherwise a plain span with the same text.
export function safeLink(url, text, attrs = {}) {
  if (!isValidHttpUrl(url)) return el('span', { class: attrs.class, text });
  return el('a', { ...attrs, href: url.trim(), target: '_blank', rel: 'noopener noreferrer', text });
}

export function clear(node) {
  node.replaceChildren();
  return node;
}

// Fill elements marked data-content="key" from a content object (text only).
export function applyContent(root, content) {
  root.querySelectorAll('[data-content]').forEach((node) => {
    const v = content[node.dataset.content];
    if (typeof v === 'string') node.textContent = v;
  });
}
