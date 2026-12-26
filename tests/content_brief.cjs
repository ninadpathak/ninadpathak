// Exercise the built tool without a network, calendar or analytics account.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const page = fs.readFileSync('output/technical-content-brief/index.html', 'utf8');
const script = page.match(/src="(\/static\/js\/brief\.js)"/)[1];

function element(id, tag) {
  return {
    id, tagName: tag.toUpperCase(), children: [], value: '', handlers: {},
    addEventListener(name, fn) { this.handlers[name] = fn; },
    appendChild(child) { this.children.push(child); },
    replaceChildren() { this.children = []; },
    setCustomValidity(message) { this.error = message; },
    reportValidity() {}, focus() {}, click() {},
  };
}

for (const preset of ['compare', 'start', 'verify']) {
  const elements = {};
  for (const [, tag, id] of page.matchAll(/<(\w+)[^>]*?\sid="([^"]+)"/g)) {
    elements[id] = element(id, tag);
  }
  const events = [];
  let file;
  vm.runInNewContext(fs.readFileSync('output' + script, 'utf8'), {
    location: {hash: '#' + preset},
    document: {getElementById: id => elements[id], createElement: tag => element('', tag)},
    window: {trackSiteEvent: (...args) => events.push(args)},
    URL: {createObjectURL(blob) { file = blob.text; return 'blob:test'; }},
    Blob: class { constructor(parts) { this.text = parts.join(''); } },
    setTimeout() {}
  });
  const form = elements['brief-builder'];
  const save = elements['save-brief'];
  const submit = () => form.handlers.submit({preventDefault() {}});
  assert.equal(elements.goal.value, preset);
  assert.equal(events.length, 0);
  assert.equal(form.hidden, false);
  elements.question.value = '   ';
  form.handlers.input();
  submit();
  assert.ok(elements.question.error);
  assert.equal(save.hidden, true);
  elements.question.value = '<b>private question</b>';
  elements.check.value = 'A unique success condition';
  elements.evidence.value = 'unknown';
  form.handlers.input();
  submit();
  assert.equal(save.hidden, false);
  assert.equal(elements['brief-output'].children[0].textContent, elements.question.value);
  save.handlers.click();
  assert.match(file, /Hold publication/);
  assert.match(file, /A unique success condition/);
  assert.ok(!file.includes('<b>'));
  assert.deepEqual(events.map(e => e[0]), ['brief_created', 'brief_download']);
  assert.equal(JSON.stringify(events).includes('private question'), false);
  elements.goal.value = preset === 'verify' ? 'start' : 'verify';
  elements.goal.handlers.change();
  assert.equal(save.hidden, true);
  assert.equal(elements.check.value, 'A unique success condition');
  elements.example.handlers.click();
  assert.notEqual(elements.check.value, 'A unique success condition');
}
