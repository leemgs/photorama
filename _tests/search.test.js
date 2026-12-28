const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const path = require('node:path');
const test = require('node:test');
const source = fs.readFileSync(path.join(__dirname, '../js/gallery.js'), 'utf8');

function fixture() {
  let resolveFetch;
  function element(tagName) {
    const events = {}, classes = new Set();
    return {
      tagName, children: [], hidden: false, value: '',
      classList: {toggle(name, state) { if (state) classes.add(name); else classes.delete(name); }, contains: name => classes.has(name), add: name => classes.add(name), remove: name => classes.delete(name)},
      appendChild(el) { this.children.push(el); },
      set textContent(value) { this.children = []; this.text = value; },
      get textContent() { return this.text || ''; },
      addEventListener(type, fn) { events[type] = fn; },
      fire(type, event = {}) { events[type]?.({preventDefault() {}, ...event}); },
      getAttribute() { return '/test/search.json'; },
      setAttribute() {}, scrollIntoView() {}, focus() {},
      querySelectorAll(selector) {
        const results = [];
        for (const child of this.children) {
          if (child.tagName === selector) results.push(child);
          results.push(...child.querySelectorAll(selector));
        }
        return results;
      }
    };
  }
  const overlay = element('div'), input = element('input'), results = element('ul');
  const open = element('button'), close = element('button');
  overlay.hidden = true;
  overlay.querySelector = selector => ({
    '#js-super-search__input': input, '#js-super-search__results': results,
    '#search-close': close
  })[selector] || null;
  const document = {
    querySelector: selector => selector === '#js-super-search' ? overlay : null,
    querySelectorAll: selector => selector === '.js-search-open' ? [open] : [],
    createElement: element, body: element('body'), activeElement: open
  };
  const window = {addEventListener() {}, location: {}};
  vm.runInNewContext(source, {document, window, fetch() {
    return new Promise(resolve => { resolveFetch = resolve; });
  }});
  const links = () => results.querySelectorAll('a');
  return {input, open, close, links, window, resolve(items) {
    resolveFetch({ok:true,json: async () => items});
  }};
}
const rows = ['Alpha one','Alpha two','Alpha three'].map((title,i) => ({title,url:'/album'+i}));
const flush = () => new Promise(resolve => setImmediate(resolve));

test('search typed before asynchronous index finishes is rerendered', async () => {
  const f = fixture();
  f.open.fire('click');
  f.input.value = 'Alpha';
  f.input.fire('input');
  assert.equal(f.links().length, 0);
  f.resolve(rows);
  await flush();
  assert.equal(f.links().length, 3);
});
test('initial Up selects last result and Enter opens it', async () => {
  const f = fixture();
  f.resolve(rows);
  await flush();
  f.open.fire('click');
  f.input.value = 'Alpha';
  f.input.fire('input');
  f.input.fire('keydown',{key:'ArrowUp'});
  assert.equal(f.links()[2].classList.contains('is-selected'), true);
  f.input.fire('keydown',{key:'Enter'});
  assert.equal(f.window.location.href, '/album2');
});
