'use strict';

// Keep dots in document space, so the grid travels with the paper while scrolling.
// The canvas only covers the visible rows and a short buffer above and below.
function createPageField(hero, objects, beat, getTime) {
  const canvas = document.getElementById('field');
  const ctx = canvas.getContext('2d');
  const art = hero.querySelector('.art');
  const nodes = [...art.querySelectorAll('.shapes g[fill="white"] circle')];
  const cycle = 2*Math.PI/beat;
  const points = [];
  const buffer = 160;
  const fade = v => Math.max(0,Math.min(1,v));
  let width, height, top, step, scale, last = -1;
  let originX, originY, left, right;

  // Positions for the spring are viewport-relative. A ripple stays on the
  // part of the document that was clicked, even if the user scrolls away.
  let pointer=null, previous=null, enabled=false, activeUntil=0;
  const rings=[];
  const lifetime=1.25;
  const active=()=>getTime()<activeUntil;
  function leave(){
    pointer=previous=null;
    activeUntil=Math.max(activeUntil,getTime()+.42);
  }
  function allowed(e){
    return enabled && !e.target.closest('dialog,#motion,header,#page-sidebar,.side-rail-toggle,.side-rail-backdrop');
  }
  function follow(e){
    if(!e.isPrimary || e.pointerType==='touch' || !allowed(e)){
      if(pointer)leave();
      return;
    }
    pointer={x:e.clientX,y:e.clientY,at:getTime()};
    activeUntil=Math.max(activeUntil,pointer.at+.65);
  }
  function pulse(e){
    if(!allowed(e) || e.button!==0 || !e.detail)return;
    const at=getTime();
    if(rings.length===3) rings.shift();
    rings.push({x:e.pageX,y:e.pageY,at});
    activeUntil=at+lifetime;
  }
  const passive={capture:true,passive:true};
  document.addEventListener('pointermove',follow,passive);
  document.addEventListener('click',pulse,passive);
  document.documentElement.addEventListener('pointerleave',leave);
  document.addEventListener('pointercancel',leave,passive);
  window.addEventListener('blur',leave);

  function setEnabled(value){
    enabled=value;
    if(value)return;
    pointer=previous=null;
    rings.length=0;
    activeUntil=0;
    for(const p of points) p.sx=p.sy=p.vx=p.vy=p.light=0;
  }

  function layout() {
    top = Math.max(0,Math.floor(scrollY/buffer)*buffer-buffer);
    canvas.style.transform = 'translateY('+top+'px)';
    points.length = 0;
    const start = top - top%step;
    const radius = width<600 ? .85 : 1;
    for(let x=width/2-Math.ceil(width/step/2)*step;x<width+step;x+=step){
      // The outer margins can take a little more contrast than the text column.
      const margin = Math.max(left-x,x-right);
      const edge = width < 700 ? .55*fade((margin+16)/42) : fade((margin+54)/120);
      for(let y=start;y<top+height+step;y+=step){
        const ax=(x-originX)/scale, ay=(y-originY)/scale;
        const weight=fade((1-Math.hypot((ax-320)/490,(ay-208)/244))*2.4);
        const rays=weight ? nodes.map(node=>{
          const dx=ax-Number(node.getAttribute('cx')), dy=ay-Number(node.getAttribute('cy'));
          const dist=Math.hypot(dx,dy)||1;
          return {dx:dx/dist,dy:dy/dist,dist};
        }):null;
        points.push({
          x, y:y-top, rays, weight, edge, radius,
          sx:0, sy:0, vx:0, vy:0, light:0,
          // A broad, slowly travelling wave that continues below the hero.
          phase:y/121+x/204+1.28*Math.sin(x/245-y/430),
          cross:x/158-y/193
        });
      }
    }
    last = -1;
  }

  function resize() {
    const box=art.getBoundingClientRect();
    const content=hero.querySelector('.hero').getBoundingClientRect();
    left=content.left;right=content.right;
    originX=box.left;originY=box.top+scrollY;
    scale=box.width/640;
    width=canvas.clientWidth;
    height=window.innerHeight+3*buffer;
    step=width<600?17:Math.max(21,Math.round(width/96));
    const density=Math.min(2,window.devicePixelRatio||1,Math.sqrt(6500000/(width*height)));
    canvas.style.height=height+'px';
    canvas.width=Math.round(width*density);
    canvas.height=Math.round(height*density);
    ctx.setTransform(canvas.width/width,0,0,canvas.height/height,0,0);
    ctx.fillStyle='#345879';
    layout();
    draw(getTime());
  }

  function draw(t) {
    const dt=last<0?0:Math.min(.08,t-last);
    if(last>=0 && !active() && dt<1/30-.001) return;
    last=t;
    // Exact damped spring step for a constant target over this frame.
    const decay=Math.exp(-18*dt), c=decay*Math.cos(26*dt), s=decay*Math.sin(26*dt)/26;
    const linger=Math.exp(-dt*10);
    const reach=Math.max(118,step*5);
    const offset=scrollY-top;
    const intensity=pointer ? .32+.68*fade(1-(t-pointer.at-.08)/.52) : 0;
    // Sweep the gap between frames so a fast gesture still displaces dots.
    let ux=0,uy=0;
    if(pointer && previous && pointer.at-previous.at<.12){
      ux=previous.x-pointer.x;uy=previous.y-pointer.y;
    }
    const length2=ux*ux+uy*uy;
    previous=pointer;
    while(rings.length && t-rings[0].at>=lifetime) rings.shift();
    for(const ring of rings){
      const age=t-ring.at;
      ring.radius=410*age/(1+.47*age);
      ring.strength=fade(1-(age-.22)/(lifetime-.22));
      ring.cy=ring.y-top;
    }
    const radii=objects.map(o=>((t-o.delay+cycle)%cycle)*150);
    const gain=radii.map(r=>Math.min(1,r/55,Math.max(0,(485-r)/110)));
    ctx.clearRect(0,0,width,height);
    let blue=false;
    ctx.fillStyle='#345879';
    for(const p of points){
      const a=p.phase-t*.68, b=p.cross+t*.4;
      const crest=(1+Math.cos(a+.42*Math.sin(b)))*.5;
      const wave=crest*crest*crest;
      const ambient=(1-p.weight)*(.63+.37*p.edge);
      let dx=ambient*(2.8*Math.sin(b)+1.5*Math.sin(a));
      let dy=ambient*(4.7*Math.sin(a)+1.7*Math.cos(b));
      let energy=0;
      if(p.rays){
        for(let i=0;i<p.rays.length;i++){
          const ray=p.rays[i],u=(ray.dist-radii[i])/53;
          if(Math.abs(u)>2.6) continue;
          const pulse=gain[i]*Math.exp(-u*u)*p.weight;
          const shift=6.8*scale*u*pulse;
          dx+=ray.dx*shift;
          dy+=ray.dy*shift;
          energy+=pulse;
        }
      }
      const hit=Math.min(1.5,energy);
      const quiet=.087+.083*p.edge+wave*(.065+.062*p.edge);
      let tx=0,ty=0,light=0;
      if(pointer){
        let x=p.x-pointer.x, y=p.y-pointer.y-offset;
        const along=length2?fade((x*ux+y*uy)/length2):0;
        x-=ux*along;y-=uy*along;
        const fraction=(x*x+y*y)/(reach*reach);
        if(fraction<1){
          const influence=(1-fraction)**3*intensity;
          tx=x*.41*influence;ty=y*.41*influence;
          light=influence;
        }
      }
      if(light || p.light>0){
        const x=p.sx-tx, y=p.sy-ty;
        p.sx=tx+(c+18*s)*x+s*p.vx;
        p.sy=ty+(c+18*s)*y+s*p.vy;
        p.vx=(c-18*s)*p.vx-1000*s*x;
        p.vy=(c-18*s)*p.vy-1000*s*y;
        p.light=Math.max(light,p.light*linger);
        if(p.light<.003)p.sx=p.sy=p.vx=p.vy=p.light=0;
        dx+=p.sx;dy+=p.sy;
      }

      // A travelling crest followed by a smaller return wave, drawn entirely
      // with the existing dots. The canvas never handles clicks itself.
      let ripple=0;
      for(const ring of rings){
        const x=p.x-ring.x, y=p.y-ring.cy;
        if(Math.abs(x)>ring.radius+72||Math.abs(y)>ring.radius+72)continue;
        const d=Math.sqrt(x*x+y*y), u=(d-ring.radius)/24;
        if(u>3||u< -4)continue;
        const front=Math.exp(-u*u), tail=Math.exp(-((u+1.65)**2));
        const push=(front-.54*tail)*ring.strength*12/Math.max(d,15);
        dx+=x*push;dy+=y*push;
        ripple+=(front+.33*tail)*ring.strength;
      }
      // Limit overlapping clicks, and keep the centre of narrow text columns quiet.
      if(ripple>1){
        const limit=Math.min(1,16/Math.hypot(dx,dy));
        dx*=limit;dy*=limit;
      }
      const visibility=(width<600 ? .70 : .86)+.14*Math.max(p.edge,p.weight);
      const response=fade(.9*p.light+ripple)*visibility;
      if(blue!==(response>.08)){
        blue=!blue;
        ctx.fillStyle=blue?'#2457b6':'#345879';
      }
      ctx.globalAlpha=Math.min(.77,quiet*(1-p.weight)+.135*(p.weight+hit)+.52*response);
      ctx.beginPath();
      ctx.arc(p.x+dx,p.y+dy,p.radius*(1+.19*wave*ambient+.21*hit+1.18*response),0,2*Math.PI);
      ctx.fill();
    }
  }

  function move() {
    if(scrollY<top+buffer/2 || scrollY+innerHeight>top+height-buffer/2) {
      const next=Math.max(0,Math.floor(scrollY/buffer)*buffer-buffer);
      if(next!==top){layout();draw(getTime())}
    }
  }
  window.addEventListener('scroll',move,{passive:true});
  window.addEventListener('resize',resize);
  document.fonts.ready.then(resize);
  return {resize,draw,active,setEnabled};
}
