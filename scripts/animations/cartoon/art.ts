/*
 * The cartoon cast, props and places, all drawn here in code. `createArt` runs inside the recording page, so it may
 * not use anything from outside its own body.
 */
export function createArt(ctx: CanvasRenderingContext2D) {
  type Pt = [number, number];
  let mirrored = false;
  const line = (pts: Pt[], width: number, color: string) => {
    ctx.strokeStyle = color; ctx.lineWidth = width; ctx.lineCap = ctx.lineJoin = "round";
    ctx.beginPath(); pts.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y))); ctx.stroke();
  };
  const box = (x: number, y: number, w: number, h: number, r: number, color: string) => { ctx.fillStyle = color; ctx.beginPath(); ctx.roundRect(x, y, w, h, r); ctx.fill(); };
  const disc = (x: number, y: number, rx: number, ry: number, color: string) => { ctx.fillStyle = color; ctx.beginPath(); ctx.ellipse(x, y, rx, ry, 0, 0, 7); ctx.fill(); };
  const poly = (color: string, pts: Pt[]) => { ctx.fillStyle = color; ctx.beginPath(); pts.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y))); ctx.closePath(); ctx.fill(); };
  const arc = (x: number, y: number, r: number, from: number, to: number, width: number, color: string) => { ctx.strokeStyle = color; ctx.lineWidth = width; ctx.lineCap = "round"; ctx.beginPath(); ctx.arc(x, y, r, from, to); ctx.stroke(); };
  const at = (x: number, y: number, scale: number, draw: () => void) => { ctx.save(); ctx.translate(x, y); ctx.scale(scale, scale); draw(); ctx.restore(); };

  type Look = { skin: string; hair: string; style: "plait" | "short" | "bun" | "cap" | "chef"; top: string; trim: string; legs: string; dress?: boolean; moustache?: boolean; glasses?: boolean; apron?: boolean };
  const cast: Record<string, Look> = {
    asha: { skin: "#b3744a", hair: "#24160f", style: "plait", top: "#c8326b", trim: "#f3b63f", legs: "#f0dcb4", dress: true },
    ravi: { skin: "#9c623c", hair: "#1c1411", style: "short", top: "#2f8f83", trim: "#f7f1e1", legs: "#3b4a63" },
    meera: { skin: "#c58a5e", hair: "#2b1a12", style: "bun", top: "#6a4bb5", trim: "#8fd3c4", legs: "#e9d7ef", dress: true, glasses: true },
    cook: { skin: "#a86c43", hair: "#1c1411", style: "chef", top: "#f1ede2", trim: "#d9483b", legs: "#3a3f4a", moustache: true, apron: true },
    guide: { skin: "#8c5735", hair: "#1c1411", style: "cap", top: "#c9a45c", trim: "#6b4423", legs: "#8a6a3a", moustache: true },
    dada: { skin: "#b27a52", hair: "#d9d6cf", style: "short", top: "#d98a3d", trim: "#fff4da", legs: "#efe6d2", dress: true, glasses: true, moustache: true },
  };
  type Options = { walking: boolean; pose: string; carry?: string; text?: string };
  function person(p: Look, time: number, { walking, pose, carry, text }: Options) {
    const s = walking ? Math.sin(time * 8) : 0;
    const bob = walking ? -Math.abs(Math.cos(time * 8)) * 4 : pose === "happy" ? -Math.abs(Math.sin(time * 6)) * 9 : Math.sin(time * 2) * 1.2;
    disc(0, 2, 42, 7, "rgba(0,0,0,.3)");
    ctx.save(); ctx.translate(0, bob);
    line([[-9, -88], [-11 - s * 20, -44], [-11 - s * 30, -6 - Math.max(0, s) * 10]], 19, p.legs);
    line([[9, -88], [11 + s * 20, -44], [11 + s * 30, -6 - Math.max(0, -s) * 10]], 19, p.legs);
    line([[-14 - s * 30, -4 - Math.max(0, s) * 10], [0 - s * 30, -4 - Math.max(0, s) * 10]], 9, "#5b3420");
    line([[8 + s * 30, -4 - Math.max(0, -s) * 10], [22 + s * 30, -4 - Math.max(0, -s) * 10]], 9, "#5b3420");
    if (p.style === "plait") { line([[-14, -192], [-27, -160], [-25 - s * 3, -112]], 13, p.hair); line([[-26 - s * 3, -110], [-25 - s * 3, -102]], 9, p.trim); }
    const back: Pt[] = pose === "happy" ? [[-20, -146], [-44, -172], [-50, -206]] : pose === "sad" ? [[-20, -146], [-27, -118], [-22, -86]] : [[-20, -146], [-30 + s * 14, -118], [-24 + s * 26, -92]];
    line(back.slice(0, 2), 15, p.top); line(back.slice(1), 11, p.skin);
    const hem = p.dress ? -52 : -84;
    poly(p.top, [[-22, -157], [0, -161], [22, -157], [25, -110], [p.dress ? 39 + s * 5 : 25, hem], [p.dress ? -39 + s * 5 : -25, hem], [-25, -110]]);
    line([[(p.dress ? -36 : -22) + s * 5 * (p.dress ? 1 : 0), hem - 4], [(p.dress ? 36 : 22) + s * 5 * (p.dress ? 1 : 0), hem - 4]], 5, p.trim);
    if (!p.dress) { line([[0, -150], [0, -96]], 2.5, p.trim); poly(p.trim, [[-12, -159], [0, -146], [12, -159]]); }
    if (p.apron) { box(-19, -138, 38, 66, 6, p.trim); line([[-15, -138], [-12, -157]], 4, p.trim); line([[15, -138], [12, -157]], 4, p.trim); }
    line([[0, -160], [0, -172]], 13, p.skin);
    disc(-3, -193, 27, 27, p.hair);
    if (p.style === "bun") disc(-22, -212, 13, 13, p.hair);
    disc(3, -187, 21, 23, p.skin);
    poly(p.hair, [[-20, -186], [-17, -203], [-4, -214], [12, -214], [25, -202], [25, -193], [12, -203], [0, -205], [-11, -199], [-17, -182]]);
    if (p.style === "cap") { poly(p.top, [[-24, -200], [-20, -220], [8, -224], [26, -212], [27, -200]]); line([[8, -200], [40, -198]], 7, p.trim); }
    if (p.style === "chef") { box(-22, -222, 47, 20, 4, "#ffffff"); disc(-14, -230, 15, 14, "#ffffff"); disc(3, -236, 17, 16, "#ffffff"); disc(19, -229, 14, 13, "#ffffff"); }
    disc(5, -189, 2.8, time % 3.4 < 0.13 ? 0.6 : 3.6, "#1b110c"); disc(18, -189, 2.8, time % 3.4 < 0.13 ? 0.6 : 3.6, "#1b110c");
    if (p.glasses) { arc(5, -189, 7, 0, 7, 2, "#2b2b33"); arc(19, -189, 7, 0, 7, 2, "#2b2b33"); }
    if (p.moustache) line([[4, -178], [12, -180], [20, -178]], 5, p.hair);
    if (pose === "sad") arc(12, -167, 7, Math.PI + 0.4, -0.4, 2.6, "#7b2d26");
    else if (pose === "talk") disc(12, -174, 5, 2 + Math.abs(Math.sin(time * 9)) * 4, "#7b2d26");
    else arc(12, p.moustache ? -177 : -181, pose === "happy" ? 7 : 5, 0.25, Math.PI - 0.25, 2.6, "#7b2d26");
    const arms: Record<string, Pt[]> = {
      point: [[20, -146], [44, -158], [68, -172 + Math.sin(time * 3) * 3]], up: [[20, -146], [36, -178], [42, -214 + Math.sin(time * 3) * 3]],
      write: [[20, -146], [34, -122], [48 + Math.sin(time * 14) * 3, -132]], happy: [[20, -146], [44, -172], [50, -206]],
      talk: [[20, -146], [38, -126], [50, -146 + Math.sin(time * 5) * 6]], sad: [[20, -146], [27, -118], [22, -86]],
    };
    const front = carry ? ([[20, -146], [34, -124], [54, -138]] as Pt[]) : (arms[pose] ?? [[20, -146], [30 - s * 14, -118], [26 - s * 26, -92]]);
    if (carry) at(66, -122, 0.62, () => draw(carry, time, { walking: false, pose: "", text }));
    line(front.slice(0, 2), 15, p.top); line(front.slice(1), 11, p.skin); disc(front[2][0], front[2][1], 7.5, 7.5, p.skin);
    ctx.restore();
  }
  const wheel = (x: number, y: number, r: number, turn: number) => { disc(x, y, r, r, "#1a1c21"); disc(x, y, r * 0.5, r * 0.5, "#c9ced6"); line([[x - Math.cos(turn) * r * 0.45, y - Math.sin(turn) * r * 0.45], [x + Math.cos(turn) * r * 0.45, y + Math.sin(turn) * r * 0.45]], 3, "#6b727c"); };
  const write = (text: string, x: number, y: number, size: number, color: string, room = Infinity) => {
    const fits = Math.min(size, room / (text.length * 0.6)); // 0.6: the average width of a bold letter
    ctx.save();
    ctx.translate(x, y);
    if (mirrored) ctx.scale(-1, 1); // someone who faces left still holds readable things
    ctx.fillStyle = color;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.font = `700 ${fits}px Avenir Next, sans-serif`;
    ctx.fillText(text, 0, 0);
    ctx.restore();
  };

  // Things stand on their origin. Sizes are for scale 1, where a person is about 215 high.
  const things: Record<string, (time: number, o: Options) => void> = {
    house() { box(-85, -110, 170, 110, 4, "#f0c987"); poly("#c4503f", [[-105, -106], [0, -190], [105, -106]]); box(-20, -66, 40, 66, 4, "#7a4a2b"); disc(12, -32, 3.5, 3.5, "#f3b63f"); box(-68, -84, 34, 32, 3, "#9fd3ee"); box(36, -84, 34, 32, 3, "#9fd3ee"); },
    plan() { box(-75, -100, 150, 96, 4, "#2b6cb0"); ctx.setLineDash([6, 5]); line([[-48, -24], [-48, -58], [0, -86], [48, -58], [48, -24], [-48, -24]], 3, "#e8f2ff"); ctx.setLineDash([]); line([[-10, -24], [-10, -46], [10, -46], [10, -24]], 3, "#e8f2ff"); },
    lunchbox() { for (const [i, k] of ["#c9ced6", "#dfe3e8", "#c9ced6"].entries()) box(-28, -24 - i * 22, 56, 21, 5, k); arc(0, -66, 22, Math.PI, 0, 5, "#8b929c"); line([[-28, -4], [-32, -66]], 4, "#8b929c"); line([[28, -4], [32, -66]], 4, "#8b929c"); },
    clock(time) { disc(0, -50, 50, 50, "#e8a33d"); disc(0, -50, 41, 41, "#fbf7ec"); for (let h = 0; h < 12; h++) disc(Math.sin(h * 0.5236) * 33, -50 - Math.cos(h * 0.5236) * 33, 2.4, 2.4, "#6b5c43"); const hand = (a: number, l: number, w: number) => line([[0, -50], [Math.sin(a) * l, -50 - Math.cos(a) * l]], w, "#2a2a30"); hand(time * 1.2, 30, 4); hand(time * 0.1 + 5.6, 20, 6); },
    phone(time, { text }) { box(-34, -122, 68, 122, 12, "#15181d"); box(-28, -110, 56, 96, 4, "#e9f3fb"); if (text) write(text, 0, -62, 24, "#1d5f96", 50); else { box(-20, -100, 32, 14, 6, "#7cc0ee"); box(-8, -78, 30, 14, 6, "#9be0b0"); box(-20, -56, 26, 14, 6, "#7cc0ee"); } disc(0, -7, 4, 4, "#5b6775"); },
    counter(time, { text }) { box(-62, -78, 124, 78, 6, "#a8743f"); box(-70, -88, 140, 14, 4, "#caa06a"); box(14, -118, 40, 30, 4, "#39424e"); box(18, -114, 32, 16, 2, "#9be0b0"); if (text) { disc(-26, -42, 20, 20, "#f7f1e1"); write(text, -26, -41, 24, "#5a3200"); } },
    closed() { ctx.save(); ctx.rotate(-0.08); box(-58, -36, 116, 40, 6, "#d9483b"); write("CLOSED", 0, -15, 24, "#ffffff"); ctx.restore(); },
    basket() { box(-30, -34, 60, 34, 7, "#d9483b"); arc(0, -34, 24, Math.PI, 0, 5, "#a8332a"); disc(-10, -40, 11, 11, "#5bc783"); disc(11, -39, 9, 9, "#f3b63f"); },
    stove(time) { box(-70, -84, 140, 84, 6, "#59626e"); box(-52, -58, 104, 46, 5, "#2c3138"); box(-78, -92, 156, 12, 3, "#7d8794"); for (const x of [-34, 34]) for (let k = -1; k < 2; k++) poly("#f5913d", [[x + k * 10 - 5, -92], [x + k * 10, -106 - Math.abs(Math.sin(time * 7 + k + x)) * 8], [x + k * 10 + 5, -92]]); box(-62, -138, 56, 32, 8, "#c9ced6"); line([[-6, -128], [22, -132]], 7, "#3a3f4a"); for (let k = 0; k < 3; k++) { const g = (time * 0.5 + k / 3) % 1; const a = ctx.globalAlpha; ctx.globalAlpha = a * (1 - g) * 0.6; disc(-34 + Math.sin(g * 6 + k) * 8, -145 - g * 50, 8 + g * 8, 8 + g * 8, "#dfe6ee"); ctx.globalAlpha = a; } },
    spices(time, { text }) { box(-66, -8, 132, 9, 3, "#a8743f"); for (const [i, k] of ["#e05a3c", "#f3b63f", "#7fb24f"].entries()) { box(-54 + i * 40, -48, 28, 40, 6, "#eef4f8"); box(-51 + i * 40, -34, 22, 24, 4, k); box(-56 + i * 40, -56, 32, 10, 3, "#7a4a2b"); } if (text) write(text, 0, -76, 24, "#ffffff"); },
    storeroom(time, { text }) { box(-70, -190, 140, 190, 6, "#5d4330"); box(-58, -178, 116, 178, 4, "#2a1f18"); for (let r = 0; r < 3; r++) { box(-58, -128 + r * 56, 116, 6, 1, "#8a6242"); for (let k = 0; k < 4; k++) box(-50 + k * 27, -152 + r * 56, 20, 24, 3, ["#d98a3d", "#6fa8c9", "#b7c36a", "#c96f6f"][(k + r) % 4]); } if (text) write(text, 0, -206, 26, "#ffffff"); },
    library(time, { text }) { box(-95, -14, 190, 14, 2, "#c9b28a"); for (let k = 0; k < 5; k++) box(-80 + k * 36, -96, 16, 84, 3, "#f3e6c8"); box(-92, -108, 184, 14, 2, "#c9b28a"); poly("#e2cfa3", [[-100, -108], [0, -160], [100, -108]]); if (text) write(text, 0, -121, 22, "#5a3f1e"); },
    book() { box(-29, -80, 60, 78, 4, "#f7f1e1"); box(-32, -82, 58, 80, 4, "#3d9a5f"); box(-32, -82, 9, 80, 3, "#2c7447"); box(-14, -66, 32, 8, 2, "#f7f1e1"); box(-14, -52, 22, 5, 2, "#c9e6d3"); },
    openbook(time, { text }) { poly("#f7f1e1", [[0, -10], [-120, -26], [-120, -176], [0, -160]]); poly("#fffaf0", [[0, -10], [120, -26], [120, -176], [0, -160]]); line([[0, -10], [0, -160]], 3, "#cbbd9f"); for (let k = 0; k < 6; k++) { line([[-104, -150 + k * 20], [-18, -138 + k * 20]], 4, "#c4b795"); if (!text || k > 1) line([[18, -138 + k * 20], [96, -149 + k * 20]], 4, "#c4b795"); } if (text) write(text, 60, -136, 19, "#8a3b1c", 100); },
    truck(time) { box(-100, -98, 130, 78, 6, "#e8a33d"); poly("#d9483b", [[32, -78], [68, -78], [92, -48], [92, -20], [32, -20]]); poly("#bfe3f5", [[42, -70], [64, -70], [80, -48], [42, -48]]); wheel(-62, -18, 18, time * 6); wheel(58, -18, 18, time * 6); },
    rail(time, { text }) { box(-170, -14, 340, 12, 4, "#9aa3ad"); const n = Number(text ?? 4); for (let k = 0; k < n; k++) { const x = -150 + k * 43; ctx.save(); ctx.translate(x, -6); ctx.rotate(Math.sin(time * 2 + k) * 0.05); box(-15, 0, 32, 48, 2, "#fffaf0"); for (let l = 0; l < 3; l++) line([[-9, 14 + l * 10], [10, 14 + l * 10]], 2.5, "#b9ad93"); ctx.restore(); } },
    slip() { box(-26, -72, 52, 72, 3, "#fffaf0"); for (let l = 0; l < 4; l++) line([[-16, -56 + l * 14], [16, -56 + l * 14]], 3, "#b9ad93"); },
    table() { disc(0, -60, 78, 15, "#c98a4d"); box(-7, -56, 14, 52, 2, "#8a5a2b"); box(-34, -8, 68, 8, 4, "#8a5a2b"); disc(-26, -66, 21, 6, "#f7f1e1"); disc(24, -66, 21, 6, "#f7f1e1"); },
    lift(time, { text }) { box(-68, -200, 136, 200, 4, "#8b95a1"); box(-56, -186, 54, 186, 2, "#c4ccd4"); box(2, -186, 54, 186, 2, "#b5bec8"); box(-28, -226, 56, 22, 5, "#15181d"); write(text ?? "3", 0, -214, 18, "#f5913d"); },
    button(time) { box(-24, -66, 48, 66, 8, "#c4ccd4"); disc(0, -33, 15, 15, "#f7f1e1"); disc(0, -33, 11, 11, Math.sin(time * 5) > 0 ? "#f5913d" : "#d9772c"); },
    fusebox(time, { text }) { box(-60, -140, 120, 140, 8, "#4a5563"); box(-48, -128, 96, 116, 4, "#dfe6ec"); for (let k = 0; k < 3; k++) { box(-38 + k * 28, -104, 20, 66, 4, "#2c3138"); const off = text === "off" && k === 1; box(-34 + k * 28, off ? -64 : -98, 12, 22, 3, off ? "#e05a3c" : "#5bc783"); } },
    bucket(time, { text }) { poly("#4a9ede", [[-48, -84], [48, -84], [36, 0], [-36, 0]]); const n = Number(text ?? 5); for (let k = 0; k < n; k++) { disc(-30 + (k % 4) * 20, -88 - Math.floor(k / 4) * 14, 13, 9, "#f3b63f"); disc(-30 + (k % 4) * 20, -90 - Math.floor(k / 4) * 14, 9, 6, "#ffdc85"); } arc(0, -84, 48, Math.PI * 1.02, -0.06, 4, "#c9ced6"); },
    door(time, { text }) { box(-62, -190, 124, 190, 6, "#5b2d6e"); box(-50, -178, 100, 178, 4, "#2a1433"); box(-56, -232, 112, 34, 6, "#e0477c"); write(text ?? "CLUB", 0, -214, 22, "#ffffff"); },
    coat() { poly("#7a4a8f", [[-24, -120], [24, -120], [46, -92], [40, -8], [-40, -8], [-46, -92]]); line([[0, -112], [0, -14]], 3, "#57326a"); for (const y of [-86, -60, -34]) disc(8, y, 4, 4, "#f3b63f"); arc(0, -128, 9, Math.PI * 0.9, Math.PI * 2.3, 4, "#c9ced6"); },
    rack() { line([[-120, 0], [-120, -170], [120, -170], [120, 0]], 8, "#9aa3ad"); for (const [i, k] of ["#2f8f83", "#d98a3d", "#c8326b", "#4a6fb5"].entries()) { const x = -78 + i * 52; poly(k, [[x - 14, -156], [x + 14, -156], [x + 23, -138], [x + 19, -52], [x - 19, -52], [x - 23, -138]]); } },
    ticket(time, { text }) { box(-50, -46, 100, 46, 7, "#f3b63f"); disc(-50, -23, 8, 8, "#26405a"); disc(50, -23, 8, 8, "#26405a"); write(text ?? "42", 0, -22, 27, "#5a3200"); },
    paper() { box(-36, -54, 72, 54, 3, "#efe9da"); box(-28, -46, 56, 9, 1, "#4b4b52"); box(-28, -31, 24, 22, 1, "#a9b7c4"); for (let k = 0; k < 3; k++) line([[4, -28 + k * 8], [27, -28 + k * 8]], 2.5, "#a59d8b"); },
    stand(time) { box(-80, -96, 160, 96, 4, "#3f7d5a"); for (let i = 0; i < 6; i++) poly(i % 2 ? "#f7f1e1" : "#d9483b", [[-96 + i * 32, -150], [-64 + i * 32, -150], [-64 + i * 32, -122], [-96 + i * 32, -122]]); line([[-78, -122], [-78, -90]], 6, "#7a4a2b"); line([[78, -122], [78, -90]], 6, "#7a4a2b"); for (let k = 0; k < 3; k++) at(-48 + k * 48, -94, 0.56, () => things.paper(time, { walking: false, pose: "" })); },
    stage(time) { box(-130, -26, 260, 26, 4, "#7d3b57"); for (const x of [-96, 96]) { const a = ctx.globalAlpha; ctx.globalAlpha = a * 0.22; poly("#ffe48a", [[x, -290], [x * -0.1 - 60 + Math.sin(time * 2 + x) * 18, -26], [x * -0.1 + 60 + Math.sin(time * 2 + x) * 18, -26]]); ctx.globalAlpha = a; disc(x, -292, 13, 11, "#ffe48a"); } },
    postbox() { box(-30, -130, 60, 130, 14, "#d0392f"); box(-34, -112, 68, 10, 3, "#8e231c"); box(-19, -92, 38, 8, 3, "#2a0d0b"); box(-16, -70, 32, 26, 3, "#f7f1e1"); },
    auto(time) { poly("#f3c62f", [[-62, -112], [34, -112], [58, -62], [58, -22], [-66, -22], [-66, -70]]); poly("#26313d", [[-52, -102], [-8, -102], [-8, -62], [-52, -62]]); poly("#bfe3f5", [[2, -102], [30, -102], [46, -64], [2, -64]]); box(-66, -50, 124, 12, 2, "#2f8f4a"); wheel(-42, -17, 17, time * 6); wheel(42, -17, 17, time * 6); disc(58, -46, 5, 6, "#fff3b0"); },
    pin(time) { const b = Math.abs(Math.sin(time * 3)) * 6; disc(0, 0, 16, 5, "rgba(0,0,0,.3)"); poly("#e0477c", [[-20, -50 - b], [20, -50 - b], [0, -2 - b]]); disc(0, -58 - b, 23, 23, "#e0477c"); disc(0, -58 - b, 9, 9, "#ffffff"); },
    area() { ctx.fillStyle = "rgba(29,95,150,.28)"; ctx.fillRect(-222, -183, 444, 366); ctx.strokeStyle = "#1d5f96"; ctx.lineWidth = 5; ctx.strokeRect(-222, -183, 444, 366); ctx.strokeRect(-74, -61, 148, 122); },
    cloud(time) { for (let k = 0; k < 9; k++) { const g = (time * 1.4 + k * 0.37) % 1; line([[-64 + k * 16 - g * 10, 6 + g * 80], [-68 + k * 16 - g * 10, 20 + g * 80]], 3, "#8ecbf0"); } disc(-38, -14, 36, 26, "#aeb9c6"); disc(4, -30, 44, 34, "#c3ccd7"); disc(44, -12, 34, 25, "#aeb9c6"); box(-66, -14, 138, 26, 13, "#b7c1cd"); },
    hotel(time, { text }) { box(-95, -210, 190, 210, 4, "#c97b5a"); for (let r = 0; r < 3; r++) for (let k = 0; k < 4; k++) box(-78 + k * 42, -166 + r * 42, 28, 26, 3, r === 1 && k === 2 ? "#ffe48a" : "#5a3a34"); box(-22, -46, 44, 46, 4, "#5b2d1f"); box(-72, -204, 144, 28, 4, "#7d3b2b"); write(text ?? "HOTEL", 0, -189, 20, "#ffe48a"); },
    key() { arc(-20, -20, 14, 0, 7, 8, "#f3b63f"); line([[-6, -20], [40, -20]], 8, "#f3b63f"); line([[28, -20], [28, -6]], 7, "#f3b63f"); line([[40, -20], [40, -8]], 7, "#f3b63f"); },
    diary(time, { text }) { box(-82, -196, 164, 196, 8, "#7a3b2b"); box(-72, -186, 146, 176, 4, "#fffaf0"); for (let k = 0; k < 6; k++) line([[-60, -150 + k * 26], [62, -150 + k * 26]], 2, "#d9cfb8"); (text ?? "").split("|").forEach((t, i) => write(t, 0, -162 + i * 26, 18, t.startsWith("-") || t.startsWith("−") ? "#b8372c" : "#1f6b3a", 132)); },
    crate(time, { text }) { box(-34, -60, 68, 60, 4, "#c9935a"); line([[-34, -44], [34, -44]], 3, "#9c6b3a"); box(-8, -60, 16, 17, 1, "#e6c79a"); if (text) write(text, 0, -21, 26, "#5a3511"); },
    tv(time) { box(-92, -128, 184, 112, 8, "#15181d"); box(-84, -120, 168, 96, 3, "#2f6fb0"); disc(-34 + Math.sin(time) * 30, -82, 18, 18, "#ffe48a"); poly("#3d9a5f", [[-84, -24], [-40, -66], [0, -36], [40, -74], [84, -30], [84, -24]]); box(-30, -16, 60, 7, 2, "#39424e"); box(-48, -9, 96, 9, 3, "#39424e"); },
    lens(time) { arc(0, -58, 34, 0, 7, 10, "#c9ced6"); const a = ctx.globalAlpha; ctx.globalAlpha = a * 0.35; disc(0, -58, 30, 30, "#bfe3f5"); ctx.globalAlpha = a; line([[24, -34], [48, -6]], 13, "#7a4a2b"); void time; },
    robot(time) { box(-34, -84, 68, 58, 12, "#6fa8c9"); box(-26, -132, 52, 42, 12, "#8fc3e0"); disc(-10, -112, 6, 6, "#15181d"); disc(12, -112, 6, 6, "#15181d"); line([[0, -132], [0, -148]], 4, "#c9ced6"); disc(0, -152, 6, 6, Math.sin(time * 6) > 0 ? "#f5913d" : "#ffe48a"); for (const k of [-1, 1]) line([[k * 14, -28], [k * 14 + Math.sin(time * 8) * 6 * k, -4]], 10, "#4a7f9d"); line([[34, -66], [52, -54 + Math.sin(time * 4) * 4]], 9, "#4a7f9d"); },
    car(time) { poly("#e0477c", [[-104, -34], [-96, -62], [-58, -66], [-32, -98], [32, -98], [62, -66], [98, -58], [104, -34], [100, -20], [-100, -20]]); poly("#bfe3f5", [[-46, -66], [-26, -90], [-2, -90], [-2, -66]]); poly("#bfe3f5", [[6, -66], [6, -90], [28, -90], [48, -66]]); wheel(-58, -19, 19, time * 6); wheel(60, -19, 19, time * 6); },
    dashboard(time, { text }) { box(-240, -150, 480, 150, 40, "#1d232b"); const bad = text === "bad"; for (const [i, x] of [-140, 0, 140].entries()) { arc(x, -66, 52, Math.PI * 0.85, Math.PI * 2.15, 10, i === 1 && bad ? "#e05a3c" : "#5bc783"); const a = i === 1 && bad ? 2 : -0.7 + Math.sin(time * 1.3 + i) * 0.25; line([[x, -66], [x + Math.sin(a) * 38, -66 - Math.cos(a) * 38]], 5, "#ffffff"); disc(x, -66, 7, 7, "#ffffff"); } if (bad && Math.sin(time * 6) > -0.2) { poly("#f5913d", [[-16, -4], [16, -4], [0, -32]]); write("!", 0, -13, 18, "#1d232b"); } },
    bed(time) { box(-120, -46, 240, 30, 6, "#8a5a2b"); box(-112, -72, 224, 32, 10, "#f0dcb4"); box(-126, -104, 14, 104, 4, "#7a4a2b"); box(112, -70, 12, 70, 4, "#7a4a2b"); disc(-82, -84, 26, 13, "#ffffff"); disc(-78, -96, 20, 18, "#9c623c"); disc(-84, -104, 19, 12, "#1c1411"); box(-54, -88, 166, 42, 16, "#4a6fb5"); for (let k = 0; k < 3; k++) { const g = (time * 0.4 + k / 3) % 1; const a = ctx.globalAlpha; ctx.globalAlpha = a * (1 - g); write("z", -44 + g * 40, -120 - g * 60, 20 + g * 14, "#ffffff"); ctx.globalAlpha = a; } },
    server(time, { text }) { box(-46, -116, 92, 116, 8, "#39465a"); for (let k = 0; k < 3; k++) { box(-36, -104 + k * 34, 72, 25, 4, "#222b38"); disc(-24, -91 + k * 34, 4, 4, text === "down" ? "#e05a3c" : Math.sin(time * 5 + k * 2) > -0.3 ? "#5bc783" : "#2f6b45"); line([[-10, -91 + k * 34], [26, -91 + k * 34]], 4, "#56657c"); } },
    cross() { line([[-30, -70], [30, -10]], 14, "#e05a3c"); line([[30, -70], [-30, -10]], 14, "#e05a3c"); },
    tick() { line([[-32, -40], [-8, -14], [34, -70]], 14, "#5bc783"); },
    plates(time, { text }) { const n = Number(text ?? 4); for (let k = 0; k < n; k++) { disc(0, -8 - k * 14, 58, 11, "#c9d6e2"); disc(0, -11 - k * 14, 58, 11, "#f4f8fb"); disc(0, -11 - k * 14, 36, 6, "#d5e2ee"); } },
    coin(time, { text }) { disc(0, -30, 30, 30, "#c98a1c"); disc(0, -30, 25, 25, "#f3b63f"); write(text ?? "1", 0, -29, 28, "#6b4300"); },
    bag() { box(-46, -84, 92, 84, 16, "#2f8f83"); box(-30, -46, 60, 38, 9, "#23736a"); arc(0, -84, 22, Math.PI, 0, 8, "#23736a"); box(-7, -52, 14, 12, 3, "#f3b63f"); },
    signpost(time, { text }) { box(-5, -110, 10, 110, 2, "#7a4a2b"); poly("#f3e6c8", [[-52, -128], [36, -128], [58, -106], [36, -84], [-52, -84]]); write(text ?? "", -6, -105, 22, "#5a3511", 80); },
    wall(time, { text }) { const h = Number(text ?? 1) * 62; box(-40, -h, 80, h, 2, "#b8643f"); for (let y = 0; y < h; y += 20.6) { line([[-38, -y], [38, -y]], 2, "#8f4a2c"); const shift = Math.round(y / 20.6) % 2 ? 0 : 20; for (const x of [-20, 20]) if (y + 20 <= h + 1) line([[x - shift + 10, -y], [x - shift + 10, -y - 20]], 2, "#8f4a2c"); } },
    water(time, { text }) { const h = Number(text ?? 1) * 62; const a = ctx.globalAlpha; ctx.globalAlpha = a * 0.85; box(-40, -h, 80, h, 0, "#4a9ede"); ctx.globalAlpha = a; line([[-38, -h + Math.sin(time * 3) * 2], [0, -h - Math.sin(time * 3) * 2], [38, -h + Math.sin(time * 3) * 2]], 4, "#bfe3f5"); },
    frame(time, { text }) { const w = Number(text ?? 300); ctx.strokeStyle = "#f3b63f"; ctx.lineWidth = 10; ctx.beginPath(); ctx.roundRect(-w / 2, -290, w, 296, 12); ctx.stroke(); },
    trophy() { poly("#f3b63f", [[-30, -96], [30, -96], [20, -46], [-20, -46]]); arc(-30, -80, 14, 1.2, 4.8, 7, "#f3b63f"); arc(30, -80, 14, -1.7, 1.9, 7, "#f3b63f"); box(-6, -48, 12, 26, 2, "#c98a1c"); box(-26, -24, 52, 24, 4, "#7a4a2b"); },
    tree() { box(-8, -60, 16, 60, 3, "#7a4a2b"); disc(0, -92, 44, 42, "#3d8a55"); disc(-24, -74, 26, 24, "#357a4b"); disc(24, -76, 28, 25, "#46995f"); },
  };
  const room = (wall: string, floor: string) => { box(48, 122, 1184, 488, 18, wall); box(48, 556, 1184, 54, 0, floor); box(48, 556, 1184, 5, 0, "rgba(255,255,255,.14)"); };
  const places: Record<string, (time: number) => void> = {
    room() { room("#2d4a63", "#7d5a3c"); box(120, 170, 130, 110, 6, "#9fd3ee"); line([[185, 170], [185, 280]], 5, "#f7f1e1"); line([[120, 225], [250, 225]], 5, "#f7f1e1"); },
    shop() { room("#26405a", "#7d5a3c"); for (let i = 0; i < 16; i++) box(48 + i * 74, 122, 74, 36, i % 2 ? 0 : 0, i % 2 ? "#f7f1e1" : "#d9483b"); },
    kitchen() { room("#3f5f57", "#8a6a52"); for (let r = 0; r < 3; r++) for (let k = 0; k < 16; k++) box(52 + k * 74, 420 + r * 45, 70, 41, 3, (k + r) % 2 ? "#4c6e65" : "#486960"); },
    street(time) { box(48, 122, 1184, 488, 18, "#4a86b8"); disc(1120, 190, 36, 36, "#ffe08a"); for (const [i, h] of [150, 210, 120, 180, 240, 140, 200, 160].entries()) box(70 + i * 146, 520 - h, 120, h + 40, 4, i % 2 ? "#3a6d97" : "#417aa6"); const a = ctx.globalAlpha; ctx.globalAlpha = a * 0.8; for (const k of [0, 1]) { const x = 100 + ((time * 14 + k * 560) % 1060); disc(x, 190 + k * 40, 34, 13, "#dcebf6"); disc(x + 24, 182 + k * 40, 26, 14, "#dcebf6"); } ctx.globalAlpha = a; box(48, 520, 1184, 90, 0, "#4b5058"); for (let k = 0; k < 12; k++) box(70 + k * 100, 580, 52, 6, 2, "#d9d3b8"); },
    night() { box(48, 122, 1184, 488, 18, "#1a2340"); disc(1120, 195, 32, 32, "#f4ecc8"); disc(1107, 187, 28, 28, "#1a2340"); for (let k = 0; k < 26; k++) disc(80 + ((k * 197) % 1120), 145 + ((k * 83) % 190), 1.8, 1.8, "#ffffff"); box(48, 556, 1184, 54, 0, "#38304a"); },
    map() { box(48, 122, 1184, 488, 18, "#cfe3c4"); poly("#8cc4e6", [[48, 470], [420, 420], [760, 520], [1232, 430], [1232, 480], [760, 570], [420, 470], [48, 520]]); for (let k = 1; k < 8; k++) line([[48 + k * 148, 122], [48 + k * 148, 610]], 3, "#a5bf99"); for (let k = 1; k < 4; k++) line([[48, 122 + k * 122], [1232, 122 + k * 122]], 3, "#a5bf99"); },
    classroom() { room("#3b5a6e", "#8a6a4a"); box(62, 134, 1040, 440, 10, "#9a6a3c"); box(74, 146, 1016, 416, 4, "#12261e"); box(500, 562, 160, 10, 3, "#c98a4d"); box(520, 556, 34, 7, 2, "#ffffff"); box(566, 556, 26, 7, 2, "#f3b63f"); },
    plain() { box(48, 122, 1184, 488, 18, "#1b2836"); },
  };
  function draw(kind: string, time: number, o: Options) {
    if (cast[kind]) person(cast[kind], time, o);
    else if (things[kind]) things[kind](time, o);
    else if (places[kind]) places[kind](time);
    else throw new Error(`No picture named ${kind}`);
  }
  return { isPerson: (kind: string) => kind in cast, draw(kind: string, x: number, y: number, scale: number, flip: boolean, time: number, o: Options) { mirrored = flip; ctx.save(); ctx.translate(x, y); ctx.scale(flip ? -scale : scale, scale); draw(kind, time, o); ctx.restore(); } };
}
