/* Templates: a vision board that people fill in on the site and save as a picture. Photos never leave their device.
   For now only a preview, at ?preview=templates. To show it to everyone, change the next line to: if (true) { */
if (new URLSearchParams(location.search).get('preview') === 'templates') {
  document.head.insertAdjacentHTML('beforeend', `<style>
    #boards{background:var(--butter);--curve:40% 60%}
    #boards .lead,#boards .muted{color:#574B41}
    .maker{display:grid;grid-template-columns:1.15fr .85fr;gap:clamp(24px,4vw,56px);align-items:center}
    .screen{position:relative;margin-inline:auto;border:10px solid var(--ink);background:var(--ink)}
    .screen canvas{display:block;width:100%;height:auto}
    .screen.phone{width:min(300px,78%);border-radius:44px}.screen.phone canvas{border-radius:34px}
    .screen.laptop{width:100%;border-radius:18px;border-bottom-width:22px}.screen.laptop canvas{border-radius:8px}
    .lock{position:absolute;left:0;right:0;top:9%;text-align:center;color:#FFFDF9;font:600 3.3rem/1 "DM Sans",sans-serif;letter-spacing:-.02em}
    .laptop .lock{display:none}
    .pick{position:absolute;display:grid;place-items:center;align-content:center;cursor:pointer;border-radius:14px}
    .pick input{position:absolute;inset:0;width:100%;height:100%;opacity:0;cursor:pointer;padding:0}
    .pick::after{content:"+";display:grid;place-items:center;width:34px;height:34px;border-radius:50%;background:var(--paper);color:var(--ink);font:600 1.35rem/1 var(--sans);box-shadow:0 2px 10px rgba(74,63,53,.25)}
    .laptop .pick::after{width:26px;height:26px;font-size:1.05rem}
    .pick.full::after{opacity:0}.pick.full:hover::after,.pick.full:focus-within::after{opacity:1}
    .pick:focus-within{outline:3px solid var(--ink);outline-offset:2px}
    #boardForm h3{font-size:clamp(1.5rem,2.6vw,1.9rem);font-variation-settings:"SOFT" 100}
    #boardForm .lengths,#boardForm .note{margin:0}
    .maker:has(.laptop){align-items:start}
    @media(max-width:900px){.maker{grid-template-columns:1fr}}
  </style>`);

  $('#templates').insertAdjacentHTML('afterend', `
  <section class="band before-band" id="boards">
    <div class="wrap">
      <h2>Templates</h2>
      <p class="lead">Fill them in right here, save the picture and put it where you’ll see it every day.</p>
      <div class="maker">
        <div class="screen phone" id="board"><canvas role="img" aria-label="Your vision board"></canvas><span class="lock" aria-hidden="true"></span><div id="picks"></div></div>
        <form id="boardForm">
          <h3 class="full">Vision board 2027</h3>
          <p class="full muted">Six parts of your life, a picture for each. Tap a window to add a photo, or choose several at once.</p>
          <div class="lengths full" role="group" aria-label="Size"><button class="btn alt" type="button" data-board="phone" aria-pressed="true">For my phone</button><button class="btn alt" type="button" data-board="laptop" aria-pressed="false">For my laptop</button></div>
          <label class="full">Title<input id="boardTitle" maxlength="18"></label>
          <div class="full" id="habits" hidden></div>
          <button class="btn full" type="submit">Save the picture</button>
          <p class="full"><button class="link" type="button" id="boardClear">Start over</button></p>
          <p class="note full">Your photos stay on your device. Nothing is uploaded.</p>
        </form>
      </div>
    </div>
  </section>`);

  const themes = [['Study & career', 'Every week', '4 focus blocks'], ['Strength & energy', 'Every week', '2 workouts'], ['Style & space', 'Every week', '1 cosy corner'], ['Money', 'Every week', '€5 in the Oops Fund'], ['Relationships', 'Every week', '1 coffee with a friend'], ['Daily rituals', 'Every day', '10 calm minutes']];
  const ink = '#4A3F35', oat = '#F7F3EC', sky = '#C9D4E3', sage = '#B8CBB8', butter = '#F3E3B8', blush = '#E8C7C8', sun = '#F6E2A6';
  // Where the windows are, in the pixels of the saved picture
  const sizes = {
    phone: {w: 1080, h: 2340, tints: [sky, sage, butter, blush, sky, sage], windows: themes.map((_, i) => ({x: i % 2 ? 560 : 90, y: 800 + Math.floor(i / 2) * 424, w: 430, h: 330, arch: [0, 3, 4].includes(i), r: 40}))},
    laptop: {w: 1920, h: 1080, tints: [sky, butter, blush, butter, blush, sky], windows: [...themes.map((_, i) => ({x: 96 + i * 294, y: 232, w: 258, h: 330, arch: true})), ...themes.map((_, i) => ({x: 96 + i * 294, y: 580, w: 258, h: 170, r: 28}))]}
  };
  const canvas = $('#board canvas'), photos = []; // photos: by window number, the same for both sizes
  let size = 'phone';

  $('#habits').innerHTML = themes.map(([name], i) => `<label>${name}<input data-habit="${i}" maxlength="30"></label>`).join('');
  $('#habits').style.cssText = 'grid-template-columns:1fr 1fr;gap:12px 16px';

  function windowPath({x, y, w, h, arch, r}) {
    const p = new Path2D();
    if (arch) { p.moveTo(x, y + h); p.lineTo(x, y + w/2); p.arc(x + w/2, y + w/2, w/2, Math.PI, 0); p.lineTo(x + w, y + h); p.closePath(); }
    else if (p.roundRect) p.roundRect(x, y, w, h, r); else p.rect(x, y, w, h);
    return p;
  }
  async function draw() {
    const {w, h, windows, tints} = sizes[size], ctx = canvas.getContext('2d'), bg = lang === 'bg';
    const title = $('#boardTitle').value.trim() || t('My 2027'), serif = bg ? 'Lora' : 'Fraunces, Lora', sans = bg ? 'Sofia Sans' : 'DM Sans, Sofia Sans';
    await Promise.all([`700 90px ${serif}`, `400 28px ${sans}`, `600 28px ${sans}`].map(f => document.fonts.load(f, title + 'Aя'))).catch(() => {});
    if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; }
    const fill = (color, path, dx = 0, dy = 0) => { ctx.save(); ctx.translate(dx, dy); ctx.fillStyle = color; ctx.fill(path); ctx.restore(); };
    const circle = (x, y, r) => { const p = new Path2D(); p.arc(x, y, r, 0, 7); return p; };
    const write = (text, x, y, font, px, max, align = 'center') => { // makes the letters smaller if the text is too long
      ctx.fillStyle = ink; ctx.textAlign = align; ctx.textBaseline = 'middle';
      const soft = font.includes(serif) ? px / 18 : 1; // Fraunces has rounder letters in small sizes, so the title is a small one, enlarged
      do ctx.font = font.replace('#', px / soft); while (ctx.measureText(text).width * soft > max && --px > 12);
      ctx.save(); ctx.translate(x, y); ctx.scale(soft, soft); ctx.fillText(text, 0, 0); ctx.restore();
    };
    ctx.fillStyle = oat; ctx.fillRect(0, 0, w, h);
    if (size === 'phone') {
      fill(sky, new Path2D('M0 0H1080V680C700 576 260 596 0 660Z'));
      fill(sun, circle(825, 475, 125));
      fill('#A9BAD1', new Path2D('M0 190C130 120 210 20 380 14C520 8 600 80 720 100C860 122 960 150 1080 190V210C700 106 260 126 0 190Z'), 0, 470);
      write(title, 540, 738, `700 #px ${serif}`, 92, 900);
    } else {
      fill(sage, new Path2D('M0 58C520 -4 1240 -18 1920 76V308H0Z'), 0, 772);
      fill(sun, circle(1768, 138, 56));
      write(title, 96, 130, `700 #px ${serif}`, 88, 900, 'left');
      write(t('Pictures on top, one small habit underneath.'), 1680, 138, `400 #px ${sans}`, 28, 640, 'right');
    }
    windows.forEach((box, i) => {
      const path = windowPath(box), photo = photos[i], {x, y} = box;
      ctx.save(); ctx.clip(path);
      if (photo) {
        const scale = Math.max(box.w / photo.width, box.h / photo.height), pw = photo.width * scale, ph = photo.height * scale;
        ctx.drawImage(photo, x + (box.w - pw) / 2, y + (box.h - ph) * .35, pw, ph); // a little higher than the middle, where faces usually are
      } else { // an empty window gets a small view
        ctx.fillStyle = [sky, blush, butter][i % 3]; ctx.fillRect(x, y, box.w, box.h);
        fill('#FFFDF9', circle(x + box.w * .76, y + box.h * .4, box.w * .09));
        ctx.fillStyle = '#A3BAA5'; ctx.beginPath(); ctx.ellipse(x + box.w * .4, y + box.h * 1.1, box.w * .8, box.h * .4, 0, 0, 7); ctx.fill();
      }
      ctx.restore();
    });
    themes.forEach(([name, when, habit], i) => {
      const box = windows[i], phone = size === 'phone', pill = phone ? {x: box.x + 55, y: box.y + 342, w: 320, h: 52, r: 26} : {x: box.x, y: 850, w: 258, h: 50, r: 25}, middle = pill.x + pill.w/2;
      fill(tints[i], windowPath(pill));
      write(t(name), middle, pill.y + pill.h/2 + 1, `400 #px ${sans}`, phone ? 29 : 26, pill.w - 24);
      if (phone) return;
      write(t(when), middle, 934, `400 #px ${sans}`, 24, 278);
      write($(`[data-habit="${i}"]`).value.trim() || t(habit), middle, 967, `600 #px ${sans}`, 25, 278);
    });
  }
  function show() { // the picture, plus a button over each window
    const {w, h, windows} = sizes[size];
    $('#board').className = 'screen ' + size;
    $('#habits').hidden = size === 'phone'; $('#habits').style.display = size === 'phone' ? '' : 'grid';
    document.querySelectorAll('[data-board]').forEach(b => b.setAttribute('aria-pressed', b.dataset.board === size));
    $('#picks').innerHTML = windows.map((b, i) => `<label class="pick${photos[i] ? ' full' : ''}" style="left:${b.x/w*100}%;top:${b.y/h*100}%;width:${b.w/w*100}%;height:${b.h/h*100}%"><input type="file" accept="image/*" multiple data-window="${i}" aria-label="${themes[i % 6][0]}"></label>`).join('');
    $('#boardTitle').placeholder = t('My 2027');
    document.querySelectorAll('[data-habit]').forEach(e => e.placeholder = t(themes[e.dataset.habit][2]));
    const {hour, minute} = sofiaNow(); $('#board .lock').textContent = hour + ':' + minute;
    translate($('#picks'));
    draw();
  }
  async function shrink(file) { // big phone photos are made smaller first, so the page stays fast
    const img = new Image(); img.src = URL.createObjectURL(file);
    await img.decode();
    const k = Math.min(1, 1000 / Math.min(img.naturalWidth, img.naturalHeight)), c = document.createElement('canvas');
    c.width = Math.round(img.naturalWidth * k); c.height = Math.round(img.naturalHeight * k);
    c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
    URL.revokeObjectURL(img.src);
    return c;
  }
  $('#picks').onchange = async e => {
    const count = sizes[size].windows.length, files = [...e.target.files];
    let at = +e.target.dataset.window, first = true;
    for (const file of files) {
      if (!first) { at = Array.from({length: count}, (_, i) => i).find(i => !photos[i]); if (at === undefined) break; }
      try { photos[at] = await shrink(file); first = false; } catch {} // not a picture this browser can open
    }
    show();
  };
  document.querySelectorAll('[data-board]').forEach(b => b.onclick = () => { size = b.dataset.board; show(); });
  $('#boardTitle').oninput = $('#habits').oninput = draw;
  $('#boardClear').onclick = () => { photos.length = 0; $('#boardForm').reset(); show(); };
  $('#boardForm').onsubmit = async e => {
    e.preventDefault();
    await draw();
    const blob = await new Promise(done => canvas.toBlob(done, 'image/png')), file = new File([blob], `vision-board-${size}.png`, {type: 'image/png'});
    if (matchMedia('(pointer:coarse)').matches && navigator.canShare?.({files: [file]})) {
      try { return await navigator.share({files: [file]}); } catch (err) { if (err.name === 'AbortError') return; }
    }
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob); a.download = file.name; a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 60000);
  };
  document.fonts.addEventListener('loadingdone', draw); // the letters may arrive after the first drawing
  new MutationObserver(show).observe(document.documentElement, {attributeFilter: ['lang']});
  buildMenu();
  show();
}
