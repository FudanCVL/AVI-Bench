'use strict';

// This is a decorative wave. It does not represent an audio recording.
(() => {
  const hero = document.getElementById('overview');
  const canvas = document.getElementById('wave');
  const ctx = canvas.getContext('2d');
  const toggle = document.getElementById('motion');
  const preference = matchMedia('(prefers-reduced-motion: reduce)');
  const objects = [...hero.querySelectorAll('.object')].map((shape, i) => ({
    shape,
    base: shape.getAttribute('transform'),
    shadow: hero.querySelectorAll('.shadows ellipse')[i],
    height: [11, 15, 13][i],
    tilt: [2.2, 0, -1.8][i],
    delay: i * 0.56
  }));

  // Canvas coordinates share the SVG's horizontal axis and baseline.
  const bell = (x, center, radius) => Math.exp(-(((x - center) / radius) ** 2));
  const samples = [];
  for (let x = -108; x <= 748; x += 2.5) {
    samples.push({
      x,
      cone: 41 * bell(x, 118, 92),
      ball: 65 * bell(x, 313, 98),
      cube: 46 * bell(x, 514, 90),
      echo: 12 * bell(x, 330, 258),
      bar: 2 + 28 * bell(x, 134, 48) + 44 * bell(x, 313, 67) + 30 * bell(x, 508, 53)
    });
  }

  let time = 0;
  const beat = 1.86;
  const field = createPageField(hero, objects, beat, () => time);
  function resize() {
    const density = Math.min(2, window.devicePixelRatio || 1);
    field.resize();
    canvas.width = Math.round(canvas.clientWidth * density);
    canvas.height = Math.round(canvas.clientHeight * density);
    ctx.setTransform(canvas.width / 860, 0, 0, canvas.height / 210, 0, 0);
    ctx.translate(110, 107);
    const gradient = ctx.createLinearGradient(-92, 0, 732, 0);
    for (const [stop, color] of [
      [0,'#e9a11a00'],[.18,'#e4a024'],[.34,'#da9013'],[.375,'#93a2ac'],
      [.409,'#497fcd'],[.49,'#2457c5'],[.578,'#386dbe'],[.615,'#95a0a8'],
      [.652,'#d5533a'],[.84,'#e4694f'],[1,'#e4694f00']
    ]) gradient.addColorStop(stop, color);
    ctx.strokeStyle = gradient;
    draw();
  }

  function draw() {
    ctx.clearRect(-110, -107, 860, 210);
    const phase = time * 1.69;
    // Each sound envelope peaks at the bottom of the corresponding bounce.
    const [cone, ball, cube] = objects.map(obj => {
      const angle = (time - obj.delay) * beat;
      obj.offset = .90 * Math.cos(angle) + .10 * Math.cos(2 * angle);
      obj.rotation = obj.tilt * Math.sin(angle);
      return .85 + .38 * Math.pow((1 + obj.offset) / 2, 6);
    });
    // Precompute the spatial terms once for the whole family of curves.
    for (const s of samples) {
      const x = s.x;
      s.amplitude = (s.cone*cone + s.ball*ball + s.cube*cube) / (s.cone+s.ball+s.cube);
      s.a = x / 30 - phase;
      s.b = x / 32 - phase - 0.35;
      s.c = x / 34 - phase + 3;
      s.e = x / 17 - phase * 1.5;
    }
    ctx.lineWidth = 1.05;
    for (let j = 0; j < 38; j++) {
      const f = j / 37;
      ctx.beginPath();
      for (const s of samples) {
        const y = s.cone * cone * Math.sin(s.a - 2.45 * f)
                + s.ball * ball * Math.sin(s.b + 3.85 * f) * (1.10 - 0.25 * f)
                + s.cube * cube * Math.sin(s.c - 3.28 * f)
                + s.echo * Math.sin(s.e + 3 * f)
                + 7 * Math.sin(s.x / 61 + f * 2 - phase);
        ctx.lineTo(s.x, y);
      }
      ctx.globalAlpha = .30 + .28 * Math.cos(f * Math.PI) ** 2;
      ctx.stroke();
    }

    ctx.beginPath();
    for (let j = 0; j < samples.length; j += 2) {
      const {x, bar} = samples[j];
      const h = bar * samples[j].amplitude * (.26 + .74 * Math.sin(3.55 * x + Math.cos(x * .103 - phase) - phase) ** 2);
      ctx.moveTo(x, -h);
      ctx.lineTo(x, h);
    }
    ctx.globalAlpha = .34;
    ctx.lineWidth = 1.8;
    ctx.stroke();

    // Stagger the three beats in the same direction as the moving wave.
    for (const obj of objects) {
      const {offset, rotation} = obj;
      const dy = (offset - .12) * obj.height;
      obj.shape.setAttribute('transform', 'translate(0 '+dy+') '+obj.base+' rotate('+rotation+')');
      obj.shadow.setAttribute('opacity', .66 + .29 * offset);
      obj.shadow.setAttribute('ry', 6.5 + 1.5 * offset);
    }
  }

  let visible = true, playing = !preference.matches, last = null, frame;
  function animate(now) {
    if (last === null) last = now;
    const delta = now - last;
    if (delta >= 1000 / (visible || field.active() ? 60 : 24) - 1) {
      last = now;
      time += Math.min(delta, 80) / 1000;
      field.draw(time);
      if (visible) draw();
    }
    frame = requestAnimationFrame(animate);
  }
  function sync() {
    const running = playing && !document.hidden;
    field.setEnabled(running);
    hero.classList.toggle('paused', !running);
    hero.classList.toggle('still', !playing);
    toggle.title = playing ? 'Pause background and hero' : 'Play background and hero';
    toggle.setAttribute('aria-label', toggle.title);
    toggle.querySelector('path').setAttribute('d', playing ? 'M8 5v14M16 5v14' : 'M6 4v16l13-8Z');
    cancelAnimationFrame(frame);
    last = null;
    if (running) frame = requestAnimationFrame(animate);
  }
  toggle.addEventListener('click', () => {playing = !playing;sync()});
  preference.addEventListener('change', () => {playing = !preference.matches;sync()});
  document.addEventListener('visibilitychange', sync);
  new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    sync();
  }).observe(hero.querySelector(".hero"));
  new ResizeObserver(resize).observe(canvas);
  resize();
  sync();
})();
