/* RichEditor: a dependency-light WYSIWYG editor.
   Needs DOMPurify on the page (cleans pasted and loaded HTML).

   const ed = RichEditor.create('#box', { html: '<p>Hello</p>', onChange: html => save(html) });
   ed.getData()  ed.setData(html)  ed.getText()  ed.focus()  ed.destroy()
   Options: html, placeholder, toolbar[], fonts[], templates[{name,html}],
            uploadImage(file) -> Promise<url>, maxImage (px), readOnly, onChange(html)
*/
(() => {
'use strict';
const P = {
  undo:'M9 14 4 9l5-5M4 9h10a6 6 0 0 1 0 12h-3', redo:'m15 14 5-5-5-5M20 9H10a6 6 0 0 0 0 12h3',
  bold:'M7 4h6a4 4 0 0 1 0 8H7zM7 12h7a4 4 0 0 1 0 8H7z', italic:'M19 4h-9M14 20H5M15 4 9 20',
  underline:'M6 4v6a6 6 0 0 0 12 0V4M4 21h16', strike:'M16 5a5 4 0 0 0-4-1.500c-3 0-5 1.500-5 3.700 0 1.800 1.300 2.800 3 3.300M4 12h16M8 18a5 4 0 0 0 4 2c3 0 5-1.500 5-4 0-1.500-.6-2.500-1.600-3.200',
  sub:'m4 5 8 10M12 5 4 15M16 17a2 2 0 1 1 3.500 1.300L16 22h4', sup:'m4 9 8 10M12 9 4 19M16 4a2 2 0 1 1 3.500 1.300L16 9h4',
  code:'m8 7-5 5 5 5M16 7l5 5-5 5', clear:'M5 5h13M11 5 8 19M5 19h6M15 14l6 6M21 14l-6 6',
  color:'M6 16 12 4l6 12M8 12h8', mark:'m9 14 8-9 3 3-9 8zM9 14l-2 4 4-2',
  left:'M4 5h16M4 10h10M4 15h16M4 20h10', center:'M4 5h16M7 10h10M4 15h16M7 20h10', right:'M4 5h16M10 10h10M4 15h16M10 20h10', justify:'M4 5h16M4 10h16M4 15h16M4 20h16',
  ul:'M9 6h11M9 12h11M9 18h11M4.500 6h.01M4.500 12h.01M4.500 18h.01', ol:'M10 6h10M10 12h10M10 18h10M4 4h1.500v5M4 9h3M4 14h3l-3 4h3',
  todo:'M4 5h5v5H4zM13 7h7M13 17h7M4 17l2 2 4-4', indent:'M4 5h16M11 10h9M11 15h9M4 20h16M4 9l3.500 3.500L4 16', outdent:'M4 5h16M11 10h9M11 15h9M4 20h16M7.500 9 4 12.500 7.500 16',
  line:'M11 6h9M11 12h9M11 18h9M5 5v14M3 7l2-2 2 2M3 17l2 2 2-2',
  link:'M10 14a4 4 0 0 0 6 0l3-3a4 4 0 0 0-6-6l-1 1M14 10a4 4 0 0 0-6 0l-3 3a4 4 0 0 0 6 6l1-1', unlink:'M10 14a4 4 0 0 0 3 1.200M19 11a4 4 0 0 0-6-6l-1 1M5 13a4 4 0 0 0 6 6l1-1M4 4l16 16',
  image:'M4 5h16v14H4zM4 16l5-5 4 4 3-3 4 4M15 9h.01', table:'M4 5h16v14H4zM4 10h16M4 14.500h16M10 5v14M15 5v14',
  quote:'M5 7h5v6c0 2-1 3.500-3 4M14 7h5v6c0 2-1 3.500-3 4', box:'M4 5h16v14H4zM8 10h8M8 14h5', hr:'M4 12h16M7 6h10M7 18h10', page:'M6 9V3h12v6M6 15v6h12v-6M3 12h3M9 12h2M13 12h2M18 12h3',
  char:'M5 20h4v-2.500A6.500 6.500 0 1 1 15 17.500V20h4', tpl:'M4 4h16v5H4zM4 13h7v7H4zM15 13h5v7h-5z',
  find:'M10.500 4a6.500 6.500 0 1 1 0 13 6.500 6.500 0 0 1 0-13M15.500 15.500 21 21', source:'M4 5h16v14H4zM10 9l-3 3 3 3M14 9l3 3-3 3', full:'M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5', help:'M9 9a3 3 0 1 1 4 2.800c-.8.400-1 1-1 2.200M12 18h.01',
  more:'m7 10 5 5 5-5', up:'m7 14 5-5 5 5', del:'M5 7h14M10 11v6M14 11v6M7 7l1 13h8l1-13M9 7V4h6v3', x:'M6 6l12 12M18 6 6 18',
  rowA:'M4 13h16v7H4zM12 3v6M9 6h6', rowB:'M4 4h16v7H4zM12 15v6M9 18h6', colA:'M13 4h7v16h-7zM3 12h6M6 9v6', colB:'M4 4h7v16H4zM15 12h6M18 9v6',
  rowX:'M4 9h16v6H4zM9 18l6 4M15 18l-6 4', colX:'M9 4h6v16H9zM18 9l4 6M22 9l-4 6', merge:'M4 5h16v14H4zM7 12h4M17 12h-4M9 10l2 2-2 2M15 10l-2 2 2 2', split:'M4 5h16v14H4zM12 5v14', head:'M4 5h16v14H4zM4 10h16M4 7.500h16', fill:'m5 12 7-7 7 7-7 7zM5 12h14',
  wrapL:'M4 6h8v8H4zM15 7h5M15 12h5M4 18h16', wrapR:'M12 6h8v8h-8zM4 7h5M4 12h5M4 18h16', imgL:'M4 7h9v8H4zM4 20h16', imgC:'M7.500 7h9v8h-9zM4 20h16', imgR:'M11 7h9v8h-9zM4 20h16'
};
const ic = n => `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${P[n]}"/></svg>`;
const esc = s => String(s).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const h = (tag, attrs = {}, ...kids) => {
  const e = document.createElement(tag);
  for (const k in attrs) k.startsWith('on') ? e.addEventListener(k.slice(2), attrs[k]) : k === 'html' ? e.innerHTML = attrs[k] : attrs[k] != null && attrs[k] !== false && e.setAttribute(k, attrs[k]);
  e.append(...kids.filter(k => k != null)); return e;
};
const MAC = /Mac|iPhone|iPad/.test(navigator.platform), MOD = MAC ? '⌘' : 'Ctrl+';
const BLOCK = 'p,h1,h2,h3,h4,h5,h6,li,pre,blockquote,td,th,figcaption,div';
const BLOCKS = [['p','Paragraph'],['h1','Heading 1'],['h2','Heading 2'],['h3','Heading 3'],['h4','Heading 4'],['pre','Code block']];
const SIZES = [12,14,16,18,20,24,28,32,40,48];
const FONTS = [['','Default'],['Hind','Hind (Hindi + English)'],['Noto Sans Devanagari','Noto Sans Devanagari'],['Tiro Devanagari Hindi','Tiro Devanagari'],['Arial','Arial'],['Georgia','Georgia'],['Times New Roman','Times New Roman'],['Verdana','Verdana'],['Courier New','Courier New']];
const COLORS = ['#000000','#434343','#666666','#999999','#cccccc','#ffffff','#14284b','#1f4e9e','#2f80d0','#0f7c8a','#1e7a3c','#6aa32d','#b8860b','#e0a100','#e8710a','#c5221f','#a3195b','#6b3fa0','#d6e4f7','#d3f0ee','#dcf2d6','#fff2b8','#ffe0c2','#fad4d4'];
const CHARS = {
  Common:'₹ € £ $ § ¶ © ® ™ ° № † ‡ • … – — ‘ ’ “ ” « »', Arrows:'← → ↑ ↓ ↔ ⇐ ⇒ ⇔ ↗ ↘ ➜ ▶ ✓ ✗ ★ ☆',
  Maths:'± × ÷ ≠ ≈ ≤ ≥ ∞ √ ∑ ∏ ∫ ∂ ∆ ∴ ∵ ∈ ∉ ⊂ ∪ ∩ ½ ¼ ¾ ² ³ ⁿ ₂', Greek:'α β γ δ ε θ λ μ π ρ σ τ φ ω Γ Θ Λ Σ Φ Ω',
  Hindi:'। ॥ ॐ ऽ ० १ २ ३ ४ ५ ६ ७ ८ ९ ऋ ज्ञ क्ष त्र श्र ॅ ँ ं ः'
};
const TOOLBAR = ['undo','redo','|','block','font','size','|','bold','italic','underline','strike','color','mark','sub','sup','code','clear','|','left','center','right','justify','line','|','ul','ol','listStyle','todo','outdent','indent','|','link','image','table','quote','box','hr','page','char','tpl','|','find','source','full','help'];
const STYLES = /^(color|background-color|font-family|font-size|font-weight|font-style|text-decoration(-line)?|text-align|line-height|margin-left|width|list-style-type|vertical-align)$/;

/* Styles the written content needs wherever it is shown. Put them on your public pages too. */
const contentCSS = `
.re-content{font:17px/1.65 Hind,"Noto Sans Devanagari",Arial,sans-serif;color:#1b2130;overflow-wrap:break-word}
.re-content>*:first-child{margin-top:0}
.re-content p{margin:0 0 .8em}.re-content h1,.re-content h2,.re-content h3,.re-content h4{line-height:1.25;margin:1.25em 0 .45em;font-weight:600}
.re-content h1{font-size:2em}.re-content h2{font-size:1.5em}.re-content h3{font-size:1.22em}.re-content h4{font-size:1.05em}
.re-content ul,.re-content ol{margin:0 0 .8em;padding-left:1.7em}.re-content li{margin:.2em 0}.re-content li>ul,.re-content li>ol{margin:.2em 0}.re-content li>p{margin:0}
.re-content ul.re-todo{list-style:none;padding-left:1.9em}.re-content ul.re-todo>li{position:relative}
.re-content ul.re-todo>li::before{content:"";position:absolute;left:-1.7em;top:.3em;width:1em;height:1em;border:2px solid #56627a;border-radius:3px;cursor:pointer;box-sizing:border-box}
.re-content ul.re-todo>li[data-done]::before{background:#1f4e9e;border-color:#1f4e9e}
.re-content ul.re-todo>li[data-done]::after{content:"";position:absolute;left:-1.34em;top:.4em;width:.28em;height:.55em;border:solid #fff;border-width:0 2px 2px 0;transform:rotate(45deg);pointer-events:none}
.re-content a{color:#1a56b8;text-decoration:underline}
.re-content blockquote{margin:0 0 .9em;padding:.1em 0 .1em 1.1em;border-left:3px solid #9aa7bd;color:#414b60}.re-content blockquote>:last-child,.re-content .re-box>:last-child,.re-content td>:last-child{margin-bottom:0}
.re-content .re-box{margin:0 0 1em;padding:.8em 1em;border-radius:6px;background:#e6eefa}.re-content .re-box.re-tip{background:#e2f3e2}.re-content .re-box.re-warn{background:#fff0c9}.re-content .re-box.re-alert{background:#fbe0de}
.re-content code{font:.9em/1.5 Consolas,Menlo,monospace;background:#edf0f5;border-radius:3px;padding:.1em .3em}
.re-content pre{font:.88em/1.6 Consolas,Menlo,monospace;background:#edf0f5;border-radius:6px;padding:.9em 1em;margin:0 0 1em;white-space:pre-wrap;tab-size:2}
.re-content hr{border:0;border-top:1px solid #aab3c4;margin:1.5em 0}
.re-content .re-break{break-after:page;height:0;border-top:2px dashed #aab3c4;margin:1.8em 0}
.re-content table{border-collapse:collapse;width:100%;margin:0 0 1em}.re-content td,.re-content th{border:1px solid #b5bdcc;padding:.45em .6em;vertical-align:top;text-align:left;min-width:2em}.re-content th{background:#e9edf4;font-weight:600}
.re-content img{max-width:100%;height:auto}.re-content figure{margin:0 auto 1em;display:table;max-width:100%}.re-content figure img{display:block;width:100%}
.re-content figure.re-left{margin-left:0}.re-content figure.re-right{margin-right:0}.re-content figure.re-wrapl{float:left;margin:.3em 1.2em .6em 0}.re-content figure.re-wrapr{float:right;margin:.3em 0 .6em 1.2em}
.re-content figcaption{font-size:.88em;color:#56627a;text-align:center;padding:.4em 0}
@media print{.re-content .re-break{border:0;margin:0}}`;
const uiCSS = `
.re-ui{--r-bg:light-dark(#fff,#172136);--r-ink:light-dark(#1b2740,#e6ebf5);--r-mute:light-dark(#55617a,#a5b1c8);--r-line:light-dark(#cfd6e2,#33415e);--r-desk:light-dark(#dfe4ec,#0d1424);--r-on:light-dark(#14284b,#f0c75a);--r-onink:light-dark(#fff,#14284b);--r-hov:light-dark(#e8ecf3,#26334f);font:15px/1.4 Hind,"Noto Sans Devanagari",system-ui,sans-serif;color:var(--r-ink)}
.re-ui,.re-ui *{box-sizing:border-box}
.re-root{display:flex;flex-direction:column;height:100%;min-height:320px;background:var(--r-desk);position:relative;overflow:hidden}.re-root.re-full{position:fixed;inset:0;z-index:9000;height:auto}
.re-tools{display:flex;flex-wrap:wrap;gap:2px;padding:6px max(10px,env(safe-area-inset-left));background:var(--r-bg);border-bottom:1px solid var(--r-line);flex:none}
.re-sep{width:1px;background:var(--r-line);margin:5px 4px;flex:none}
.re-ui button{font:inherit;color:inherit;background:none;border:0;border-radius:5px;cursor:pointer;min-width:34px;height:34px;padding:0 7px;display:inline-flex;align-items:center;justify-content:center;gap:3px;flex:none}
.re-ui button:hover{background:var(--r-hov)}.re-ui button:focus-visible,.re-ui input:focus-visible,.re-ui textarea:focus-visible{outline:2px solid light-dark(#2f6fd0,#f0c75a);outline-offset:-1px}
.re-ui button[aria-pressed=true]{background:var(--r-on);color:var(--r-onink)}.re-ui button:disabled{opacity:.35;cursor:default;background:none}
.re-ui svg{width:19px;height:19px;fill:none;stroke:currentColor;stroke-width:1.8;stroke-linecap:round;stroke-linejoin:round;flex:none}
.re-ui button.re-dd{justify-content:space-between}.re-dd span{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.re-dd svg{width:14px;height:14px}
.re-dd[data-c=block] span{width:86px;text-align:left}.re-dd[data-c=font] span{width:82px;text-align:left}.re-dd[data-c=size] span{width:22px;text-align:left}
.re-ui button[data-c=color],.re-ui button[data-c=mark]{position:relative}.re-ink{position:absolute;left:9px;right:9px;bottom:4px;height:3px;border-radius:1px;background:#c5221f}
.re-ui button[data-c=listStyle]{min-width:20px;padding:0 2px}.re-ui button[data-c=listStyle] svg{width:14px}
.re-find{display:flex;flex-wrap:wrap;gap:6px;align-items:center;padding:8px 12px;background:var(--r-bg);border-bottom:1px solid var(--r-line);flex:none}.re-find[hidden]{display:none}.re-find input[type=text]{width:180px;flex:0 1 180px}.re-find output{min-width:62px;color:var(--r-mute);font-variant-numeric:tabular-nums}
.re-ui input[type=text],.re-ui input[type=url],.re-ui input[type=number]{font:16px/1.3 inherit;font-family:inherit;color:inherit;background:light-dark(#fff,#0d1424);border:1px solid light-dark(#8d99b0,#5a6b8f);border-radius:5px;height:36px;padding:0 9px;min-width:0}
.re-ui button.re-go{background:var(--r-on);color:var(--r-onink);padding:0 14px}.re-ui button.re-go:hover{opacity:.88}.re-ui button.re-txt{padding:0 10px;border:1px solid var(--r-line)}
.re-scroll{flex:1;min-height:0;overflow:auto;padding:28px 16px 60px;color-scheme:light}
.re-paper{background:#fff;max-width:860px;min-height:100%;margin:0 auto;padding:clamp(20px,7%,68px);box-shadow:0 1px 4px #0b152c40;outline:0;caret-color:#14284b}
.re-paper::after{content:"";display:block;clear:both}
.re-paper.re-empty>p:first-child::before{content:attr(data-ph);color:#6b7588;float:left;height:0;pointer-events:none}
.re-paper ::selection{background:#bcd3f6}.re-paper figure{cursor:default}.re-paper figcaption{cursor:text}.re-paper figcaption:empty::before{content:"Add a caption";color:#6b7588}
.re-src{flex:1;min-height:0;width:100%;resize:none;border:0;padding:20px;font:14px/1.6 Consolas,Menlo,monospace;background:light-dark(#fff,#0d1424);color:inherit}
.re-status{display:flex;gap:16px;padding:5px max(12px,env(safe-area-inset-left)) max(5px,env(safe-area-inset-bottom));background:var(--r-bg);border-top:1px solid var(--r-line);color:var(--r-mute);font-size:13px;flex:none;white-space:nowrap}.re-status span:first-child{flex:1;overflow:hidden;text-overflow:ellipsis;min-width:0}
.re-pop,.re-bar{position:fixed;z-index:9100;background:var(--r-bg);border:1px solid var(--r-line);border-radius:8px;box-shadow:0 8px 28px #0b152c40}
.re-pop{padding:8px;max-width:calc(100vw - 16px);max-height:min(430px,calc(100vh - 16px));overflow:auto}.re-pop button.re-it{display:flex;width:100%;justify-content:flex-start;height:auto;min-height:36px;padding:5px 12px;text-align:left}
.re-pop form{display:grid;gap:10px;width:min(320px,calc(100vw - 40px));padding:6px}.re-pop label{display:grid;gap:4px;font-size:14px}.re-pop label.re-ck{display:flex;align-items:center;gap:8px;min-height:30px}.re-row{display:flex;gap:8px;flex-wrap:wrap;align-items:center}.re-pop h4{margin:8px 6px 4px;font-size:13px;font-weight:600;color:var(--r-mute)}.re-err{color:light-dark(#b3201c,#ff9d96);margin:0;font-size:14px}
.re-sw{display:grid;grid-template-columns:repeat(6,32px);gap:5px;padding:4px}.re-ui .re-sw button{min-width:0;width:32px;height:32px;padding:0;border:1px solid light-dark(#8d99b0,#5a6b8f);background:var(--c)}
.re-ch{display:grid;grid-template-columns:repeat(9,34px)}.re-ui .re-ch button{padding:0;font-size:18px}
.re-gr{display:grid;grid-template-columns:repeat(10,24px);gap:3px;padding:4px;touch-action:none}.re-ui .re-gr button{min-width:0;width:24px;height:24px;border:1px solid var(--r-line);border-radius:2px;padding:0}.re-ui .re-gr button.on{background:light-dark(#9dbbe8,#a98c3d);border-color:transparent}
.re-bar{display:flex;flex-wrap:wrap;gap:1px;padding:4px;max-width:calc(100vw - 16px);z-index:9050}.re-bar[hidden],.re-sel[hidden]{display:none}.re-bar a{color:light-dark(#1a56b8,#9cc4ff);padding:6px 8px;max-width:230px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.re-clip{position:fixed;inset:0;pointer-events:none;z-index:9040;overflow:hidden}.re-sel{position:absolute;outline:2px solid #2f6fd0}.re-sel i{position:absolute;right:-9px;bottom:-9px;width:18px;height:18px;background:#2f6fd0;border:2px solid #fff;border-radius:50%;pointer-events:auto;cursor:nwse-resize;touch-action:none}
.re-keys{display:grid;grid-template-columns:auto 1fr;gap:5px 18px;padding:8px;font-size:14px}.re-keys b{font-weight:600;white-space:nowrap}
::highlight(re-hit){background:#ffe27a;color:#1b2130}::highlight(re-cur){background:#e8710a;color:#fff}
@media(max-width:720px){.re-tools{flex-wrap:nowrap;overflow-x:auto;padding-block:4px}.re-tools button{min-width:42px;height:44px}.re-scroll{padding:10px 8px 50px}.re-status .re-min{display:none}}`;

const unwrap = e => e.replaceWith(...e.childNodes);
const mk = (html) => { const t = document.createElement('template'); t.innerHTML = html; return t.content; };
const hex = c => { const m = /rgba?\((\d+), ?(\d+), ?(\d+)(?:, ?([\d.]+))?/.exec(c || ''); return m ? (m[4] === '0' ? '' : '#' + [1,2,3].map(i => (+m[i]).toString(16).padStart(2,'0')).join('')) : c || ''; };
const safeUrl = u => { u = u.trim(); if (!u) return ''; if (/^(https?:|mailto:|tel:|#|\/)/i.test(u)) return u; if (/^[a-z][\w+.-]*:/i.test(u) && !/^[\w.-]+:\d+/.test(u)) return ''; if (/^[^\s@]+@[^\s@]+\.\w+$/.test(u)) return 'mailto:' + u; return 'https://' + u; };

/* ---------- cleaning ---------- */
function msoLists(root) {
  const re = /mso-list:\s*l\d+\s+level(\d+)/i; let stack = [];
  for (const p of [...root.querySelectorAll('p,h1,h2,h3')]) {
    const m = re.exec(p.getAttribute('style') || ''); if (!m) { stack = []; continue; }
    const lvl = +m[1]; let mark = '';
    p.querySelectorAll('[style*="mso-list"]').forEach(s => { mark += s.textContent; s.remove(); });
    if (!mark) { const t = p.firstChild, mm = t && /^\s*([·•o§-]|\w{1,3}[.)])\s+/.exec(p.textContent); if (mm && t.nodeType === 3) { mark = mm[1]; t.data = t.data.slice(mm[0].length); } }
    const tag = /^\s*\(?\w{1,4}[.)]/.test(mark) ? 'ol' : 'ul', li = h('li'); li.append(...p.childNodes);
    const el = p.previousElementSibling;
    if (stack.length && stack[0].list !== el) stack = [];
    while (stack.length && stack[stack.length-1].lvl > lvl) stack.pop();
    let top = stack[stack.length-1];
    if (!top) { const l = h(tag); p.replaceWith(l); stack.push(top = {lvl, list:l}); }
    else { p.remove(); if (top.lvl < lvl) { const l = h(tag); (top.list.lastElementChild || top.list).append(l); stack.push(top = {lvl, list:l}); } }
    top.list.append(li);
  }
}
function clean(html, paste) {
  let root;
  if (window.DOMPurify) root = DOMPurify.sanitize(html, {RETURN_DOM:true, ADD_ATTR:['target'], FORBID_TAGS:['style','form','input','button','textarea','select','option','svg','math','audio','video','iframe'], FORBID_ATTR:['id','name','contenteditable']});
  else { root = document.createElement('body'); const d = new DOMParser().parseFromString(html, 'text/html'); d.body.innerText.split(/\n+/).forEach(t => root.append(h('p', {}, t))); }
  if (paste) msoLists(root);
  for (const e of [...root.querySelectorAll('*')]) {
    if (/^(FONT|CENTER|O:P|LABEL|ARTICLE|SECTION|MAIN|HEADER|FOOTER|NAV|ASIDE)$/.test(e.tagName)) { if (e.tagName === 'FONT' && !paste) { const s = h('span'); if (e.color) s.style.color = e.color; if (e.face) s.style.fontFamily = e.face; s.append(...e.childNodes); e.replaceWith(s); } else unwrap(e); continue; }
    if (e.hasAttribute('style')) {
      const keep = []; const st = e.style, flat = /^(normal|400)$/.test(st.fontWeight), bold = /^(bold|[6-9]00)/.test(st.fontWeight), ital = st.fontStyle === 'italic';
      for (const p of st) {
        const v = st.getPropertyValue(p);
        if (!STYLES.test(p) || /^(initial|inherit|normal|auto|unset)$/.test(v)) continue;
        if (paste && (/^(font-|line-height|margin-left|vertical)/.test(p) || p === 'width' || p === 'color' && /^(#000|black|windowtext|rgb\((\d{1,2}, ?){2}\d{1,2}\))/.test(v) || p === 'background-color' && /^(white|transparent|rgb\(255, 255, 255\)|rgba\(0, 0, 0, 0\))/.test(v) || p === 'text-align' && v === 'start')) continue;
        keep.push(p + ':' + v);
      }
      if (keep.length) e.setAttribute('style', keep.join(';')); else e.removeAttribute('style');
      if (paste && e.tagName === 'SPAN') { if (bold) { const b = h('strong'); b.append(...e.childNodes); e.append(b); } if (ital) { const i = h('em'); i.append(...e.childNodes); e.append(i); } }
      if (e.tagName === 'B' && flat) { unwrap(e); continue; }
    }
    const cls = [...e.classList].filter(c => /^re-(todo|box|tip|warn|alert|break|left|right|wrapl|wrapr)$/.test(c)); cls.length ? e.className = cls.join(' ') : e.removeAttribute('class');
    for (const a of [...e.attributes]) if (!/^(style|class|href|src|alt|title|target|rel|colspan|rowspan|start|data-done)$/.test(a.name)) e.removeAttribute(a.name);
    if (e.tagName === 'A') { if (!e.hasAttribute('href')) { unwrap(e); continue; } if (e.target === '_blank') e.rel = 'noopener noreferrer'; }
    if (e.tagName === 'IMG' && !/^(https?:|data:image\/|blob:|\/)/.test(e.getAttribute('src') || '')) { e.remove(); continue; }
    if (e.tagName === 'SPAN' && !e.attributes.length) unwrap(e);
  }
  for (const d of [...root.querySelectorAll('div')]) if (!/re-(box|break)/.test(d.className)) { if (d.querySelector('p,div,ul,ol,table,h1,h2,h3,h4,pre,blockquote,figure')) unwrap(d); else { const p = h('p'); if (d.style.textAlign) p.style.textAlign = d.style.textAlign; p.append(...d.childNodes); d.replaceWith(p); } }
  const w = document.createTreeWalker(root, 4), dead = [];
  while (w.nextNode()) { const n = w.currentNode; if (!/[^\s]/.test(n.data) && !n.data.includes('\u00a0') && n.data.includes('\n') && !n.parentElement.closest('pre') && /^(BODY|UL|OL|TABLE|THEAD|TBODY|TR|BLOCKQUOTE|FIGURE|DIV)$/.test(n.parentElement.tagName)) dead.push(n); }
  dead.forEach(n => n.remove());
  return root;
}

/* ---------- table grid ---------- */
function gridOf(t) {
  const g = []; [...t.rows].forEach((tr, r) => { g[r] ??= []; let c = 0; for (const cell of tr.cells) { while (g[r][c]) c++; for (let i = 0; i < cell.rowSpan; i++) for (let j = 0; j < cell.colSpan; j++) if (r + i < t.rows.length) (g[r+i] ??= [])[c+j] = cell; c += cell.colSpan; } }); return g;
}
const posOf = (g, cell) => { for (let r = 0; r < g.length; r++) { const c = g[r].indexOf(cell); if (c >= 0) return [r, c]; } };
const newCell = like => h(like?.tagName === 'TH' ? 'th' : 'td', {html:'<br>'});
const putCell = (g, t, r, c, cell) => { const tr = t.rows[r]; let ref = null; for (let k = c; k < (g[r]?.length || 0); k++) { const x = g[r][k]; if (x && x.parentNode === tr) { ref = x; break; } } tr.insertBefore(cell, ref); };
const TABLE = {
  row(t, at) { const g = gridOf(t), n = Math.max(...g.map(r => r.length)), tr = h('tr'), seen = new Set; for (let c = 0; c < n; c++) { const a = g[at-1]?.[c], b = g[at]?.[c]; if (a && a === b) { if (!seen.has(a)) { a.rowSpan++; seen.add(a); } } else tr.append(newCell()); } const ref = t.rows[at]; ref ? ref.before(tr) : t.rows[t.rows.length-1].after(tr); return tr; },
  col(t, at) { const g = gridOf(t), seen = new Set; g.forEach((row, r) => { const a = row[at-1], b = row[at]; if (a && a === b) { if (!seen.has(a)) { a.colSpan++; seen.add(a); } } else putCell(g, t, r, at, newCell(b || a)); }); t.querySelectorAll('td,th').forEach(c => c.style.width = ''); },
  delRow(t, r) { const g = gridOf(t); new Set(g[r]).forEach(cell => { if (cell.rowSpan > 1) { const own = cell.parentNode === t.rows[r]; cell.rowSpan--; if (own) putCell(g, t, r+1, g[r].indexOf(cell), cell); } }); t.rows[r].remove(); },
  delCol(t, c) { const g = gridOf(t); new Set(g.map(r => r[c]).filter(Boolean)).forEach(cell => cell.colSpan > 1 ? cell.colSpan-- : cell.remove()); [...t.rows].forEach(r => r.cells.length || r.remove()); },
  merge(t, a, b) {
    const g = gridOf(t); let r0 = 1e9, c0 = 1e9, r1 = -1, c1 = -1; const grow = x => g.forEach((row, r) => row.forEach((y, c) => { if (x === y) { r0 = Math.min(r0, r); r1 = Math.max(r1, r); c0 = Math.min(c0, c); c1 = Math.max(c1, c); } }));
    grow(a); grow(b); for (let old = ''; old !== (old = [r0,r1,c0,c1].join());) for (let r = r0; r <= r1; r++) for (let c = c0; c <= c1; c++) g[r][c] && grow(g[r][c]);
    const m = g[r0][c0]; const cells = new Set; for (let r = r0; r <= r1; r++) for (let c = c0; c <= c1; c++) g[r][c] && cells.add(g[r][c]); cells.delete(m);
    cells.forEach(x => { if (x.textContent.trim() || x.querySelector('img')) { if (!m.textContent.trim() && !m.querySelector('img')) m.textContent = ''; else m.append(h('br')); m.append(...x.childNodes); } x.remove(); });
    m.colSpan = c1 - c0 + 1; m.rowSpan = r1 - r0 + 1; m.style.width = ''; return m;
  },
  split(t, cell) { const g = gridOf(t), [r, c] = posOf(g, cell), R = cell.rowSpan, C = cell.colSpan; cell.rowSpan = cell.colSpan = 1; for (let i = 0; i < R; i++) for (let j = C - 1; j >= 0; j--) if (i || j) { const n = newCell(cell); if (!i) cell.after(n); else putCell(g.map(x => x.map(y => y === cell ? null : y)), t, r+i, c, n); } }
};

class Editor {
  constructor(target, o = {}) {
    this.o = o; this.target = typeof target === 'string' ? document.querySelector(target) : target;
    if (!document.getElementById('re-css')) document.head.append(h('style', {id:'re-css'}, uiCSS + contentCSS));
    this.hist = []; this.at = -1; this.off = [];
    const host = this.target;
    this.tools = h('div', {class:'re-tools', role:'toolbar', 'aria-label':'Formatting'});
    this.body = h('div', {class:'re-paper re-content', contenteditable: o.readOnly ? 'false' : 'true', role:'textbox', 'aria-multiline':'true', 'aria-label':o.label || 'Document text', spellcheck:'true'});
    this.scroll = h('div', {class:'re-scroll'}, this.body);
    this.src = h('textarea', {class:'re-src', 'aria-label':'HTML source', spellcheck:'false', hidden:''}); this.src.hidden = true; this.src.style.display = 'none';
    this.path = h('span'); this.count = h('span'); this.chars = h('span', {class:'re-min'}); this.mins = h('span', {class:'re-min'});
    this.bar = h('div', {class:'re-bar', hidden:''}); this.sel = h('div', {class:'re-sel', hidden:''}, h('i')); this.clip = h('div', {class:'re-clip'}, this.sel);
    this.root = h('div', {class:'re-ui re-root'}, this.tools, this.mkFind(), this.scroll, this.src, h('div', {class:'re-status'}, this.path, this.mins, this.chars, this.count), this.clip, this.bar);
    host.replaceChildren(this.root);
    this.mkTools(); if (o.readOnly) this.tools.style.display = 'none';
    try { document.execCommand('defaultParagraphSeparator', false, 'p'); } catch {}
    this.events(); this.load(o.html || ''); this.hist = []; this.at = -1; this.commit(true); this.refresh();
  }
  on(t, ev, fn, opt) { t.addEventListener(ev, fn, opt); this.off.push(() => t.removeEventListener(ev, fn, opt)); }

  /* ----- data ----- */
  load(html) { this.pick(null); const r = clean(html); this.body.replaceChildren(...r.childNodes); this.normalize(); this.range = null; }
  setData(html) { this.load(html); this.commit(); this.refresh(); }
  getData() {
    const c = this.body.cloneNode(true);
    c.querySelectorAll('[contenteditable]').forEach(e => e.removeAttribute('contenteditable')); c.querySelectorAll('[data-ph]').forEach(e => e.removeAttribute('data-ph'));
    c.querySelectorAll('figcaption').forEach(e => e.textContent.trim() || e.remove());
    for (const [a, b] of [['b','strong'],['i','em'],['strike','s']]) c.querySelectorAll(a).forEach(e => { const n = h(b); for (const t of e.attributes) n.setAttribute(t.name, t.value); n.append(...e.childNodes); e.replaceWith(n); });
    c.querySelectorAll('[style=""],[class=""]').forEach(e => { e.getAttribute('style') || e.removeAttribute('style'); e.getAttribute('class') || e.removeAttribute('class'); });
    c.querySelectorAll('[colspan="1"]').forEach(e => e.removeAttribute('colspan')); c.querySelectorAll('[rowspan="1"]').forEach(e => e.removeAttribute('rowspan'));
    const l = c.lastElementChild; if (l?.tagName === 'P' && !l.textContent.trim() && !l.querySelector('img')) l.remove();
    return c.innerHTML.replace(/\u200b/g, '');
  }
  getText() { return this.body.innerText.replace(/\u200b/g, ''); }
  focus() { this.body.focus(); }
  destroy() { clearTimeout(this.timer); this.off.forEach(f => f()); CSS.highlights?.delete('re-hit'); CSS.highlights?.delete('re-cur'); this.root.remove(); }

  /* ----- history ----- */
  pathOf(n, o) { const p = []; while (n !== this.body) { if (!n.parentNode) return null; p.unshift([...n.parentNode.childNodes].indexOf(n)); n = n.parentNode; } return [p, o]; }
  selNow() { const r = this.range; if (!r || !this.body.contains(r.startContainer)) return null; const a = this.pathOf(r.startContainer, r.startOffset), b = this.pathOf(r.endContainer, r.endOffset); return a && b && [a, b]; }
  commit(quiet) {
    clearTimeout(this.timer); this.timer = 0; this.grab();
    const html = this.body.innerHTML, cur = this.hist[this.at];
    if (cur?.html === html) { cur.sel = this.selNow() || cur.sel; return; }
    this.hist.length = this.at + 1; this.hist.push({html, sel:this.selNow()}); let size = 0, i = this.hist.length; while (i-- && (size += this.hist[i].html.length) < 4e7 && this.hist.length - i < 200); if (i > 0) this.hist.splice(0, i);
    this.at = this.hist.length - 1; if (!quiet) this.o.onChange?.(this.getData(), this);
  }
  go(d) { if (this.timer) this.commit(); const s = this.hist[this.at + d]; if (!s) return; this.at += d; this.pick(null); this.body.innerHTML = s.html; if (s.sel) { const f = ([p, o]) => { let n = this.body; for (const i of p) n = n.childNodes[i] || n; return [n, Math.min(o, n.nodeType === 3 ? n.length : n.childNodes.length)]; }; const r = document.createRange(); r.setStart(...f(s.sel[0])); r.setEnd(...f(s.sel[1])); this.range = r; this.restore(); } this.o.onChange?.(this.getData(), this); this.refresh(); }

  /* ----- selection ----- */
  grab() { const s = getSelection(); if (s.rangeCount && this.body.contains(s.anchorNode) && this.body.contains(s.focusNode)) this.range = s.getRangeAt(0).cloneRange(); }
  restore() { this.body.focus({preventScroll:true}); const s = getSelection(); if (!this.range || !this.body.contains(this.range.startContainer)) { const r = document.createRange(); r.selectNodeContents(this.body.lastElementChild || this.body); r.collapse(false); this.range = r; } s.removeAllRanges(); s.addRange(this.range); }
  caret(n, end) { const r = document.createRange(); r.selectNodeContents(n); r.collapse(!end); this.range = r; this.restore(); }
  el() { const r = this.range; if (!r) return null; let n = r.startContainer; if (n.nodeType === 1 && !r.collapsed && n.childNodes[r.startOffset]?.nodeType === 1) n = n.childNodes[r.startOffset]; n = n.nodeType === 1 ? n : n.parentElement; return n && this.body.contains(n) ? n : null; }
  up(sel) { const e = this.el()?.closest(sel); return e && e !== this.body && this.body.contains(e) ? e : null; }
  keep(fn) { this.grab(); const r = this.range, s = r && [r.startContainer, r.startOffset, r.endContainer, r.endOffset], map = new Map; fn(map); if (s) { const m = n => map.get(n) || n, a = m(s[0]), b = m(s[2]); if (this.body.contains(a) && this.body.contains(b)) { const q = document.createRange(), L = (n, o) => Math.min(o, n.nodeType === 3 ? n.length : n.childNodes.length); q.setStart(a, L(a, s[1])); q.setEnd(b, L(b, s[3])); this.range = q; this.restore(); } } }
  blocks() {
    const r = this.range; if (!r) return [];
    let out = [...this.body.querySelectorAll(BLOCK)].filter(b => r.intersectsNode(b) && !b.matches('.re-break') && (b.tagName === 'LI' || !b.querySelector('p,h1,h2,h3,h4,h5,h6,li,pre,blockquote,td')));
    if (!r.collapsed && out.length > 1 && r.endOffset === 0) { const l = out[out.length-1]; let n = r.endContainer, first = l.contains(n); while (first && n !== l) { if (n.previousSibling) first = false; n = n.parentNode; } if (first) out.pop(); }
    if (r.collapsed && out.length > 1) { const near = this.el()?.closest(BLOCK); out = out.filter(b => b === near || b.contains(r.startContainer)).slice(-1); }
    else if (!r.collapsed) out = out.filter(b => b.tagName !== 'LI' || [...b.childNodes].some(n => !/^(UL|OL)$/.test(n.tagName) && r.intersectsNode(n)));
    return out;
  }
  host() { return this.up('td,th,.re-box,blockquote') || this.body; }
  tops() { const H = this.host(), r = this.range; return [...H.childNodes].filter(n => r.intersectsNode(n)); }

  run(fn) { if (this.o.readOnly) return; if (this.timer) this.commit(); this.restore(); fn(); this.normalize(); this.commit(); this.refresh(); }
  ex(c, v, css = false) { document.execCommand('styleWithCSS', false, css); document.execCommand(c, false, v); this.grab(); }
  normalize() {
    const B = this.body;
    const messy = [...B.childNodes].some(n => n.nodeType === 3 || /^(SPAN|B|I|U|S|A|BR|STRONG|EM|CODE|FONT|IMG|SUB|SUP|MARK)$/.test(n.tagName)) || B.querySelector('p>ul,p>ol,p>table,p>figure,p>p,p>h1,p>h2,ul>ul,ul>ol,ol>ul,ol>ol') || B.querySelector('font');
    const work = map => {
      let p = null;
      for (const n of [...B.childNodes]) {
        if (n.nodeType === 8) { n.remove(); continue; }
        if (n.nodeType === 3 && !n.data.trim()) { if (p) p.append(n); else n.remove(); continue; }
        if (n.nodeType === 3 || /^(SPAN|B|I|U|S|A|BR|STRONG|EM|CODE|FONT|IMG|SUB|SUP|MARK)$/.test(n.tagName)) { if (!p) { p = h('p'); n.before(p); } p.append(n); if (n.tagName === 'BR' && p.childNodes.length > 1) { p = null; } } else p = null;
      }
      B.querySelectorAll('p>ul,p>ol,p>table,p>figure,p>p,p>h1,p>h2').forEach(x => { const q = x.parentNode; if (q?.tagName !== 'P') return; const tail = h('p'); while (x.nextSibling) tail.append(x.nextSibling); q.after(x); if (tail.textContent.trim()) x.after(tail); if (!q.textContent.trim() && !q.querySelector('img')) q.remove(); });
      B.querySelectorAll('ul>ul,ul>ol,ol>ul,ol>ol').forEach(x => { const prev = x.previousElementSibling; if (prev?.tagName === 'LI') prev.append(x); else { const li = h('li'); x.before(li); li.append(x); } });
      B.querySelectorAll('font').forEach(f => { const s = h('span'); if (f.size === '7') s.style.fontSize = this._size || ''; if (f.color) s.style.color = f.color; if (f.face) s.style.fontFamily = f.face; s.append(...f.childNodes); map.set(f, s); if (s.style.fontSize || f.size) s.querySelectorAll('[style*="font-size"]').forEach(k => k.style.fontSize = ''); s.getAttribute('style') ? f.replaceWith(s) : f.replaceWith(...s.childNodes); });
    };
    if (messy) { if (getSelection().rangeCount && B.contains(getSelection().anchorNode)) this.keep(work); else work(new Map); }
    B.querySelectorAll('img').forEach(i => { const p = i.parentElement; if (p.closest('figure')) return; if (p.tagName === 'P' && p.parentElement && p.childNodes.length === 1) { const f = h('figure'); if (i.style.width) { f.style.width = i.style.width; i.style.width = ''; } p.replaceWith(f); f.append(i); } });
    B.querySelectorAll('figure').forEach(f => { if (!f.querySelector('img,table')) return void f.remove(); if (f.querySelector('table')) return void unwrap(f); f.contentEditable = 'false'; let c = f.querySelector('figcaption'); if (!c) f.append(c = h('figcaption')); c.contentEditable = 'true'; });
    B.querySelectorAll('.re-break,hr').forEach(e => e.contentEditable = 'false');
    B.querySelectorAll('td,th,li,p,h1,h2,h3,h4').forEach(e => { if (!e.firstChild) e.append(h('br')); });
    B.querySelectorAll('p,li,h1,h2,h3,h4,td,th').forEach(e => { const b = e.lastChild; if (b?.nodeName === 'BR' && b.previousSibling && b.previousSibling.nodeName !== 'BR' && !/\n$/.test(b.previousSibling.data || '') && e.textContent.trim()) b.remove(); });
    const l = B.lastElementChild; if (!l || !/^(P|H[1-6]|UL|OL)$/.test(l.tagName)) B.append(h('p', {html:'<br>'}));
    this.empty();
  }
  empty() { const B = this.body, f = B.firstElementChild, e = B.childElementCount === 1 && f.tagName === 'P' && !B.textContent.replace(/\u200b/g, '') && !B.querySelector('img'); B.classList.toggle('re-empty', e); B.querySelectorAll('[data-ph]').forEach(x => x === f && e || x.removeAttribute('data-ph')); if (e && f.dataset.ph == null) f.dataset.ph = this.o.placeholder ?? 'Start writing, or paste from Word'; }

  /* ----- commands ----- */
  rename(el, tag, map) {
    const n = h(tag); if (el.style.textAlign) n.style.textAlign = el.style.textAlign;
    if (/^(TD|TH|FIGCAPTION|DIV)$/.test(el.tagName)) { n.append(...el.childNodes); el.append(n); map.set(el, n); return n; }
    n.append(...el.childNodes);
    if (tag === 'pre') n.querySelectorAll('br').forEach((b, i, a) => b === n.lastChild ? 0 : b.replaceWith('\n'));
    if (el.tagName === 'PRE') { const w = document.createTreeWalker(n, 4), ts = []; while (w.nextNode()) ts.push(w.currentNode); ts.forEach(t => { const i = t.data.split('\n'); if (i.length > 1) { const f = document.createDocumentFragment(); i.forEach((x, k) => { if (k) f.append(h('br')); f.append(x); }); t.replaceWith(f); } }); }
    el.replaceWith(n); map.set(el, n); return n;
  }
  setBlock(tag) { this.run(() => this.keep(map => { const bs = this.blocks().filter(b => b.tagName !== 'FIGCAPTION'); const all = bs.every(b => b.tagName === tag.toUpperCase()); let prev; bs.forEach(b => { if (b.tagName === 'LI') { const d = [...b.childNodes].filter(n => !/^(UL|OL)$/.test(n.tagName)); if (tag !== 'p' && tag !== 'pre') { const q = h(tag); b.prepend(q); q.append(...d); } return; } const n = this.rename(b, all ? 'p' : tag, map); if (tag === 'pre' && !all) { if (prev && n.previousSibling === prev) { prev.append('\n', ...n.childNodes); map.set(b, prev); n.remove(); } else prev = n; } }); })); }
  wrap(make, sel) { this.run(() => { const q = this.up(sel); this.keep(() => { if (q) return unwrap(q); const t = this.tops(); if (!t.length) return; const w = make(); t[0].before(w); w.append(...t); if (w.contains(this.host())) return; }); }); }
  box(kind) { const b = this.up('.re-box'); if (b) this.run(() => { if (kind === '') this.keep(() => unwrap(b)); else b.className = 're-box ' + kind; }); else if (kind !== '') this.wrap(() => h('div', {class:('re-box ' + kind).trim()}), '.re-box'); }
  style(prop, val) { this.run(() => { if (prop === 'size') { this._size = val ? val + 'px' : ''; this.ex('fontSize', 7); if (!this.range.collapsed) this.normalize(); } else if (prop === 'mark') { this.ex('hiliteColor', val || 'transparent', true); if (!val) this.body.querySelectorAll('[style*="transparent"]').forEach(e => { e.style.backgroundColor = ''; }); } else if (prop === 'font') this.ex('fontName', val || 'Hind', true); else this.ex('foreColor', val || '#1b2130', true); }); }
  blockStyle(p, v) { this.run(() => this.blocks().forEach(b => { b.style[p] = v; b.getAttribute('style') || b.removeAttribute('style'); })); }
  list(kind, style) {
    this.run(() => { const cur = this.up('ul,ol'), todo = cur?.classList.contains('re-todo'), is = !cur ? '' : cur.tagName === 'OL' ? 'ol' : todo ? 'todo' : 'ul';
      if (style == null && is === kind) return this.unlist(true);
      if (is === 'ul' && kind === 'todo') cur.classList.add('re-todo'); else if (is === 'todo' && kind === 'ul') { cur.removeAttribute('class'); cur.querySelectorAll(':scope>li').forEach(l => l.removeAttribute('data-done')); }
      else if (is !== kind) { this.keep(map => this.blocks().forEach(b => { if (/^(H\d|PRE)$/.test(b.tagName)) this.rename(b, 'p', map); })); if (todo) cur.removeAttribute('class'); this.ex(kind === 'ol' ? 'insertOrderedList' : 'insertUnorderedList'); this.normalize(); this.grab(); const n = this.up('ul,ol'); if (kind === 'todo') n?.classList.add('re-todo'); else if (n) n.classList.remove('re-todo'); }
      if (style != null) { const n = this.up('ul,ol'); if (n) n.style.listStyleType = style; } });
  }
  unlist(all) { // move items out one level; at the top level (or with all) they become paragraphs
    const pick = new Set(this.blocks().map(b => b.closest('li')).filter(Boolean)), lis = [...pick].filter(l => { for (let p = l.parentElement.closest('li'); p; p = p.parentElement.closest('li')) if (pick.has(p)) return false; return true; });
    this.keep(map => lis.reverse().forEach(l => {
      const L = l.parentNode, up = L.parentElement.closest('li'); const rest = []; for (let n = l.nextElementSibling; n; n = n.nextElementSibling) rest.push(n);
      if (up && !all) { if (rest.length) { let sub = l.lastElementChild; if (!sub || !/^(UL|OL)$/.test(sub.tagName)) { sub = L.cloneNode(false); l.append(sub); } sub.append(...rest); } up.after(l); }
      else { const T = L.cloneNode(false), subs = [...l.children].filter(c => /^(UL|OL)$/.test(c.tagName)); T.append(...rest); const out = []; let p = null; for (const n of [...l.childNodes]) { if (subs.includes(n)) { out.push(n); p = null; } else if (/^(P|H[1-6]|PRE|TABLE|FIGURE|BLOCKQUOTE)$/.test(n.tagName)) { out.push(n); p = null; } else { if (!p) { p = h('p'); out.push(p); if (l.style.textAlign) p.style.textAlign = l.style.textAlign; map.has(l) || map.set(l, p); } p.append(n); } } if (up) { const br = h('br'); up.insertBefore(br, L); const q = out.filter(x => x.tagName === 'P'); L.before(...out.flatMap(x => q.includes(x) ? [...x.childNodes] : [x])); } else L.after(...out); l.remove(); if (T.childNodes.length) (up ? L : out[out.length-1]).after(T); }
      if (!L.childNodes.length) L.remove();
    }));
  }
  indent(d) { this.run(() => { const li = this.up('li'); if (li) { if (d < 0) return this.unlist(); const s = this.blocks().map(b => b.closest('li')).filter(Boolean), set = new Set(s); this.keep(() => set.forEach(l => { for (let p = l.parentElement?.closest('li'); p; p = p.parentElement.closest('li')) if (set.has(p)) return; const pv = l.previousElementSibling; if (!pv) return; let sub = pv.lastElementChild; if (!sub || !/^(UL|OL)$/.test(sub.tagName)) { sub = h(l.parentNode.tagName); sub.className = l.parentNode.className; sub.className || sub.removeAttribute('class'); pv.append(sub); } sub.append(l); })); } else this.blocks().forEach(b => { if (/^T[DH]$/.test(b.tagName)) return; const v = Math.max(0, (parseFloat(b.style.marginLeft) || 0) + d * 2); b.style.marginLeft = v ? v + 'em' : ''; b.getAttribute('style') || b.removeAttribute('style'); }); }); }
  code() { this.run(() => { const c = this.up('code'); if (c) return this.keep(() => unwrap(c)); const r = this.range; if (r.collapsed || this.blocks().length > 1) return; const k = h('code'); k.append(r.extractContents()); k.querySelectorAll('code').forEach(unwrap); r.insertNode(k); const q = document.createRange(); q.selectNodeContents(k); this.range = q; this.restore(); }); }
  clear() { this.run(() => { this.ex('removeFormat'); this.keep(() => { const r = this.range; this.body.querySelectorAll('code,span,mark').forEach(e => r.intersectsNode(e) && !e.closest('pre') && unwrap(e)); this.blocks().forEach(b => b.removeAttribute('style')); }); }); }
  insert(node, into) { // block-level insert after the current block
    this.run(() => { const H = this.host(), r = this.range; r.deleteContents(); let b = r.startContainer; if (b === H) b = H.childNodes[r.startOffset] || H.lastChild; else while (b && b.parentNode !== H) b = b.parentNode; const nodes = node.nodeType === 11 ? [...node.childNodes] : [node]; const last = nodes[nodes.length-1];
      if (b?.nodeType === 1 && b.tagName === 'P' && !b.textContent.replace(/\u200b/g, '').trim() && !b.querySelector('img')) b.replaceWith(...nodes); else if (b) b.after(...nodes); else H.append(...nodes);
      let n = last.nextElementSibling; if (!n && !into) { n = h('p', {html:'<br>'}); last.after(n); } this.caret(into || n); });
  }
  table(r, c, head) { let rows = ''; for (let i = 0; i < r; i++) rows += '<tr>' + (head && !i ? '<th><br></th>' : '<td><br></td>').repeat(c) + '</tr>'; const t = mk(`<table><tbody>${rows}</tbody></table>`).firstChild; this.insert(t, t.rows[0].cells[0]); }
  async files(list, at) {
    for (const f of list) { if (!f.type.startsWith('image/')) continue; let url; try { url = this.o.uploadImage ? await this.o.uploadImage(f) : await this.shrink(f); } catch { this.note('That image could not be added.'); continue; } if (at) { this.range = at; at = null; } this.image(url, f.name.replace(/\.\w+$/, '')); }
  }
  async shrink(f) { const raw = await new Promise((y, n) => { const r = new FileReader; r.onload = () => y(r.result); r.onerror = n; r.readAsDataURL(f); }); const im = new Image; im.src = raw; await im.decode(); const M = this.o.maxImage || 1400, k = Math.min(1, M / Math.max(im.naturalWidth, im.naturalHeight)); if (f.type === 'image/gif' || f.type === 'image/svg+xml' || k === 1 && f.size < 4e5) return raw; const c = h('canvas', {width:Math.round(im.naturalWidth*k), height:Math.round(im.naturalHeight*k)}); const x = c.getContext('2d'); if (f.type !== 'image/png') { x.fillStyle = '#fff'; x.fillRect(0,0,c.width,c.height); } x.drawImage(im, 0, 0, c.width, c.height); return c.toDataURL(f.type === 'image/png' ? 'image/png' : 'image/jpeg', .86); }
  image(src, alt = '') { const i = h('img', {src, alt}), f = h('figure', {}, i); i.onload = () => { i.onload = null; if (this.fig === f) this.place(); }; this._picking = true; this.insert(f); this.pick(f); this.refresh(); setTimeout(() => this._picking = false, 80); }
  html(html) { this.restore(); const r = this.range; if (this.up('pre')) { this.ex('insertText', clean(html, true).innerText); return; } const root = clean(html, true); const inl = !root.querySelector('p,h1,h2,h3,h4,h5,h6,ul,ol,table,pre,blockquote,figure,hr,div'); if (this.timer) this.commit(); this.ex('insertHTML', root.innerHTML + (inl ? '' : '')); this.normalize(); this.commit(); this.refresh(); }
  text(t) { if (this.timer) this.commit(); this.restore(); if (this.up('pre')) this.ex('insertText', t); else { const ps = t.replace(/\r/g, '').split(/\n+/); ps.length < 2 ? this.ex('insertText', t) : this.ex('insertHTML', ps.filter(x => x.trim()).map(x => `<p>${esc(x)}</p>`).join('')); } this.normalize(); this.commit(); this.refresh(); }
  setLink(text, url, blank) { this.run(() => { let a = this.up('a'); if (!a) { const r = this.range; if (r.collapsed) { a = h('a', {href:url}, text || url); r.insertNode(a); } else { const same = r.toString() === text || !text; this.ex('createLink', url); if (!same && this.blocks().length < 2) { this.grab(); const x = this.up('a'); if (x) { x.textContent = text; } } this.grab(); const all = [...this.body.querySelectorAll('a')].filter(x => this.range.intersectsNode(x) && x.getAttribute('href') === url); all.forEach(x => this.linkAttr(x, blank)); return; } } else { a.setAttribute('href', url); if (text && a.textContent !== text) a.textContent = text; } this.linkAttr(a, blank); const r = document.createRange(); r.setStartAfter(a); r.collapse(true); this.range = r; this.restore(); }); }
  linkAttr(a, b) { if (b) { a.target = '_blank'; a.rel = 'noopener noreferrer'; } else { a.removeAttribute('target'); a.removeAttribute('rel'); } }

  cmd(c, btn) {
    const ex = {bold:'bold', italic:'italic', underline:'underline', strike:'strikeThrough', sub:'subscript', sup:'superscript'}[c];
    if (ex) return this.run(() => this.ex(ex));
    switch (c) {
      case 'undo': return this.go(-1); case 'redo': return this.go(1);
      case 'left': case 'center': case 'right': case 'justify': if (this.fig) return this.figAlign(c === 'center' || c === 'justify' ? '' : 're-' + c); return this.blockStyle('textAlign', c === 'left' ? '' : c);
      case 'ul': case 'ol': case 'todo': return this.list(c);
      case 'indent': return this.indent(1); case 'outdent': return this.indent(-1);
      case 'code': return this.code(); case 'clear': return this.clear();
      case 'quote': return this.wrap(() => h('blockquote'), 'blockquote');
      case 'hr': return this.insert(h('hr')); case 'page': return this.insert(h('div', {class:'re-break'}));
      case 'find': return this.findOpen(this.findBar.hidden); case 'source': return this.source();
      case 'full': this.root.classList.toggle('re-full'); return this.refresh();
      default: return this.menu(c, btn);
    }
  }

  /* ----- toolbar and popovers ----- */
  mkTools() {
    const T = {undo:`Undo (${MOD}Z)`, redo:`Redo (${MOD}Y)`, block:'Paragraph style', font:'Font', size:'Font size', bold:`Bold (${MOD}B)`, italic:`Italic (${MOD}I)`, underline:`Underline (${MOD}U)`, strike:'Strikethrough', color:'Text colour', mark:'Highlight', sub:'Subscript', sup:'Superscript', code:'Inline code', clear:'Remove formatting', left:'Align left', center:'Centre', right:'Align right', justify:'Justify', line:'Line spacing', ul:'Bulleted list', ol:'Numbered list', listStyle:'List style', todo:'Checklist', outdent:'Decrease indent', indent:'Increase indent', link:`Link (${MOD}K)`, image:'Image', table:'Table', quote:'Quote', box:'Coloured box', hr:'Horizontal line', page:'Page break', char:'Symbols', tpl:'Templates', find:`Find and replace (${MOD}F)`, source:'HTML source', full:'Full screen', help:'Keyboard shortcuts'};
    const dd = {block:'Paragraph', font:'Default', size:'17'}, pop = /^(block|font|size|color|mark|line|listStyle|link|image|table|box|char|tpl|help)$/; this.btn = {};
    for (const c of this.o.toolbar || TOOLBAR) {
      if (c === '|') { this.tools.append(h('i', {class:'re-sep'})); continue; }
      if (c === 'tpl' && !this.o.templates?.length || !T[c]) continue;
      const b = h('button', {type:'button', 'data-c':c, title:T[c], 'aria-label':T[c], class:dd[c] ? 're-dd' : null, html: dd[c] ? `<span>${dd[c]}</span>${ic('more')}` : ic(c === 'listStyle' ? 'more' : c) + (c === 'color' || c === 'mark' ? '<i class="re-ink"></i>' : '')});
      if (pop.test(c)) b.setAttribute('aria-haspopup', 'true');
      b.onclick = () => this.cmd(c, b); this.btn[c] = b; this.tools.append(b);
    }
    if (this.btn.mark) this.btn.mark.lastChild.style.background = '#ffe27a';
    this.tools.addEventListener('mousedown', e => e.preventDefault());
    this.tools.addEventListener('keydown', e => { const d = {ArrowRight:1, ArrowLeft:-1}[e.key]; if (d) { const b = [...this.tools.querySelectorAll('button:not(:disabled)')]; b[(b.indexOf(document.activeElement) + d + b.length) % b.length].focus(); e.preventDefault(); } });
  }
  open(btn, el, keepSel) {
    const was = this.pop && this.pop.btn === btn; this.close(); if (was) return;
    const p = h('div', {class:'re-pop', role:'dialog'}, el); this.root.append(p); this.pop = {p, btn}; btn?.setAttribute('aria-expanded', 'true');
    const b = (btn || this.tools).getBoundingClientRect(), w = p.offsetWidth, H = p.offsetHeight; p.style.left = Math.max(8, Math.min(b.left, innerWidth - w - 8)) + 'px'; p.style.top = Math.max(8, b.bottom + 4 + H > innerHeight - 8 ? (b.top - H - 4 > 8 ? b.top - H - 4 : innerHeight - H - 8) : b.bottom + 4) + 'px';
    p.addEventListener('mousedown', e => { if (!/^(INPUT|LABEL)$/.test(e.target.tagName)) e.preventDefault(); });
    if (!keepSel) p.querySelector('input:not([type=file]),button')?.focus({preventScroll:true});
  }
  close() { if (!this.pop) return; this.pop.p.remove(); this.pop.btn?.removeAttribute('aria-expanded'); this.pop = null; }
  note(t) { this.path.textContent = t; }
  items(list) { const d = h('div'); list.forEach(([label, fn, css, on]) => { const b = h('button', {type:'button', class:'re-it', style:css, 'aria-pressed':on ? 'true' : null}, label); b.onclick = () => { this.close(); fn(); }; d.append(b); }); d.addEventListener('keydown', e => { const k = {ArrowDown:'nextElementSibling', ArrowUp:'previousElementSibling'}[e.key]; if (k) { document.activeElement[k]?.focus(); e.preventDefault(); } }); return d; }
  swatch(fn, none) { const g = h('div', {class:'re-sw'}); COLORS.forEach(c => g.append(h('button', {type:'button', style:'--c:' + c, 'aria-label':c, title:c, onclick:() => { this.close(); fn(c); }}))); const cust = h('input', {type:'color', value:'#1f4e9e', 'aria-label':'Custom colour'}); cust.onchange = () => { this.close(); fn(cust.value); }; return h('div', {}, g, h('div', {class:'re-row'}, h('button', {type:'button', class:'re-txt', onclick:() => { this.close(); fn(''); }}, none), cust)); }
  form(title, fields, ok) { const f = h('form', {}, ...fields, h('p', {class:'re-err', role:'alert', hidden:''}), h('div', {class:'re-row'}, h('button', {class:'re-go'}, title), h('button', {type:'button', class:'re-txt', onclick:() => { this.close(); this.restore(); }}, 'Cancel'))); f.onsubmit = e => { e.preventDefault(); const er = ok(); if (er) { const m = f.querySelector('.re-err'); m.hidden = false; m.textContent = er; } else this.close(); }; return f; }
  menu(c, b) {
    const e = this.el(), cs = e && getComputedStyle(e);
    if (c === 'block') return this.open(b, this.items(BLOCKS.map(([t, n]) => [n, () => this.setBlock(t), {h1:'font-size:24px;font-weight:600', h2:'font-size:20px;font-weight:600', h3:'font-size:17px;font-weight:600', h4:'font-weight:600', pre:'font-family:monospace'}[t], !!this.up(t)])), false);
    if (c === 'font') return this.open(b, this.items((this.o.fonts || FONTS).map(([v, n]) => [n, () => this.style('font', v), v ? `font-family:"${v}"` : null])));
    if (c === 'size') return this.open(b, this.items(SIZES.map(s => [s + ' px', () => this.style('size', s), null, cs && Math.round(parseFloat(cs.fontSize)) === s])));
    if (c === 'color') return this.open(b, this.swatch(v => { b.lastChild.style.background = v || '#1b2130'; this.style('color', v); }, 'Default colour'));
    if (c === 'mark') return this.open(b, this.swatch(v => { if (v) b.lastChild.style.background = v; this.style('mark', v); }, 'No highlight'));
    if (c === 'line') return this.open(b, this.items([['Default',''],['1.0','1'],['1.15','1.15'],['1.5','1.5'],['2.0','2'],['2.5','2.5']].map(([n, v]) => [n, () => this.blockStyle('lineHeight', v)])));
    if (c === 'listStyle') return this.open(b, this.items([['•  Filled dot','ul','disc'],['◦  Open dot','ul','circle'],['▪  Square','ul','square'],['1. 2. 3.','ol','decimal'],['a. b. c.','ol','lower-alpha'],['A. B. C.','ol','upper-alpha'],['i. ii. iii.','ol','lower-roman'],['I. II. III.','ol','upper-roman'],['१. २. ३.','ol','devanagari']].map(([n, k, s]) => [n, () => this.list(k, s)])));
    if (c === 'box') return this.open(b, this.items([['Blue: note',''+' '],['Green: tip','re-tip'],['Yellow: remember','re-warn'],['Red: caution','re-alert']].map(([n, k]) => [n, () => this.box(k)]).concat(this.up('.re-box') ? [['Remove box', () => this.box('')]] : [])));
    if (c === 'tpl') return this.open(b, this.items(this.o.templates.map(t => [t.name, () => { const f = document.createDocumentFragment(); f.append(...clean(t.html).childNodes); this.insert(f); }])));
    if (c === 'char') { const d = h('div'); for (const g in CHARS) { d.append(h('h4', {}, g)); const r = h('div', {class:'re-ch'}); CHARS[g].split(' ').forEach(x => r.append(h('button', {type:'button', title:x, onclick:() => this.run(() => this.ex('insertText', x))}, x))); d.append(r); } return this.open(b, d); }
    if (c === 'table') { const out = h('output', {}, 'Choose a size'), head = h('input', {type:'checkbox'}); head.checked = true; const g = h('div', {class:'re-gr'}); const show = (r, k) => { [...g.children].forEach((x, i) => x.classList.toggle('on', i % 10 < k && (i / 10 | 0) < r)); out.textContent = `${r} rows × ${k} columns`; }; for (let i = 0; i < 80; i++) { const r = (i / 10 | 0) + 1, k = i % 10 + 1; g.append(h('button', {type:'button', 'aria-label':`${r} by ${k}`, onmouseenter:() => show(r, k), onfocus:() => show(r, k), onclick:() => { this.close(); this.table(r, k, head.checked); }})); } g.addEventListener('keydown', ev => { const d = {ArrowRight:1, ArrowLeft:-1, ArrowDown:10, ArrowUp:-10}[ev.key]; if (d) { g.children[[...g.children].indexOf(document.activeElement) + d]?.focus(); ev.preventDefault(); } }); this.open(b, h('div', {}, g, h('div', {style:'padding:4px 6px'}, out), h('label', {class:'re-ck', style:'padding:0 6px'}, head, 'First row is a heading')), true); if (b === document.activeElement) g.firstChild.focus(); return; }
    if (c === 'link') { const a = this.up('a'), sel = a ? a.textContent : this.range?.toString() || ''; const t = h('input', {type:'text', value:sel}), u = h('input', {type:'text', inputmode:'url', placeholder:'https://', value:a?.getAttribute('href') || ''}), n = h('input', {type:'checkbox'}); n.checked = a ? a.target === '_blank' : true; this.open(b, this.form(a ? 'Update link' : 'Add link', [h('label', {}, 'Address', u), h('label', {}, 'Text to show', t), h('label', {class:'re-ck'}, n, 'Open in a new tab')], () => { const url = safeUrl(u.value); if (!url) return 'Enter a web address, such as https://upsc.gov.in'; this.setLink(t.value, url, n.checked); })); return; }
    if (c === 'image') { const f = h('input', {type:'file', accept:'image/*', multiple:''}), u = h('input', {type:'text', inputmode:'url', placeholder:'https://'}), a = h('input', {type:'text'}); f.onchange = () => { this.close(); this.files(f.files); }; return this.open(b, this.form('Add from address', [h('label', {}, 'Upload from this device', f), h('label', {}, 'Or an image address', u), h('label', {}, 'Description for screen readers', a)], () => { const url = safeUrl(u.value); if (!/^https?:/.test(url)) return 'Enter an image address that starts with https://'; this.image(url, a.value); })); }
    if (c === 'help') { const k = h('div', {class:'re-keys'}); [[MOD+'B / I / U','Bold, italic, underline'],[MOD+'K','Link'],[MOD+'F','Find and replace'],[MOD+'Z / Y','Undo, redo'],[MOD+'Alt+1 to 4','Headings'],[MOD+'Alt+0','Paragraph'],[MOD+'Shift+V','Paste without formatting'],['Tab, Shift+Tab','Next cell, or nest a list'],['Shift+Enter','New line, same paragraph'],['Alt+F10','Go to the toolbar'],['# then space','Heading (## and ### too)'],['- or 1. then space','List'],['[] then space','Checklist'],['> then space','Quote'],['--- then Enter','Horizontal line']].forEach(([a, d]) => k.append(h('b', {}, a), h('span', {}, d))); return this.open(b, k, true); }
  }

  /* ----- image selection ----- */
  pick(f) { this.fig = f; if (!this.sel) return; this.sel.hidden = !f; this.barFor = null; if (f) this.place(); }
  figAlign(c) { const f = this.fig; f.classList.remove('re-left','re-right','re-wrapl','re-wrapr'); if (c) { f.classList.add(c); if (/wrap/.test(c) && !f.style.width) f.style.width = '45%'; } f.className || f.removeAttribute('class'); this.figDone(); }
  figDone() { this.commit(); this.refresh(); }
  bars() {
    let kind = null, ref = null; const a = this.up('a'), t = this.up('table');
    if (this.fig && !this.body.contains(this.fig)) this.fig = null, this.sel.hidden = true;
    if (this.fig) kind = 'img', ref = this.fig; else if (a) kind = 'a', ref = a; else if (t && (document.activeElement === this.body || this.bar.contains(document.activeElement))) kind = 't', ref = t;
    if (this.o.readOnly || this.src.style.display !== 'none') kind = null;
    this.bar.hidden = !kind; if (!kind) { this.barFor = null; return; }
    const key = kind; if (this.barFor !== ref || this.barKind !== key) { this.barFor = ref; this.barKind = key; this.bar.replaceChildren(); const add = (i, title, fn) => { const b = h('button', {type:'button', title, 'aria-label':title, html:ic(i)}); b.onclick = () => fn(b); this.bar.append(b); return b; };
      if (kind === 'a') { const s = safeUrl(a.getAttribute('href') || ''); this.bar.append(h('a', {href:s, target:'_blank', rel:'noopener noreferrer'}, s)); add('link', 'Edit link', b => this.menu('link', b)); add('unlink', 'Remove link', () => this.run(() => this.keep(() => unwrap(a)))); }
      if (kind === 'img') { const f = this.fig; add('imgL','Left', () => this.figAlign('re-left')); add('imgC','Centre', () => this.figAlign('')); add('imgR','Right', () => this.figAlign('re-right')); add('wrapL','Wrap text, image left', () => this.figAlign('re-wrapl')); add('wrapR','Wrap text, image right', () => this.figAlign('re-wrapr')); [25,50,100].forEach(w => this.bar.append(h('button', {type:'button', onclick:() => { f.style.width = w + '%'; this.figDone(); }}, w + '%'))); this.bar.append(h('button', {type:'button', onclick:ev => { const i = f.querySelector('img'), x = h('input', {type:'text', value:i.alt}); this.open(ev.currentTarget, this.form('Save', [h('label', {}, 'Description for screen readers', x)], () => { i.alt = x.value; this.figDone(); })); }}, 'Alt text')); add('del','Delete image', () => { const n = f.nextElementSibling; this.pick(null); f.remove(); this.normalize(); if (n) this.caret(n); this.commit(); this.refresh(); }); }
      if (kind === 't') { const T = (fn) => () => this.run(() => { const c = this.up('td,th'), tb = this.up('table'); if (!c) return; const g = gridOf(tb), [r, k] = posOf(g, c); fn(tb, c, r, k, g); });
        add('rowA','Insert row above', T((t,c,r) => TABLE.row(t, r))); add('rowB','Insert row below', T((t,c,r) => TABLE.row(t, r + c.rowSpan))); add('colA','Insert column left', T((t,c,r,k) => TABLE.col(t, k))); add('colB','Insert column right', T((t,c,r,k) => TABLE.col(t, k + c.colSpan)));
        const gone = t => { const n = t.nextElementSibling || t.previousElementSibling; t.remove(); this.normalize(); this.caret(n && this.body.contains(n) ? n : this.body.lastElementChild); };
        add('rowX','Delete row', T((t,c,r) => { if (t.rows.length < 2) return gone(t); TABLE.delRow(t, r); this.caret(t.rows[Math.min(r, t.rows.length-1)].cells[0] || t.querySelector('td,th')); })); add('colX','Delete column', T((t,c,r,k,g) => { if (g[0].length < 2) return gone(t); TABLE.delCol(t, k); this.caret(t.rows[Math.min(r, t.rows.length-1)].cells[0]); }));
        add('merge','Merge selected cells (drag across cells first)', T((t,c,r,k,g) => { const e = this.range.endContainer, z = (e.nodeType === 1 ? e : e.parentElement).closest('td,th'); let to = z && t.contains(z) ? z : c; if (to === c) to = g[r][k + c.colSpan] || c; this.caret(TABLE.merge(t, c, to)); })); add('split','Split cell', T((t,c) => { if (c.rowSpan * c.colSpan > 1) TABLE.split(t, c); }));
        add('head','Heading row on or off', T(t => { const r = t.rows[0], to = r.cells[0]?.tagName === 'TH' ? 'td' : 'th'; this.keep(map => [...r.cells].forEach(c => { const n = h(to); for (const a of c.attributes) n.setAttribute(a.name, a.value); n.append(...c.childNodes); c.replaceWith(n); map.set(c, n); })); }));
        add('fill','Cell colour', b => this.open(b, this.swatch(v => this.run(() => { const cs = [...this.up('table').querySelectorAll('td,th')].filter(c => this.range.intersectsNode(c)); cs.forEach(c => { c.style.backgroundColor = v; c.getAttribute('style') || c.removeAttribute('style'); }); }), 'No colour'))); add('del','Delete table', T(t => gone(t))); }
    }
    this.place();
  }
  place() {
    const s = this.scroll.getBoundingClientRect(); this.clip.style.cssText = `top:${s.top}px;left:${s.left}px;right:${innerWidth - s.right}px;bottom:${innerHeight - s.bottom}px`;
    if (this.fig) { const r = this.fig.querySelector('img').getBoundingClientRect(); Object.assign(this.sel.style, {left:r.left - s.left + 'px', top:r.top - s.top + 'px', width:r.width + 'px', height:r.height + 'px'}); }
    if (this.bar.hidden || !this.barFor?.isConnected) return; const r = this.barFor.getBoundingClientRect(), H = this.bar.offsetHeight, w = this.bar.offsetWidth; this.bar.style.visibility = r.bottom < s.top || r.top > s.bottom ? 'hidden' : '';
    let y = this.barKind === 'a' ? r.bottom + 6 : r.top - H - 6; if (y < s.top + 4) y = this.barKind === 't' && r.bottom + H + 8 < s.bottom ? r.bottom + 6 : this.barKind === 'img' && r.bottom + H + 8 < s.bottom ? r.bottom + 12 : s.top + 4; this.bar.style.top = Math.min(y, s.bottom - H - 4) + 'px'; this.bar.style.left = Math.max(8, Math.min(r.left, innerWidth - w - 8)) + 'px';
  }

  /* ----- find and replace ----- */
  mkFind() {
    this.q = h('input', {type:'text', placeholder:'Find', 'aria-label':'Find'}); this.rep = h('input', {type:'text', placeholder:'Replace with', 'aria-label':'Replace with'}); this.mc = h('input', {type:'checkbox'}); this.fo = h('output');
    const b = (t, fn) => h('button', {type:'button', class:'re-txt', onclick:fn}, t), i = (n, t, fn) => h('button', {type:'button', title:t, 'aria-label':t, html:ic(n), onclick:fn});
    this.findBar = h('div', {class:'re-find', role:'search', hidden:''}, this.q, this.fo, i('up','Previous match', () => this.hit(-1)), i('more','Next match', () => this.hit(1)), this.rep, b('Replace', () => this.replace()), b('Replace all', () => this.replace(true)), h('label', {class:'re-row'}, this.mc, 'Match case'), i('x','Close find', () => this.findOpen(false)));
    this.q.oninput = this.mc.onchange = () => { this.fi = 0; this.search(); this.hit(0); };
    this.findBar.addEventListener('keydown', e => { if (e.key === 'Enter' && e.target === this.q) { this.hit(e.shiftKey ? -1 : 1); e.preventDefault(); } if (e.key === 'Enter' && e.target === this.rep) { this.replace(); e.preventDefault(); } if (e.key === 'Escape') this.findOpen(false); });
    return this.findBar;
  }
  findOpen(on) { if (this.src.style.display !== 'none') return; this.findBar.hidden = !on; if (on) { const s = this.range?.toString(); if (s && s.length < 60 && !s.includes('\n')) this.q.value = s; this.q.focus(); this.q.select(); this.fi = 0; this.search(); } else { this.hits = []; this.paint(); this.restore(); } this.refresh(); }
  search() {
    this.hits = []; const q = this.q.value; if (q) { const map = []; let s = '', last = null; const w = document.createTreeWalker(this.body, 5); while (w.nextNode()) { const n = w.currentNode; if (n.nodeType === 1) { if (n.tagName === 'BR') s += '\n'; continue; } const b = n.parentElement.closest(BLOCK); if (b !== last) { s += '\n'; last = b; } map.push([s.length, n]); s += n.data; }
      const re = new RegExp(q.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), this.mc.checked ? 'gu' : 'giu'); const at = (i, end) => { let lo = 0, hi = map.length - 1; while (lo < hi) { const m = lo + hi + 1 >> 1; (end ? map[m][0] < i : map[m][0] <= i) ? lo = m : hi = m - 1; } return [map[lo][1], Math.min(i - map[lo][0], map[lo][1].length)]; };
      for (const m of s.matchAll(re)) { const r = document.createRange(); r.setStart(...at(m.index)); r.setEnd(...at(m.index + m[0].length, true)); this.hits.push(r); if (this.hits.length > 4999) break; } }
    this.fi = Math.min(this.fi || 0, Math.max(0, this.hits.length - 1)); this.paint();
  }
  paint() { const H = this.hits || []; this.fo.textContent = this.q.value ? H.length ? `${this.fi + 1} of ${H.length}` : 'No matches' : ''; if (window.Highlight && CSS.highlights) { CSS.highlights.set('re-hit', new Highlight(...H)); CSS.highlights.set('re-cur', new Highlight(...(H[this.fi] ? [H[this.fi]] : []))); } }
  hit(d) { const n = this.hits?.length; if (!n) return; this.fi = (this.fi + d + n) % n; this.paint(); const r = this.hits[this.fi], b = r.getBoundingClientRect(), s = this.scroll.getBoundingClientRect(); if (b.top < s.top + 20 || b.bottom > s.bottom - 20) this.scroll.scrollTop += b.top - s.top - s.height / 3; this.range = r.cloneRange(); if (!(window.Highlight && CSS.highlights) && d) { this.restore(); } }
  replace(all) { if (!this.hits?.length || this.o.readOnly) return; if (this.timer) this.commit(); const v = this.rep.value, put = r => { r.deleteContents(); if (v) r.insertNode(document.createTextNode(v)); }; const n = this.hits.length; if (all) [...this.hits].reverse().forEach(put); else put(this.hits[this.fi]); this.body.querySelectorAll('strong,b,em,i,u,s,strike,span,a,code,sub,sup').forEach(e => e.textContent || e.querySelector('img,br') || e.remove()); this.body.normalize(); this.normalize(); this.range = null; this.commit(); this.search(); if (!all) this.hit(0); this.refresh(); if (all) this.note(`Replaced ${n}`); }

  source() {
    const on = this.src.style.display === 'none'; this.close(); if (on) { if (this.timer) this.commit(); this.pick(null); this.findBar.hidden = true; this.hits = []; this.paint(); this._was = this.src.value = this.getData().replace(/(<\/(?:p|h[1-6]|li|tr|table|ul|ol|blockquote|pre|figure|div|tbody|thead)>|<(?:ul|ol|table|tbody|tr)(?: [^>]*)?>|<hr[^>]*>)/g, '$1\n'); }
    this.src.hidden = !on; this.src.style.display = on ? '' : 'none'; this.scroll.style.display = on ? 'none' : ''; this.clip.style.display = on ? 'none' : '';
    if (on) this.src.focus(); else if (this.src.value !== this._was) this.setData(this.src.value); this.refresh();
  }

  /* ----- state ----- */
  refresh() {
    const on = this.src.style.display !== 'none', e = this.el(), B = this.btn, press = (c, v) => B[c]?.setAttribute('aria-pressed', v ? 'true' : 'false');
    for (const c in B) B[c].disabled = on && !/^(source|full)$/.test(c); press('source', on); press('full', this.root.classList.contains('re-full')); press('find', !this.findBar.hidden);
    if (!on) { if (B.undo) B.undo.disabled = this.at < 1 && !this.timer; if (B.redo) B.redo.disabled = this.at >= this.hist.length - 1; }
    if (e) {
      const q = c => { try { return document.queryCommandState(c); } catch { return false; } }; press('bold', q('bold')); press('italic', q('italic')); press('underline', q('underline') && !this.up('a')); press('strike', q('strikeThrough')); press('sub', q('subscript')); press('sup', q('superscript')); press('code', this.up('code')); press('quote', this.up('blockquote')); press('box', this.up('.re-box')); press('link', this.up('a'));
      const l = this.up('ul,ol'); press('ul', l?.tagName === 'UL' && !l.classList.contains('re-todo')); press('ol', l?.tagName === 'OL'); press('todo', l?.classList.contains('re-todo'));
      const cs = getComputedStyle(e), al = getComputedStyle(this.up(BLOCK) || e).textAlign; press('left', /left|start/.test(al)); press('center', al === 'center'); press('right', /right|end/.test(al)); press('justify', al === 'justify');
      const set = (c, v) => { if (B[c]) B[c].firstChild.textContent = v; }; const bl = this.up('h1,h2,h3,h4,pre'); set('block', (BLOCKS.find(x => x[0] === bl?.tagName.toLowerCase()) || BLOCKS[0])[1]); set('size', Math.round(parseFloat(cs.fontSize))); const fam = this.up('[style*="font-family"]')?.style.fontFamily.split(',')[0].replace(/["']/g, '') || ''; set('font', ((this.o.fonts || FONTS).find(f => f[0] === fam) || ['', fam || 'Default'])[1]);
      const N = {TABLE:'Table', TD:'Cell', TH:'Heading cell', LI:'Item', UL:'List', OL:'Numbered list', P:'Paragraph', BLOCKQUOTE:'Quote', PRE:'Code block', H1:'Heading 1', H2:'Heading 2', H3:'Heading 3', H4:'Heading 4', A:'Link', FIGURE:'Image', FIGCAPTION:'Caption', DIV:'Box', CODE:'Code'}, path = []; for (let x = this.fig || e; x && x !== this.body; x = x.parentElement) N[x.tagName] && path.unshift(N[x.tagName]); this.path.textContent = path.join(' › ');
    }
    const t = this.body.innerText.replace(/\u200b/g, '').trim(), w = t ? t.split(/\s+/).length : 0; this.count.textContent = w.toLocaleString() + (w === 1 ? ' word' : ' words'); this.chars.textContent = t.replace(/\n/g, '').length.toLocaleString() + ' characters'; this.mins.textContent = w ? Math.max(1, Math.round(w / 200)) + ' min read' : '';
    this.bars();
  }

  /* ----- events ----- */
  shortcut(e) {
    const b = this.up('p'), r = this.range; if (!b || !r.collapsed || b.parentElement !== this.host()) return; const q = document.createRange(); q.setStart(b, 0); q.setEnd(r.startContainer, r.startOffset); const t = q.toString();
    const go = {'#':'h1','##':'h2','###':'h3','####':'h4','```':'pre','-':'ul','*':'ul','1.':'ol','1)':'ol','[]':'todo','>':'quote'}[t]; if (!go) return; e.preventDefault(); this.commit(); q.deleteContents(); if (!b.textContent) b.innerHTML = '<br>'; this.caret(b);
    /^(ul|ol|todo|quote)$/.test(go) ? this.cmd(go) : this.setBlock(go);
  }
  autolink() { const r = this.range, n = r?.startContainer; if (!n || n.nodeType !== 3 || !r.collapsed || this.up('a,pre,code')) return; const m = /(?:^|\s)((?:https?:\/\/|www\.)[^\s]+\.[^\s]*[^\s.,;:!?)])$/.exec(n.data.slice(0, r.startOffset)); if (!m) return; const s = r.startOffset - m[1].length, t = n.splitText(s); const rest = t.splitText(m[1].length), a = h('a', {href:safeUrl(m[1])}); this.linkAttr(a, true); t.replaceWith(a); a.append(t); const q = document.createRange(); q.setStart(rest, 0); q.collapse(true); this.range = q; this.restore(); }
  events() {
    const B = this.body;
    this.on(document, 'selectionchange', () => { const s = getSelection(); if (!s.rangeCount || !B.contains(s.anchorNode)) return; this.grab(); if (this.fig && document.activeElement === B && !this.fig.contains(s.anchorNode) && !this._picking) this.pick(null); cancelAnimationFrame(this.raf); this.raf = requestAnimationFrame(() => this.refresh()); });
    this.on(B, 'input', e => { if (e.isComposing) { this.empty(); return; } this.grab(); if (B.querySelector('font') || !B.firstElementChild || B.firstChild.nodeType === 3) this.normalize(); this.empty(); clearTimeout(this.timer); this.timer = setTimeout(() => { this.commit(); this.refresh(); if (!this.findBar.hidden) this.search(); }, 450); });
    this.on(B, 'compositionend', () => { clearTimeout(this.timer); this.timer = setTimeout(() => { this.commit(); this.refresh(); }, 450); });
    this.on(B, 'beforeinput', e => { if (e.inputType === 'historyUndo') { e.preventDefault(); this.go(-1); } if (e.inputType === 'historyRedo') { e.preventDefault(); this.go(1); } });
    this.on(this.root, 'keydown', e => {
      const m = e.ctrlKey || e.metaKey, k = e.key.toLowerCase(); if (e.key === 'Escape' && this.pop) { const b = this.pop.btn; this.close(); this.restore(); e.stopPropagation(); return; }
      if (m && k === 'f') { e.preventDefault(); return this.findOpen(true); } if (e.altKey && e.key === 'F10') { e.preventDefault(); return this.tools.querySelector('button:not(:disabled)')?.focus(); }
      if (!B.contains(e.target) || this.o.readOnly || e.isComposing) return;
      this.grab();
      if (m && !e.altKey) { const c = {b:'bold', i:'italic', u:'underline'}[k]; if (c) { e.preventDefault(); return this.cmd(c); } if (k === 'z') { e.preventDefault(); return this.go(e.shiftKey ? 1 : -1); } if (k === 'y') { e.preventDefault(); return this.go(1); } if (k === 'k') { e.preventDefault(); return this.menu('link', this.btn.link); } }
      if (m && e.altKey && /^Digit[0-4]$/.test(e.code)) { e.preventDefault(); return this.setBlock(e.code === 'Digit0' ? 'p' : 'h' + e.code.slice(5)); }
      if (this.fig && !this.fig.querySelector('figcaption').contains(getSelection().anchorNode) && /^(Backspace|Delete)$/.test(e.key)) { e.preventDefault(); return this.bar.lastChild.click(); }
      if (e.key === ' ') { this.autolink(); return this.shortcut(e); }
      if (e.key === 'Tab') { const c = this.up('td,th'); if (this.up('li')) { e.preventDefault(); return this.indent(e.shiftKey ? -1 : 1); } if (c) { e.preventDefault(); const t = this.up('table'), cs = [...t.querySelectorAll('td,th')]; let n = cs[cs.indexOf(c) + (e.shiftKey ? -1 : 1)]; if (!n && !e.shiftKey) { this.run(() => { n = TABLE.row(t, t.rows.length).cells[0]; this.caret(n); }); return; } if (n) this.caret(n); return; } if (this.up('pre') && !e.shiftKey) { e.preventDefault(); return this.ex('insertText', '  '); } return; }
      if (e.key === 'Enter' && !e.shiftKey) {
        if (this.up('figcaption')) { e.preventDefault(); let n = this.up('figure').nextElementSibling; if (!n) { n = h('p', {html:'<br>'}); B.append(n); } return this.caret(n); }
        const pre = this.up('pre'), p = this.up('p'), r = this.range;
        if (pre) { e.preventDefault(); const q = document.createRange(); q.selectNodeContents(pre); q.setStart(r.endContainer, r.endOffset); const atEnd = !q.toString().replace(/\n$/, ''); if (atEnd && /\n\n?$/.test(pre.textContent) && r.collapsed) return this.run(() => { pre.textContent = pre.textContent.replace(/\n+$/, ''); const n = h('p', {html:'<br>'}); pre.after(n); this.caret(n); }); return this.run(() => { r.deleteContents(); const t = document.createTextNode('\n' + (atEnd && !/\n$/.test(pre.textContent) ? '\n' : '')); r.insertNode(t); const z = document.createRange(); z.setStart(t, 1); z.collapse(true); this.range = z; this.restore(); }); }
        if (p && p.textContent === '---') { e.preventDefault(); p.innerHTML = '<br>'; this.caret(p); return this.insert(h('hr')); }
        const w = p?.parentElement; if (p && !p.textContent && w !== B && w.matches('blockquote,.re-box') && p === w.lastElementChild) { e.preventDefault(); return this.run(() => { w.after(p); if (!w.childNodes.length) w.remove(); this.caret(p); }); }
        const li = this.up('li'); if (li && !li.textContent.replace(/\u200b/g, '').trim() && !li.querySelector('img,ul,ol')) { e.preventDefault(); return this.run(() => this.unlist()); }
        const hd = this.up('h1,h2,h3,h4'); if (hd && r.collapsed) { const q = document.createRange(); q.selectNodeContents(hd); q.setStart(r.endContainer, r.endOffset); if (!q.toString() && hd.textContent && !hd.closest('li')) { e.preventDefault(); return this.run(() => { const n = h('p', {html:'<br>'}); hd.after(n); this.caret(n); }); } }
        this.autolink();
      }
      if (e.key === 'Backspace' && this.range.collapsed) { const b = this.up('h1,h2,h3,h4,pre'); if (b && !b.textContent) { e.preventDefault(); return this.setBlock('p'); } const p = this.up('blockquote>p,.re-box>p'); if (p && !p.previousElementSibling && !p.textContent) { e.preventDefault(); return this.run(() => this.keep(() => { const w = p.parentElement; w.before(p); if (!w.textContent.trim()) w.remove(); })); } const c = this.el()?.closest('p,li>p'), pv = c?.previousElementSibling; if (c && !c.textContent && pv?.tagName === 'FIGURE') { e.preventDefault(); return this.pick(pv), this.refresh(); } }
    });
    this.on(B, 'keydown', e => { if ((e.ctrlKey || e.metaKey) && e.shiftKey && e.key.toLowerCase() === 'v') { this.plain = true; setTimeout(() => this.plain = false, 400); } }, true);
    this.on(B, 'paste', e => { if (this.o.readOnly) return; const d = e.clipboardData; e.preventDefault(); this.grab(); const f = [...d.files].filter(x => x.type.startsWith('image/')), html = d.getData('text/html'), txt = d.getData('text/plain'); if (e.target.closest?.('figcaption')) return void this.ex('insertText', txt.replace(/\s+/g, ' ')); if (html && !this.plain) this.html(html); else if (txt) this.text(txt); else if (f.length) this.files(f); });
    this.on(B, 'dragstart', () => this.inner = true); this.on(B, 'dragend', () => this.inner = false); this.on(B, 'dragover', e => { if (!this.inner) e.preventDefault(); });
    this.on(B, 'drop', e => { if (this.inner) { this.inner = false; return; } e.preventDefault(); if (this.o.readOnly) return; const pos = document.caretPositionFromPoint?.(e.clientX, e.clientY); let r = pos ? document.createRange() : document.caretRangeFromPoint?.(e.clientX, e.clientY); if (pos) { r.setStart(pos.offsetNode, pos.offset); r.collapse(true); } if (r && B.contains(r.startContainer)) this.range = r; const d = e.dataTransfer; if (d.files.length) this.files([...d.files], this.range); else if (d.getData('text/html')) this.html(d.getData('text/html')); else this.text(d.getData('text/plain')); });
    this.on(B, 'click', e => {
      const f = e.target.closest('figure'); if (f && B.contains(f) && e.target.tagName === 'IMG') { this._picking = true; this.pick(f); this.refresh(); setTimeout(() => this._picking = false, 60); } else if (this.fig && !this.fig.contains(e.target)) { this.pick(null); this.refresh(); }
      if (e.target.closest('a')) { e.preventDefault(); if (e.ctrlKey || e.metaKey) open(safeUrl(e.target.closest('a').getAttribute('href')), '_blank', 'noopener'); }
      const li = e.target.closest('ul.re-todo>li'); if (li && !this.o.readOnly && e.target === li && e.clientX < li.getBoundingClientRect().left) { li.toggleAttribute('data-done'); this.commit(); this.refresh(); }
    });
    this.on(this.scroll, 'scroll', () => this.place(), {passive:true}); this.on(window, 'resize', () => { this.close(); this.place(); });
    this.on(document, 'pointerdown', e => { if (this.pop && !this.pop.p.contains(e.target) && !this.pop.btn?.contains(e.target)) this.close(); }, true);
    this.on(this.bar, 'mousedown', e => { if (e.target.tagName !== 'A') e.preventDefault(); });
    this.on(this.scroll, 'mousedown', e => { if (e.target === this.scroll) { e.preventDefault(); this.caret(B.lastElementChild, true); } });
    const grip = this.sel.firstChild; this.on(grip, 'pointerdown', e => { e.preventDefault(); grip.setPointerCapture(e.pointerId); const f = this.fig, x = e.clientX, w0 = f.getBoundingClientRect().width, P = f.parentElement, cs = getComputedStyle(P), W = P.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight), mid = !/re-(left|right|wrap)/.test(f.className); const mv = v => { f.style.width = Math.max(8, Math.min(100, (w0 + (v.clientX - x) * (mid ? 2 : 1)) / W * 100)).toFixed(1) + '%'; this.place(); }; const up = () => { grip.removeEventListener('pointermove', mv); this.figDone(); }; grip.addEventListener('pointermove', mv); grip.addEventListener('pointerup', up, {once:true}); });
    /* drag a column edge to resize */
    const edge = e => { const c = e.target.closest?.('td,th'); if (!c || e.pointerType === 'touch') return null; const r = c.getBoundingClientRect(); return r.right - e.clientX < 6 && c.nextElementSibling ? c : null; };
    this.on(B, 'pointermove', e => { if (!this.colDrag) B.style.cursor = edge(e) ? 'col-resize' : ''; });
    this.on(B, 'pointerdown', e => { const c = edge(e); if (!c || this.o.readOnly) return; e.preventDefault(); this.colDrag = true; const t = c.closest('table'), g = gridOf(t), W = t.offsetWidth, [r, k0] = posOf(g, c), k = k0 + c.colSpan - 1, top = g[0]; const ws = top.map((x, i) => { const cell = g.map(q => q[i]).find(y => y?.colSpan === 1); return cell ? cell.offsetWidth : W / top.length; }), x0 = e.clientX; const mv = v => { const d = Math.max(30 - ws[k], Math.min(ws[k+1] - 30, v.clientX - x0)); g.forEach(row => row.forEach((cell, i) => { if (cell.colSpan === 1) cell.style.width = ((ws[i] + (i === k ? d : i === k + 1 ? -d : 0)) / W * 100).toFixed(1) + '%'; })); }; const up = () => { removeEventListener('pointermove', mv); this.colDrag = false; this.commit(); this.refresh(); }; addEventListener('pointermove', mv); addEventListener('pointerup', up, {once:true}); });
    this.on(B, 'mousedown', e => { if (this.colDrag) e.preventDefault(); });
  }
}
window.RichEditor = {create:(t, o) => new Editor(t, o), contentCSS, clean, version:'1.0.0'};
})();
