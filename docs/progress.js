'use strict';

(() => {
  const chart = $('#avi-index-trend');
  const plot = $('#timeline');
  const lines = $('.trend-lines');
  const points = $('#points');
  const info = $('#point-info');
  const toggle = $('#toggle-progress');
  const picker = $('#metric');
  const benchmark = window.AVI_RESULTS.chart_benchmark_version;
  const tickDate = new Intl.DateTimeFormat('en-US', {month:'short',year:'numeric',timeZone:'UTC'});
  const fullDate = new Intl.DateTimeFormat('en-US', {month:'short',day:'numeric',year:'numeric',timeZone:'UTC'});
  const clamp = (v, lo, hi) => Math.max(lo, Math.min(v,hi));
  const rows = all.filter(m => m.benchmark_version === benchmark && /^\d{4}-\d\d-\d\d$/.test(m.model_release_date))
    .map(m => ({...m,time:Date.parse(m.model_release_date+'T00:00:00Z')}))
    .filter(m => Number.isFinite(m.time))
    .sort((a,b) => a.time-b.time || a.model_name.localeCompare(b.model_name));
  const providers = ['All', ...new Set(rows.map(m => m.provider).sort())];
  const metrics = ['l4_domain','overall','perception','understanding','reasoning','sensation','l1_task','l2_modality','l3_stage'];
  let metric = sort;
  const selected=new Set((initial.get('providers')||'').split(',').filter(p=>providers.slice(1).includes(p)));
  const recordToggle=$('#record');
  recordToggle.checked=initial.has('record');
  recordToggle.onchange=draw;
  function markRow(id){
    $('.entry.traced')?.classList.remove('traced');
    if(id) document.querySelector('.entry[data-id="'+id+'"]')?.classList.add('traced');
  }
  let active, pinned = false, hideTimer;

  picker.innerHTML = metrics.map(key => `<option value="${key}">${titles[key]}</option>`).join('');
  picker.onchange=()=>orderBy(picker.value,false);
  function syncPicker(){
    metric = picker.value = sort;
    $('#metric-title').textContent = titles[metric];
    draw();
  }
  document.addEventListener('metricchange',syncPicker);
  $('.providers').innerHTML = providers.map(p => `<button aria-pressed="${p==='All'}" aria-label="${p==='All'?'All providers':p}" title="${p==='All'?'All providers':p}">${p==='All'?'All':logo(p)+'<span>'+p+'</span>'}</button>`).join('');
  const filters = $$('.providers button');
  filters.forEach((b,i) => b.onclick = () => {
    const key=providers[i];
    if (!i) selected.clear();
    else if(selected.has(key)) selected.delete(key);
    else selected.add(key);
    if(selected.size===providers.length-1)selected.clear();
    draw();
  });
  toggle.onclick = () => {
    chart.hidden = !chart.hidden;
    toggle.setAttribute('aria-expanded',!chart.hidden);
    toggle.querySelector('span').textContent = chart.hidden ? 'Show chart' : 'Hide chart';
    if (!chart.hidden) draw();
  };

  function close() {
    clearTimeout(hideTimer);
    active?.setAttribute('aria-expanded','false');
    markRow(null);
    active = null;
    pinned = false;
    info.hidden = true;
  }
  function leave() {
    clearTimeout(hideTimer);
    if (!pinned) hideTimer = setTimeout(close,220);
  }
  function inspect(point, pin) {
    clearTimeout(hideTimer);
    const {m, button, x, y} = point;
    if (active === button) {
      if (pin) pinned = true;
      return;
    }
    close();
    pinned = pin;
    markRow(m.id);
    active = button;
    button.setAttribute('aria-expanded','true');
    const source = (href, name) => href ? `<a href="${href}" target="_blank" rel="noopener noreferrer">${name} ${icon('external')}</a>` : '';
    info.innerHTML = `<strong>${m.model_name}</strong>
      <span>${m.provider} · ${fullDate.format(m.time)}</span>
      <div class="point-score">${titles[metric]} <b>${fixed(m.values[metric])}</b></div>
      <div class="point-links">${source(m.model_release_source_url,'Release source')}${source(m.source.url,'Score source')}</div>
      <button class="find-model">View in table ${icon('right')}</button>`;
    info.querySelector('button').onclick = () => {
      close();
      showModel(m.id,true).scrollIntoView({block:'center'});
    };
    info.hidden = false;
    const w = info.offsetWidth, h = info.offsetHeight;
    const left = x + w + 20 < plot.clientWidth ? x + 19 : x - w - 19;
    info.style.left = clamp(left,0,plot.clientWidth-w)+'px';
    const beside = left >= 0 && left+w <= plot.clientWidth;
    const top = beside ? clamp(y-h/2,0,plot.clientHeight-h) : (y > plot.clientHeight/2 ? y-h-19 : y+19);
    info.style.top = top+'px';
  }
  info.onpointerenter = () => clearTimeout(hideTimer);
  info.onpointerleave = leave;
  info.onfocusin = () => {pinned = true; clearTimeout(hideTimer)};
  document.addEventListener('pointerdown',e => {
    if (!info.contains(e.target) && !active?.contains(e.target)) close();
  });
  document.addEventListener('focusin',e => {
    if (!plot.contains(e.target)) close();
  });
  plot.onkeydown = e => {
    if (!active) return;
    if (e.key === 'Escape') {
      e.preventDefault();
      active.focus({preventScroll:true});
      close();
    } else if (active === document.activeElement && e.key === 'Tab' && !e.shiftKey && pinned) {
      e.preventDefault();
      info.querySelector('a,button').focus();
    } else if (active === document.activeElement && ['ArrowLeft','ArrowRight'].includes(e.key)) {
      e.preventDefault();
      const next = e.key === 'ArrowLeft' ? active.previousElementSibling : active.nextElementSibling;
      if (next?.matches('button')) next.focus({preventScroll:true});
    }
  };

  function marker(p) {
    const button = document.createElement('button');
    p.button = button;
    button.className = 'trend-dot'+(p.focused?'':' muted');
    button.style.left = p.x+'px';
    button.style.top = p.y+'px';
    button.innerHTML = logo(p.m.provider);
    button.setAttribute('aria-label',`${p.m.model_name}, ${fullDate.format(p.m.time)}, ${titles[metric]} ${fixed(p.m.values[metric])}`);
    button.setAttribute('aria-expanded','false');
    button.setAttribute('aria-controls','point-info');
    button.onpointerenter = e => {
      if (e.pointerType === 'mouse' && !pinned) inspect(p,false);
    };
    button.onpointerleave = leave;
    button.onfocus = () => inspect(p,false);
    button.onclick = () => {
      if (active===button && pinned) close();
      else inspect(p,true);
    };
    points.append(button);
  }

  // Preserve exact coordinates in the line, even when nearby badges need separation.
  function separate(data, left, right, bottom) {
    const placed = [];
    for (const p of [...data].reverse()) {
      let found = false;
      for (let radius=0; radius<100 && !found; radius+=5) {
        for (let step=0;step<16;step++) {
          const angle = Math.PI * step / 8;
          const x = p.x0 + radius*Math.cos(angle), y = p.y0 + radius*Math.sin(angle);
          if (x<left || x>right || y<15 || y>bottom-14) continue;
          if (placed.every(q => Math.hypot(q.x-x,q.y-y)>=32)) {
            p.x=x; p.y=y;
            found=true;
            break;
          }
        }
      }
      placed.push(p);
    }
  }

  // Label the most informative points first, leaving room for badges and the line.
  function annotate(data, width, bottom) {
    const narrow = width < 620;
    const label = document.createElement('span');
    label.className = 'trend-label';
    points.append(label);
    const occupied = data.map(p => [p.x-17,p.y-17,p.x+17,p.y+17]);
    for (let i=1;i<data.length;i++) {
      const a=data[i-1], b=data[i];
      const steps = Math.ceil(Math.hypot(b.x0-a.x0,b.y0-a.y0)/7);
      for (let j=0;j<steps;j++) {
        const x=a.x0+(b.x0-a.x0)*j/steps, y=a.y0+(b.y0-a.y0)*j/steps;
        occupied.push([x-3,y-4,x+3,y+4]);
      }
    }
    if(recordToggle.checked){
      const records=data.filter(p=>p.record);
      records.forEach((p,i)=>{
        const next=records[i+1],end=next?.x0??data.at(-1).x0;
        occupied.push([p.x0,p.y0-4,end,p.y0+4]);
        if(next)occupied.push([end-4,next.y0,end+4,p.y0]);
      });
    }
    const high = data.filter(p=>p.focused).sort((a,b) => b.m.values[metric]-a.m.values[metric]);
    const priority = new Set([high[0],...high.filter(p=>p.record),...high]);
    let remaining = narrow ? 2 : Math.min(8,Math.floor(width/142));
    for (const p of priority) {
      if (!remaining) break;
      const name = p.m.model_name.replace(' (medium)','');
      label.innerHTML = `${name} <b>${fixed(p.m.values[metric])}</b>`;
      const w=label.offsetWidth,h=label.offsetHeight;
      const start=clamp(p.x-w/2,narrow?28:38,width-w-2);
      const options=[[start,p.y-h-21],[start,p.y+21],[p.x-w-21,p.y-h/2],[p.x+21,p.y-h/2],
        [p.x-w-19,p.y-h-2],[p.x+19,p.y-h-2],[p.x-w-12,p.y-h-18],[p.x+12,p.y+18]];
      for (const [x,y] of options) {
        if (x<27 || y<0 || x+w>width || y+h>bottom-5) continue;
        if (occupied.some(([l,t,r,b])=>x<r && x+w>l && y<b && y+h>t)) continue;
        occupied.push([x-7,y-5,x+w+7,y+h+5]);
        const copy=label.cloneNode(true);
        copy.style.left=x+'px';
        copy.style.top=y+'px';
        copy.setAttribute('aria-hidden','true');
        points.append(copy);
        remaining--;
        break;
      }
    }
    label.remove();
  }

  let lastWidth;
  function draw() {
    const width=plot.clientWidth, height=plot.clientHeight;
    if (!width) return;
    lastWidth=width;
    close();
    points.replaceChildren();
    lines.replaceChildren();
    const eligible = rows.filter(m=>Number.isFinite(m.values[metric]) && m.values[metric]>=0 && m.values[metric]<=100);
    filters.forEach((button,j)=>button.setAttribute('aria-pressed',j?selected.has(providers[j]):!selected.size));
    const visible = eligible.filter(m=>!selected.size||selected.has(m.provider));
    $('#trend-count').textContent = `${selected.size?visible.length+' highlighted · ':''}Release dates · ${benchmark}`;
    if (!visible.length) {
      points.textContent='No dated results for this selection.';
      return;
    }

    const compact=width<620;
    const left=compact?28:36, right=width-(compact?20:36), top=compact?34:30, bottom=height-35;
    // Keep the date and score scales fixed when filtering a provider.
    const startYear=new Date(eligible[0].time).getUTCFullYear();
    const endYear=new Date(eligible.at(-1).time).getUTCFullYear()+1;
    const start=Date.UTC(startYear,0), end=Date.UTC(endYear,0);
    const step=compact ? 20 : 10;
    const ceiling=Math.max(step,Math.ceil(Math.max(...eligible.map(m=>m.values[metric]))/step)*step);
    const x=time=>left+(time-start)/(end-start)*(right-left);
    const y=score=>bottom-score/ceiling*(bottom-top);
    const months=(endYear-startYear)*12;
    const tickStep=[1,2,3,6,12,24,36,60].find(n=>n*(right-left)/months>=(compact?60:112))||60;
    let svg = '';
    for (let v=0;v<=ceiling;v+=step) {
      svg+=`<path class="grid-y" d="M${left} ${y(v)}H${right}" ${v?'stroke-dasharray="3 4"':''}/>
        <text text-anchor="end" x="${left-10}" y="${y(v)+4}">${v}</text>`;
    }
    for (let i=0;i<=months;i+=tickStep) {
      const time=Date.UTC(startYear,i);
      const tick=tickStep>=12 ? new Date(time).getUTCFullYear() : tickDate.format(time);
      svg+=`<text x="${x(time)}" y="${bottom+24}" text-anchor="middle">${tick}</text>`;
    }
    let best=-1;
    const data=eligible.map(m=>{
      const x0=x(m.time),y0=y(m.values[metric]);
      const focused=!selected.size||selected.has(m.provider);
      const record=focused && m.values[metric]>best;
      if(record)best=m.values[metric];
      return {m,x0,y0,x:x0,y:y0,record,focused};
    });
    const path=data.map(p=>p.x0+','+p.y0).join(' ');
    const faded=selected.size||recordToggle.checked;
    if(data.length>1) svg+=`<polyline points="${path}" class="progress-line" opacity="${faded ? .32 : 1}"/>`;
    if(recordToggle.checked){
      const records=data.filter(p=>p.record);
      const first=records[0];
      const steps=records.slice(1).map(p=>'H'+p.x0+'V'+p.y0).join(' ');
      svg+=`<path class="record-line" d="M${first.x0} ${first.y0}${steps} H${data.at(-1).x0}" fill="none" stroke="#2457c5" stroke-width="2"/>`;
    }
    separate(data,left,right,bottom);
    for(const p of data) {
      if (Math.hypot(p.x-p.x0,p.y-p.y0)>12) {
        svg+=`<path class="stem" d="M${p.x0} ${p.y0}L${p.x} ${p.y}"/><circle class="anchor" cx="${p.x0}" cy="${p.y0}" r="3"/>`;
      }
      marker(p);
    }
    lines.innerHTML=svg;
    annotate(data,width,bottom);
  }
  new ResizeObserver(()=>{if (plot.clientWidth!==lastWidth) draw()}).observe(plot);
  document.fonts.ready.then(draw);
  syncPicker();
})();
