// A small pen plotter. Each study is constructed in the object's own coordinates.
(() => {
  const svg = document.querySelector('.shapes');
  const [cone, sphere, cube] = svg.querySelectorAll('.object');
  svg.querySelector('defs + g').remove();
  svg.querySelector('.shadows').style.opacity = '.14';
  let seed = 263;
  const rand = () => (seed = seed * 16807 % 2147483647) / 2147483647;
  const jitter = n => (rand() - .5) * 2 * n;
  const fmt = v => v.toFixed(2);
  const pen = '#563827';
  const ink = (d,w=1,alpha=.8,c=pen) =>
    '<path fill="none" stroke="'+c+'" stroke-linecap="round" stroke-linejoin="round" stroke-width="'+w+'" opacity="'+alpha+'" d="'+d+'"/>';
  const line = (x,y,u,v,t=.7) =>
    'M'+fmt(x)+' '+fmt(y)+' Q'+fmt((x+u)/2+jitter(t))+' '+fmt((y+v)/2+jitter(t))+' '+fmt(u)+' '+fmt(v);
  function rule(a,b,extra=0) {
    const [x,y]=a,[u,v]=b;
    const l=Math.hypot(x-u,y-v);
    const dx=(u-x)/l,dy=(v-y)/l;
    return ink(line(x-dx*extra,y-dy*extra,u+dx*extra,v+dy*extra),.72,.51)
      + ink(line(x,y,u,v),1.55,.9)
      + ink(line(x+jitter(1.7),y+jitter(1.7),u+jitter(1.7),v+jitter(1.7),2),.72,.65);
  }
  function oval(x,y,rx,ry,deg=0,w=1,a=.55) {
    let d='';
    for(let i=0;i<=72;i++){
      const t=i*Math.PI/36;
      d+=(i?'L':'M')+fmt(x+(rx+jitter(.32))*Math.cos(t))+' '+fmt(y+(ry+jitter(.31))*Math.sin(t));
    }
    return '<g transform="rotate('+deg+' '+x+' '+y+')">'+ink(d,w,a)+'</g>';
  }
  function wash(id,colors,radial=false) {
    const tag=radial?'radialGradient':'linearGradient';
    const p=radial?'cx=".29" cy=".23" r=".82"':'x1="0" x2="1" y1=".1" y2=".3"';
    return '<'+tag+' id="'+id+'" '+p+'>'+colors.map(([x,c])=>'<stop offset="'+x+'" stop-color="#'+c+'"/>').join('')+'</'+tag+'>';
  }
  svg.querySelector('defs').insertAdjacentHTML('beforeend',
    wash('ochre',[[0,'efc67c'],[.29,'fff9df'],[.65,'efc06a'],[.9,'da9645'],[1,'f6ca7d']])+
    wash('azurite',[[0,'fffef6'],[.29,'e1ecf5'],[.63,'93b5d9'],[.87,'6290c3'],[1,'afc8e1']],true)+
    wash('sanguine',[[0,'ffe5cd'],[1,'ed9474']])+
    wash('brick',[[0,'ce6950'],[1,'ea9777']]));
  function hatch(n,stroke,color=pen,width=.9,alpha=.65) {
    let d=['','','',''];
    for(let i=0;i<n;i++) d[i%4]+=stroke(i);
    return d.map((s,i)=>ink(s,width*(.6+i*.25),alpha*(.77+.075*i),color)).join('');
  }
  function face(id,d,fill,marks){
    return '<clipPath id="'+id+'"><path d="'+d+'"/></clipPath><path d="'+d+'" fill="'+fill+'"/><g clip-path="url(#'+id+')">'+marks+'</g>';
  }
  const cross=(x,y)=>ink(line(x-4,y,x+4,y)+line(x,y-4,x,y+4),1,.85);
  // The small letters are pen paths, independent of installed fonts.
  const letters={
    h:'M-3 2Q6 -19 4 -16Q0 -17 -3 2Q5 -10 3 -4Q-1 4 8 -3',
    r:'M-5 -5Q0 -11 -3 1Q2 -10 5 -7Q5 -5 8 -6',
    a:'M3 -6C-2 -11 -9 5 -3 0L4 -8Q-2 5 8 -3'
  };
  const note=(x,y,k)=>'<g transform="translate('+x+' '+y+') rotate(-9)">'+ink(letters[k],1.35,.88)+'</g>';
  const base='M-59 43C-59 75 59 75 59 43';
  const shape='M0 -77L-59 43C-59 75 59 75 59 43Z';
  cone.innerHTML=ink('M-87 43H84M0 -100V88M-69 65L10 -97M-8 -94L69 65M-59 43V83M59 43V83',.74,.47)
    +face('conic',shape,'url(#ochre)',
      hatch(32,i=>{const x=3+1.82*i+jitter(.6),y=-71+rand()*42;return line(x*(y+77)/135,y,x,69,2)},'#713813',1.03,.76)
      +hatch(43,i=>{let y=-59+3.15*i;return line(jitter(8)-7,y,63,y+22+jitter(3))},'#613215',.85,.73)
      +hatch(18,i=>line(-4,-66,-61+i*1.25,52+jitter(18)),'#875424',.8,.56))
    +rule([0,-77],[-59,43],14)+rule([0,-77],[59,43],12)
    +oval(0,43,59,24,0,.85,.6)+oval(0,43,60.5,23,1,.65,.6)+ink(base,1.6)
    +ink('M0 -90V79M-77 43H81M-78 -77H8M-72 -85V52M-76 -74l8 -7M-76 47l8 -8',.85,.68)
    +cross(0,43)+note(-85,-10,'h')+note(26,38,'r');
  // Curved hatching follows the light terminator, then crosses it on the dark side.
  sphere.innerHTML=ink('M-105 0H104M0 -104V108M-81 96V-94H-64M81 -87V96M-94 81H94M-90 -81H90',.68,.43)
    +oval(0,0,88,88,0,.7,.53)
    +ink('M-97 15A98 98 0 0 1 -40 -89M32 92A98 98 0 0 0 97 -14M-87 -51l10 6M-54 -84l7 10M87 50l-10 -6M50 87l-6 -10',.95,.62)
    +face('globe','M-81 0a81 81 0 1 0 162 0a81 81 0 1 0 -162 0','url(#azurite)',
      '<g transform="rotate(-37)">'+hatch(50,i=>{
        const y=-45+i*2.48+jitter(.55), half=100-Math.max(0,25-y)*.49;
        const end=y+44;
        return 'M-'+fmt(half)+' '+fmt(y-10)+' Q'+fmt(jitter(11))+' '+fmt(end+22+jitter(4))+' '+fmt(half)+' '+fmt(y-9);
      },'#233852',1.03,.74)+'</g>'
      +'<g transform="rotate(47)">'+hatch(50,i=>{
        const x=-61+i*2.88+jitter(.74);
        return 'M'+fmt(x)+' '+fmt(-79+rand()*42)+' Q'+fmt(x+27)+' 5 '+fmt(x-9)+' 94';
      },'#283751',.89,.64)+'</g>'
      +hatch(28,i=>line(66-i*3,85,91-i*2,1+jitter(24)),'#2e3242',1,.64)
      +hatch(21,i=>line(-88,-43+i*3,-59+jitter(10),-70+i*3),'#413522',.7,.5))
    +oval(0,0,81,81,0,1.65,.98)+oval(0,0,82.7,81.8,14,.94,.8)+oval(0,0,79,80,-11,.68,.66)
    +oval(0,0,81,22,-14,.95,.69)+oval(0,0,24,81,-14,.67,.54)
    +ink('M-99 25L101 -25M-23 -94L24 99M0 0L64 -51l-8 2m8 -2l-4 8',.85,.75)
    +cross(0,0)+note(26,-29,'r');
  const A=[-71,-44],B=[0,-74],C=[70,-44],D=[0,-13],E=[-71,41],F=[0,74],G=[70,41];
  const edges=[[A,B],[B,C],[C,D],[D,A],[A,E],[D,F],[C,G],[E,F],[F,G]];
  cube.innerHTML=face('lid','M-71 -44L0 -74L70 -44L0 -13Z','#ffe7d5',
      hatch(22,i=>line(-84,-75+3*i,64,-137+3*i+jitter(4)),'#91462a',.76,.63))
    +face('front','M-71 -44L0 -13V74L-71 41Z','url(#sanguine)',
      hatch(43,i=>{let y=-42+3*i+jitter(.8);return line(-74+rand()*17,y,3,y-39)},'#843c25',.92,.69)
      +hatch(20,i=>line(0,13+3*i,-51+jitter(13),-25+3*i),'#793722',.84,.67))
    +face('side','M0 -13L70 -44V41L0 74Z','url(#brick)',
      hatch(68,i=>line(-5,-73+2.2*i,77,-9+2.2*i+jitter(3)),'#60291b',1.01,.76)
      +hatch(39,i=>line(-5,-12+2.43*i,76,-59+2.43*i+jitter(5)),'#532b1e',.91,.74))
    +ink('M-71 41L0 10L70 41M0 -92V91M-94 -44H96M-71 -44L0 74M0 -13L-71 41',.82,.55)
    +edges.map(([a,b])=>rule(a,b,14+rand()*17)).join('')
    +ink('M84 -50V35M80 -47l9 -7M79 39l10 -8',.84,.76)+note(95,-6,'a');
})();
