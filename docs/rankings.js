'use strict';
const stages=[
 ['perception','Perception','1,494','Recognize objects and sounds. Locate the source of a sound in an image.','AMIC VMIC AVL AVM'],
 ['understanding','Understanding','808','Match related audio and video, or describe both in one sentence.','VAR AVR AVC'],
 ['reasoning','Reasoning','1,472','Answer questions, detect hallucinations and ground references in a video.','AVH VAH AVQA AVLG'],
 ['sensation','Primitive Sensation','2,090','Track subtle changes in simple stimuli with fewer semantic cues.','ASQA VSQA AVSQA']
];
const all=window.AVI_RESULTS.entries.map(e=>({...e,values:{overall:e.scores.overall,...e.scores.stages,...e.scores.taxonomy}}))
.sort((a,b)=>b.values.overall-a.values.overall);
const titles={overall:'Overall',l4_domain:'AVI-Index',perception:'Perception',understanding:'Understanding',reasoning:'Reasoning',sensation:'PriSe',l1_task:'L1 · Task',l2_modality:'L2 · Modality',l3_stage:'L3 · Stage'};
const columns={stages:Object.keys(titles).slice(0,6),taxonomy:['overall','l1_task','l2_modality','l3_stage','l4_domain']};
const logos={Google:'google.svg',OpenAI:'openai.svg',Xiaomi:'xiaomi.svg',Qwen:'qwen.webp',Baichuan:'baichuan.webp'};
const logo=p=>!Object.hasOwn(logos,p)?'':`<img class="logo" src="${logos[p].endsWith('.webp')?'assets/web':'leaderboard/assets/logos'}/${logos[p]}" alt="${p}">`;
const fixed=n=>n.toFixed(2);
const newest=all.map(m=>m.evaluation_date).filter(Boolean).sort().pop();
$('#updated').textContent='Updated '+new Date(newest+'T00:00:00Z').toLocaleDateString('en-US',{month:'short',day:'numeric',year:'numeric',timeZone:'UTC'});
$('#modelcount').textContent=all.length+' models';
const initial = new URLSearchParams(location.search);
const knownIds = key => (initial.get(key)||'').split(',').filter(id=>all.some(m=>m.id===id));
let mode=initial.get('view')==='taxonomy'?'taxonomy':'stages';
let sort=columns[mode].includes(initial.get('metric'))?initial.get('metric'):'l4_domain';
let desc=initial.get('order')!=='asc';
const expanded=new Set(knownIds('open'));
const compact=matchMedia('(max-width:1000px)');
const taskNames={
 AMIC:'Audio Multi-instance Classification', VMIC:'Visual Multi-instance Classification',
 AVL:'Audio-Visual Localization', AVM:'Audio-Visual Matching',
 VAR:'Visual-reference Audio Retrieval', AVR:'Audio-reference Visual Retrieval', AVC:'Audio-Visual Captioning',
 AVH:'Audio-reference Visual Hallucination', VAH:'Visual-reference Audio Hallucination',
 AVQA:'Audio-Visual Question Answering', AVLG:'Audio-Visual Language Grounding',
 ASQA:'Audio Sensation QA', VSQA:'Visual Sensation QA', AVSQA:'Audio-Visual Sensation QA'
};
const taskName=k=>'<abbr title="'+taskNames[k.toUpperCase()]+'">'+k.toUpperCase()+'</abbr>';
const leaders = Object.fromEntries(Object.keys(titles).map(k=>[k,
 [...new Set(all.map(m=>m.values[k]))].sort((a,b)=>b-a).slice(0,2)]));
const modelName=m=>m.model_name.replace(' (medium)',' <small>medium</small>');
function recent(m){
 const days=(Date.now()-Date.parse(m.evaluation_date))/86400000;
 return days>=0&&days<14?'<small class="recent" title="Evaluated in the last 14 days">New</small>':'';
}
function details(m){
 let taskEntries=Object.entries(m.scores.tasks);
 return `<div class="details">
 <div class="allMetrics">${columns[mode].map(k=>`<span>${titles[k]} <strong>${fixed(m.values[k])}</strong></span>`).join('')}</div>
 <div class="source"><a target="_blank" rel="noopener" href="${m.source.url}">${m.source.type==='paper'?'Paper result':'Maintainer evaluation'} ${icon('external')}</a> · ${m.evaluation_date||'ICML 2026'} · ${m.coverage.tasks_completed} tasks · ${m.benchmark_version}</div>
 <p>${m.notes}</p>
 ${taskEntries.length?`<div class="taskgrid">${taskEntries.map(([k,v])=>`<span>${taskName(k)} <b>${fixed(v)}</b></span>`).join('')}</div>`:''}</div>`;
}
function board(){
 $$('[data-mode]').forEach(t=>t.setAttribute('aria-pressed',t.dataset.mode===mode));
 const cols=columns[mode];
 const compactKey=sort==='overall'?'l4_domain':sort;
 const compactLabel={l4_domain:'AVI-Index',l1_task:'L1',l2_modality:'L2',l3_stage:'L3',understanding:'Underst.',perception:'Percept.',reasoning:'Reason.'};
 const visibleCols=compact.matches?['overall',compactKey]:cols;
 const scoreClass=k=>'score '+k+(k===compactKey?' mobile-metric':'');
 const label=k=>k==='l4_domain'&&mode==='taxonomy'?'L4 · AVI-Index':titles[k];
 const dir=desc?'descending':'ascending';
 $('thead').innerHTML=`<tr><th class="rank">Rank</th><th class="model">Model</th>${visibleCols.map(k=>
 `<th class="${scoreClass(k)}" aria-sort="${sort===k?dir:'none'}"><button data-sort="${k}"><span class="long">${label(k)}</span><span class="short">${compactLabel[k]||label(k)}</span>${icon(sort===k?(desc?'down':'up'):'sort')}</button></th>`).join('')}<th class="expand"></th></tr>`;
 $('#sort').innerHTML=cols.map(k=>`<option value="${k}" ${k===sort?'selected':''}>${label(k)}</option>`).join('');
 $('#direction').innerHTML=(desc?'Highest first':'Lowest first')+icon(desc?'down':'up');
 const ranked=[...all].sort((a,b)=>b.values[sort]-a.values[sort]);
 const rows=desc?ranked:[...ranked].reverse();
 $('tbody').innerHTML=rows.map(m=>{
   const rank=ranked.findIndex(o=>o.values[sort]===m.values[sort])+1;
   const open=expanded.has(m.id);
   return `<tr class="entry ${rank===1?'first':''}" data-id="${m.id}"><td class="rank"><span class="r${rank}">${rank}</span></td>
   <th class="model" scope="row"><button aria-expanded="${open}">${logo(m.provider)}<span>${modelName(m)}${recent(m)}</span></button></th>
   ${visibleCols.map(k=>`<td class="${scoreClass(k)} ${sort===k?'selected':''}">
    <span class="${['best','runner'][leaders[k].indexOf(m.values[k])]||''}">${fixed(m.values[k])}</span></td>`).join('')}
   <td class="expand">${icon(open?'up':'down')}</td></tr>
   ${open?`<tr class="detailrow"><td colspan="${visibleCols.length+3}">${details(m)}</td></tr>`:''}`;
 }).join('');
 $('#board-note').textContent=mode==='stages'?'Overall averages all four stages. PriSe stands for Primitive Sensation.':'L1–L4 account for task, modality, stage and domain effects. AVI-Index is the L4 score.';
}
function orderBy(k,toggle=true){
 desc=sort===k&&toggle?!desc:true;sort=k;
 if(!columns[mode].includes(k)) mode=mode==='taxonomy'?'stages':'taxonomy';
 board();
 document.dispatchEvent(new Event('metricchange'));
}
$('thead').onclick=e=>{
 const b=e.target.closest('[data-sort]');if(!b)return;
 orderBy(b.dataset.sort);$('[data-sort="'+sort+'"]').focus({preventScroll:true});
};
function showModel(key,open){
 if(open)expanded.add(key);else expanded.delete(key);
 board();
 const button=$('tr[data-id="'+key+'"] button');
 button.focus({preventScroll:true});
 return button;
}
$('tbody').onclick=e=>{
 const tr=e.target.closest('.entry');if(!tr)return;
 const key=tr.dataset.id;
 showModel(key, !expanded.has(key));
};
$('#direction').onclick=()=>orderBy(sort);
$('#sort').onchange=e=>orderBy(e.target.value,false);
$$('[data-mode]').forEach(b=>b.onclick=()=>{
 if(b.dataset.mode===mode)return;
 mode=b.dataset.mode;
 orderBy(columns[mode].includes(sort)?sort:'l4_domain',false);
});
compact.addEventListener('change',board);
board();

$('#stages').innerHTML='<div class="domain familiar">Familiar domain</div><div class="domain unfamiliar">Unfamiliar domain</div>'+stages.map(([k,name,n,txt,tasks])=>`<article class="${k}"><div>${icon(k)} ${n} samples</div><h3>${name}</h3><p>${txt}</p><small>${tasks.split(' ').map(taskName).join(' ')}</small></article>`).join('');
const gap=all.filter(m=>m.values.reasoning>m.values.sensation).length;
$('#highlight').innerHTML=`<strong>${gap} of ${all.length} models</strong> score higher on Reasoning than on Primitive Sensation. <span>Explore the gap ${icon('right')}</span>`;
$('#finding').textContent=`${gap} of ${all.length} models score higher on Reasoning than on Primitive Sensation. The model with the highest Overall score, ${all[0].model_name}, drops ${fixed(all[0].values.reasoning-all[0].values.sensation)} points between the two.`;
$('#plot').innerHTML=all.map(m=>`<div class="pair"><span>${m.model_name.replace(' (medium)','')}</span><div style="--a:${m.values.sensation}%;--b:${m.values.reasoning}%"><b>${fixed(m.values.sensation)}</b><b>${fixed(m.values.reasoning)}</b></div></div>`).join('');
navState();
