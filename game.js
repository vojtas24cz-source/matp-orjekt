const canvas = document.querySelector('#game');
const ctx = canvas.getContext('2d');
ctx.imageSmoothingEnabled = false;

const keys = new Set();
const player = { x: 112, y: 0, hp: 3, stance: 'neutral', poseAngle: 0, poseTarget: 0, attack: 0, attackCooldown: 0, attackDir: 'neutral', guardTime: 0, guarding: false, stun: 0, clash: 0, hit: 0, walkPhase: 0, moving: false };
const enemy = { x: 345, hp: 3, stance: 'neutral', poseAngle: 0, poseTarget: 0, attack: 0, impact: 0, windup: 0, attackDir: 'neutral', guard: 0, reactionTimer: 0, reactionStance: null, observedPlayerStance: 'neutral', stun: 0, clash: 0, hit: 0, cooldown: .55, defeatTimer: 0, walkPhase: 0, moving: false };
let floorScroll = 0, level = 1, message = 'Přibliž se k soupeři', messageTime = 0, gameOver = false;
const ground = 224;
player.y = ground;

function say(text, seconds = 1) { message = text; messageTime = seconds; }
function angleForStance(value) { return value === 'up' ? -0.82 : value === 'down' ? 0.82 : 0; }
function setStance(fighter, value) {
  if (fighter.stance === value) return;
  fighter.stance = value;
  fighter.poseTarget = angleForStance(value);
}
let lastStanceKey = 'arrowup';
function syncPlayerStance() {
  if (player.stun > 0) return;
  const up = keys.has('arrowup'), down = keys.has('arrowdown');
  if (up && down) setStance(player, lastStanceKey === 'arrowdown' ? 'down' : 'up');
  else if (up) setStance(player, 'up');
  else if (down) setStance(player, 'down');
  else setStance(player, 'neutral');
}
function resetEnemy() {
  enemy.hp = 3; enemy.x = 350; enemy.cooldown = .55; enemy.windup = 0; enemy.defeatTimer = 0;
  enemy.attack = 0; enemy.impact = 0; enemy.hit = 0; enemy.guard = 0; enemy.stun = 0; enemy.clash = 0;
  enemy.reactionTimer = 0; enemy.reactionStance = null; enemy.observedPlayerStance = player.stance;
  enemy.stance = 'neutral'; enemy.poseAngle = 0; enemy.poseTarget = 0;
  level++; document.querySelector('#level').textContent = level;
  say('Nový soupeř! Pozor na jeho postoj', 1.5);
}

window.addEventListener('keydown', e => {
  if (['ArrowUp','ArrowDown','ArrowLeft',' ','ArrowRight'].includes(e.key)) e.preventDefault();
  const key = e.code === 'ShiftLeft' ? 'shiftleft' : e.key.toLowerCase();
  const firstPress = !keys.has(key);
  keys.add(key);
  if (e.key === 'ArrowUp') lastStanceKey = 'arrowup';
  if (e.key === 'ArrowDown') lastStanceKey = 'arrowdown';
  if (e.key === 'ArrowUp' || e.key === 'ArrowDown') syncPlayerStance();
  if (!firstPress || gameOver) { if (gameOver && key === 'r') location.reload(); return; }
  if (key === 'shiftleft') {
    if (player.stun <= 0 && player.attack <= 0) player.guardTime = 1;
    return;
  }
  if (e.code === 'Space' && player.attack <= 0 && player.attackCooldown <= 0 && player.hit <= 0 && player.stun <= 0 && enemy.defeatTimer <= 0) {
    player.attack = .38; player.attackCooldown = 3; player.attackDir = player.stance;
    if (Math.abs(enemy.x - player.x) < 155) {
      if (enemy.guard > 0 && enemy.stance === player.attackDir) {
        player.attack = .12; player.stun = 2; player.clash = .42; enemy.clash = .42;
        say('Tvůj útok byl vykryt', .8);
      } else {
        enemy.hp--; enemy.hit = .3;
        if (enemy.hp <= 0) { enemy.defeatTimer = .65; say('Soupeř poražen', .65); }
        else say('Zásah!');
      }
    } else say('Mimo dosah', .6);
  }
});
window.addEventListener('keyup', e => {
  const key = e.code === 'ShiftLeft' ? 'shiftleft' : e.key.toLowerCase();
  keys.delete(key);
  if (key === 'shiftleft') player.guardTime = 0;
  if (e.key === 'ArrowUp' || e.key === 'ArrowDown') syncPlayerStance();
});

function update(dt) {
  if (gameOver) return;
  if (messageTime > 0) messageTime -= dt;
  player.attack = Math.max(0, player.attack - dt); player.attackCooldown = Math.max(0, player.attackCooldown - dt);
  player.guardTime = keys.has('shiftleft') ? Math.max(0, player.guardTime - dt) : 0;
  player.stun = Math.max(0, player.stun - dt);
  player.clash = Math.max(0, player.clash - dt); player.hit = Math.max(0, player.hit - dt);
  enemy.attack = Math.max(0, enemy.attack - dt); enemy.stun = Math.max(0, enemy.stun - dt);
  enemy.clash = Math.max(0, enemy.clash - dt); enemy.hit = Math.max(0, enemy.hit - dt);
  enemy.guard = Math.max(0, enemy.guard - dt);
  enemy.cooldown = Math.max(0, enemy.cooldown - dt);
  if (enemy.defeatTimer > 0) {
    enemy.defeatTimer = Math.max(0, enemy.defeatTimer - dt);
    if (enemy.defeatTimer <= 0) resetEnemy();
  }
  syncPlayerStance();
  if (player.stance !== enemy.observedPlayerStance) {
    enemy.observedPlayerStance = player.stance;
    if (enemy.guard > 0 && enemy.stun <= 0 && Math.random() < .55) {
      enemy.reactionStance = player.stance; enemy.reactionTimer = .16;
    }
  }
  if (enemy.reactionTimer > 0) {
    enemy.reactionTimer -= dt;
    if (enemy.reactionTimer <= 0) {
      if (enemy.guard > 0 && enemy.stun <= 0 && enemy.reactionStance) setStance(enemy, enemy.reactionStance);
      enemy.reactionStance = null;
    }
  }
  player.guarding = keys.has('shiftleft') && player.guardTime > 0 && player.stun <= 0 && player.attack <= 0;
  player.poseAngle += (player.poseTarget-player.poseAngle)*Math.min(1,dt*12);
  enemy.poseAngle += (enemy.poseTarget-enemy.poseAngle)*Math.min(1,dt*12);
  let moving = false;
  if (player.stun <= 0 && keys.has('a')) { player.x -= 110 * dt; moving = true; }
  if (player.stun <= 0 && keys.has('d')) { player.x += 110 * dt; floorScroll += 110 * dt; moving = true; }
  player.x = Math.max(45, Math.min(player.x, 235));

  const enemyPreviousX = enemy.x;
  if (enemy.defeatTimer <= 0 && enemy.stun <= 0 && enemy.windup <= 0 && enemy.attack <= 0) enemy.x = Math.max(player.x + 102, enemy.x - 18 * dt);
  if (moving) player.walkPhase += dt * 13;
  if (enemy.x !== enemyPreviousX) enemy.walkPhase += dt * 8;
  player.moving = moving;
  enemy.moving = enemy.x !== enemyPreviousX && enemy.stun <= 0;

  if (enemy.defeatTimer <= 0 && enemy.stun <= 0) {
    if (enemy.impact > 0) {
      enemy.impact -= dt;
      if (enemy.impact <= 0) {
        if (player.guarding && player.stance === enemy.attackDir) {
          enemy.stun = 2; enemy.attack = 0; enemy.windup = 0;
          player.clash = .42; enemy.clash = .42; say('Útok odražen — soupeř ochromen', 1);
        } else {
          player.hp--; player.hit = .45; say('Zásah! Změň postoj a braň se', 1);
        }
      }
    } else if (enemy.windup > 0) {
      enemy.windup -= dt;
      if (enemy.windup <= 0) { enemy.attack = .34; enemy.impact = .14; }
    }
    else if (enemy.cooldown <= 0 && enemy.guard <= 0 && Math.abs(enemy.x - player.x) < 158) {
      if (Math.random() < .24) {
        // The enemy reads the player's current sword plane and may try to meet it with a guard.
        setStance(enemy, player.stance);
        enemy.guard = .75; enemy.cooldown = .2;
      } else {
        enemy.attackDir = ['up','down','neutral'][Math.floor(Math.random()*3)];
        setStance(enemy, enemy.attackDir);
        enemy.windup = .58; enemy.cooldown = 1.5;
      }
    }
    }

  if (player.hp <= 0) { gameOver = true; say('KONEC HRY — stiskni R pro restart', 999); }
  document.querySelector('#status').textContent = messageTime > 0 ? message : 'Vyber postoj a bojuj';
}

function rect(x,y,w,h,color) { ctx.fillStyle=color; ctx.fillRect(Math.round(x),Math.round(y),w,h); }
function drawBackground() {
  rect(0,0,480,270,'#9acac8');
  // distant mountains and a small pagoda
  for(let i=-1;i<6;i++) { const x=i*110-(floorScroll*.18%110); rect(x,112,82,24,'#82aaa6'); rect(x+10,98,52,18,'#82aaa6'); rect(x+22,87,28,14,'#82aaa6'); }
  rect(365,126,37,48,'#744f49'); rect(357,122,53,6,'#403943'); rect(363,112,41,6,'#403943'); rect(377,136,12,38,'#c38b60');
  // clouds
  for(let i=0;i<4;i++){let x=(i*145-floorScroll*.07)%550; if(x<0)x+=550;rect(x,52+(i%2)*18,32,5,'#d5e5d9');rect(x+8,46+(i%2)*18,22,6,'#d5e5d9');}
  rect(0,ground,480,46,'#c79a63'); rect(0,ground+7,480,4,'#e5bc7c');
  for(let x=-(floorScroll%32);x<480;x+=32){ rect(x,ground+13,18,3,'#b18154'); rect(x+19,ground+28,13,3,'#b18154'); }
  rect(0,ground+46,480,8,'#493b3d');
}
function roundLine(x1,y1,x2,y2,width,color) {
  ctx.strokeStyle=color; ctx.lineWidth=width; ctx.lineCap='round'; ctx.lineJoin='round';
  ctx.beginPath(); ctx.moveTo(x1,y1); ctx.lineTo(x2,y2); ctx.stroke();
}
function drawFighter(fighter, isEnemy) {
  const {x,poseAngle,attack,attackDir,hit,windup,guard,guarding,stun,clash,walkPhase,moving,defeatTimer}=fighter;
  const facing=isEnemy?-1:1, blink=hit>0 && Math.floor(hit*18)%2===0;
  if(blink)return;
  ctx.save();
  const defeatProgress=defeatTimer>0?1-defeatTimer/.65:0;
  ctx.globalAlpha=1-defeatProgress*.82;
  const walking=moving && stun<=0, step=walking?Math.sin(walkPhase):0;
  const bob=walking?Math.abs(Math.sin(walkPhase))*2:0;
  const progress=attack>0?1-attack/.38:0;
  const lunge=attack>0?Math.sin(progress*Math.PI)*12:0;
  const shake=stun>0?Math.sin(performance.now()/24)*2.5:0;
  const brace=(guarding||guard>0)?-facing*4:0;
  const pull=windup>0?(1-windup/.82)*12:0;
  const stagger=stun>0?-facing*4:0;
  const px=x+facing*lunge+facing*brace+shake+stagger-facing*pull*.45;
  const bodyY=-bob+(stun>0?Math.sin(performance.now()/95)*3:0)+defeatProgress*22;
  const ink='#07090d';

  // Rounded black silhouette with a clear walking gait.
  ctx.fillStyle='#70564b';ctx.beginPath();ctx.ellipse(px,ground-1,23,4,0,0,Math.PI*2);ctx.fill();
  const leftKneeX=px-8+step*5, rightKneeX=px+8-step*5;
  roundLine(px-8,ground-31+bodyY,leftKneeX,ground-17+bodyY,12,ink);
  roundLine(leftKneeX,ground-17+bodyY,px-10+step*8,ground-4-Math.max(0,step)*3,11,ink);
  roundLine(px+8,ground-31+bodyY,rightKneeX,ground-17+bodyY,12,ink);
  roundLine(rightKneeX,ground-17+bodyY,px+10-step*8,ground-4-Math.max(0,-step)*3,11,ink);
  ctx.fillStyle=ink;ctx.beginPath();ctx.ellipse(px-10+step*8,ground-3-Math.max(0,step)*3,9,4,-.08,0,Math.PI*2);ctx.fill();
  ctx.beginPath();ctx.ellipse(px+10-step*8,ground-3-Math.max(0,-step)*3,9,4,.08,0,Math.PI*2);ctx.fill();
  ctx.fillStyle=ink;ctx.beginPath();
  ctx.moveTo(px-13,ground-68+bodyY);ctx.quadraticCurveTo(px-22,ground-65+bodyY,px-19,ground-48+bodyY);
  ctx.lineTo(px-14,ground-29+bodyY);ctx.quadraticCurveTo(px,ground-23+bodyY,px+14,ground-29+bodyY);
  ctx.lineTo(px+19,ground-48+bodyY);ctx.quadraticCurveTo(px+22,ground-65+bodyY,px+13,ground-68+bodyY);
  ctx.quadraticCurveTo(px,ground-73+bodyY,px-13,ground-68+bodyY);ctx.fill();
  ctx.beginPath();ctx.ellipse(px,ground-79+bodyY,10,13,0,0,Math.PI*2);ctx.fill();
  ctx.beginPath();ctx.ellipse(px-facing*5,ground-90+bodyY,6,5,-.3,0,Math.PI*2);ctx.fill();
  const litEyes=[fighter.hp>=3,fighter.hp>=2];
  for(let i=0;i<2;i++){
    const lit=litEyes[i], eyeX=px+facing*(3+i*5), eyeY=ground-80+bodyY;
    ctx.shadowColor=lit?(isEnemy?'#ff2638':'#ffffff'):'transparent';ctx.shadowBlur=lit?7:0;
    ctx.fillStyle=lit?(isEnemy?'#ff2638':'#ffffff'):'#211b1d';
    ctx.beginPath();ctx.ellipse(eyeX,eyeY,2.4,2.7,.1,0,Math.PI*2);ctx.fill();
    // Angled, low brows give both silhouettes a focused, slightly angry look.
    roundLine(eyeX-facing*3,eyeY-4,eyeX+facing*2,eyeY-2.5,2.2,'#252a30');
  }
  ctx.shadowBlur=0;

  // The blade follows a smoothly changing angle as the player changes stance.
  let swordAngle=poseAngle;
  if(attack>0)swordAngle=poseAngle+(progress-.35)*.48;
  if(stun>0)swordAngle=Math.min(1.05,poseAngle+.48);
  const ux=facing*Math.cos(swordAngle), uy=Math.sin(swordAngle);
  const gripX=px+facing*16-facing*pull, gripY=ground-50+bodyY+(guarding||guard>0?-2:0);
  const guardX=gripX, guardY=gripY;
  const handOne={x:guardX-ux*4,y:guardY-uy*4};
  const handTwo={x:guardX-ux*13,y:guardY-uy*13};
  const pommelX=guardX-ux*23, pommelY=guardY-uy*23;
  const bladeLength=attack>0?70:61;
  const tipX=guardX+ux*bladeLength, tipY=guardY+uy*bladeLength;

  // Both arms meet at the katana grip; rounded hands visibly hold the hilt.
  roundLine(px-facing*9,ground-61+bodyY,handTwo.x,handTwo.y,11,ink);
  roundLine(px+facing*9,ground-62+bodyY,handOne.x,handOne.y,11,ink);
  ctx.fillStyle=ink;
  for(const hand of [handOne,handTwo]){ctx.beginPath();ctx.ellipse(hand.x,hand.y,6,5,swordAngle,0,Math.PI*2);ctx.fill();}

  const bladeColor=attack>0?'#ef4145':(guarding||guard>0)?'#ffd45b':'#e9f1f1';
  const glowColor=attack>0?'#ff3039':(guarding||guard>0)?'#ffd04a':'transparent';
  const perpendicularX=-uy, perpendicularY=ux;
  ctx.shadowColor=glowColor;ctx.shadowBlur=attack>0?12:(guarding||guard>0)?13:0;
  // Wrapped handle, pommel, guard, curved blade, and bright cutting edge.
  roundLine(pommelX,pommelY,guardX,guardY,7,'#3b2b26');
  roundLine(pommelX,pommelY,guardX,guardY,2,'#b59266');
  for(let i=0;i<4;i++){
    const t=.24+i*.17, hx=pommelX+(guardX-pommelX)*t, hy=pommelY+(guardY-pommelY)*t;
    roundLine(hx-perpendicularX*2,hy-perpendicularY*2,hx+perpendicularX*2,hy+perpendicularY*2,1.3,'#d1b488');
  }
  roundLine(guardX-perpendicularX*8,guardY-perpendicularY*8,guardX+perpendicularX*8,guardY+perpendicularY*8,4,'#60483b');
  ctx.beginPath();ctx.moveTo(guardX,guardY);
  ctx.quadraticCurveTo((guardX+tipX)/2+perpendicularX*3,(guardY+tipY)/2+perpendicularY*3,tipX,tipY);
  ctx.strokeStyle='#262b32';ctx.lineWidth=8;ctx.lineCap='round';ctx.stroke();
  ctx.beginPath();ctx.moveTo(guardX,guardY);
  ctx.quadraticCurveTo((guardX+tipX)/2+perpendicularX*3,(guardY+tipY)/2+perpendicularY*3,tipX,tipY);
  ctx.strokeStyle=bladeColor;ctx.lineWidth=4.5;ctx.stroke();
  ctx.beginPath();ctx.moveTo(guardX+perpendicularX*1.1,guardY+perpendicularY*1.1);
  ctx.quadraticCurveTo((guardX+tipX)/2+perpendicularX*4,(guardY+tipY)/2+perpendicularY*4,tipX,tipY);
  ctx.strokeStyle=attack>0?'#ffb0a7':(guarding||guard>0)?'#fff0ad':'#ffffff';ctx.lineWidth=1.2;ctx.stroke();
  ctx.shadowBlur=0;
  ctx.fillStyle='#b69263';ctx.beginPath();ctx.ellipse(pommelX,pommelY,4,3,swordAngle,0,Math.PI*2);ctx.fill();

  // A fast red sweep and recoil replace the old attack badge. A held block braces the body and turns the blade gold.
  if(attack>0){
    ctx.globalAlpha=Math.min(1,attack/.16);ctx.strokeStyle='#ff7770';ctx.lineWidth=3;
    ctx.beginPath();ctx.moveTo(guardX+ux*12,guardY+uy*12-8);ctx.quadraticCurveTo(guardX+ux*43,guardY+uy*43-18,tipX,tipY+9);ctx.stroke();
  }
  if(clash>0){
    const pulse=1-clash/.42, cx=guardX+ux*34, cy=guardY+uy*34;
    ctx.globalAlpha=1-pulse;ctx.strokeStyle='#fff0a4';ctx.lineWidth=2;
    for(let i=0;i<4;i++){
      const a=i*Math.PI/2+pulse*1.2, r=4+pulse*8;
      ctx.beginPath();ctx.moveTo(cx+Math.cos(a)*r,cy+Math.sin(a)*r);ctx.lineTo(cx+Math.cos(a)*(r+5),cy+Math.sin(a)*(r+5));ctx.stroke();
    }
  }
  ctx.restore();
}
function draw() {
  drawBackground();
  drawFighter(player,false);
  drawFighter(enemy,true);
  if(gameOver){rect(0,0,480,270,'#101925aa');ctx.fillStyle='#fff0d2';ctx.textAlign='center';ctx.font='16px monospace';ctx.fillText('KONEC HRY',240,128);ctx.font='10px monospace';ctx.fillText('Stiskni R pro restart',240,148);}
}
let last=performance.now();
function frame(now){const dt=Math.min((now-last)/1000,.04);last=now;update(dt);draw();requestAnimationFrame(frame);}
requestAnimationFrame(frame);
