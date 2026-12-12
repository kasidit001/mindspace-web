// @ts-nocheck
// Isometric "warehouse city" scene for the landing hero. Pure geometry: it
// returns SVG-ready polygons, ellipses and SMIL animation data, and
// <LandingScene> only paints them. Deterministic (no Math.random) so server
// and client produce the same scene. One unit = S px along the iso axes.
export interface SceneItem { id: string; key: number; polys: any[]; els: any[]; foot: number[] | null; h: number; chip: string; sway?: boolean; swv?: string; swd?: string; swb?: string }

export function buildScene(onPick: (id: string) => void) {
    const S = 46, CX = 560, CY = 95;
    const P = (x, y, z = 0) => [CX + (x - y) * 0.866 * S, CY + (x + y) * 0.5 * S - z];
    const pts = a => a.map(p => p[0].toFixed(1) + ',' + p[1].toFixed(1)).join(' ');
    const gdefs = new Map(), SHADOWS = [];
    const rgb = h => [parseInt(h.slice(1,3),16), parseInt(h.slice(3,5),16), parseInt(h.slice(5,7),16)];
    const hex2 = a => '#' + a.map(v => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0')).join('');
    const mixc = (h, t, k) => { const a = rgb(h), b = rgb(t); return hex2(a.map((v, i) => v + (b[i] - v) * k)); };
    const G = (h, kind) => {
      if (typeof h !== 'string' || !/^#[0-9a-f]{6}$/i.test(h)) return h;
      const id = 'g' + kind + h.slice(1);
      if (!gdefs.has(id)) {
        let d;
        if (kind === 'top') d = { c0: mixc(h, '#ffffff', .16), c1: mixc(h, '#1a2040', .1), x1:0, y1:0, x2:1, y2:1 };
        else if (kind === 'left') d = { c0: mixc(h, '#ffffff', .08), c1: mixc(h, '#1a2040', .3), x1:0, y1:0, x2:.25, y2:1 };
        else if (kind === 'right') d = { c0: mixc(h, '#ffffff', .02), c1: mixc(h, '#10183a', .38), x1:0, y1:0, x2:-.2, y2:1 };
        else d = { c0: '#8fa9ee', c1: mixc(h, '#050c30', .35), x1:0, y1:0, x2:.55, y2:1 };
        gdefs.set(id, Object.assign({ id }, d));
      }
      return 'url(#' + id + ')';
    };
    const SHRE = /^rgba\((55,78,140|60,90,150|45,62,120|30,45,100)/;
    const poly = (a, fill, stroke, sw) => ({ pts: pts(a), fill, stroke: stroke || 'none', sw: sw || 0, flt: (typeof fill === 'string' && SHRE.test(fill)) ? (fill.indexOf('30,45,100') > 0 ? 'url(#soft2)' : 'url(#soft)') : 'none' });
    const box = (gx, gy, w, d, h, c, z0 = 0) => {
      const r = [
        poly([P(gx,gy+d,z0+h),P(gx+w,gy+d,z0+h),P(gx+w,gy+d,z0),P(gx,gy+d,z0)], G(c.l, 'left')),
        poly([P(gx+w,gy,z0+h),P(gx+w,gy+d,z0+h),P(gx+w,gy+d,z0),P(gx+w,gy,z0)], G(c.r, 'right')),
        poly([P(gx,gy,z0+h),P(gx+w,gy,z0+h),P(gx+w,gy+d,z0+h),P(gx,gy+d,z0+h)], G(c.t, 'top'))
      ];
      if (h >= 6) r.push(poly([P(gx,gy+d,z0+h),P(gx+w,gy+d,z0+h),P(gx+w,gy,z0+h)], 'none', 'rgba(255,255,255,.55)', 1));
      return r;
    };
    const hull = (pp) => { const q = pp.slice().sort((a, b) => a[0] - b[0] || a[1] - b[1]); const cr = (o, a, b) => (a[0]-o[0])*(b[1]-o[1]) - (a[1]-o[1])*(b[0]-o[0]); const lo = []; q.forEach(p => { while (lo.length > 1 && cr(lo[lo.length-2], lo[lo.length-1], p) <= 0) lo.pop(); lo.push(p); }); const up = []; q.slice().reverse().forEach(p => { while (up.length > 1 && cr(up[up.length-2], up[up.length-1], p) <= 0) up.pop(); up.push(p); }); lo.pop(); up.pop(); return lo.concat(up); };
    const shadowPolys = (gx, gy, w, d, h) => {
      const vx = h / S * 1.0, vy = h / S * .32, c = [[gx,gy],[gx+w,gy],[gx+w,gy+d],[gx,gy+d]];
      const all = c.map(q => P(q[0], q[1], 0)).concat(c.map(q => P(q[0] + vx, q[1] + vy, 0)));
      const e = .1;
      return [poly(hull(all), 'rgba(45,62,120,.26)'), poly([P(gx-e,gy-e,0),P(gx+w+e,gy-e,0),P(gx+w+e,gy+d+e,0),P(gx-e,gy+d+e,0)], 'rgba(30,45,100,.32)')];
    };
    const WALL = { t:'#f6f8ff', l:'#e1e8f9', r:'#c8d2ec' }, ROOF = { t:'#4a7bf7', l:'#2f5fe0', r:'#2548c0' };
    const WHITE = { t:'#ffffff', l:'#eef2fc', r:'#d6dff2' }, BLUE = { t:'#6c94ff', l:'#3f6ef0', r:'#2d54d0' };
    const CARD = { t:'#efd0a0', l:'#d4a96f', r:'#bd9156' }, WOOD = { t:'#dcb98a', l:'#c39a66', r:'#a98350' };
    const YEL = { t:'#ffd447', l:'#f4b400', r:'#d99700' }, DARK = { t:'#4a5372', l:'#39415f', r:'#2c334f' };
    const TEAL = { t:'#7fd6d0', l:'#3fb3ab', r:'#2f958d' };

    const fL = (y, x0, x1, z0, z1, fill, stroke, sw) => poly([P(x0,y,z1),P(x1,y,z1),P(x1,y,z0),P(x0,y,z0)], fill, stroke, sw);
    const fR = (x, y0, y1, z0, z1, fill, stroke, sw) => poly([P(x,y0,z1),P(x,y1,z1),P(x,y1,z0),P(x,y0,z0)], fill, stroke, sw);
    const lnL = (y, x0, x1, z0, z1, stroke, sw) => poly([P(x0,y,z0),P(x1,y,z1)], 'none', stroke, sw);
    const lnR = (x, y0, y1, z0, z1, stroke, sw) => poly([P(x,y0,z0),P(x,y1,z1)], 'none', stroke, sw);
    const ellPts = (cx, cy, rx, ry, n = 16) => { const a = []; for (let i = 0; i < n; i++) { const t = i / n * Math.PI * 2; a.push([cx + Math.cos(t) * rx, cy + Math.sin(t) * ry]); } return a; };
    const items = [];
    const add = (key, id, polys, els, foot, h, chip) => { if (foot && h) SHADOWS.push([foot[0], foot[1], foot[2], foot[3], h]); items.push({ key, id, polys, els: els || [], foot, h, chip }); };

    // warehouse
    const W = { gx:4, gy:1.5, w:6.5, d:3.2 };
    let wp = box(W.gx, W.gy, W.w, W.d, 62, WALL);
    wp = wp.concat(box(W.gx-.25, W.gy-.25, W.w+.5, W.d+.5, 8, ROOF, 62));
    for (let i = 1; i < 7; i++) { const x = W.gx - .25 + i * (W.w + .5) / 7; wp.push(poly([P(x, W.gy-.25, 70), P(x, W.gy+W.d+.25, 70)], 'none', '#7ea4ff', 1.5)); }
    wp.push(poly([P(W.gx,W.gy+W.d,56),P(W.gx+W.w,W.gy+W.d,56),P(W.gx+W.w,W.gy+W.d,50),P(W.gx,W.gy+W.d,50)], '#2a4fc9'));
    const dy = W.gy + W.d;
    { const xc = W.gx + W.w / 2;
      wp.push(lnL(dy, xc - .42, xc - .22, 53, 55.4, '#fff', 1.6)); wp.push(lnL(dy, xc - .42, xc - .22, 53, 50.6, '#fff', 1.6));
      wp.push(lnL(dy, xc + .42, xc + .22, 53, 55.4, '#fff', 1.6)); wp.push(lnL(dy, xc + .42, xc + .22, 53, 50.6, '#fff', 1.6));
      wp.push(lnL(dy, xc + .08, xc - .08, 55.6, 50.4, '#9ad4ff', 1.6)); }
    for (let x = W.gx + .12; x < W.gx + W.w; x += .2) wp.push(lnL(dy, x, x, 6, 62, 'rgba(70,90,150,.12)', 1));
    for (let y = W.gy + .12; y < W.gy + W.d; y += .2) wp.push(lnR(W.gx + W.w, y, y, 6, 62, 'rgba(30,45,100,.13)', 1));
    wp.push(fL(dy, W.gx, W.gx + W.w, 0, 6, '#aab5d2')); wp.push(fR(W.gx + W.w, W.gy, dy, 0, 6, '#8f9bbd'));
    wp.push(lnL(dy, W.gx, W.gx + W.w, 6, 6, 'rgba(30,45,100,.28)', 1.4)); wp.push(lnL(dy, W.gx, W.gx + W.w, 61.5, 61.5, 'rgba(255,255,255,.55)', 1.2));
    const opens = [.45, 0, .8, .2, .65];
    for (let k = 0; k < 5; k++) {
      const x0 = W.gx + .4 + k * 1.25, x1 = x0 + .95, xm = (x0 + x1) / 2, op = opens[k], top = 38, cut = top - op * top;
      // dock leveler plate and yellow edge on the ground
      wp.push(poly([P(x0,dy,0),P(x1,dy,0),P(x1,dy+.45,0),P(x0,dy+.45,0)], '#a9b4d0'));
      wp.push(poly([P(x0,dy+.45,0),P(x1,dy+.45,0),P(x1,dy+.52,0),P(x0,dy+.52,0)], '#3fb3ab'));
      wp.push(lnL(dy+.22, x0+.05, x1-.05, 0, 0, '#8c97b8', 1));
      // frame, header and interior
      wp.push(fL(dy, x0-.12, x1+.12, 0, 44, '#17307f'));
      wp.push(fL(dy, x0-.04, x1+.04, 0, 40, '#0e1a4a'));
      wp.push(fL(dy, x0, x1, 0, 38, '#1a2a63'));
      // interior: three server racks with status LEDs
      for (let r = 0; r < 3; r++) {
        const rx = x0 + .06 + r * .295;
        wp.push(fL(dy, rx, rx + .26, 0, 34, '#0b1238', '#2c3f86', .8));
        for (let u = 0; u < 7; u++) {
          const z = 3 + u * 4.3;
          wp.push(lnL(dy, rx + .01, rx + .25, z, z, 'rgba(120,150,255,.25)', .8));
          const c = ['#42f5a1', '#4da3ff', '#ffb020'][(k + r + u) % 3];
          wp.push(fL(dy, rx + .03, rx + .06, z + 1, z + 2.4, c));
          if ((u + r) % 2) wp.push(fL(dy, rx + .09, rx + .12, z + 1, z + 2.4, '#42f5a1'));
        }
      }
      // header light, number plate
      wp.push(fL(dy, xm - .12, xm + .12, 47, 50.5, '#6af0c8', '#2fb58f', 1));
      wp.push(fL(dy, xm - .2, xm + .2, 52, 58, '#fff', '#c6d0ea', 1));
      wp.push(fL(dy, xm - .09, xm + .09, 54, 56, '#2f6bff'));
    }
    wp.push(poly([P(W.gx+W.w,W.gy+.3,50),P(W.gx+W.w,W.gy+2.9,50),P(W.gx+W.w,W.gy+2.9,40),P(W.gx+W.w,W.gy+.3,40)], '#2a4fc9'));
    // realism: panel seams, base shading, downspouts, side door, windows, rooftop plant
    const GL = ['#a9c4f4', '#8fb0ec', '#b9d0f8', '#83a4e4'];
    let segS = W.gx; const segs = [];
    for (let k = 0; k < 5; k++) { const x0 = W.gx + .4 + k * 1.25; segs.push([segS, x0 - .32]); segS = x0 + .95 + .32; } segs.push([segS, W.gx + W.w]);
    [20, 34, 48].forEach(z => segs.forEach(q => { if (q[1] > q[0]) wp.push(lnL(dy, q[0], q[1], z, z, 'rgba(60,80,140,.22)', 1)); }));
    wp.push(fL(dy, W.gx, W.gx + W.w, 6, 16, 'rgba(40,55,120,.09)')); wp.push(fR(W.gx + W.w, W.gy, dy, 6, 16, 'rgba(30,45,100,.12)'));
    wp.push(fL(dy, W.gx, W.gx + W.w, 52, 62, 'rgba(255,255,255,.16)'));
    [20, 34, 48].forEach(z => wp.push(lnR(W.gx + W.w, W.gy, dy, z, z, 'rgba(30,45,100,.2)', 1)));
    wp.push(lnL(dy + .02, W.gx + W.w - .1, W.gx + W.w - .1, 6, 62, '#aeb9d6', 3)); wp.push(lnL(dy + .02, W.gx + W.w - .13, W.gx + W.w - .13, 6, 62, 'rgba(255,255,255,.6)', 1));
    wp.push(lnL(dy + .02, W.gx + .1, W.gx + .1, 6, 62, '#aeb9d6', 3));
    for (let i = 0; i < 6; i++) { const y0 = W.gy + .18 + i * .45; wp.push(fR(W.gx + W.w, y0, y0 + .36, 52, 58.5, GL[i % 4], 'rgba(30,45,100,.55)', 1)); wp.push(poly([P(W.gx + W.w, y0 + .04, 57.8), P(W.gx + W.w, y0 + .16, 57.8), P(W.gx + W.w, y0 + .08, 53), P(W.gx + W.w, y0 + .02, 53)], 'rgba(255,255,255,.4)')); }
    wp.push(fR(W.gx + W.w, W.gy + .35, W.gy + .85, 0, 30, '#2f3b69')); wp.push(fR(W.gx + W.w, W.gy + .43, W.gy + .77, 3, 27, '#44548a')); wp.push(fR(W.gx + W.w, W.gy + .72, W.gy + .76, 13, 17, '#e8eeff'));
    wp.push(fR(W.gx + W.w, W.gy + .3, W.gy + .9, 30, 33, '#c9d3ea'));
    [[W.gx + .2, dy], [W.gx + W.w - .3, dy]].forEach(q => { wp.push(fL(dy + .02, q[0] - .1, q[0] + .1, 60, 62, '#fff6c9', '#cfae3c', 1)); });
    const rb = (x, y, w, d, h, c) => { wp = wp.concat(box(x, y, w, d, h, c, 70)); };
    rb(5.0, 2.0, 1.0, .8, 6, WHITE); rb(8.7, 2.1, .9, .8, 5, WHITE); rb(6.9, 3.2, .45, .45, 9, { t:'#d9e0f2', l:'#b9c3de', r:'#9aa6c6' });
    wp.push(fL(2.8, 5.1, 5.9, 72, 75, '#e8eefc')); wp.push(fL(2.9, 8.8, 9.5, 71, 74, '#e8eefc'));
    { const m = P(9.4, 3.9, 76), d = [m[0] + 2, m[1] - 5];
      wp.push(poly(ellPts(d[0], d[1], 9, 6, 18), '#eef2fc', '#9aa6c6', 1.2)); wp.push(poly(ellPts(d[0] + 1.5, d[1] + 1, 4.5, 3, 12), '#c9d3ea'));
      wp.push(poly([[d[0] + 1.5, d[1] + 1], [m[0] + 6, m[1] - 12]], 'none', '#7d8bb0', 1.2)); wp.push(poly(ellPts(m[0] + 6, m[1] - 12, 1.6, 1.6, 8), '#2fe5a0')); }
    for (let i = 0; i < 3; i++) { const x0 = 5.2 + i * 1.2, y0 = 3.5; wp.push(poly([P(x0, y0, 70.1), P(x0 + .8, y0, 70.1), P(x0 + .8, y0 + .6, 70.1), P(x0, y0 + .6, 70.1)], 'rgba(160,200,255,.75)', 'rgba(255,255,255,.8)', 1)); }
    wp.push(poly([P(9.4, 3.9, 70), P(9.4, 3.9, 76)], 'none', '#7d8bb0', 1.5));
    add(W.gx + W.gy + 4.8, 'site', wp, [], [W.gx, W.gy, W.w, W.d], 70, 'NODE-01 · Node.js');

    SHADOWS.push([12.2, 2, 2, 2, 56], [-1.5, 1.5, 2.2, 2, 44]);
    // office blocks
    let ob = box(12.2, 2, 2, 2, 52, { t:'#f8faff', l:'#e5ebfa', r:'#cdd6ee' }).concat(box(12.1, 1.9, 2.2, 2.2, 4, { t:'#e3e9f8', l:'#cfd8ee', r:'#b8c3e0' }, 52));
    for (let r = 0; r < 3; r++) for (let c = 0; c < 2; c++) { const x0 = 12.3 + c * .85, z = 36 - r * 14; ob.push(poly([P(x0,4,z),P(x0+.5,4,z),P(x0+.5,4,z-8),P(x0,4,z-8)], '#a9c0f2')); }
    const GLB = ['#a3bff3', '#8cadec', '#b6cdf7', '#7ea0e2'];
    for (let f = 0; f < 4; f++) {
      const zt = 46 - f * 11;
      for (let c = 0; c < 4; c++) { const x0 = 12.26 + c * .44; ob.push(fL(4, x0, x0 + .34, zt - 8, zt, GLB[(f + c) % 4], 'rgba(40,60,130,.5)', 1)); ob.push(poly([P(x0 + .04, 4, zt - .8), P(x0 + .14, 4, zt - .8), P(x0 + .06, 4, zt - 5), P(x0 + .02, 4, zt - 5)], 'rgba(255,255,255,.45)')); }
      for (let c = 0; c < 3; c++) { const y0 = 2.12 + c * .62; ob.push(fR(14.2, y0, y0 + .5, zt - 8, zt, GLB[(f + c + 2) % 4], 'rgba(30,45,110,.55)', 1)); ob.push(poly([P(14.2, y0 + .05, zt - .8), P(14.2, y0 + .15, zt - .8), P(14.2, y0 + .07, zt - 5), P(14.2, y0 + .02, zt - 5)], 'rgba(255,255,255,.4)')); }
      ob.push(lnL(4, 12.2, 14.2, zt - 9.5, zt - 9.5, 'rgba(60,80,140,.28)', 1.2));
    }
    ob.push(fL(4, 12.2, 14.2, 0, 10, 'rgba(40,55,120,.1)')); ob.push(fR(14.2, 2, 4, 0, 10, 'rgba(30,45,100,.14)'));
    ob.push(fL(4, 12.95, 13.55, 0, 14, '#7fa0e6', '#2a3a78', 1.2)); ob.push(lnL(4, 13.25, 13.25, 0, 14, '#2a3a78', 1.2)); ob.push(poly([P(13.0, 4, 13), P(13.12, 4, 13), P(13.04, 4, 4), P(13.0, 4, 4)], 'rgba(255,255,255,.5)'));
    ob = ob.concat(box(12.78, 4, .95, .42, 2.4, WHITE, 15.6)); ob.push(fL(4.42, 12.9, 13.7, 0, 1.6, '#b8c3de'));
    ob = ob.concat(box(12.5, 2.4, .7, .6, 5, WHITE, 56)).concat(box(13.3, 2.8, .6, .5, 4, { t:'#d9e0f2', l:'#b9c3de', r:'#9aa6c6' }, 56));
    ob.push(poly([P(13.0, 2.2, 56), P(13.0, 2.2, 66)], 'none', '#7d8bb0', 1.4)); ob.push(poly([P(12.9, 2.2, 65), P(13.1, 2.2, 65)], 'none', '#7d8bb0', 1.4));
    add(12.2 + 2 + 2, 'off1', ob, [], null, 0, '');
    let o2 = box(-1.5, 1.5, 2.2, 2, 44, { t:'#f8faff', l:'#e5ebfa', r:'#cdd6ee' });
    for (let f = 0; f < 3; f++) {
      const zt = 38 - f * 12;
      for (let c = 0; c < 4; c++) { const x0 = -1.42 + c * .5; o2.push(fL(3.5, x0, x0 + .4, zt - 8, zt, GLB[(f + c + 1) % 4], 'rgba(40,60,130,.5)', 1)); o2.push(poly([P(x0 + .04, 3.5, zt - .8), P(x0 + .15, 3.5, zt - .8), P(x0 + .07, 3.5, zt - 5), P(x0 + .02, 3.5, zt - 5)], 'rgba(255,255,255,.45)')); }
      for (let c = 0; c < 3; c++) { const y0 = 1.62 + c * .6; o2.push(fR(.7, y0, y0 + .48, zt - 8, zt, GLB[(f + c) % 4], 'rgba(30,45,110,.55)', 1)); }
    }
    o2.push(fL(3.5, -1.5, .7, 0, 9, 'rgba(40,55,120,.1)')); o2.push(fL(3.5, -.7, -.1, 0, 12, '#7fa0e6', '#2a3a78', 1.2));
    o2 = o2.concat(box(-1.2, 2.0, .8, .7, 5, WHITE, 44)); o2.push(poly([P(-.3, 3.0, 44), P(-.3, 3.0, 52)], 'none', '#7d8bb0', 1.4));
    add(0 + 1 + 2, 'off2', o2, [], null, 0, '');

    // server racks (kept the `pallet` name: ids p0..p4 are referenced elsewhere)
    const RACK_A = { t:'#5a6590', l:'#2e3659', r:'#20274a' }, RACK_B = { t:'#4d7cf5', l:'#2c52c8', r:'#213f9c' };
    const pallet = (gx, gy, tone, n, id, chip) => {
      const h = 14 + n * 22, d = .75;
      let p = box(gx, gy, d, d, 3, DARK).concat(box(gx + .04, gy + .04, d - .08, d - .08, h, tone === BLUE ? RACK_B : RACK_A, 3));
      const y = gy + d - .04;
      p.push(fL(y, gx + .1, gx + d - .1, 5, h - 1, '#0b1238'));
      for (let u = 0; u < Math.floor((h - 8) / 5); u++) {
        const z = 6.5 + u * 5;
        p.push(lnL(y, gx + .1, gx + d - .1, z, z, 'rgba(120,150,255,.3)', .8));
        p.push(fL(y, gx + .14, gx + .2, z + 1.4, z + 3, ['#42f5a1', '#4da3ff', '#ffb020'][(u + n) % 3]));
        p.push(fL(y, gx + .26, gx + .3, z + 1.4, z + 3, '#42f5a1'));
        for (let q = 0; q < 5; q++) p.push(lnL(y, gx + .38 + q * .05, gx + .38 + q * .05, z + 1, z + 3.4, 'rgba(160,185,255,.25)', 1));
      }
      for (let z = 8; z < h - 2; z += 4) p.push(lnR(gx + d - .04, gy + .1, gy + d - .1, z, z, 'rgba(255,255,255,.12)', 1));
      p = p.concat(box(gx + .2, gy + .2, .35, .35, 1.2, DARK, 3 + h));
      add(gx + gy + d, id, p, [], [gx, gy, d, d], 3 + h, chip);
    };
    pallet(0.6, 5.6, CARD, 2, 'p0', 'rack-01');
    pallet(1.5, 5.0, CARD, 1, 'p00', 'L02 · Call stack');
    pallet(11.2, 6.2, BLUE, 2, 'p1', 'L03 · Microtask');
    pallet(12.3, 5.4, BLUE, 1, 'p2', 'L04 · nextTick');
    pallet(2.4, 6.4, CARD, 1, 'p3', 'L05 · Timers');
    pallet(6.2, 7.0, CARD, 2, 'p4', 'L06 · Streams');

    // fence
    for (let x = -3; x < 18; x += 1) items.push({ key: x + 8.4 + 1, id: 'fence' + x, polys: box(x, 8.4, 1, .07, 15, { t:'#ffffff', l:'#eef2fc', r:'#dde5f6' }).concat([poly([P(x+.5,8.47,15),P(x+.5,8.47,0)], 'none', '#c9d4ee', 1), poly([P(x,8.47,13),P(x+1,8.47,13)], 'none', '#b7c3e2', 1.6)]).concat(x % 2 === 0 ? box(x - .03, 8.38, .1, .11, 19, { t:'#d4dcf0', l:'#aeb9d8', r:'#97a4c8' }) : []), els: [], foot: null, h: 0, chip: '' });
    // trees
    const tree = (x, y, sc = 1) => {
      const b = P(x, y, 0), c = P(x, y, 33 * sc);
      const sh = P(x + 1.1 * sc, y + .42 * sc, 0);
      const sd = Math.abs(Math.sin(x * 12.9 + y * 78.2)) * 1000, R = (i) => { const v = Math.sin((sd + i) * 91.7 + 17.3) * 43758.5; return v - Math.floor(v); };
      const hue = R(1), base = hue < .33 ? ['#2c5a37', '#4b8a49', '#86b95a', '#b4d977'] : hue < .66 ? ['#27543a', '#438550', '#76b36a', '#a6d58a'] : ['#32573a', '#58904a', '#93bd58', '#c2dc7c'];
      const polys = [
        poly(ellPts(sh[0] + 4 * sc, sh[1], 40 * sc, 13 * sc, 20), 'rgba(40,58,110,.26)', 'none', 0, null, 'soft2'),
        poly(ellPts(sh[0] - 6 * sc, sh[1] - 1, 22 * sc, 8 * sc, 16), 'rgba(40,58,110,.2)'),
        poly([[b[0]-4.4*sc,b[1]+1],[b[0]-2.4*sc,b[1]-5*sc],[b[0]-2*sc,b[1]-24*sc],[b[0]+2*sc,b[1]-24*sc],[b[0]+2.4*sc,b[1]-5*sc],[b[0]+4.8*sc,b[1]+1.5]], '#6d5944'),
        poly([[b[0]-4.4*sc,b[1]+1],[b[0]-2.4*sc,b[1]-5*sc],[b[0]-2*sc,b[1]-24*sc],[b[0]-.2*sc,b[1]-24*sc],[b[0]-.6*sc,b[1]-5*sc],[b[0]-.8*sc,b[1]+1.4]], '#a38b6e'),
        poly([[b[0]+1.1*sc,b[1]-1],[b[0]+1.2*sc,b[1]-23*sc]], 'none', 'rgba(40,28,18,.35)', 1),
        poly([[b[0]-1.4*sc,b[1]-9*sc],[b[0]-1.2*sc,b[1]-20*sc]], 'none', 'rgba(255,255,255,.18)', 1),
        poly([[b[0],b[1]-15*sc],[b[0]+9*sc,b[1]-26*sc]], 'none', '#6d5944', 2),
        poly([[b[0],b[1]-13*sc],[b[0]-9*sc,b[1]-24*sc]], 'none', '#7d6850', 2),
        poly([[b[0],b[1]-18*sc],[b[0]+1*sc,b[1]-30*sc]], 'none', '#6d5944', 2)
      ];
      const els = [];
      const E = (dx, dy, rx, ry, fill, op) => els.push({ cx:c[0] + dx * sc, cy:c[1] + dy * sc, rx:rx * sc, ry:ry * sc, fill, op });
      E(2, 9, 21, 12, 'rgba(18,46,34,.55)');
      const N = 30, cl = [];
      for (let i = 0; i < N; i++) { const ang = R(i * 3) * 6.283, rad = Math.sqrt(R(i * 3 + 1)) * 17, dx = Math.cos(ang) * rad * 1.12, dy = Math.sin(ang) * rad * .98 - 1, r = 5.4 + R(i * 3 + 2) * 5.2; cl.push([dx, dy, r]); }
      cl.sort((p, q) => p[1] - q[1] + (p[0] - q[0]) * .15).reverse();
      cl.forEach((q, i) => { const lit = Math.max(0, Math.min(1, .5 + (-q[0] * .55 - q[1] * .8) / 30)), idx = lit < .22 ? 0 : lit < .5 ? 1 : lit < .78 ? 2 : 3; E(q[0], q[1], q[2] * 1.12, q[2], base[idx]); if (lit > .4) E(q[0] - q[2] * .28, q[1] - q[2] * .3, q[2] * .62, q[2] * .5, base[Math.min(3, idx + 1)]); else E(q[0] + q[2] * .3, q[1] + q[2] * .35, q[2] * .55, q[2] * .4, base[0]); });
      for (let i = 0; i < 22; i++) { const ang = R(i + 90) * 6.283, rad = Math.sqrt(R(i + 130)) * 18, dx = Math.cos(ang) * rad * 1.1, dy = Math.sin(ang) * rad * .95 - 1, lit = (-dx * .55 - dy * .8) > 0; E(dx, dy, 1.6 + R(i + 5) * 1.4, 1.2 + R(i + 9), lit ? base[3] : base[0]); }
      els.push({ cx:b[0] + 10 * sc, cy:b[1] - 1, rx:10 * sc, ry:4 * sc, fill:'rgba(70,120,70,.55)' }, { cx:b[0] - 8 * sc, cy:b[1], rx:6 * sc, ry:3 * sc, fill:'rgba(70,120,70,.5)' });
      const rr = Math.abs(Math.sin(x * 12.9 + y * 78.2)); items.push({ key: x + y + .4, id: 'tr' + x + '_' + y, polys, els, foot: null, h: 0, chip: '', sway: true, swv: '-1.3 ' + b[0].toFixed(1) + ' ' + b[1].toFixed(1) + ';1.3 ' + b[0].toFixed(1) + ' ' + b[1].toFixed(1) + ';-1.3 ' + b[0].toFixed(1) + ' ' + b[1].toFixed(1), swd: (3.2 + rr * 2.4).toFixed(2) + 's', swb: '-' + (rr * 5).toFixed(2) + 's' });
    };
    [[-1.5,8.55],[1.5,8.55],[4.4,8.55],[8.4,8.55],[12.6,8.55],[15.4,8.55],[-2.5,4.5],[10.8,7.8],[13.8,8.0],[14.4,3],[-5,2.6],[0,14.6],[6,14.8],[12,14.4],[18,14.9],[-4,15],[3,3.2]].forEach((a, i) => tree(a[0], a[1], i % 3 === 0 ? 1.15 : i % 3 === 1 ? 1 : .88));


    // ============ environment decor ============
    const extraG = [];
    const gp = (a, fill, stroke, sw, dash, flt) => extraG.push({ pts: pts(a), fill, stroke: stroke || 'none', sw: sw || 0, dash: dash || 'none', flt: flt || 'none' });
    const gdeco = (key, polys, els, id) => items.push({ key, id: id || 'deco' + items.length, polys, els: els || [], foot: null, h: 0, chip: '' });
    const rnd = (i) => { const v = Math.sin(i * 127.1 + 311.7) * 43758.5453; return v - Math.floor(v); };
    const cyl = (x, y, r, h, side, top, hi) => {
      const c0 = P(x, y, 0), c1 = P(x, y, h), rx = 1.2247 * r * S, ry = .7071 * r * S;
      return { polys: [poly([[c0[0]-rx,c1[1]],[c0[0]+rx,c1[1]],[c0[0]+rx,c0[1]],[c0[0]-rx,c0[1]]], side), poly([[c0[0]-rx*.62,c1[1]],[c0[0]-rx*.3,c1[1]],[c0[0]-rx*.3,c0[1]],[c0[0]-rx*.62,c0[1]]], hi || 'rgba(255,255,255,.22)')],
               els: [{ cx:c0[0], cy:c0[1], rx, ry, fill:side }, { cx:c1[0], cy:c1[1], rx, ry, fill:top }] };
    };
    const GREY = { t:'#c3cce4', l:'#9ba7c6', r:'#8592b6' };
    // roads, sidewalks, markings
    gp([P(-6,8.45),P(20,8.45),P(20,9.0),P(-6,9.0)], '#f6f8fe');
    gp([P(-6,9.0),P(20,9.0)], 'none', '#c5cfe8', 2.5);
    for (let x = -6; x < 20; x += 1.2) gp([P(x,8.45),P(x,9.0)], 'none', '#e2e8f6', 1);
    gp([P(-6,9.0),P(20,9.0),P(20,14.4),P(-6,14.4)], '#dce3f4');
    gp([P(-6,9.3),P(20,9.3),P(20,9.8),P(-6,9.8)], 'rgba(255,255,255,.18)');
    gp([P(-6,10.5),P(20,10.5),P(20,11.0),P(-6,11.0)], 'rgba(170,184,220,.22)');
    gp([P(-6,12.0),P(20,12.0),P(20,12.5),P(-6,12.5)], 'rgba(170,184,220,.22)');
    gp([P(-6,9.2),P(20,9.2)], 'none', '#fff', 2);
    gp([P(-6,14.25),P(20,14.25)], 'none', '#fff', 2);
    gp([P(-6,12.3),P(20,12.3)], 'none', '#fff', 2.5, '15 13');
    for (let y = 9.15; y < 14.3; y += .62) gp([P(16,y),P(17.5,y),P(17.5,y+.34),P(16,y+.34)], 'rgba(255,255,255,.92)');
    gp([P(-6,14.4),P(20,14.4),P(20,14.95),P(-6,14.95)], '#f6f8fe');
    gp([P(-6,14.4),P(20,14.4)], 'none', '#c5cfe8', 2.5);
    gp([P(-6,14.95),P(20,14.95),P(20,17),P(-6,17)], '#e4f5ec');
    gp([P(-6,9.0),P(20,9.0),P(20,14.4),P(-6,14.4)], '#808080', 'none', 0, 'none', 'url(#grainA)');
    gp([P(-6,9.0),P(20,9.0),P(20,14.4),P(-6,14.4)], 'url(#sheen)');
    gp([P(-6,8.45),P(20,8.45),P(20,9.0),P(-6,9.0)], '#808080', 'none', 0, 'none', 'url(#grainB)');
    gp([P(-6,14.4),P(20,14.4),P(20,14.95),P(-6,14.95)], '#808080', 'none', 0, 'none', 'url(#grainB)');
    gp([P(3.2,4.6),P(15,4.6),P(15,8.2),P(3.2,8.2)], '#808080', 'none', 0, 'none', 'url(#grainB)');
    gp([P(-6,2),P(3.2,2),P(3.2,8.2),P(-6,8.2)], '#808080', 'none', 0, 'none', 'url(#grassF)');
    gp([P(-6,14.95),P(20,14.95),P(20,17),P(-6,17)], '#808080', 'none', 0, 'none', 'url(#grassF)');
    gdeco(0, [], []);
    { const mh = P(5.6, 10.0, 0); gp(ellPts(mh[0], mh[1], 11, 5.5, 18), '#cfd7ec', '#bac5e0', 1.5); gp(ellPts(mh[0], mh[1], 7, 3.5, 14), 'none', '#bac5e0', 1); }
    // yard slab joints, stains, puddle, grass
    for (let x = 4.7; x < 15; x += 1.5) gp([P(x,4.6),P(x,8.2)], 'none', '#e6ebf7', 1);
    for (let y = 5.8; y < 8.2; y += 1.2) gp([P(3.2,y),P(15,y)], 'none', '#e6ebf7', 1);
    { const pd = P(11.4, 7.5, 0); gp(ellPts(pd[0], pd[1], 30, 12, 22), 'rgba(160,190,255,.28)'); gp(ellPts(pd[0] - 5, pd[1] - 2, 14, 4, 14), 'rgba(255,255,255,.55)'); }
    { const st = P(8.3, 5.9, 0); gp(ellPts(st[0], st[1], 20, 8, 16), 'rgba(110,125,160,.07)'); }
    gp([P(-4,3.2),P(-1.8,3.2),P(-1.8,7.9),P(-4,7.9)], 'rgba(255,255,255,.35)');
    for (let i = 0; i < 26; i++) { const p = P(-5.6 + rnd(i) * 8.6, 2.2 + rnd(i + 40) * 5.4, 0); gp([[p[0]-2.5,p[1]],[p[0],p[1]-5],[p[0]+2.5,p[1]]], 'none', '#c6e6d6', 1.4); }
    for (let i = 0; i < 18; i++) { const p = P(-5.6 + rnd(i + 90) * 8.6, 2.2 + rnd(i + 130) * 5.4, 0); gp(ellPts(p[0], p[1], 1.6, 1.1, 6), i % 3 === 0 ? '#ffb4c6' : i % 3 === 1 ? '#fff' : '#ffe27a'); }
    // lamp posts
    const lamp = (x, y) => {
      let p = box(x, y, .16, .16, 5, GREY).concat(box(x + .04, y + .04, .08, .08, 66, { t:'#d3dbef', l:'#aeb9d8', r:'#97a4c8' }, 5)).concat(box(x + .04, y, .08, .5, 3, GREY, 68)).concat(box(x + .0, y + .38, .2, .34, 4, { t:'#fff7cf', l:'#ecdfa0', r:'#cbbd7e' }, 66));
      const g0 = P(x + .1, y + .55, 0), g1 = P(x + .1, y + .55, 62);
      const pool = poly(ellPts(g0[0], g0[1], 34, 15, 20), 'rgba(255,238,160,.18)');
      items.push({ key: x + y + .6, id: 'lamp' + x, polys: [pool].concat(p), els: [{ cx:g1[0], cy:g1[1], rx:24, ry:12, fill:'rgba(255,236,150,.16)' }, { cx:g1[0], cy:g1[1], rx:11, ry:6, fill:'rgba(255,236,150,.28)' }], foot: null, h: 0, chip: '' });
    };
    [-1.2, 3.4, 8.0, 12.6, 17.2].forEach(x => { lamp(x, 8.6); SHADOWS.push([x + .02, 8.62, .12, .12, 74]); });
    // bench, bin, hydrant, sign
    { const bx = 5.6, by = 8.55; let p = box(bx, by, 1.1, .3, 3, { t:'#e6c79b', l:'#c9a574', r:'#b18d5d' }, 9).concat(box(bx, by, 1.1, .05, 11, { t:'#e6c79b', l:'#c9a574', r:'#b18d5d' }, 12)).concat(box(bx + .08, by + .03, .07, .24, 9, DARKISH(), 0)).concat(box(bx + .95, by + .03, .07, .24, 9, DARKISH(), 0));
      items.push({ key: bx + by + 1, id: 'bench', polys: p, els: [], foot: null, h: 0, chip: '' }); }
    function DARKISH() { return { t:'#6b7794', l:'#4a5372', r:'#39415f' }; }
    SHADOWS.push([7.28, 8.5, .24, .24, 15]);
    { const c = cyl(7.4, 8.62, .16, 15, '#7e8cb4', '#9eabcc'); items.push({ key: 7.4 + 8.62 + .2, id: 'bin', polys: c.polys, els: c.els, foot: null, h: 0, chip: '' }); }
    { const c = cyl(14.9, 8.7, .09, 11, '#ff6b5e', '#ff8f84'); const top = P(14.9, 8.7, 13); items.push({ key: 14.9 + 8.7 + .2, id: 'hydrant', polys: c.polys, els: c.els.concat([{ cx:top[0], cy:top[1] - 1, rx:5, ry:3, fill:'#e5483b' }]), foot: null, h: 0, chip: '' }); }
    { const x = 16.2, y = 8.62; let p = box(x, y, .06, .06, 50, GREY).concat(box(x - .02, y + .02, .22, .03, 22, { t:'#4f7dff', l:'#2f6bff', r:'#2548c0' }, 34)); p.push(fL(y + .05, x, x + .18, 40, 46, '#fff'));
      items.push({ key: x + y + .3, id: 'sign', polys: p, els: [], foot: null, h: 0, chip: '' }); }
    // cones near the road works
    [[8.6, 9.62],[9.0, 9.44],[9.4, 9.3]].forEach((c, i) => { const g = P(c[0], c[1], 0), t = P(c[0], c[1], 17);
      gdeco(c[0] + c[1] + .1, [poly([[g[0]-6,g[1]],[g[0]+6,g[1]],[g[0]+4,g[1]-2.5],[g[0]-4,g[1]-2.5]], '#39415f'), poly([[g[0]-5,g[1]-2.5],[g[0]+5,g[1]-2.5],[g[0]+.8,t[1]],[g[0]-.8,t[1]]], '#ff8a3d'), poly([[g[0]-3.2,g[1]-7],[g[0]+3.2,g[1]-7],[g[0]+2.3,g[1]-11],[g[0]-2.3,g[1]-11]], '#fff')], [], 'cone'); });
    // hedge row, flower planters, rocks, picnic table, barrels
    for (let x = -5.8; x < 2.8; x += 1) { SHADOWS.push([x, 8.05, 1, .32, 12]); const key = x + 8.2; let p = box(x, 8.05, 1.02, .32, 12, { t:'#74d8a9', l:'#4fbd8e', r:'#3aa879' }); const els = [0, 1, 2].map(j => { const c = P(x + .2 + j * .3, 8.18, 12.5); return { cx:c[0], cy:c[1], rx:5, ry:3, fill: j === 1 ? '#8be3bb' : '#68d1a1' }; }); items.push({ key, id: 'hedge' + x, polys: p, els, foot: null, h: 0, chip: '' }); }
    [[-4.4, 7.7],[-1.2, 7.75],[1.1, 7.7]].forEach((a, k) => { const els = []; for (let i = 0; i < 9; i++) { const c = P(a[0] + rnd(i + k * 9) * .8, a[1] + rnd(i + 50 + k) * .2, 3 + rnd(i) * 3); els.push({ cx:c[0], cy:c[1], rx:3, ry:2.4, fill: ['#ff9db2','#ffd35a','#ffffff','#b7a3ff'][i % 4] }); }
      const lf = P(a[0] + .4, a[1] + .1, 2); gdeco(a[0] + a[1] + .6, [], [{ cx:lf[0], cy:lf[1], rx:24, ry:8, fill:'#55c294' }].concat(els), 'flower'); });
    [[-3.2, 3.2, 8],[-0.2, 2.6, 6],[2.2, 3.9, 7]].forEach((r, i) => { const c = P(r[0], r[1], 0); gdeco(r[0] + r[1] + .2, [poly(ellPts(c[0] + 2, c[1] + 2, r[2] + 2, 3, 10), 'rgba(60,90,150,.14)')], [{ cx:c[0], cy:c[1] - 3, rx:r[2], ry:r[2] * .62, fill:'#b4bfd9' }, { cx:c[0] - 2, cy:c[1] - 5, rx:r[2] * .6, ry:r[2] * .36, fill:'#d1d9ed' }], 'rock'); });
    { let p = box(-4.6, 4.9, 1.7, .7, 3, { t:'#e6c79b', l:'#c9a574', r:'#b18d5d' }, 13).concat(box(-4.6, 4.3, 1.7, .26, 2, { t:'#e6c79b', l:'#c9a574', r:'#b18d5d' }, 8)).concat(box(-4.6, 5.65, 1.7, .26, 2, { t:'#e6c79b', l:'#c9a574', r:'#b18d5d' }, 8)).concat(box(-4.35, 5.1, .1, .3, 13, DARKISH())).concat(box(-3.2, 5.1, .1, .3, 13, DARKISH()));
      items.push({ key: -4.6 + 5.4 + .9, id: 'picnic', polys: p, els: [], foot: null, h: 0, chip: '' }); }
    [[12.9, 6.95],[13.55, 7.35],[13.3, 6.45]].forEach((d, i) => { SHADOWS.push([d[0] - .2, d[1] - .2, .4, .4, 25]); const c = cyl(d[0], d[1], .2, 25, '#3f6ef0', '#6c94ff', 'rgba(255,255,255,.28)'); const r1 = P(d[0], d[1], 8), r2 = P(d[0], d[1], 17); const rx = 1.2247 * .2 * S;
      items.push({ key: d[0] + d[1] + .2, id: 'drum' + i, polys: c.polys.concat([poly([[r1[0]-rx,r1[1]],[r1[0]+rx,r1[1]]], 'none', '#2d54d0', 1.4), poly([[r2[0]-rx,r2[1]],[r2[0]+rx,r2[1]]], 'none', '#2d54d0', 1.4)]), els: c.els, foot: null, h: 0, chip: '' }); });
    SHADOWS.push([-4.6, 4.3, 1.7, 1.6, 14]);
    // cypress trees by the office
    [[15.4, 2.0],[15.6, 3.8]].forEach((c, i) => { const b = P(c[0], c[1], 0), top = P(c[0], c[1], 58); const rr = rnd(i + 3);
      const cEls = [{ cx:b[0] + 1, cy:b[1] - 4, rx:11, ry:5, fill:'rgba(18,46,34,.5)' }];
      const tiers = [[0,12,'#23482f','#2f6340'],[-12,11,'#2b5738','#3b7449'],[-24,9.5,'#356a43','#4b8a58'],[-36,8,'#3f7a4c','#5aa066'],[-47,5.5,'#4b8a58','#74b97e'],[-55,3,'#5aa066','#9ad4a0']];
      tiers.forEach(t => { const cy = b[1] + t[0] - 8, h = 14; cEls.push({ cx:b[0], cy, rx:t[1], ry:h * .62, fill:t[2] }, { cx:b[0] - t[1] * .25, cy:cy - 3, rx:t[1] * .62, ry:h * .4, fill:t[3] }, { cx:b[0] - t[1] * .38, cy:cy - 5, rx:t[1] * .28, ry:h * .2, fill:'rgba(255,255,255,.18)' }); });
      items.push({ key: c[0] + c[1] + .4, id: 'cyp' + i, polys: [poly(ellPts(b[0] + 9, b[1] + 3, 18, 6, 14), 'rgba(40,58,110,.22)', 'none', 0, null, 'soft2'), poly([[b[0]-1.6,b[1]],[b[0]+1.6,b[1]],[b[0]+1,b[1]-8],[b[0]-1,b[1]-8]], '#6d5944')], els: cEls, foot: null, h: 0, chip: '', sway: true, swv: '-.9 ' + b[0].toFixed(1) + ' ' + b[1].toFixed(1) + ';.9 ' + b[0].toFixed(1) + ' ' + b[1].toFixed(1) + ';-.9 ' + b[0].toFixed(1) + ' ' + b[1].toFixed(1), swd: (4.2 + rr).toFixed(2) + 's', swb: '-' + (rr * 4).toFixed(2) + 's' }); });

    SHADOWS.forEach(q => shadowPolys(q[0], q[1], q[2], q[3], q[4]).forEach(z => extraG.push({ pts: z.pts, fill: z.fill, stroke: 'none', sw: 0, dash: 'none', flt: z.flt })));
    // ============ animated actors ============
    const actors = [];
    const ACT = (o) => actors.push(Object.assign({ pe:'none', pick:() => {}, vals:'0,0;0,0', dur:'10s', op:'1;1', kt:'0;1', od:'10s', begin:'0s', parts:[], wheels:[] }, o));
    const PART = (polys, els, rv, rd, rb) => ({ polys: polys || [], els: els || [], rv: rv || '0 0 0;0 0 0', rd: rd || '1s', rb: rb || '0s' });
    const SK = '#f2c9a5';
    const move = (gx, dir, D, speed) => ({ vals: '0,0;' + (dir * D * .866 * S).toFixed(1) + ',' + (dir * D * .5 * S).toFixed(1), dur: (D / speed).toFixed(2) + 's' });
    const GLASS = G('#1a2a6a','glass'), SH = 'rgba(55,78,140,.18)';
    // pedestrians and animals
    const FACE = (f, dx) => dx * f;
    const mkPed = (o) => {
      const { x, y, axis, D, speed, begin, shirt, pants, hair, f, vest, hat, bag, fade, hold } = o;
      const b = P(x, y, 0), ax = axis === 'x' ? [.866, .5] : [-.866, .5], dd = D * f;
      const hip = [b[0], b[1] - 10], sh = [b[0], b[1] - 17.5], wd = (1.15 / speed * .9).toFixed(2) + 's';
      const leg = (ph, col) => PART([poly([hip, [hip[0] + 0.1, b[1] - 1]], 'none', col, 3.4)], [{ cx:b[0] + .5, cy:b[1] - .6, rx:2.6, ry:1.4, fill:'#2a3050' }], ph ? '24 ' + hip[0] + ' ' + hip[1] + ';-24 ' + hip[0] + ' ' + hip[1] + ';24 ' + hip[0] + ' ' + hip[1] : '-24 ' + hip[0] + ' ' + hip[1] + ';24 ' + hip[0] + ' ' + hip[1] + ';-24 ' + hip[0] + ' ' + hip[1], wd);
      const arm = (ph, col) => PART([poly([sh, [sh[0], b[1] - 9.5]], 'none', col, 2.6)], [{ cx:sh[0], cy:b[1] - 9, rx:1.4, ry:1.4, fill:SK }], ph ? '-26 ' + sh[0] + ' ' + sh[1] + ';26 ' + sh[0] + ' ' + sh[1] + ';-26 ' + sh[0] + ' ' + sh[1] : '26 ' + sh[0] + ' ' + sh[1] + ';-26 ' + sh[0] + ' ' + sh[1] + ';26 ' + sh[0] + ' ' + sh[1], wd);
      const body = PART([poly([[b[0]-3.4,b[1]-9.5],[b[0]+3.4,b[1]-9.5],[b[0]+3,b[1]-18.5],[b[0]-3,b[1]-18.5]], shirt)].concat(vest ? [poly([[b[0]-3.1,b[1]-10.5],[b[0]+3.1,b[1]-10.5],[b[0]+2.9,b[1]-12.2],[b[0]-2.9,b[1]-12.2]], '#e9f2ff'), poly([[b[0]-3.2,b[1]-15],[b[0]+3.2,b[1]-15],[b[0]+3,b[1]-16.4],[b[0]-3,b[1]-16.4]], '#e9f2ff')] : []).concat(bag ? [poly([[b[0]-f*3.6,b[1]-9.6],[b[0]-f*6.8,b[1]-9.6],[b[0]-f*6.8,b[1]-14.4],[b[0]-f*3.6,b[1]-14.4]], bag)] : []),
        [{ cx:b[0], cy:b[1] - 22.2, rx:3.1, ry:3.3, fill:SK }, { cx:b[0] - f * .3, cy:b[1] - 23.6, rx:3.3, ry:2.5, fill:hair }].concat(hat ? [{ cx:b[0], cy:b[1] - 24.4, rx:3.9, ry:2.3, fill:hat }, { cx:b[0] + f * 1.8, cy:b[1] - 23.1, rx:2.8, ry:.9, fill:hat }] : []));
      const sd = PART([poly(ellPts(b[0] + 2, b[1] + 1.5, 7, 2.6, 10), 'rgba(55,78,140,.2)')]);
      const dark = pants;
      const parts = [sd, arm(false, shirt), leg(false, dark), body, leg(true, dark), arm(true, shirt)];
      const mvv = '0,0;' + (dd * ax[0] * S).toFixed(1) + ',' + (dd * ax[1] * S).toFixed(1), dur = (D / speed).toFixed(2) + 's';
      ACT({ vals: mvv, dur, od: dur, begin, parts, op: fade ? '0;1;1;0' : '1;1', kt: fade ? '0;.06;.94;1' : '0;1', leash: o.leash });
      return { b, ax };
    };
    const mkDog = (o) => {
      const { x, y, axis, D, speed, begin, col, ear, f, fade, size } = o, z = size || 1;
      const b = P(x, y, 0), ax = axis === 'x' ? [.866, .5] : [-.866, .5], dd = D * f, wd = (.55 / speed * .9).toFixed(2) + 's';
      const hx = b[0] - f * 4 * z, hy = b[1] - 6.5 * z, sx = b[0] + f * 4 * z;
      const rot = (a, cx, cy, a2) => a + ' ' + cx + ' ' + cy + ';' + (a2 === undefined ? -a : a2) + ' ' + cx + ' ' + cy + ';' + a + ' ' + cx + ' ' + cy;
      const leg = (px, ph) => PART([poly([[px, b[1] - 4.2 * z], [px, b[1] - .3]], 'none', ear, 2)], [{ cx:px + f * .6, cy:b[1] - .3, rx:1.6, ry:1, fill:'#2a3050' }], rot(ph ? 28 : -28, px, b[1] - 4.2 * z), wd);
      const parts = [PART([poly(ellPts(b[0] + 1, b[1] + 1, 8 * z, 2.4 * z, 10), 'rgba(55,78,140,.18)')]), leg(hx + f * 1, true), leg(sx - f * 1, true), PART([], [{ cx:b[0], cy:b[1] - 6 * z, rx:6.4 * z, ry:3.4 * z, fill:col }, { cx:b[0] + f * 5.6 * z, cy:b[1] - 9.4 * z, rx:3 * z, ry:2.7 * z, fill:col }, { cx:b[0] + f * 8 * z, cy:b[1] - 8.6 * z, rx:1.7 * z, ry:1.3 * z, fill:'#f5d9bd' }, { cx:b[0] + f * 8.9 * z, cy:b[1] - 9 * z, rx:.8 * z, ry:.7 * z, fill:'#2a3050' }], undefined, undefined), PART([poly([[b[0] + f * 4.3 * z, b[1] - 11 * z], [b[0] + f * 5.2 * z, b[1] - 13.8 * z], [b[0] + f * 6.2 * z, b[1] - 11.4 * z]], ear)]), leg(hx + f * 2.2, false), leg(sx - f * 2.2, false), PART([poly([[b[0] - f * 6.2 * z, b[1] - 7.5 * z], [b[0] - f * 9.4 * z, b[1] - 10.5 * z]], 'none', col, 2)], [], rot(18, b[0] - f * 6.2 * z, b[1] - 7.5 * z, -18), '.3s')];
      const mvv = '0,0;' + (dd * ax[0] * S).toFixed(1) + ',' + (dd * ax[1] * S).toFixed(1), dur = (D / speed).toFixed(2) + 's';
      ACT({ vals: mvv, dur, od: dur, begin, parts, op: fade ? '0;1;1;0' : '1;1', kt: fade ? '0;.06;.94;1' : '0;1' });
    };
    const mkCatSit = (x, y, z, col) => {
      const b = P(x, y, z);
      ACT({ parts: [PART([poly(ellPts(b[0] + 1, b[1] + 1, 6, 2, 10), 'rgba(55,78,140,.15)')], [{ cx:b[0], cy:b[1] - 4, rx:4, ry:4.6, fill:col }, { cx:b[0] + 1, cy:b[1] - 10, rx:3.2, ry:3, fill:col }, { cx:b[0] + 1.5, cy:b[1] - 9.2, rx:1.1, ry:.8, fill:'#f5d9bd' }]), PART([poly([[b[0] - 1.8, b[1] - 12], [b[0] - 1.2, b[1] - 15.4], [b[0] + .6, b[1] - 12.4]], col), poly([[b[0] + 1.6, b[1] - 12.4], [b[0] + 3.4, b[1] - 15.2], [b[0] + 4, b[1] - 11.6]], col)]), PART([poly([[b[0] - 3.5, b[1] - 1.2], [b[0] - 8, b[1] - 3], [b[0] - 10, b[1] - 8]], 'none', col, 2)], [], '-16 ' + (b[0] - 3.5) + ' ' + (b[1] - 1.2) + ';14 ' + (b[0] - 3.5) + ' ' + (b[1] - 1.2) + ';-16 ' + (b[0] - 3.5) + ' ' + (b[1] - 1.2), '1.8s')] });
    };
    // sidewalk walkers, yard workers, lawn walker with dog, far-side walker
    // birds
    const mkBird = (x0, y0, x1, y1, dur, begin, sc, wave) => {
      const pts2 = []; for (let i = 0; i <= 6; i++) { const t = i / 6; pts2.push((x0 + (x1 - x0) * t).toFixed(0) + ',' + (y0 + (y1 - y0) * t + Math.sin(t * Math.PI * 3 + wave) * 18).toFixed(0)); }
      const c = [0, 0], k = sc, fl = (a) => a + ' 0 0;' + (-a * .8) + ' 0 0;' + a + ' 0 0';
      const wing = (sgn) => PART([poly([[sgn * 1 * k, 0], [sgn * 11 * k, -4 * k], [sgn * 13 * k, -1 * k], [sgn * 2 * k, 2 * k]], '#41507f')], [], sgn > 0 ? '-32 0 0;24 0 0;-32 0 0' : '32 0 0;-24 0 0;32 0 0', (0.42 + (wave % 1) * .08).toFixed(2) + 's', '-' + ((wave % 1) * .3).toFixed(2) + 's');
      ACT({ vals: pts2.join(';'), dur: dur + 's', od: dur + 's', begin, parts: [PART([poly([[-3 * k, 0], [-6 * k, 2 * k], [-6 * k, -1 * k]], '#41507f')], [{ cx:0, cy:0, rx:4 * k, ry:1.9 * k, fill:'#41507f' }, { cx:3.8 * k, cy:-.3 * k, rx:1.6 * k, ry:1.4 * k, fill:'#41507f' }, { cx:5.2 * k, cy:-.2 * k, rx:1.1 * k, ry:.5 * k, fill:'#f5a623' }]), wing(-1), wing(1)] });
    };
    // data packets: glowing blocks streaming along the four lanes of the "network backbone"
    const mkPacket = (gx, gy, dir, speed, begin, c) => {
      const body = { t: c[0], l: c[1], r: c[2] }, L = .62, W = .22;
      const p = box(gx, gy, L, W, 3, body).concat([poly([P(gx - .08, gy - .02, 0), P(gx + L + .08, gy - .02, 0), P(gx + L + .08, gy + W + .04, 0), P(gx - .08, gy + W + .04, 0)], c[3])]);
      const mv = move(gx, dir, 32, speed);
      ACT({ vals: mv.vals, dur: mv.dur, od: mv.dur, begin, parts: [PART(p, [])], pe:'auto', pick: () => onPick('car_packet') });
    };
    const PK = { cy:['#a9f5ff', '#3fd7f2', '#1fa9c9', 'rgba(63,215,242,.28)'], gr:['#b6ffd6', '#42f5a1', '#1fb56f', 'rgba(66,245,161,.26)'], vi:['#d4c4ff', '#8f6bff', '#6a47d6', 'rgba(143,107,255,.26)'], am:['#ffe3a0', '#ffb020', '#d98a00', 'rgba(255,176,32,.26)'] };
    [[10.2, 1, 2.2, ['-1.2s', '-5.6s', '-9.4s', '-13.1s'], ['cy', 'gr', 'cy', 'vi']], [11.4, 1, 3.4, ['-2.3s', '-6.3s', '-10.5s'], ['am', 'cy', 'gr']], [12.5, -1, 2.0, ['-3.1s', '-7.2s', '-12s'], ['gr', 'vi', 'cy']], [13.5, -1, 3.1, ['-0.8s', '-5s', '-9.2s'], ['cy', 'am', 'gr']]]
      .forEach(([gy, dir, sp, begins, cols]) => begins.forEach((b, i) => mkPacket(dir > 0 ? -8 : 24, gy, dir, sp, b, PK[cols[i]])));
    // cloud shadows drifting across the ground
    [[300, 260, 230, 80, 0], [820, 420, 280, 95, -34], [1000, 160, 190, 60, -60]].forEach((c, i) => ACT({ vals:'-760,-380;900,460', dur:'90s', od:'90s', begin:c[4] + 's', parts: [PART([poly(ellPts(c[0], c[1], c[2], c[3], 26), 'rgba(70,100,170,.055)'), poly(ellPts(c[0] + 60, c[1] + 25, c[2] * .6, c[3] * .6, 20), 'rgba(70,100,170,.045)')])] }));
    // ground
    const ground = [
      { pts: pts([P(-6,-4),P(20,-4),P(20,17),P(-6,17)]), fill:'#f1f4fc', stroke:'none', sw:0, dash:'none', flt:'none' },
      { pts: pts([P(-6,2),P(3.2,2),P(3.2,8.2),P(-6,8.2)]), fill:'#e4f5ec', stroke:'none', sw:0, dash:'none', flt:'none' },
      { pts: pts([P(3.2,4.6),P(15,4.6),P(15,8.2),P(3.2,8.2)]), fill:'#f9fbff', stroke:'none', sw:0, dash:'none', flt:'none' },
      { pts: pts([P(3.3,5.0),P(6.7,5.0),P(6.7,7.6),P(3.3,7.6)]), fill:'none', stroke:'#5b8cff', sw:2, dash:'none', flt:'none' },
      { pts: pts([P(7.4,5.0),P(11.1,5.0),P(11.1,7.6),P(7.4,7.6)]), fill:'none', stroke:'#5b8cff', sw:2, dash:'none', flt:'none' },
      { pts: pts([P(5.1,4.8),P(7.2,4.8),P(7.2,6.2),P(5.1,6.2)]), fill:'rgba(120,214,170,.35)', stroke:'none', sw:0, dash:'none', flt:'none' },
      { pts: pts([P(-6,4.3),P(3.2,4.3)]), fill:'none', stroke:'#5b8cff', sw:2, dash:'none', flt:'none' }
    ];


  const sorted = items.slice().sort((a, b) => a.key - b.key)
  return { ground: ground.concat(extraG), defs: Array.from(gdefs.values()), actors, items: sorted as SceneItem[], P, pts }
}
