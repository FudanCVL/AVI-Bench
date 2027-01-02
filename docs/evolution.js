'use strict';

// Joint landmarks in four local 400-unit windows of the paper's illustration.
// A segment consists of its pivot, its distal joint and a clipping contour.
(() => {
  const rigs = [
    {
      x:80, pelvis:[165,567], chest:[168,542], neck:[174,418], shoulder:[111,461], rear:[218,465],
      body:'M103 430 L148 428 149 411 198 411 198 428 247 437 241 550 155 555 106 544 104 490Z',
      head:'M100 327 L124 327 121 278 136 278 137 327 267 334 265 419 108 411Z',
      arm:[[111,461],[92,525],'M91 441 Q137 436 138 462 L122 515 107 541 80 541 69 523 78 509 85 496Z'],
      fore:[[92,525],[98,607],'M76 516 Q92 502 112 517 L108 555 115 600 108 611 86 613 78 593 83 541Z'],
      hand:[[98,607],null,'M84 602 L108 601 124 632 113 648 80 641Z'],
      stand:'M113 548 L241 548 222 583 228 710 263 714 264 729 90 729 92 711 112 711 114 679 106 671 116 633Z',
      swing:0, period:3.6
    },
    {
      x:460, pelvis:[210,516], chest:[210,446], neck:[236,300], shoulder:[171,357], rear:[280,365],
      body:'M158 321 L212 327 220 293 257 293 252 329 290 343 269 447 263 453 186 453 144 432 148 388Z',
      head:'M185 213 L252 209 321 218 321 307 244 300 187 300Z',
      waist:'M194 432 L226 440 224 487 251 501 256 528 232 545 194 551 158 530 151 503 181 490Z',
      arm:[[171,357],[117,434],'M143 357 Q146 319 188 335 Q220 350 197 382 L164 391 132 431 116 449 96 430 144 370Z'],
      fore:[[117,434],[135,540],'M92 425 L108 414 138 420 145 440 134 458 150 510 141 522 149 542 122 545 106 499Z'],
      hand:[[135,540],null,'M117 534 L145 531 165 568 141 585 117 578Z'],
      thigh:[[198,517],[181,621],'M152 504 Q182 479 226 499 L225 538 209 548 192 608 184 625 166 621 176 595 177 542 155 534Z'],
      shin:[[181,621],[116,689],'M151 617 Q156 589 203 602 Q223 645 179 646 L153 680 131 687 115 700 104 683 124 669 130 655 154 635Z'],
      foot:[[288,699],null,'M262 709 L274 706 275 686 295 682 303 694 339 684 345 702 275 729 261 722Z',.365],
      sole:20, reach:54, lift:32, step:8, swing:25, period:1.2
    },
    {
      x:900, pelvis:[215,394], chest:[209,286], neck:[204,158], shoulder:[155,212], rear:[257,229],
      body:'M151 182 L185 181 185 146 232 146 229 182 266 191 267 276 256 296 174 294 150 287 167 245Z',
      head:'M160 81 L212 72 266 83 262 161 163 157Z',
      waist:'M168 282 L255 280 252 314 234 343 248 359 263 375 252 420 240 451 195 447 157 399 173 369 195 358 187 335 166 311 182 307Z',
      arm:[[155,212],[125,304],'M124 207 Q122 173 170 185 L191 199 180 235 158 240 139 297 133 311 110 306 114 280Z'],
      fore:[[125,304],[135,411],'M101 301 Q106 278 136 288 L154 299 144 324 150 407 125 420 108 324Z'],
      hand:[[135,411],null,'M122 404 L144 405 164 440 150 474 112 463 117 432Z'],
      thigh:[[188,393],[256,547],'M152 388 Q161 360 206 371 L226 403 216 417 254 477 276 519 268 544 250 555 227 517 178 435 174 423 151 412Z'],
      shin:[[256,547],[239,709],'M225 537 Q239 513 282 521 Q310 555 276 573 L271 585 289 591 273 672 256 677 253 712 219 711 227 673 217 665 230 583 242 580Z'],
      foot:[[239,709],null,'M204 724 L212 708 229 704 231 689 253 690 257 705 283 711 319 722 323 740 202 740Z'],
      sole:31, reach:76, lift:40, step:12, swing:20, period:1.35
    },
    {
      x:1280, pelvis:[197,383], chest:[197,258], neck:[187,103], shoulder:[133,163], rear:[246,178],
      body:'M126 141 L136 125 160 118 167 74 205 92 209 129 Q265 146 257 220 L250 268 224 245 190 260 145 268 127 234 125 200Z',
      head:'M134 36 Q138 -9 200 0 Q243 2 245 55 L251 72 239 86 240 112 204 106 159 87Z',
      waist:'M144 253 L189 254 Q218 231 246 248 L247 283 232 298 238 353 255 386 240 449 167 433 134 397 153 350 161 336 150 309 158 292Z',
      arm:[[133,163],[99,276],'M98 155 Q115 114 159 141 Q193 170 157 207 L137 218 111 277 87 276 86 245Z'],
      fore:[[99,276],[102,395],'M75 263 Q88 239 116 262 L124 286 120 295 124 379 113 400 89 405 87 379 79 303 72 287Z'],
      hand:[[102,395],null,'M90 389 L113 384 117 413 127 445 113 489 83 482 78 453Z'],
      thigh:[[171,384],[244,546],'M134 383 Q138 340 194 359 L213 387 254 490 259 505 274 535 248 557 231 535 214 523 160 424 159 416 135 409Z'],
      shin:[[244,546],[236,737],'M218 538 Q225 517 262 523 Q296 548 267 575 L274 587 257 704 249 714 250 738 224 741 220 704 210 582 224 568Z'],
      foot:[[236,737],null,'M214 745 L217 729 226 719 249 718 252 731 275 734 297 749 322 754 324 766 211 766Z'],
      sole:29, reach:95, lift:47, step:14, swing:18, period:1.5
    }
  ];

  const root = document.querySelector('#evolution');
  const canvases = [...root.querySelectorAll('canvas')];
  const motion = root.querySelector('.figure-tools button');
  const levels = [...root.querySelectorAll('li')];
  const reduce = matchMedia('(prefers-reduced-motion: reduce)');
  const art = new Image();
  const tau = Math.PI * 2;
  const radians = angle => angle * Math.PI / 180;
  const polar = (origin, length, angle) => [
    origin[0] + length * Math.sin(angle), origin[1] + length * Math.cos(angle)
  ];
  function rotatePoint([x,y], [ox,oy], angle) {
    const dx=x-ox, dy=y-oy;
    return [ox + dx*Math.cos(angle) - dy*Math.sin(angle), oy + dy*Math.cos(angle) + dx*Math.sin(angle)];
  }

  // Rasterize each clipped part once. The original PNG stays intact.
  function prepare(rig,index) {
    const ctx = canvases[index].getContext('2d');
    const scale = 1.5;
    function piece([pivot, tip, path, correction=0]) {
      const coords = path.match(/-?[\d.]+/g).map(Number);
      const xs=coords.filter((_,i)=>!(i%2)), ys=coords.filter((_,i)=>i%2);
      const left=Math.min(...xs), top=Math.min(...ys);
      const w=Math.max(...xs)-left, h=Math.max(...ys)-top;
      const sheet = document.createElement('canvas');
      sheet.width=Math.ceil(w*scale);
      sheet.height=Math.ceil(h*scale);
      const pen=sheet.getContext('2d');
      pen.scale(scale,scale);
      pen.translate(-left,-top);
      pen.clip(new Path2D(path));
      pen.drawImage(art,-rig.x*2,0,3072,1000);
      const dx=tip?tip[0]-pivot[0]:0, dy=tip?tip[1]-pivot[1]:0;
      return {
        length:Math.hypot(dx,dy),
        draw(to,angle=0){
          ctx.save();
          ctx.translate(...to);
          ctx.rotate(angle+correction+Math.atan2(dx,dy));
          ctx.drawImage(sheet,left-pivot[0],top-pivot[1],sheet.width/scale,sheet.height/scale);
          ctx.restore();
        }
      };
    }
    const head=piece([rig.neck,null,rig.head]);
    const body=piece([rig.chest,null,rig.body]);
    const waist=rig.waist && piece([rig.pelvis,null,rig.waist]);
    const parts=['arm','fore','hand','thigh','shin','foot'].map(key=>rig[key] && piece(rig[key]));
    const stand=rig.stand && piece([rig.pelvis,null,rig.stand]);
    const [upper,lower,hand,thigh,shin,foot]=parts;
    const origin=rig.pelvis;
    const sole=rig.sole;
    const base=780;
    const hipHeight=stand ? 0 : Math.sqrt((thigh.length+shin.length-1)**2-rig.reach**2)-3;
    const chestOffset=rig.chest[1]-origin[1];
    const rest = index===0;
    // The first figure is planted. Its antenna responds in short pulses.
    function signal(neck,rotation,t) {
      ctx.save();
      ctx.translate(...neck);
      ctx.rotate(rotation);
      ctx.translate(-rig.neck[0],-rig.neck[1]);
      for (let i=0;i<2;i++) {
        const elapsed=(t+.46)%3.6-i*.23;
        if(elapsed>1 || elapsed<0) continue;
        ctx.globalAlpha=Math.sin(elapsed*Math.PI)*.74;
        ctx.lineWidth=3.4;
        ctx.strokeStyle='#2457c5';
        ctx.lineCap='round';
        for(const angle of [0,Math.PI]) {
          ctx.beginPath();
          ctx.arc(129,289,12+elapsed*30,angle-.78,angle+.78);
          ctx.stroke();
        }
      }
      ctx.restore();
    }
    function arm(shoulder,phase,back) {
      const swing = rig.swing * Math.cos(phase);
      const a=radians(rest ? (back?12:-9)+4*Math.sin(phase) : -swing-4);
      const b=a+radians(rest ? 8 : 14 + 7*Math.sin(phase) + (index===1?11:0));
      const elbow=polar(shoulder,upper.length,a);
      const wrist=polar(elbow,lower.length,b);
      upper.draw(shoulder,-a);
      lower.draw(elbow,-b);
      hand.draw(wrist,-b*.6 + .08*Math.cos(phase));
    }
    function leg(hip,cycle) {
      // A foot travels at constant speed in contact and returns in an arc.
      const contact=.57;
      const progress=cycle<contact ? 0 : (cycle-contact)/(1-contact);
      const dx=cycle<contact ? 1-2*cycle/contact : -Math.cos(progress*Math.PI);
      const height=rig.lift*Math.sin(progress*Math.PI)*(1+.35*Math.cos(progress*Math.PI));
      const ankle=[hip[0]+rig.reach*dx,base-sole-height];
      const x=ankle[0]-hip[0], y=ankle[1]-hip[1];
      const d=Math.min(Math.hypot(x,y),thigh.length+shin.length-.01);
      const kneeAngle=Math.acos(Math.min(1,(thigh.length**2+d**2-shin.length**2)/(2*thigh.length*d)));
      const a=Math.atan2(x,y)+kneeAngle;
      const knee=polar(hip,thigh.length,a);
      const b=Math.atan2(ankle[0]-knee[0],ankle[1]-knee[1]);
      const tilt=(index===1 ? .32 : .27)*Math.sin(tau*progress);
      thigh.draw(hip,-a);
      shin.draw(knee,-b);
      foot.draw(ankle,tilt);
    }

    return time => {
      const cycle=(time/rig.period + [.16,.55,.05,.11][index])%1;
      const phase=tau*cycle;
      const rise=rest ? 0 : rig.step*(1-Math.cos(phase*2))*.5;
      const hip=[origin[0],rest ? base-162 : base-sole-hipHeight-rise];
      const motionAngle=rest ? .025*Math.sin(phase) : .03*Math.sin(phase) + (index===1 ? .035 : 0);
      const chest=[hip[0]+rig.chest[0]-origin[0],hip[1]+chestOffset+(rest?3*Math.cos(phase):0)];
      const relative=point=>rotatePoint([chest[0]+point[0]-rig.chest[0],chest[1]+point[1]-rig.chest[1]],chest,motionAngle);
      const turn=rest ? .115*Math.sin(phase) : .025*Math.sin(phase*2+.4)+.026*Math.sin(time*1.4+index);
      const separation=[29,11,11,12][index];
      ctx.resetTransform();
      ctx.clearRect(0,0,ctx.canvas.width,ctx.canvas.height);
      ctx.scale(ctx.canvas.width/490,ctx.canvas.height/820);
      ctx.translate(245-origin[0],15);
      ctx.fillStyle='rgba(18,32,57,.12)';
      ctx.beginPath();ctx.ellipse(origin[0]+12,base,104+index*15,4,0,0,tau);ctx.fill();
      arm(relative(rig.rear),phase+Math.PI,true);
      if(stand) {
        stand.draw(hip);
      } else {
        leg([hip[0]+separation,hip[1]],(cycle+.5)%1);
        waist.draw(hip);
      }
      body.draw(chest,motionAngle);
      head.draw(relative(rig.neck),motionAngle+turn);
      if (stand) signal(relative(rig.neck),motionAngle+turn,time);
      else leg([hip[0]-separation,hip[1]],cycle);
      arm(relative(rig.shoulder),phase,false);
    };
  }

  let playing=!reduce.matches, visible=false, draws=[], clock=0, last, handle;
  function render(t) {
    draws.forEach((fn,i)=>fn(Math.max(0,t-i*1.15)));
    // Pass a highlight between the three arrows in reading order.
    for (let i=0;i<3;i++) {
      const u=(t % 8) - 1.15*i;
      const intensity=u>=0 && u<1.15 ? Math.sin(Math.PI*u/1.15)**2 : 0;
      levels[i].style.setProperty('--pulse', intensity.toFixed(2));
    }
  }
  function tick(now) {
    if(last===undefined)last=now;
    if(now-last>=1000/30-1){
      clock+=Math.min(now-last,80)/1000;
      last=now;
      render(clock);
    }
    handle=requestAnimationFrame(tick);
  }
  function update() {
    cancelAnimationFrame(handle);
    last=undefined;
    const running=visible && playing && !document.hidden && draws.length;
    root.classList.toggle('moving',!!running);
    motion.setAttribute('aria-label',playing?'Pause evolution':'Play evolution');
    motion.title=motion.getAttribute('aria-label');
    motion.querySelector('path').setAttribute('d',playing?'M8 5v14M16 5v14':'M6 4v16l13-8Z');
    if(running)handle=requestAnimationFrame(tick);
  }
  motion.onclick=()=>{playing=!playing;update()};
  reduce.addEventListener('change',()=>{playing=!reduce.matches;update()});
  document.addEventListener('visibilitychange',update);
  art.onload=()=>{
    draws=rigs.map(prepare);
    render(clock);
    root.classList.add('ready');
    motion.disabled=false;
    update();
  };
  art.onerror=()=>{root.classList.add('unavailable');motion.hidden=true};
  new IntersectionObserver(([entry])=>{
    visible=entry.isIntersecting;
    update();
  }).observe(root);
  new IntersectionObserver(([entry],watch)=>{
    if(entry.isIntersecting){
      watch.disconnect();
      art.src='static/images/evolution.png';
    }
  },{rootMargin:'800px'}).observe(root);
  update();
})();
