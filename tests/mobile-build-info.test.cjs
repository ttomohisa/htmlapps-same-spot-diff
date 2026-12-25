const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const html=fs.readFileSync(path.join(__dirname,'../src/index.template.html'),'utf8');
test('Help ends with accessible app details; the sole page title is the brand',()=>{
 const header=html.match(/<header[^>]*>([\s\S]*?)<\/header>/)[1];assert.doesNotMatch(header,/versionBadge|version-badge/);assert.match(header,/<h1[^>]*>[^]*?id="brandName"/);assert.equal((html.match(/<h1\b/g)||[]).length,1);
 const help=html.match(/<dialog id="helpDialog"[^>]*>([\s\S]*?)<\/dialog>/)[1];
 assert.match(help,/<details data-bk-about class="build-details">[^]*?class="about-icon"[^]*?id="buildVersion"[^]*?MIT License[^]*?id="buildMeta"[^]*?OpenCV[^]*?<\/details>\s*(?:<!--[^]*?-->\s*)?<\/div>\s*$/);
 for(const id of ['buildMeta','buildVersion','footerVersion'])assert.equal((html.match(new RegExp('id="'+id+'"','g'))||[]).length,1);
 assert.match(html.match(/<footer data-bk-footer>[^]*?<\/footer>/)[0],/(?:MIT License|<!--BK:LICENSE-->)[^]*?github.com\/ttomohisa\/htmlapps-same-spot-diff/);
});
test('only the informational page footer is hidden at the existing mobile breakpoint',()=>{
 const css=html.match(/<style>([\s\S]*?)<\/style>/)[1];const start=css.search(/@media\s*\(max-width:\s*600px\)\s*\{/);assert.ok(start>=0);
 const open=css.indexOf('{',start);let depth=1,end=open+1;for(;end<css.length&&depth;end++){if(css[end]==='{')depth++;if(css[end]==='}')depth--;}
 assert.match(css.slice(open+1,end-1),/(?:^|})\s*footer\s*\{\s*display:\s*none\s*;?\s*\}/);
});
test('the exact Japanese local-processing badge has the canonical English equivalent',()=>{
 assert.match(html,/localBadge: '完全ローカル処理'/);assert.match(html,/localBadge: 'Fully local processing'/);
 assert.match(html,/画像と比較結果はこの端末内だけで処理されます/);
});

test('Help allocates remaining height to its scroll body without shrinking the header',()=>{
 const css=html.match(/<style>([\s\S]*?)<\/style>/)[1];
 assert.match(css,/#helpDialog\[open\]\s*\{\s*display:\s*flex;\s*flex-direction:\s*column;?\s*\}/);
 assert.match(css,/#helpDialog \.dialog-header\s*\{\s*flex:\s*none;?\s*\}/);
 assert.match(css,/#helpDialog \.dialog-body\s*\{\s*min-height:\s*0;\s*flex:\s*1 1 auto;?\s*\}/);
});

test('the footer identifies the main license', () => {
  const dir = require('node:path').join(__dirname, '..');
  const read = f => require('node:fs').readFileSync(require('node:path').join(dir,f), 'utf8');
  assert.equal(JSON.parse(read('src/app-info.json')).license, 'MIT License');
  const footer = read('src/index.template.html').match(/<footer\b[\s\S]*?<\/footer>/)[0];
  assert.ok(footer.includes('<!--BK:LICENSE-->') || footer.includes('MIT License'));
  assert.ok(read('LICENSE').includes('MIT License'));
});
