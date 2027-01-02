'use strict';
const $ = s => document.querySelector(s);
const $$ = s => [...document.querySelectorAll(s)];
const paths = {
 link:'M9 15l6-6M10 6l2-2a5.66 5.66 0 0 1 8 8l-2 2M14 18l-2 2a5.66 5.66 0 0 1-8-8l2-2',
 compare:'M4 5h6v14H4ZM14 5h6v14h-6Z',
 chart:'M3 3v18h18M6 15l4-5 4 3 6-8',
 external:'M5 19 19 5M6 5h13v13', down:'m6 9 6 6 6-6', up:'m6 15 6-6 6 6',
 right:'M4 12h16m-6-6 6 6-6 6',
 menu:'M3 6h18M3 12h18M3 18h18', close:'M5 5l14 14M19 5 5 19',
 paper:'M14 2H5Q4 2 4 3V21Q4 22 5 22H19Q20 22 20 21V8L14 2V8H20M8 12h8M8 16h6',
 laurel:'M19 22Q6 15 12 5M11 9Q8 8 9 4L11 9M10 13Q6 12 6 9L10 13M12 17Q8 18 6 14L12 17M16 20Q13 23 10 20L16 20M12 6Q12 3 16 2L12 6M11 10Q12 7 15 7L11 10M12 14Q12 11 15 11L12 14M14 17L15 14Q16 15 14 17',
 download:'M12 3v12m-5-5 5 5 5-5M4 15v5h16v-5',
 info:'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0ZM12 11v6m0-10v.4',
 sort:'m8 9 4-4 4 4m-8 6 4 4 4-4',copy:'M9 9h12v12H9ZM15 6V3H3v12h3',
 perception:'M1 12Q12-4 23 12Q12 28 1 12ZM16 12a4 4 0 1 1-8 0 4 4 0 1 1 8 0',
 understanding:'M2 5q5-2 10 1 5-3 10-1v15q-5-2-10 1-5-3-10-1ZM12 6v15',
 reasoning:'M9 17c0-5-4-4-4-9a7 7 0 0 1 14 0c0 5-4 4-4 9ZM10 21h4',
 sensation:'M2 10v4m4-8v12m4-16v20m4-14v8m4-11v14m4-9v4',
 l4_domain:'m12 2 10 6-10 6L2 8ZM2 12l10 6 10-6M2 16l10 6 10-6'
};
function icon(key) {
 return `<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="${paths[key]}"/></svg>`;
}
$$('[data-i]').forEach(el => el.outerHTML = icon(el.dataset.i));
document.querySelectorAll('a[href^="https"]').forEach(a=>{a.target='_blank'; a.rel='noopener noreferrer';});
$$('[data-dialog]').forEach(b=>b.onclick=()=>$('#'+b.dataset.dialog).showModal());
$$('dialog').forEach(d=>{
 d.querySelector('[data-close]').onclick=()=>d.close();
 d.addEventListener('click',e=>{const r=d.getBoundingClientRect();if(e.target===d && (e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom))d.close()});
});
const menu=$('.menu');
function menuOpen(state){
 $('#nav').classList.toggle('open',state);
 menu.setAttribute('aria-expanded',state);
}
menu.onclick=()=>menuOpen(!$('#nav').classList.contains('open'));
document.addEventListener('click',e=>{if(!menu.contains(e.target))menuOpen(false)});
document.addEventListener('keydown',e=>{if(e.key==='Escape')menuOpen(false)});
function navState(){
 const atEnd = innerHeight+scrollY>=document.documentElement.scrollHeight-3;
 const section = atEnd ? 'citation' : $$('main section').filter(s=>s.getBoundingClientRect().top < 114).pop()?.id;
 $$('#nav a').forEach(a=>a.classList.toggle('current',a.hash==='#'+section));
}
window.addEventListener('scroll',navState,{passive:true});
$('#copy').onclick=async()=>{
 try{await navigator.clipboard.writeText($('#bib').textContent)}
 catch{
   const range=document.createRange();range.selectNodeContents($('#bib'));
   const selection=getSelection();selection.removeAllRanges();selection.addRange(range);
   if(!document.execCommand('copy')){$('#copy span').textContent='Press Ctrl/Cmd + C';return}
 }
 $('#copy span').textContent='Copied';
 setTimeout(()=>$('#copy span').textContent='Copy BibTeX',2000);
};

// Use the same reviewed file for the table, charts and JSON download.
async function loadResults() {
  const response = await fetch('leaderboard/data/results.json');
  if (!response.ok) throw new Error('Leaderboard HTTP ' + response.status);
  window.AVI_RESULTS = await response.json();
  // These classic scripts share the ranking state and must execute in order.
  for (const name of ['rankings', 'progress', 'research', 'sidebar']) {
    const script = document.createElement('script');
    script.async = false;
    script.src = name + '.js?v=2';
    script.onerror = reportError;
    document.head.append(script);
  }
}
function reportError(error) {
  console.error(error);
  $('#modelcount').textContent = 'Could not load rankings. Please reload the page.';
}
loadResults().catch(reportError);
