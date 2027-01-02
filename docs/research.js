'use strict';
(() => {
  const compare=$('#comparison');
  const ids=knownIds('compare');
  const selected=[...new Set([...ids,...all.map(m=>m.id)])].slice(0,ids.length>2?3:2);
  const ranking=k=>[...all].sort((a,b)=>b.values[k]-a.values[k]);
  const labels={...titles,l4_domain:'L4 · AVI-Index',sensation:'Primitive Sensation'};
  function renderComparison(){
    const models=selected.map(id=>all.find(m=>m.id===id));
    $('#choices').innerHTML=[0,1,2].map(i=>`<label>Model ${i+1}
    <select aria-label="Model ${i+1}">${i===2?'<option value="">+ Add a model</option>':''}
      ${all.map(m=>`<option value="${m.id}" ${selected[i]===m.id?'selected':selected.includes(m.id)?'disabled':''}>${m.model_name}</option>`).join('')}
    </select></label>`).join('');
    $$('#choices select').forEach((control,i)=>control.onchange=()=>{
      if(control.value)selected[i]=control.value;
      else selected.pop();
      renderComparison();
      $$('#choices select')[i].focus();
    });
    const metrics=['overall','perception','understanding','reasoning','sensation','l1_task','l2_modality','l3_stage','l4_domain'];
    $('#scores').innerHTML=`<table aria-label="Scores by model"><thead><tr><th>Metric</th>${models.map((m,i)=>`<th>${logo(m.provider)}<span>${m.model_name.replace(' (medium)','')}</span><small> #${i+1}</small></th>`).join('')}</tr></thead><tbody>
    ${metrics.map(k=>{
      const high=Math.max(...models.map(m=>m.values[k]));
      return `<tr><th scope="row">${labels[k]}</th>${models.map(m=>`<td class="${m.values[k]===high?'winner':''}">${fixed(m.values[k])}</td>`).join('')}</tr>`;
    }).join('')}</tbody></table>`;
  }
  renderComparison();
  if(ids.length>=2)compare.showModal();

  const providers=()=>$$('.providers button[aria-pressed=true] img').map(el=>el.alt);
  function viewLink(){
    const url=new URL(location.href);
    url.search='';
    url.hash='leaderboard';
    const q=url.searchParams;
    q.set('metric',sort);
    if(mode!=='stages')q.set('view',mode);
    if(!desc)q.set('order','asc');
    if(providers().length)q.set('providers',providers().join(','));
    if($('#record').checked)q.set('record','1');
    if(expanded.size)q.set('open',[...expanded].join(','));
    if(compare.open)q.set('compare',selected.join(','));
    return url.href;
  }
  let timer;
  $$('.share').forEach(b=>b.onclick=async()=>{
    const link=viewLink();
    try{await navigator.clipboard.writeText(link)}
    catch {window.prompt('Copy link',link);return}
    const status=$('#notice');
    (compare.open?compare:document.body).append(status);
    status.textContent='Link copied';
    clearTimeout(timer);
    timer=setTimeout(()=>status.textContent='',2000);
  });

  const levels=[
    ['l1_task','Task-Adaptive','Average the Perception, Understanding and Reasoning scores. Each stage carries equal weight regardless of its number of tasks.'],
    ['l2_modality','Modality-Adaptive','Reduce L1 in proportion to the gap between audio-dominant and visual-dominant tasks. The penalty is the absolute difference between the two averages divided by their sum.'],
    ['l3_stage','Stage-Adaptive','Adjust each task for chance performance. When Reasoning exceeds the weaker of Perception and Understanding, reduce L2 by half the relative excess over that prerequisite, measured against Reasoning.'],
    ['l4_domain','Domain-Adaptive · AVI-Index','Take the harmonic mean of L3 and modality-balanced Primitive Sensation. The latter adjusts PriSe for the gap between its audio and visual tasks. A low score in either domain limits the final result.']
  ];
  const panel=$('#level-detail');
  $$('.evo-levels li').forEach((li,i)=>{
    const [key,label,description]=levels[i];
    const heading=li.querySelector('h3');
    heading.innerHTML=`<button aria-expanded="false" aria-controls="level-detail">${heading.innerHTML} ${icon('down')}</button>`;
    const button=heading.querySelector('button');
    button.onclick=()=>{
      const show=button.getAttribute('aria-expanded')==='false';
      $$('.evo-levels button').forEach(b=>b.setAttribute('aria-expanded',b===button&&show));
      panel.hidden=!show;
      if(!show)return;
      panel.innerHTML=`<div><h3>L${i+1} · ${label}</h3><p>${description}</p>
        <a href="#leaderboard">Rank by L${i+1} ${icon('right')}</a></div>
        <ol aria-label="Three highest scores">${ranking(key).slice(0,3).map(m=>`<li>${logo(m.provider)} ${modelName(m)}<b>${fixed(m.values[key])}</b></li>`).join('')}</ol>`;
      panel.querySelector('a').onclick=()=>{mode='taxonomy';orderBy(key,false)};
      if(panel.getBoundingClientRect().bottom>innerHeight)panel.scrollIntoView({block:'nearest'});
    };
  });

  // Render a publication-sized chart, independent of viewport size.
  function saveFigure(trend) {
    const c=document.createElement('canvas'),ctx=c.getContext('2d');
    const active=providers();
    const isFocused=m=>!active.length||active.includes(m.provider);
    const data=trend?all.filter(m=>m.model_release_date&&m.benchmark_version===window.AVI_RESULTS.chart_benchmark_version).sort((a,b)=>a.model_release_date.localeCompare(b.model_release_date)):all;
    const height=Math.max(620,190+data.length*39);
    c.width=2400;c.height=height*2;ctx.scale(2,2);
    const ink='#122039',blue='#2457c5',gray='#657389',red='#c73530';
    ctx.fillStyle='white';ctx.fillRect(0,0,1200,height);
    function text(str,x,y,size=15,color=ink,align='left',weight=500){
      ctx.font=weight+' '+size+'px "JetBrains Mono", monospace';
      ctx.textAlign=align;ctx.fillStyle=color;ctx.fillText(str,x,y);
    }
    function line(x,y,x2,y2,color='#d9e2ef',width=1){
      ctx.strokeStyle=color;ctx.lineWidth=width;ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x2,y2);ctx.stroke();
    }
    function dot(x,y,r,color){
      ctx.fillStyle=color;ctx.beginPath();ctx.arc(x,y,r,0,2*Math.PI);ctx.fill();
    }
    text('AVI-Bench   /   '+(trend?'Model progress · '+titles[sort]:'Primitive Sensation and Reasoning'),44,55,27,ink,'left',750);
    const record=trend&&$('#record').checked;
    if(trend){
      text('Model release dates'+(record?'   /   Best so far':'')+(active.length?'   /   '+active.join(', '):''),44,89,16,gray);
      const start=Number(data[0].model_release_date.slice(0,4)),end=1+Number(data.at(-1).model_release_date.slice(0,4));
      const bottom=height-83,top=140;
      const max=Math.ceil(Math.max(...data.map(m=>m.values[sort]))/10)*10;
      const x=t=>70+630*(t-Date.UTC(start,0))/(Date.UTC(end,0)-Date.UTC(start,0));
      const y=v=>bottom-(bottom-top)*v/max;
      for(let i=0;i<=max;i+=10){line(70,y(i),700,y(i));text(i,57,y(i)+5,14,gray,'right')}
      for(let i=start;i<=end;i++)text(i,x(Date.UTC(i,0)),bottom+26,14,gray,'center');
      let prev,best=-1,last;
      data.forEach((m,i)=>{
        const X=x(Date.parse(m.model_release_date)),Y=y(m.values[sort]),row=151+i*39;
        if(prev)line(...prev,X,Y,'#b4c1d3',2);
        prev=[X,Y];
        if(record&&isFocused(m)&&m.values[sort]>best){
          if(last){line(...last,X,last[1],blue,2);line(X,last[1],X,Y,blue,2)}
          best=m.values[sort];last=prev;
        }
        ctx.globalAlpha=isFocused(m)?1:.4;
        text(m.model_release_date,745,row,14,gray);
        text(m.model_name.replace(' (medium)',''),847,row,15);
        text(fixed(m.values[sort]),1155,row,16,blue,'right',700);
        ctx.globalAlpha=1;
      });
      if(last)line(...last,prev[0],last[1],blue,2);
      for(const m of data)dot(x(Date.parse(m.model_release_date)),y(m.values[sort]),5,isFocused(m)?blue:'#b4c1d3');
    } else {
      text('● Primitive Sensation',44,94,16,blue);text('● Reasoning',285,94,16,red);
      data.forEach((m,i)=>{
        const y=145+i*39,x1=310+m.values.sensation*8.3,x2=310+m.values.reasoning*8.3;
        text(m.model_name,44,y+5);line(x1,y,x2,y,'#bac6d7',2);
        dot(x1,y,6,blue);dot(x2,y,6,red);
        text(fixed(m.values.sensation),x1-12,y+5,15,blue,'right');
        text(fixed(m.values.reasoning),x2+12,y+5,15,red);
      });
    }
    text('ICML 2026   /   '+window.AVI_RESULTS.chart_benchmark_version+'   /   '+$('#updated').textContent,44,height-20,13,gray);
    const a=document.createElement('a');
    a.href=c.toDataURL();a.download='AVI-Bench-'+(trend?titles[sort]:'PriSe-Reasoning')+'.png';a.click();
  }
  $('#save-plot').onclick=()=>saveFigure(false);
  $('#save-trend').onclick=()=>saveFigure(true);
})();
