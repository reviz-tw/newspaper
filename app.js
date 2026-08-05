/* THE FIELD EDITION: all processing happens locally in this browser. */
const $ = (s) => document.querySelector(s);
const STATUS = {confirmed:'已確認', developing:'持續發展', disputed:'各方說法不一', allegation:'指控／待查', analysis:'分析／觀點'};
const PREFS = ['股票市場','科技／AI','台灣政治','兩岸／台海','國際','深度','快訊'];
let currentEdition, lastFocus, selectedPrefs = PREFS.slice(0,5);

function escapeHTML(value=''){ const d=document.createElement('div'); d.textContent=String(value); return d.innerHTML; }
function cleanUrl(v=''){const match=String(v).match(/^\[[^\]]*\]\((https?:\/\/[^\s)]+)\)$/);return match?match[1]:v;}
function validUrl(v){ try { const u=new URL(cleanUrl(v)); return ['http:','https:'].includes(u.protocol); } catch { return false; } }
function formatDate(value){ try{return new Intl.DateTimeFormat('zh-TW',{dateStyle:'long',timeStyle:value?.includes('T')?'short':undefined}).format(new Date(value));}catch{return value||'—';} }
function sourceLinks(sources=[]){return sources.map(s=>validUrl(s.url)?`<a href="${escapeHTML(cleanUrl(s.url))}" target="_blank" rel="noopener noreferrer">${escapeHTML(s.name||'原文')}</a>`:escapeHTML(s.name||'來源未提供')).join('、');}
function editorialVariation(story){
 const text=`${story.id||''}${story.summary||''}`;
 const seed=[...text].reduce((n,char)=>((n*31)+char.charCodeAt(0))>>>0, story.summary?.length||0);
 // Longer summaries earn more breathing room; the seed avoids a mechanical pattern.
 if((story.summary?.length||0)>150) return seed%2?'layout-wide':'layout-tall';
 return ['layout-narrow','layout-tall','layout-offset','layout-wide'][seed%4];
}
function imageDecision(story, type, position){
 if(!validUrl(story.imageUrl)) return false;
 if(type==='lead') return true;
 const seed=[...`${story.id||story.headline||''}:${position}`].reduce((n,char)=>((n*37)+char.charCodeAt(0))>>>0, 17);
 return seed%100<46;
}
function storyMarkup(story, type='normal', rowSize='', position=0){
 const showImage=imageDecision(story,type,position);
 const img=showImage?`<figure><img src="${escapeHTML(cleanUrl(story.imageUrl))}" alt="${escapeHTML(story.imageCaption||story.headline)}" loading="lazy">${story.imageCaption?`<figcaption class="image-caption">${escapeHTML(story.imageCaption)}</figcaption>`:''}</figure>`:'';
 const pers=(story.perspectives||[]).filter(p=>p.view).map(p=>`<li><strong>${escapeHTML(p.source||'觀點')}</strong>：${escapeHTML(p.view)} ${validUrl(p.url)?`<a href="${escapeHTML(cleanUrl(p.url))}" target="_blank" rel="noopener noreferrer">原文</a>`:''}</li>`).join('');
 const details=pers?`<button class="perspective-toggle" aria-expanded="false">報導角度與來源</button><div class="perspectives" hidden><strong>不同報導角度</strong><ul>${pers}</ul></div>`:'';
 const analysis=story.analysis||story['評論'];
 const analysisBox=analysis?`<aside class="analysis-note" aria-label="編輯觀察"><p>編輯觀察</p><div>${escapeHTML(analysis)}</div></aside>`:'';
 return `<article class="story story--${type} ${rowSize?`story--row-${rowSize}`:''} ${showImage?'story--with-image':'story--without-image'} ${type==='normal'||type==='major'?editorialVariation(story):''}" data-id="${escapeHTML(story.id)}">${img}<div class="story-copy"><p class="section-label">${escapeHTML(story.section||'News')}</p><h2 class="headline">${escapeHTML(story.headline)}</h2>${story.dek?`<p class="dek">${escapeHTML(story.dek)}</p>`:''}<p class="summary">${escapeHTML(story.summary)}</p>${analysisBox}<p class="byline">來源：${sourceLinks(story.sources)}　${formatDate(story.publishedAt)}${STATUS[story.status]?` <span class="status">${STATUS[story.status]}</span>`:''}</p>${details}</div></article>`;
}
function rowPlan(count, seedText=''){
 let seed=[...seedText].reduce((n,char)=>((n*33)+char.charCodeAt(0))>>>0, count), remaining=count, rows=[];
 while(remaining>0){
   if(remaining<=4){rows.push(remaining);break;}
   const canUseFour=remaining-4===0||remaining-4>=3;
   const size=canUseFour&&(seed=(seed*1664525+1013904223)>>>0)%2===0?4:3;
   rows.push(size); remaining-=size;
 }
 return rows;
}
function render(data){
 currentEdition=data; const ed=data.edition, stories=[...data.stories].sort((a,b)=>b.importance-a.importance);
 document.title=`${ed.editionName||'個人版'} · THE FIELD EDITION`;
 $('#edition-meta').textContent=`${formatDate(ed.date)} · ${ed.editionName||'未命名版'} · 最後生成 ${formatDate(ed.generatedAt)}`;
 $('.subtitle').textContent=ed.subtitle||'你的個人新聞版'; $('#preference-summary').textContent=`本版關注：${(ed.preferences||[]).join('、')}`; $('#edition-note').textContent=ed.note||'';
 const lead=stories.find(s=>s.importance>=90)||stories[0], remaining=stories.filter(s=>s!==lead), hasSidebar=false;
 $('#newspaper').className=`edition-grid ${hasSidebar?'has-sidebar':'no-sidebar'}`;
 $('#lead-area').className='lead-area';
 $('#lead-area').innerHTML=lead?storyMarkup(lead,'lead','',0):'';
 const sections=remaining.reduce((groups,story)=>{const key=story.section||'News';(groups.get(key)||groups.set(key,[]).get(key)).push(story);return groups;},new Map());
 let position=1;
 $('#main-grid').innerHTML=[...sections].map(([section,items],sectionIndex)=>{let index=0;const plan=rowPlan(items.length,`${ed.date||''}${ed.editionName||''}${section}`);const cards=plan.flatMap(size=>items.slice(index,index+=size).map(s=>storyMarkup(s,s.importance>=75?'feature':s.importance<50?'brief':'standard',size,position++))).join('');return `<section class="news-section ${items.length===1?'news-section--single':'news-section--multiple'}" aria-labelledby="section-${sectionIndex}"><h2 id="section-${sectionIndex}">${escapeHTML(section)}</h2><div class="section-grid">${cards}</div></section>`;}).join('');
 $('#briefing-area').innerHTML='';
 document.querySelectorAll('.perspective-toggle').forEach(b=>b.addEventListener('click',()=>{const p=b.nextElementSibling, open=p.hidden;p.hidden=!open;b.setAttribute('aria-expanded',String(open));}));
}
function renderGuide(){
 $('#newspaper').className='edition-grid no-sidebar';
 document.title='THE FIELD EDITION';
 $('#edition-meta').textContent='等待你的第一份版次';
 $('.subtitle').textContent='你的個人新聞版';
 $('#preference-summary').textContent='資料只在你的瀏覽器中處理與保存';
 $('#edition-note').textContent='本站不直接連接 Mesh MCP、LLM API 或任何私密金鑰。';
 $('#lead-area').className='lead-area';
 $('#lead-area').innerHTML=`<section class="getting-started" aria-labelledby="getting-started-title"><p class="section-label">開始製作</p><h2 id="getting-started-title">如何製作我的報紙</h2><p>先在支援 Mesh MCP 的 LLM 或 Codex 對話取得新聞 JSON，再貼回這裡。每一份新聞版都由你提供的資料生成。</p><ol><li><strong>取得指令：</strong>點選右下角「製作我的報紙」，在「取得 JSON」選擇偏好並複製指令。</li><li><strong>取得新聞：</strong>把指令貼到可使用 Mesh MCP 的 LLM／Codex 對話，讓它只輸出 JSON。</li><li><strong>貼上生成：</strong>回到「貼上 JSON」，貼入內容並按「貼上並生成」。系統會先驗證欄位與連結。</li></ol><button id="guide-start-btn" class="primary-button">開始製作我的報紙</button></section>`;
 $('#main-grid').innerHTML=''; $('#briefing-area').innerHTML='';
 $('#guide-start-btn').onclick=()=>openDialog('prompt');
}
function validate(data){
 const errors=[], warnings=[]; if(!data||typeof data!=='object') return {errors:['根層必須是 JSON 物件。'],warnings};
 if(!data.edition||typeof data.edition!=='object') errors.push('缺少 edition 物件。'); else ['title','subtitle','date','generatedAt','editionName','preferences'].forEach(k=>{if(data.edition[k]===undefined||data.edition[k]==='')errors.push(`edition.${k} 為必要欄位。`);});
 if(!Array.isArray(data.stories)||!data.stories.length) errors.push('stories 必須是至少含一篇新聞的陣列。');
 (data.stories||[]).forEach((s,i)=>{const n=`stories[${i}]`;['id','section','importance','headline','summary','sources','publishedAt'].forEach(k=>{if(s[k]===undefined||s[k]===''||(k==='sources'&&!Array.isArray(s[k])))errors.push(`${n}.${k} 為必要欄位。`);});if(typeof s.importance!=='number'||s.importance<0||s.importance>100)errors.push(`${n}.importance 必須為 0–100 的數字。`);if(s.status&&!STATUS[s.status])errors.push(`${n}.status 不支援：${s.status}。`);(s.sources||[]).forEach((x,j)=>{if(!x.name)errors.push(`${n}.sources[${j}].name 為必要欄位。`);if(!validUrl(x.url))warnings.push(`${n}.sources[${j}].url 不是有效 http(s) URL；將僅顯示來源名稱。`);});if(s.imageUrl&&!validUrl(s.imageUrl))warnings.push(`${n}.imageUrl 不是有效 http(s) URL；此圖將不顯示。`);}); return {errors,warnings};
}
function saveEdition(data){const list=JSON.parse(localStorage.getItem('field-editions')||'[]').filter(x=>x.data.edition.generatedAt!==data.edition.generatedAt);list.unshift({id:crypto.randomUUID(),data});localStorage.setItem('field-editions',JSON.stringify(list.slice(0,10)));}
function download(data=currentEdition){if(!data)return toast('尚無可下載的版次。');const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([JSON.stringify(data,null,2)],{type:'application/json'}));a.download=`field-edition-${data.edition.date||'edition'}.json`;a.click();URL.revokeObjectURL(a.href);}
function toast(msg){const el=$('#toast');el.textContent=msg;el.classList.add('show');setTimeout(()=>el.classList.remove('show'),2600);}
function promptText(){return `請在已啟用 Mesh MCP 的環境中，依我的偏好「${selectedPrefs.join('、')}」擷取最近 24 小時新聞。優先關注股票市場、科技與 AI、台灣政治、兩岸／台海、重要國際新聞；每一則新聞獨立成一筆；同一事件多家報導須合併同一 story；若角度不同，寫入 perspectives。以 confirmed、developing、disputed、allegation、analysis 清楚標記狀態。每則可加入 analysis（編輯觀察）欄位；它必須和新聞摘要分開，清楚標示推論、限制與待追蹤事項，不得把未確認資訊寫成事實。每則請盡可能提供原始媒體文章的首圖 imageUrl 與 imageCaption；若原文沒有可驗證圖片則省略，絕不可編造圖片、來源、URL 或數字。每則保留來源名稱與原文 URL。僅輸出合法 JSON，禁止 Markdown code fence 與任何解釋。\n\nSchema：{"edition":{"title":"THE FIELD EDITION","subtitle":"你的個人新聞版","date":"YYYY-MM-DD","generatedAt":"ISO-8601","editionName":"晨間版","preferences":["..."],"note":"..."},"stories":[{"id":"stable-id","section":"Markets","importance":0-100,"layout":"lead","headline":"...","dek":"...","summary":"繁體中文摘要","analysis":"可選；與來源事實分開的編輯觀察","status":"confirmed|developing|disputed|allegation|analysis","imageUrl":"https://...（有可信原始首圖時必填，否則省略）","imageCaption":"圖片說明","publishedAt":"ISO-8601","sources":[{"name":"媒體名稱","url":"https://...","publishedAt":"ISO-8601"}],"perspectives":[{"source":"媒體名稱","view":"角度差異","url":"https://..."}],"relatedStoryIds":[]}]}\n\n小型示例：{"edition":{"title":"THE FIELD EDITION","subtitle":"你的個人新聞版","date":"2026-08-05","generatedAt":"2026-08-05T09:00:00+08:00","editionName":"晨間版","preferences":["科技／AI"],"note":"使用者提供資料生成"},"stories":[{"id":"example-1","section":"Technology","importance":76,"headline":"示例標題","summary":"示例摘要。","analysis":"編輯觀察：後續仍應追蹤獨立驗證結果。","status":"developing","imageUrl":"https://example.com/article-image.jpg","imageCaption":"原媒體提供的示意圖片。","publishedAt":"2026-08-05T08:00:00+08:00","sources":[{"name":"來源名稱","url":"https://example.com/news","publishedAt":"2026-08-05T08:00:00+08:00"}]}]}`;}
function openDialog(tab='prompt'){lastFocus=document.activeElement;$('#dialog-backdrop').hidden=false;$('#maker-dialog').hidden=false;showTab(tab);$('#close-dialog').focus();}function closeDialog(){$('#dialog-backdrop').hidden=true;$('#maker-dialog').hidden=true;lastFocus?.focus();}function showTab(name){['prompt','paste','editions'].forEach(n=>{$(`#${n}-panel`).hidden=n!==name;const b=$(`#${n}-tab`);b.setAttribute('aria-selected',n===name);});if(name==='editions')renderSaved();}
function renderSaved(){const list=JSON.parse(localStorage.getItem('field-editions')||'[]'), box=$('#saved-editions');box.innerHTML=list.length?list.map(x=>{const e=x.data.edition;return `<div class="saved-edition"><p><strong>${escapeHTML(e.editionName)}</strong><br>${escapeHTML(e.date)} · ${formatDate(e.generatedAt)} · ${x.data.stories.length} 則</p><div class="saved-actions"><button data-action="load" data-id="${x.id}">載入</button><button data-action="rename" data-id="${x.id}">改名</button><button data-action="export" data-id="${x.id}">匯出</button><button data-action="delete" data-id="${x.id}">刪除</button></div></div>`}).join(''):'<p>尚無保存的版次。完成一次生成後，最近 10 份會出現在這裡。</p>';box.querySelectorAll('button').forEach(b=>b.onclick=()=>{let all=JSON.parse(localStorage.getItem('field-editions')||'[]'),x=all.find(y=>y.id===b.dataset.id);if(b.dataset.action==='load'){render(x.data);closeDialog();window.scrollTo({top:0,behavior:'smooth'});}if(b.dataset.action==='export')download(x.data);if(b.dataset.action==='delete'){localStorage.setItem('field-editions',JSON.stringify(all.filter(y=>y.id!==x.id)));renderSaved();}if(b.dataset.action==='rename'){const n=prompt('版次名稱',x.data.edition.editionName);if(n?.trim()){x.data.edition.editionName=n.trim();localStorage.setItem('field-editions',JSON.stringify(all));renderSaved();}}});}
async function init(){PREFS.forEach(p=>{const b=document.createElement('button');b.className='chip';b.textContent=p;b.setAttribute('aria-pressed',selectedPrefs.includes(p));b.onclick=()=>{selectedPrefs=selectedPrefs.includes(p)?selectedPrefs.filter(x=>x!==p):[...selectedPrefs,p];b.setAttribute('aria-pressed',selectedPrefs.includes(p));$('#llm-prompt').value=promptText();};$('#preference-chips').append(b);});$('#llm-prompt').value=promptText();
 renderGuide();
 const sample=await fetch('sample-edition.json').then(r=>r.json());
 $('#maker-button').onclick=()=>openDialog();$('#remake-btn').onclick=()=>openDialog('paste');$('#close-dialog').onclick=closeDialog;$('#dialog-backdrop').onclick=closeDialog;document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!$('#maker-dialog').hidden)closeDialog();});document.querySelectorAll('[role=tab]').forEach(b=>b.onclick=()=>showTab(b.id.replace('-tab','')));$('#print-btn').onclick=()=>window.print();$('#copy-prompt').onclick=async()=>{await navigator.clipboard.writeText($('#llm-prompt').value);toast('指令已複製。');};$('#clear-btn').onclick=()=>{$('#json-input').value='';$('#validation-message').textContent='';};$('#load-sample-btn').onclick=()=>{$('#json-input').value=JSON.stringify(sample,null,2);$('#validation-message').className='validation-message success';$('#validation-message').textContent='已載入示範資料；可直接生成。';};$('#download-btn').onclick=()=>download();$('#generate-btn').onclick=()=>{let data;try{data=JSON.parse($('#json-input').value);}catch(e){const m=/position (\d+)/.exec(e.message),pos=m?Number(m[1]):0,line=pos?$('#json-input').value.slice(0,pos).split('\n').length:null;$('#validation-message').className='validation-message error';$('#validation-message').textContent=`JSON 無法解析${line?`（約第 ${line} 行）`:''}：${e.message}`;return;}const result=validate(data);if(result.errors.length){$('#validation-message').className='validation-message error';$('#validation-message').innerHTML=`請修正以下問題：<br>${result.errors.slice(0,8).map(escapeHTML).join('<br>')}${result.errors.length>8?`<br>另有 ${result.errors.length-8} 項。`:''}`;return;}render(data);saveEdition(data);closeDialog();window.scrollTo({top:0,behavior:'smooth'});toast(result.warnings.length?`新版次已生成；${result.warnings.length} 個 URL 將僅顯示文字。`:'新版次已生成並保存於此瀏覽器。');};}
init().catch(()=>{document.body.innerHTML='<p style="padding:2rem">無法載入示範資料，請透過本機伺服器開啟此網站。</p>';});
