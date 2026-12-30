// Tower Tumble: Jenga-style 3D tower powered by Stack operations (POP / PUSH / PEEK).
// Click any removable block below the topmost/incomplete layers to POP it,
// drag it up to the top layer to PUSH it, and PEEK at any time to inspect the top block.
(()=>{
const BLOCK_L = 3.6, BLOCK_W = 1.12, BLOCK_H = 0.68, SLOT_GAP = 0.06, SLOT_STEP = BLOCK_W + SLOT_GAP;
const START_LAYERS = 8; // 24 blocks
const WOOD_PAL = [0xd9a066, 0xcf9256, 0xc28346, 0xe0aa70, 0xb8783e];
const TOWER_CODE = {
  pop:  'Block pop(int layer, int slot) {\n  if (top == -1) return UNDERFLOW;\n  Block b = removeAt(layer, slot);\n  held = b;\n  popCount++;\n  return b;  // O(1) stack remove\n}',
  push: 'void push(Block b) {\n  if (topLayerFull()) topLayer++;\n  layers[topLayer][slot] = b;\n  stack[++top] = b;\n  pushCount++;  // O(1) stack place\n}',
  peek: 'Block peek(void) {\n  if (top == -1) return EMPTY;\n  peekCount++;\n  return stack[top];  // O(1) view top\n}'
};

let T = null;
const raycaster = new THREE.Raycaster();
const pointerNDC = new THREE.Vector2();
const dragPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
const planeHit = new THREE.Vector3();

function makeLabelTexture(text, bg){
  const c = document.createElement('canvas');
  c.width = 128; c.height = 64;
  const ctx = c.getContext('2d');
  ctx.fillStyle = bg; ctx.fillRect(0, 0, 128, 64);
  ctx.strokeStyle = 'rgba(0,0,0,0.28)'; ctx.lineWidth = 4; ctx.strokeRect(2, 2, 124, 60);
  ctx.fillStyle = '#3b1f0a'; ctx.font = '800 28px Outfit, sans-serif';
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText(text, 64, 34);
  return new THREE.CanvasTexture(c);
}

function slotWorldPos(layerIdx, slotIdx){
  const even = layerIdx % 2 === 0;
  const offset = (slotIdx - 1) * SLOT_STEP;
  const y = 0.55 + layerIdx * BLOCK_H + BLOCK_H / 2;
  return even ? {x: 0, y, z: offset, rotY: 0} : {x: offset, y, z: 0, rotY: Math.PI / 2};
}

function createBlockMesh(id, woodHex){
  const label = 'B' + id;
  const sideHex = '#' + woodHex.toString(16).padStart(6, '0');
  const tex = makeLabelTexture(label, sideHex);
  const plainMat = new THREE.MeshStandardMaterial({color: woodHex, roughness: 0.62, flatShading: true});
  const endMat = new THREE.MeshStandardMaterial({map: tex, roughness: 0.58});
  // BoxGeometry faces: +x, -x, +y, -y, +z, -z
  const mats = [endMat, endMat, plainMat, plainMat, plainMat, plainMat];
  const m = new THREE.Mesh(new THREE.BoxGeometry(BLOCK_L, BLOCK_H, BLOCK_W), mats);
  m.castShadow = m.receiveShadow = true;
  m.userData = {id, label, baseColor: woodHex, mats};
  return m;
}

function setBlockHighlight(blk, colorHex, intensity){
  if (!blk || !blk.mesh) return;
  const m = blk.mesh.material;
  const arr = Array.isArray(m) ? m : [m];
  arr.forEach(mat => {
    mat.emissive.setHex(colorHex);
    mat.emissiveIntensity = intensity;
  });
}

function buildEnvironment(){
  newScene(0x1f2a4d);
  scene.fog = new THREE.Fog(0x1f2a4d, 35, 95);

  // Cozy studio floor + wooden table + turntable plinth
  mesh(box(100, 1, 100), 0x16203a, 0, -2.5, 0);
  mesh(cyl(9.5, 10.2, 2.0, 32), 0x4b2e1e, 0, -1.0, 0);
  mesh(cyl(9.7, 9.7, 0.16, 32), 0x6b442a, 0, 0.04, 0);
  // Tower base pad
  mesh(box(4.6, 0.5, 4.6), 0x334155, 0, 0.3, 0);
  mesh(box(4.2, 0.06, 4.2), 0xfacc15, 0, 0.56, 0);

  // Soft studio accent pillars in the background
  for (let i = 0; i < 6; i++){
    const a = (i / 6) * Math.PI * 2 + 0.4;
    const h = 8 + (i % 3) * 4;
    mesh(box(2.8, h, 2.8), i % 2 ? 0x26345c : 0x2f3e6e, Math.cos(a) * 26, h / 2 - 2.5, Math.sin(a) * 26);
  }

  // Root container that tilts dynamically when the tower wobbles
  const towerRoot = group(0, 0.55, 0);
  // Offset child Y back because slotWorldPos includes +0.55
  const pivotInner = group(0, -0.55, 0, towerRoot);
  return {towerRoot, pivotInner};
}

function topLayerIndex(){ return T.layers.length - 1; }

function targetPlaceLayerIndex(){
  const ti = topLayerIndex();
  const topCount = T.layers[ti].slots.filter(Boolean).length;
  return topCount < 3 ? ti : ti + 1;
}

function isLayerRemovable(layerIdx){
  const ti = topLayerIndex();
  if (layerIdx < 0 || layerIdx >= ti) return false;
  const topCount = T.layers[ti].slots.filter(Boolean).length;
  // Lock both the incomplete top layer AND the layer directly supporting it
  if (topCount < 3 && layerIdx === ti - 1) return false;
  return true;
}

function getTopBlock(){
  for (let i = T.layers.length - 1; i >= 0; i--){
    const slots = T.layers[i].slots;
    for (let s = 2; s >= 0; s--){
      if (slots[s]) return {blk: slots[s], layer: i, slot: s};
    }
  }
  return null;
}

function computeInstability(){
  let worst = 0;
  let totalBiasX = 0, totalBiasZ = 0;
  const topIdx = T.layers.length - 1;
  let forceCollapse = false;
  let collapseReason = '';

  for (let i = 0; i < T.layers.length; i++){
    const slots = T.layers[i].slots;
    const count = slots.filter(Boolean).length;
    const heightAbove = Math.max(0, topIdx - i);

    if (count === 0){
      forceCollapse = true;
      collapseReason = `Layer ${i + 1} has no blocks left!`;
      worst = 2;
      break;
    }

    if (heightAbove > 0){
      const left = !!slots[0], mid = !!slots[1], right = !!slots[2];
      // Single outer edge supporting layers above -> guaranteed collapse
      if (count === 1 && !mid){
        forceCollapse = true;
        collapseReason = `Layer ${i + 1} had only one outer block supporting the tower!`;
        worst = 2;
        break;
      }

      const even = i % 2 === 0;
      const weight = 0.5 + heightAbove * 0.14;
      let layerRisk = 0;
      let bias = 0;

      if (count === 1 && mid){
        // Balancing on a single middle block is very risky!
        layerRisk = 0.34 * Math.min(1.6, weight * 0.8);
      } else if (count === 2){
        if (!mid){
          layerRisk = 0.10 * weight; // gap in the middle, still fairly steady
        } else {
          layerRisk = 0.18 * weight; // asymmetric 2 blocks
          bias = left ? -0.38 : 0.38;
        }
      }

      if (even) totalBiasZ += bias * 0.14;
      else totalBiasX += bias * 0.14;
      worst += layerRisk;
    }
  }

  // Slight extra risk from tower height + overall imbalance
  const heightRisk = Math.max(0, (T.layers.length - START_LAYERS - 4) * 0.04);
  const instab = Math.min(2, worst * 0.72 + heightRisk);
  return {instab, biasX: totalBiasX, biasZ: totalBiasZ, forceCollapse, collapseReason};
}

function clearGhosts(){
  T.ghosts.forEach(g => T.pivotInner.remove(g));
  T.ghosts = [];
}

function refreshGhosts(){
  clearGhosts();
  if (!T || !T.held || T.collapsed) return;
  const ti = targetPlaceLayerIndex();
  const occupied = ti < T.layers.length ? T.layers[ti].slots : [null, null, null];
  for (let s = 0; s < 3; s++){
    if (occupied[s]) continue;
    const pos = slotWorldPos(ti, s);
    const gm = new THREE.Mesh(
      new THREE.BoxGeometry(BLOCK_L, BLOCK_H * 0.96, BLOCK_W),
      new THREE.MeshStandardMaterial({
        color: 0x4ade80,
        transparent: true,
        opacity: 0.28,
        emissive: 0x22c55e,
        emissiveIntensity: 0.35
      })
    );
    gm.position.set(pos.x, pos.y, pos.z);
    gm.rotation.y = pos.rotY;
    gm.userData = {layerIdx: ti, slotIdx: s};
    T.pivotInner.add(gm);
    T.ghosts.push(gm);
  }
}

function syncGhostHighlight(activeSlot){
  T.ghosts.forEach(gm => {
    const on = gm.userData.slotIdx === activeSlot;
    gm.material.color.setHex(on ? 0x4ade80 : 0x38bdf8);
    gm.material.emissive.setHex(on ? 0x22c55e : 0x0ea5e9);
    gm.material.opacity = on ? 0.62 : 0.24;
  });
}

function countBlocks(){
  return T.layers.reduce((sum, l) => sum + l.slots.filter(Boolean).length, 0);
}

function updateHUD(){
  if (!T) return;
  const stab = Math.max(0, Math.round((1 - Math.min(1, T.instab)) * 100));
  const vals = [
    `Score ${T.score}`,
    `Layers ${T.layers.length}`,
    `Stability ${stab}%`,
    `POP ${T.pops} · PUSH ${T.pushes}`,
    `Combo ×${T.combo}`
  ];
  $('hud').innerHTML = vals.map(v => `<span>${v}</span>`).join('');
}

function updatePanel(opName, codeKey, why){
  if (!T) return;
  const topInfo = getTopBlock();
  const topLabel = topInfo ? `${topInfo.blk.label} (L${topInfo.layer + 1})` : '—';
  const heldHtml = T.held
    ? `<div class="cell"><i>HOLD</i><span style="background:#facc15;color:#1f1300;border-style:solid;border-color:#fff">${T.held.label}</span><em>PUSH ↑</em></div>`
    : '';

  // Display top 9 layers in the live LIFO Stack panel so the TOP pointer is always clear
  const start = Math.max(0, T.layers.length - 9);
  const rows = [];
  for (let i = start; i < T.layers.length; i++){
    const blks = T.layers[i].slots.map(b => b ? b.label : '·').join(' ');
    const isTop = i === T.layers.length - 1;
    const locked = !isLayerRemovable(i);
    const bg = isTop ? 'background:#a212f555;border-color:#ffd83d;' : locked ? 'background:#ef444428;border-color:#ef444488;' : 'background:#2a1250cc;';
    rows.push(`<div class="cell"><i>L${i + 1}</i><span style="${bg}">${blks}</span><em>${isTop ? '← TOP' : locked ? 'LOCK' : ''}</em></div>`);
  }
  $('viz').className = '';
  $('viz').innerHTML = rows.join('') + heldHtml;

  const src = T.sid ? ' [C backend]' : '';
  const stab = Math.max(0, Math.round((1 - Math.min(1, T.instab)) * 100));
  $('state').textContent =
    `${opName}${src}\n` +
    `POP: ${T.pops}   PUSH: ${T.pushes}   PEEK: ${T.peeks}\n` +
    `TOP: ${topLabel}   LAYERS: ${T.layers.length}   BLOCKS: ${countBlocks()}\n` +
    `Stability: ${stab}%   Held: ${T.held ? T.held.label : 'none'}\n` +
    `Time complexity: O(1)`;

  if (codeKey && TOWER_CODE[codeKey]) $('code').textContent = TOWER_CODE[codeKey];
  if (why) $('why').textContent = why;
  if (opName){
    const li = document.createElement('li');
    li.textContent = opName;
    $('log').prepend(li);
    while ($('log').children.length > 7) $('log').lastChild.remove();
  }
  updateHUD();
}

function setMsg(text){ $('msg').textContent = text; }

function updateCtlButtons(){
  if (!T) return;
  const popBtn = $('ctl').querySelector('[data-k="popinfo"]');
  const pushBtn = $('ctl').querySelector('[data-k="push"]');
  if (popBtn) popBtn.disabled = !!T.held;
  if (pushBtn) pushBtn.disabled = !T.held;
}

function pickPointerBlock(clientX, clientY){
  const rect = $('c').getBoundingClientRect();
  pointerNDC.x = ((clientX - rect.left) / rect.width) * 2 - 1;
  pointerNDC.y = -((clientY - rect.top) / rect.height) * 2 + 1;
  raycaster.setFromCamera(pointerNDC, cam);
  const meshes = [];
  T.layers.forEach(l => l.slots.forEach(b => { if (b) meshes.push(b.mesh); }));
  const hits = raycaster.intersectObjects(meshes, false);
  if (!hits.length) return null;
  const m = hits[0].object;
  for (let i = 0; i < T.layers.length; i++){
    for (let s = 0; s < 3; s++){
      if (T.layers[i].slots[s] && T.layers[i].slots[s].mesh === m){
        return {blk: T.layers[i].slots[s], layer: i, slot: s};
      }
    }
  }
  return null;
}

function updateHeldFromPointer(clientX, clientY){
  if (!T || !T.held) return;
  const rect = $('c').getBoundingClientRect();
  pointerNDC.x = ((clientX - rect.left) / rect.width) * 2 - 1;
  pointerNDC.y = -((clientY - rect.top) / rect.height) * 2 + 1;
  raycaster.setFromCamera(pointerNDC, cam);

  const ti = targetPlaceLayerIndex();
  const targetY = 0.55 + ti * BLOCK_H + BLOCK_H / 2 + 0.55;
  dragPlane.set(new THREE.Vector3(0, 1, 0), -targetY);
  if (!raycaster.ray.intersectPlane(dragPlane, planeHit)) return;

  const even = ti % 2 === 0;
  const occupied = ti < T.layers.length ? T.layers[ti].slots : [null, null, null];
  let bestSlot = -1, bestDist = Infinity;
  for (let s = 0; s < 3; s++){
    if (occupied[s]) continue;
    const sp = slotWorldPos(ti, s);
    const d = even ? Math.abs(planeHit.z - sp.z) : Math.abs(planeHit.x - sp.x);
    if (d < bestDist){ bestDist = d; bestSlot = s; }
  }

  T.snapSlot = bestSlot;
  syncGhostHighlight(bestSlot);
  if (bestSlot >= 0){
    const sp = slotWorldPos(ti, bestSlot);
    T.held.mesh.position.set(
      THREE.MathUtils.clamp(planeHit.x * 0.35 + sp.x * 0.65, -3.5, 3.5),
      targetY,
      THREE.MathUtils.clamp(planeHit.z * 0.35 + sp.z * 0.65, -3.5, 3.5)
    );
    T.held.mesh.rotation.y += (sp.rotY - T.held.mesh.rotation.y) * 0.35;
  }
}

function triggerCollapse(reason){
  if (!T || T.collapsed) return;
  T.collapsed = true;
  T.collapseT = 0;
  T.collapseReason = reason;
  clearGhosts();
  beep(140, 0.55);
  setTimeout(() => beep(95, 0.6), 140);
  setMsg('💥 TOWER COLLAPSED! ' + reason);

  const all = [];
  T.layers.forEach((l, li) => l.slots.forEach((b, si) => {
    if (b) all.push({blk: b, li, si});
  }));
  if (T.held) all.push({blk: T.held, li: T.layers.length, si: 1});
  T.held = null;

  T.falling = all.map(({blk, li, si}) => {
    const p = blk.mesh.position;
    const dirX = p.x + (Math.random() - 0.5) * 1.6 + (T.biasX || 0) * 12;
    const dirZ = p.z + (Math.random() - 0.5) * 1.6 + (T.biasZ || 0) * 12;
    const len = Math.max(0.2, Math.hypot(dirX, dirZ));
    const speed = 1.6 + (li / Math.max(1, T.layers.length)) * 4.5 + Math.random() * 2.2;
    return {
      mesh: blk.mesh,
      vx: (dirX / len) * speed,
      vy: 1.5 + Math.random() * 3.5,
      vz: (dirZ / len) * speed,
      rx: (Math.random() - 0.5) * 5,
      ry: (Math.random() - 0.5) * 4,
      rz: (Math.random() - 0.5) * 5
    };
  });
  updatePanel('TOWER COLLAPSED', 'pop', reason);
}

function doPop(info){
  if (!T || T.paused || T.collapsed || T.held) return;
  if (!isLayerRemovable(info.layer)){
    beep(180, 0.18);
    setMsg('Topmost & incomplete layers are locked! Pick a block from a lower layer.');
    return;
  }
  const blk = info.blk;
  T.layers[info.layer].slots[info.slot] = null;
  T.held = blk;
  T.pops++;
  T.score += 50;
  T.combo++;
  setBlockHighlight(blk, 0xfacc15, 0.55);

  const stability = computeInstability();
  T.instab = stability.instab;
  T.biasX = stability.biasX;
  T.biasZ = stability.biasZ;

  refreshGhosts();
  const ti = targetPlaceLayerIndex();
  const initialSlot = T.layers[ti] ? Math.max(0, T.layers[ti].slots.indexOf(null)) : 1;
  const sp = slotWorldPos(ti, initialSlot);
  T.snapSlot = initialSlot;
  blk.mesh.position.set(sp.x, sp.y + 0.85, sp.z);
  blk.mesh.rotation.set(0, sp.rotY, 0);
  syncGhostHighlight(T.snapSlot);

  beep(420, 0.12);
  setMsg(`POP(${blk.label})! Drag it to the green slot on Layer ${ti + 1} (or click PUSH / press Space).`);
  updatePanel(`POP(${blk.label}) from L${info.layer + 1}`, 'pop', `Removed ${blk.label} (+50 pts). Now drag & drop it onto the top layer to PUSH it back onto the stack.`);
  updateCtlButtons();

  // Fire optional non-blocking backend sync
  if (window.DSA_API && DSA_API.state.online && T.sid){
    DSA_API.stackOp({session_id: T.sid, operation: 'pop', cracked: false});
  }

  if (stability.forceCollapse || stability.instab >= 1.0){
    triggerCollapse(stability.collapseReason || 'Removing that block pushed the tower past its tipping point!');
  }
}

function doPush(slotOverride){
  if (!T || T.paused || T.collapsed || !T.held) return;
  const ti = targetPlaceLayerIndex();
  while (T.layers.length <= ti) T.layers.push({idx: T.layers.length, slots: [null, null, null]});
  const slots = T.layers[ti].slots;

  let slot = typeof slotOverride === 'number' ? slotOverride : T.snapSlot;
  if (slot < 0 || slot > 2 || slots[slot]){
    slot = slots.indexOf(null);
  }
  if (slot < 0) return;

  const blk = T.held;
  T.held = null;
  slots[slot] = blk;

  const pos = slotWorldPos(ti, slot);
  blk.mesh.position.set(pos.x, pos.y, pos.z);
  blk.mesh.rotation.set(0, pos.rotY, 0);
  setBlockHighlight(blk, 0x000000, 0);

  clearGhosts();
  T.pushes++;
  const layerDone = slots.every(Boolean);
  const gained = 100 + (layerDone ? 25 : 0) + Math.min(75, T.combo * 10);
  T.score += gained;

  const stability = computeInstability();
  T.instab = stability.instab;
  T.biasX = stability.biasX;
  T.biasZ = stability.biasZ;

  beep(layerDone ? 780 : 620, 0.16);
  setMsg(layerDone
    ? `PUSH(${blk.label}) completed Layer ${ti + 1}! +${gained} pts. Pick a lower block to POP!`
    : `PUSH(${blk.label}) → Layer ${ti + 1}! +${gained} pts. Pick another lower block to POP!`);
  updatePanel(`PUSH(${blk.label}) → L${ti + 1}[${slot}]`, 'push', `Placed ${blk.label} onto the top layer (+${gained} pts)${layerDone ? ' — Layer complete! It unlocks once a new layer starts above it.' : '.'}`);
  updateCtlButtons();

  // Keep camera target smoothly climbing with the tower
  T.targetY = Math.max(3.6, (T.layers.length * BLOCK_H) * 0.56);

  if (window.DSA_API && DSA_API.state.online && T.sid){
    DSA_API.stackOp({session_id: T.sid, operation: 'push', value: blk.id, color: 0, n: blk.id, match: true});
  }

  if (stability.forceCollapse || stability.instab >= 1.0){
    triggerCollapse(stability.collapseReason || 'The tower tilted too far when you placed that block!');
  }
}

function doPeek(){
  if (!T || T.paused || T.collapsed) return;
  const top = getTopBlock();
  if (!top) return;
  T.peeks++;
  T.peekTimer = 2.0;
  T.peekBlk = top.blk;
  setBlockHighlight(top.blk, 0x38bdf8, 0.8);
  beep(560, 0.14);
  setMsg(`PEEK() → ${top.blk.label} is on top (Layer ${top.layer + 1}, slot ${top.slot + 1}).`);
  updatePanel(`PEEK() → ${top.blk.label}`, 'peek', `Inspected TOP block ${top.blk.label} without removing it from the stack (O(1)).`);

  if (window.DSA_API && DSA_API.state.online && T.sid){
    DSA_API.stackOp({session_id: T.sid, operation: 'peek'});
  }
}

function finishGameOver(){
  const t = T;
  if (!t) return;
  T = null;
  tick = () => {};

  const finalScore = t.score;
  profile.best = profile.best || {};
  profile.best.play = Math.max(finalScore, profile.best.play || 0);
  profile.xp += Math.round(finalScore / 8);
  profile.coins += Math.round(finalScore / 20);
  save();

  if (window.DSA_API && DSA_API.state.online && t.sid){
    DSA_API.submitScore('stack', t.sid);
  }

  modal(
    'GAME OVER',
    `${t.collapseReason}\n\nFinal Score: ${finalScore}\nBest Score: ${profile.best.play}\nLayers: ${t.layers.length}  |  POPs: ${t.pops}  |  PUSHes: ${t.pushes}  |  PEEKs: ${t.peeks}`,
    [['Play again', () => startTower('play')], ['Dashboard', hub]]
  );
}

function pause(){
  if (!T || T.collapsed) return;
  T.paused = true;
  modal('Paused', 'Tower Tumble is paused.', [
    ['Resume', () => { if (T) T.paused = false; }],
    ['Restart', () => startTower('play')],
    ['Dashboard', hub]
  ]);
}

function update(dt, t){
  if (!T) return;

  // Peek highlight decay
  if (T.peekTimer > 0){
    T.peekTimer -= dt;
    if (T.peekTimer <= 0 && T.peekBlk){
      if (T.peekBlk !== T.held) setBlockHighlight(T.peekBlk, 0x000000, 0);
      T.peekBlk = null;
    }
  }

  // Smooth camera climb & orbit
  T.camY += (T.targetY - T.camY) * Math.min(1, dt * 4);
  if (T.collapsed){
    T.collapseT += dt;
    T.dist += (18 - T.dist) * Math.min(1, dt * 2.5);
    T.falling.forEach(f => {
      f.vy -= 18 * dt;
      f.mesh.position.x += f.vx * dt;
      f.mesh.position.y += f.vy * dt;
      f.mesh.position.z += f.vz * dt;
      f.mesh.rotation.x += f.rx * dt;
      f.mesh.rotation.y += f.ry * dt;
      f.mesh.rotation.z += f.rz * dt;
      if (f.mesh.position.y < -1.5){
        f.mesh.position.y = -1.5;
        f.vy = Math.abs(f.vy) * 0.25;
        f.vx *= 0.72; f.vz *= 0.72;
        f.rx *= 0.7; f.rz *= 0.7;
      }
    });
    if (T.collapseT >= 1.6) return finishGameOver();
  } else {
    // Realistic subtle wobble scaling with instability!
    const sway = T.instab * 0.09;
    const freq = 2.0 + T.instab * 4.5;
    T.towerRoot.rotation.z = T.biasX * 0.25 + Math.sin(t * freq) * sway;
    T.towerRoot.rotation.x = T.biasZ * 0.25 + Math.cos(t * freq * 0.85) * sway * 0.8;
  }

  cam.position.set(
    Math.sin(T.yaw) * Math.cos(T.pitch) * T.dist,
    T.camY + Math.sin(T.pitch) * T.dist,
    Math.cos(T.yaw) * Math.cos(T.pitch) * T.dist
  );
  cam.lookAt(0, T.camY, 0);
}

window.stopTower = () => { T = null; $('c').style.cursor = 'default'; };

window.startTower = function startTower(){
  $('menu').hidden = true;
  $('game').hidden = $('panel').hidden = false;
  resize();

  const env = buildEnvironment();
  T = {
    towerRoot: env.towerRoot,
    pivotInner: env.pivotInner,
    layers: [],
    ghosts: [],
    held: null,
    snapSlot: 1,
    hovered: null,
    score: 0,
    combo: 0,
    pops: 0,
    pushes: 0,
    peeks: 0,
    instab: 0,
    biasX: 0,
    biasZ: 0,
    peekTimer: 0,
    peekBlk: null,
    paused: true,
    collapsed: false,
    collapseT: 0,
    collapseReason: '',
    falling: [],
    yaw: 0.65,
    pitch: 0.36,
    dist: 13.5,
    camY: 3.4,
    targetY: 3.4,
    sid: null
  };

  let id = 0;
  for (let i = 0; i < START_LAYERS; i++){
    const slots = [null, null, null];
    for (let s = 0; s < 3; s++){
      id++;
      const woodHex = WOOD_PAL[(i * 3 + s) % WOOD_PAL.length];
      const pos = slotWorldPos(i, s);
      const m = createBlockMesh(id, woodHex);
      m.position.set(pos.x, pos.y, pos.z);
      m.rotation.y = pos.rotY;
      T.pivotInner.add(m);
      slots[s] = {id, label: 'B' + id, mesh: m};
    }
    T.layers.push({idx: i, slots});
  }

  $('pt').textContent = 'Stack (Jenga Tower)';
  $('viz').className = '';
  $('log').innerHTML = '';
  setMsg('Click a block below the top layers to POP it, then drag it to the top to PUSH!');
  updatePanel('Jenga tower built (24 blocks)', 'push', 'Each layer alternates direction with 3 blocks. POP from lower layers, drag to the top to PUSH, or press PEEK.');

  $('ctl').innerHTML =
    `<button data-k="popinfo">POP (Click block)</button>` +
    `<button data-k="push" disabled>PUSH (Place top)</button>` +
    `<button data-k="peek">PEEK (K)</button>` +
    `<button data-k="rotl">⟲ Rotate</button>` +
    `<button data-k="rotr">⟳ Rotate</button>` +
    `<button data-k="pause">Pause (Esc)</button>`;

  if (window.DSA_API && DSA_API.state.online){
    DSA_API.stackOp({operation: 'init', level: 'medium', capacity: 64}).then(r => {
      if (T && r.ok && r.data && r.data.session_id) T.sid = r.data.session_id;
    });
  }

  tick = update;
  modal(
    'Tower Tumble',
    '1. Click any wooden block below the topmost / incomplete layers to POP it.\n2. Drag the block up to a glowing green slot on top to PUSH it.\n3. Use PEEK (K) to inspect the top block.\n4. Drag the background (or press Q/E) to orbit.\nDon’t let the tower collapse!',
    [['Start playing', () => { if (T) T.paused = false; }]]
  );
};

// -------- Pointer interactions: click-POP, drag-to-PUSH, background orbit --------
let orbitDrag = null;
let pullStart = null;
let pullMoved = 0;
let wasAlreadyHeld = false;

$('c').addEventListener('pointerdown', e => {
  if (!T || T.paused || T.collapsed || !$('modal').hidden) return;
  if (e.button === 2){
    orbitDrag = [e.clientX, e.clientY];
    return;
  }
  if (T.held){
    wasAlreadyHeld = true;
    pullStart = [e.clientX, e.clientY];
    pullMoved = 0;
    updateHeldFromPointer(e.clientX, e.clientY);
    return;
  }
  const hit = pickPointerBlock(e.clientX, e.clientY);
  if (hit){
    if (isLayerRemovable(hit.layer)){
      doPop(hit);
      wasAlreadyHeld = false;
      pullStart = [e.clientX, e.clientY];
      pullMoved = 0;
    } else {
      beep(180, 0.16);
      setMsg('Topmost & incomplete layers are locked! Pick a block from a lower layer.');
    }
  } else {
    orbitDrag = [e.clientX, e.clientY];
  }
});

addEventListener('pointermove', e => {
  if (!T || T.paused || T.collapsed) return;
  if (orbitDrag){
    T.yaw -= (e.clientX - orbitDrag[0]) * 0.0065;
    T.pitch = Math.max(0.12, Math.min(1.05, T.pitch + (e.clientY - orbitDrag[1]) * 0.005));
    orbitDrag = [e.clientX, e.clientY];
    return;
  }
  if (T.held){
    if (pullStart){
      pullMoved += Math.hypot(e.clientX - pullStart[0], e.clientY - pullStart[1]);
      pullStart = [e.clientX, e.clientY];
    }
    updateHeldFromPointer(e.clientX, e.clientY);
    return;
  }
  const hit = pickPointerBlock(e.clientX, e.clientY);
  if (T.hovered && T.hovered !== T.peekBlk && T.hovered !== T.held){
    setBlockHighlight(T.hovered, 0x000000, 0);
  }
  if (hit){
    T.hovered = hit.blk;
    const ok = isLayerRemovable(hit.layer);
    setBlockHighlight(hit.blk, ok ? 0xfacc15 : 0xef4444, ok ? 0.35 : 0.32);
    $('c').style.cursor = ok ? 'grab' : 'not-allowed';
  } else {
    T.hovered = null;
    $('c').style.cursor = 'default';
  }
});

addEventListener('pointerup', e => {
  orbitDrag = null;
  if (!T || T.paused || T.collapsed) return;
  if (T.held && pullStart){
    // Place if user dragged meaningfully, OR if they clicked a second time while already holding
    if (wasAlreadyHeld || pullMoved > 18){
      updateHeldFromPointer(e.clientX, e.clientY);
      doPush(T.snapSlot);
    }
  }
  pullStart = null;
  pullMoved = 0;
  wasAlreadyHeld = false;
});

$('c').addEventListener('wheel', e => {
  if (!T) return;
  e.preventDefault();
  T.dist = Math.max(8, Math.min(24, T.dist + e.deltaY * 0.01));
}, {passive: false});

$('c').addEventListener('contextmenu', e => { if (T) e.preventDefault(); });

$('ctl').addEventListener('click', e => {
  const b = e.target.closest('button');
  if (!b || !T) return;
  b.blur();
  const k = b.dataset.k;
  if (k === 'push') doPush();
  else if (k === 'peek') doPeek();
  else if (k === 'rotl') T.yaw -= 0.45;
  else if (k === 'rotr') T.yaw += 0.45;
  else if (k === 'pause') pause();
  else if (k === 'popinfo') setMsg('Click any wooden block below the topmost / incomplete layers to POP it!');
});

addEventListener('keydown', e => {
  if (!T || !$('modal').hidden) return;
  const k = e.key.toLowerCase();
  if (k === 'k') { e.preventDefault(); doPeek(); }
  else if (k === ' ' && T.held) { e.preventDefault(); doPush(); }
  else if (k === 'escape') { e.preventDefault(); pause(); }
  else if (k === 'q' || k === 'arrowleft') T.yaw -= 0.25;
  else if (k === 'e' || k === 'arrowright') T.yaw += 0.25;
});
})();
