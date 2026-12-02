import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
const read=p=>fs.readFileSync(new URL('../Eklenti/'+p,import.meta.url),'utf8');
test('Document keyboard navigation and independently scrolling panels',()=>{
  const tools=read('viewer-tools.mjs'), css=read('viewer.css'),html=read('viewer.html');
  for(const key of ['ArrowDown','ArrowUp','PageDown','PageUp','Home','End'])assert.ok(tools.includes(key));
  assert.match(tools,/active\?\.isContentEditable/);
  assert.match(tools,/pane\.scrollTop/);
  assert.match(css,/aside\{overflow:auto/);
  assert.match(css,/grid-template-rows:minmax\(0,1fr\)/);
  assert.match(html,/id="pages" tabindex="0"/);
});
