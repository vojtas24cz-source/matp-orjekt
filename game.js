const canvas = document.querySelector('#game');
const ctx = canvas.getContext('2d');
ctx.imageSmoothingEnabled = false;

const ui = {
  menu: document.querySelector('#mainMenu'),
  header: document.querySelector('#gameHeader'),
  controls: document.querySelector('#controls'),
  levelName: document.querySelector('#levelName'),
  enemyProgress: document.querySelector('#enemyProgress'),
  levelPicker: document.querySelector('#levelPicker'),
  playButton: document.querySelector('#playButton')
};
const keys = new Set();
const levels = [
  { name: 'TUTORIÁL', enemies: 1, palette: { sky:'#9acac8', mountain:'#82aaa6', cloud:'#d5e5d9', pagoda:'#744f49', roof:'#403943', door:'#c38b60', earth:'#c79a63', edge:'#e5bc7c', pattern:'#b18154', under:'#493b3d' } },
  { name: 'NOČNÍ CESTA', enemies: 3, palette: { sky:'#687889', mountain:'#4c5a70', cloud:'#a1a7b2', pagoda:'#51404a', roof:'#302b3d', door:'#86665e', earth:'#886951', edge:'#ae8665', pattern:'#66534c', under:'#302b34' } },
  { name: 'PŮLNOČNÍ DUEL', enemies: 5, palette: { sky:'#252941', mountain:'#1b1e33', cloud:'#454965', pagoda:'#33232f', roof:'#1c1926', door:'#60414a', earth:'#58444e', edge:'#80646b', pattern:'#443640', under:'#211c28', stars:true } },
  { name: 'FINÁLE', enemies: 4, palette: { sky:'#3d0d1b', mountain:'#270b17', cloud:'#672438', pagoda:'#351321', roof:'#1b0b14', door:'#6e2d3f', earth:'#49303d', edge:'#744354', pattern:'#382431', under:'#1d141f', stars:true, moon:'#c24d48' } }
];
const player = { x:112, hp:3, stance:'neutral', poseAngle:0, poseTarget:0, attack:0, attackDuration:.38, attackCooldown:0, attackDir:'neutral', guardTime:0, guarding:false, stun:0, clash:0, hit:0, walkPhase:0, moving:false };
const enemy = { x:345, hp:3, stance:'neutral', poseAngle:0, poseTarget:0, attack:0, attackDuration:.34, impact:0, windup:0, windupTotal:.58, attackDir:'neutral', guard:0, reactionTimer:0, reactionStance:null, reactionCooldown:0, observedPlayerStance:'neutral', stun:0, clash:0, hit:0, cooldown:.55, defeatTimer:0, walkPhase:0, moving:false };
const ground = 224;
const SWORD_RANGE = 132;
let mode = 'menu', levelIndex = 0, enemyNumber = 1, enemiesDefeated = 0, pendingLevelIndex = null;
let floorScroll = 0, lastStanceKey = 'arrowup';

function angleForStance(value) { return value === 'up' ? -.82 : value === 'down' ? .82 : 0; }
function setStance(fighter, value) {
  if (fighter.stance === value) return;
  fighter.stance = value;
  fighter.poseTarget = angleForStance(value);
}
function syncPlayerStance() {
  if (player.stun > 0) return;
  const up = keys.has('arrowup'), down = keys.has('arrowdown');
  if (up && down) setStance(player, lastStanceKey === 'arrowdown' ? 'down' : 'up');
  else if (up) setStance(player, 'up');
  else if (down) setStance(player, 'down');
  else setStance(player, 'neutral');
}
function isFinalBoss() { return levelIndex === 3 && enemyNumber === 4; }
function randomEnemyInterval() {
  const current = isFinalBoss() ? .72 : 1.5;
  const shortest = Math.max(.18,current-.5);
  return shortest + Math.random()*(current+3-shortest);
}
function updateHeader() {
  ui.levelName.textContent = levels[levelIndex].name;
  ui.enemyProgress.textContent = `SOPEŘ ${enemyNumber}/${levels[levelIndex].enemies}`;
}
function updatePanels() {
  ui.menu.hidden = mode !== 'menu';
  ui.header.hidden = mode === 'menu' || mode === 'intermission';
  ui.controls.hidden = mode !== 'playing';
}
function spawnEnemy() {
  const boss = isFinalBoss();
  Object.assign(enemy, {
    x:350, hp:3, stance:'neutral', poseAngle:0, poseTarget:0,
    attack:0, attackDuration:boss ? .24 : .34, impact:0, windup:0,
    windupTotal:boss ? .30 : .58, attackDir:'neutral', guard:0,
    reactionTimer:0, reactionStance:null, reactionCooldown:0, observedPlayerStance:player.stance,
    stun:0, clash:0, hit:0, cooldown:boss ? .3 : .55, defeatTimer:0,
    walkPhase:0, moving:false
  });
  updateHeader();
}
function startLevel(index) {
  const bossOnly = index === 4;
  levelIndex = bossOnly ? 3 : Math.max(0, Math.min(levels.length - 1, index));
  enemyNumber = bossOnly ? 4 : 1; enemiesDefeated = bossOnly ? 3 : 0; pendingLevelIndex = null; floorScroll = 0; mode = 'playing';
  keys.clear(); lastStanceKey = 'arrowup';
  Object.assign(player, {
    x:112, hp:3, stance:'neutral', poseAngle:0, poseTarget:0,
    attack:0, attackCooldown:0, attackDir:'neutral', guardTime:0,
    guarding:false, stun:0, clash:0, hit:0, walkPhase:0, moving:false
  });
  ui.levelPicker.hidden = true;
  spawnEnemy(); updatePanels(); canvas.focus();
}
function returnToMenu() {
  mode = 'menu'; pendingLevelIndex = null; keys.clear(); player.guardTime = 0; player.guarding = false;
  ui.levelPicker.hidden = true; updatePanels(); ui.playButton.focus();
}
function advanceAfterEnemy() {
  enemiesDefeated++;
  if (enemiesDefeated < levels[levelIndex].enemies) {
    enemyNumber++; spawnEnemy();
    return;
  }
  if (levelIndex < levels.length - 1) {
    pendingLevelIndex = levelIndex + 1; mode = 'intermission'; keys.clear();
    player.guardTime = 0; player.guarding = false; updatePanels();
  } else returnToMenu();
}

ui.playButton.addEventListener('click', () => {
  const selectedLevel = ui.levelPicker.hidden ? 0 : Number(ui.levelPicker.value);
  startLevel(selectedLevel);
});

window.addEventListener('keydown', e => {
  const key = e.code === 'ShiftLeft' ? 'shiftleft' : e.key.toLowerCase();
  if (mode === 'menu') {
    if (key === 'p') { e.preventDefault(); ui.levelPicker.hidden = false; ui.levelPicker.focus(); }
    else if (key === 'escape' && !ui.levelPicker.hidden) { ui.levelPicker.hidden = true; ui.playButton.focus(); }
    return;
  }
  if (mode === 'intermission') {
    if (e.code === 'Space') { e.preventDefault(); startLevel(pendingLevelIndex); }
    else if (key === 'r') { e.preventDefault(); returnToMenu(); }
    return;
  }
  if (mode === 'dead') {
    if (key === 'r') { e.preventDefault(); returnToMenu(); }
    return;
  }
  if (mode !== 'playing') return;
  if (['ArrowUp','ArrowDown','ArrowLeft','ArrowRight',' '].includes(e.key)) e.preventDefault();
  const firstPress = !keys.has(key);
  keys.add(key);
  if (e.key === 'ArrowUp') lastStanceKey = 'arrowup';
  if (e.key === 'ArrowDown') lastStanceKey = 'arrowdown';
  if (e.key === 'ArrowUp' || e.key === 'ArrowDown') syncPlayerStance();
  if (!firstPress) return;
  if (key === 'shiftleft') {
    if (player.stun <= 0 && player.attack <= 0) player.guardTime = 1;
    return;
  }
  if (e.code === 'Space' && player.attack <= 0 && player.attackCooldown <= 0 && player.hit <= 0 && player.stun <= 0 && enemy.defeatTimer <= 0) {
    player.attack = player.attackDuration; player.attackCooldown = 3; player.attackDir = player.stance;
    if (Math.abs(enemy.x - player.x) <= SWORD_RANGE) {
      if (enemy.guard > 0 && enemy.stance === player.attackDir) {
        player.attack = .12; player.stun = 2; player.clash = .42; enemy.clash = .42;
      } else {
        enemy.hp--; enemy.hit = .3;
        if (enemy.hp <= 0) {
          enemy.defeatTimer = .65; enemy.attack = 0; enemy.windup = 0; enemy.impact = 0;
        }
      }
    }
  }
});

window.addEventListener('keyup', e => {
  const key = e.code === 'ShiftLeft' ? 'shiftleft' : e.key.toLowerCase();
  keys.delete(key);
  if (key === 'shiftleft') player.guardTime = 0;
  if (e.key === 'ArrowUp' || e.key === 'ArrowDown') syncPlayerStance();
});

function update(dt) {
  if (mode !== 'playing') return;
  player.attack = Math.max(0, player.attack - dt);
  player.attackCooldown = Math.max(0, player.attackCooldown - dt);
  player.guardTime = keys.has('shiftleft') ? Math.max(0, player.guardTime - dt) : 0;
  player.stun = Math.max(0, player.stun - dt);
  player.clash = Math.max(0, player.clash - dt); player.hit = Math.max(0, player.hit - dt);
  enemy.attack = Math.max(0, enemy.attack - dt); enemy.stun = Math.max(0, enemy.stun - dt);
  enemy.clash = Math.max(0, enemy.clash - dt); enemy.hit = Math.max(0, enemy.hit - dt);
  enemy.guard = Math.max(0, enemy.guard - dt); enemy.cooldown = Math.max(0, enemy.cooldown - dt);
  enemy.reactionCooldown = Math.max(0,enemy.reactionCooldown-dt);

  if (enemy.defeatTimer > 0) {
    enemy.defeatTimer = Math.max(0, enemy.defeatTimer - dt);
    if (enemy.defeatTimer <= 0) advanceAfterEnemy();
    return;
  }

  syncPlayerStance();
  if (player.stance !== enemy.observedPlayerStance) {
    enemy.observedPlayerStance = player.stance;
    enemy.reactionTimer = 0; enemy.reactionStance = null;
    const enemyBusy = enemy.stun > 0 || enemy.windup > 0 || enemy.attack > 0 || enemy.impact > 0;
    if (!enemyBusy && enemy.guard > 0) {
      if (Math.random() < .58) { enemy.reactionStance = player.stance; enemy.reactionTimer = .16; }
    } else if (!enemyBusy && enemy.reactionCooldown <= 0 && Math.random() < .65) {
      enemy.reactionStance = player.stance; enemy.reactionTimer = .16;
      enemy.guard = .7; enemy.reactionCooldown = .9;
    } else if (!enemyBusy) {
      setStance(enemy,player.stance);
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
  if (player.stun <= 0 && keys.has('a')) { player.x -= 110*dt; moving = true; }
  if (player.stun <= 0 && keys.has('d')) { player.x += 110*dt; floorScroll += 110*dt; moving = true; }
  player.x = Math.max(45,Math.min(player.x,235));
  const previousEnemyX = enemy.x;
  const enemySpeed = isFinalBoss() ? 32 : 18;
  if (enemy.stun <= 0 && enemy.windup <= 0 && enemy.attack <= 0) enemy.x = Math.max(player.x+102,enemy.x-enemySpeed*dt);
  if (moving) player.walkPhase += dt*13;
  if (enemy.x !== previousEnemyX) enemy.walkPhase += dt*9;
  player.moving = moving;
  enemy.moving = enemy.x !== previousEnemyX && enemy.stun <= 0;

  if (enemy.stun <= 0) {
    if (enemy.impact > 0) {
      enemy.impact -= dt;
      if (enemy.impact <= 0 && Math.abs(enemy.x-player.x) <= SWORD_RANGE) {
        if (player.guarding && player.stance === enemy.attackDir) {
          enemy.stun = 2; enemy.attack = 0; enemy.windup = 0;
          player.clash = .42; enemy.clash = .42;
        } else player.hp--;
      }
    } else if (enemy.windup > 0) {
      enemy.windup -= dt;
      if (enemy.windup <= 0) {
        enemy.attack = enemy.attackDuration;
        enemy.impact = isFinalBoss() ? .08 : .14;
      }
    } else if (enemy.cooldown <= 0 && enemy.guard <= 0 && Math.abs(enemy.x-player.x) <= SWORD_RANGE) {
      const boss = isFinalBoss();
      if (Math.random() < (boss ? .06 : .24)) {
        setStance(enemy,player.stance);
        enemy.guard = boss ? .55 : .75;
        enemy.cooldown = .2;
      } else {
        enemy.attackDir = ['up','down','neutral'][Math.floor(Math.random()*3)];
        setStance(enemy,enemy.attackDir);
        enemy.windupTotal = boss ? .30 : .58;
        enemy.windup = enemy.windupTotal;
        enemy.attackDuration = boss ? .24 : .34;
        enemy.cooldown = randomEnemyInterval();
      }
    }
  }

  if (player.hp <= 0) {
    mode = 'dead'; keys.clear(); player.guardTime = 0; player.guarding = false;
    updatePanels();
  }
}

function rect(x,y,w,h,color) { ctx.fillStyle=color; ctx.fillRect(Math.round(x),Math.round(y),w,h); }
function drawBackground() {
  const p = levels[levelIndex].palette;
  rect(0,0,480,270,p.sky);
  for(let i=-1;i<6;i++) {
    const x=i*110-(floorScroll*.18%110);
    rect(x,112,82,24,p.mountain); rect(x+10,98,52,18,p.mountain); rect(x+22,87,28,14,p.mountain);
  }
  rect(365,126,37,48,p.pagoda); rect(357,122,53,6,p.roof); rect(363,112,41,6,p.roof); rect(377,136,12,38,p.door);
  for(let i=0;i<4;i++) {
    let x=(i*145-floorScroll*.07)%550; if(x<0)x+=550;
    rect(x,52+(i%2)*18,32,5,p.cloud); rect(x+8,46+(i%2)*18,22,6,p.cloud);
  }
  if(p.stars) {
    ctx.fillStyle=levelIndex===3?'#d98983':'#aab5d0';
    for(let i=0;i<22;i++) {
      const x=(i*73+19)%480, y=18+(i*31)%78;
      ctx.fillRect(x,y,i%4===0?2:1,i%4===0?2:1);
    }
  }
  if(p.moon) {
    ctx.fillStyle=p.moon; ctx.beginPath(); ctx.arc(405,57,15,0,Math.PI*2); ctx.fill();
    ctx.fillStyle=p.sky; ctx.beginPath(); ctx.arc(412,52,14,0,Math.PI*2); ctx.fill();
  }
  rect(0,ground,480,46,p.earth); rect(0,ground+7,480,4,p.edge);
  for(let x=-(floorScroll%32);x<480;x+=32) { rect(x,ground+13,18,3,p.pattern); rect(x+19,ground+28,13,3,p.pattern); }
  rect(0,ground+46,480,8,p.under);
}

function roundLine(x1,y1,x2,y2,width,color) {
  ctx.strokeStyle=color; ctx.lineWidth=width; ctx.lineCap='round'; ctx.lineJoin='round';
  ctx.beginPath(); ctx.moveTo(x1,y1); ctx.lineTo(x2,y2); ctx.stroke();
}
function drawFighter(fighter,isEnemy) {
  const {x,poseAngle,attack,attackDir,attackDuration,hit,windup,windupTotal,guard,guarding,stun,clash,walkPhase,moving,defeatTimer}=fighter;
  const facing=isEnemy?-1:1, blink=hit>0 && Math.floor(hit*18)%2===0;
  if(blink)return;
  ctx.save();
  const defeatProgress=defeatTimer>0?1-defeatTimer/.65:0;
  ctx.globalAlpha=1-defeatProgress*.82;
  const walking=moving && stun<=0, step=walking?Math.sin(walkPhase):0;
  const bob=walking?Math.abs(Math.sin(walkPhase))*2:0;
  const progress=attack>0?1-attack/(attackDuration||.38):0;
  const lunge=attack>0?Math.sin(progress*Math.PI)*12:0;
  const shake=stun>0?Math.sin(performance.now()/24)*2.5:0;
  const brace=(guarding||guard>0)?-facing*4:0;
  const pull=windup>0?(1-windup/(windupTotal||.58))*12:0;
  const stagger=stun>0?-facing*4:0;
  const px=x+facing*lunge+facing*brace+shake+stagger-facing*pull*.45;
  const bodyY=-bob+(stun>0?Math.sin(performance.now()/95)*3:0)+defeatProgress*22;
  const ink='#07090d';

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

  const boss=isEnemy && isFinalBoss();
  const eyesLit=[fighter.hp>=3,fighter.hp>=2];
  const eyeColor=isEnemy?(boss?'#ffd24a':'#ff2638'):'#ffffff';
  for(let i=0;i<2;i++) {
    const eyeX=px+facing*(3+i*5), eyeY=ground-80+bodyY;
    ctx.shadowColor=eyesLit[i]?eyeColor:'transparent';ctx.shadowBlur=eyesLit[i]?7:0;
    ctx.fillStyle=eyesLit[i]?eyeColor:'#211b1d';
    ctx.beginPath();ctx.ellipse(eyeX,eyeY,2.4,2.7,.1,0,Math.PI*2);ctx.fill();
    roundLine(eyeX-facing*3,eyeY-4,eyeX+facing*2,eyeY-2.5,2.2,'#252a30');
  }
  ctx.shadowBlur=0;

  let swordAngle=poseAngle;
  if(attack>0)swordAngle=poseAngle+(progress-.35)*.48;
  if(stun>0)swordAngle=Math.min(1.05,poseAngle+.48);
  const ux=facing*Math.cos(swordAngle), uy=Math.sin(swordAngle);
  const gripX=px+facing*16-facing*pull, gripY=ground-50+bodyY+(guarding||guard>0?-2:0);
  const handOne={x:gripX-ux*4,y:gripY-uy*4}, handTwo={x:gripX-ux*13,y:gripY-uy*13};
  const pommelX=gripX-ux*23, pommelY=gripY-uy*23;
  const bladeLength=attack>0?70:61, tipX=gripX+ux*bladeLength, tipY=gripY+uy*bladeLength;
  roundLine(px-facing*9,ground-61+bodyY,handTwo.x,handTwo.y,11,ink);
  roundLine(px+facing*9,ground-62+bodyY,handOne.x,handOne.y,11,ink);
  ctx.fillStyle=ink;
  for(const hand of [handOne,handTwo]){ctx.beginPath();ctx.ellipse(hand.x,hand.y,6,5,swordAngle,0,Math.PI*2);ctx.fill();}

  const bladeColor=attack>0?'#ef4145':(guarding||guard>0)?'#ffd45b':'#e9f1f1';
  const glowColor=attack>0?'#ff3039':(guarding||guard>0)?'#ffd04a':'transparent';
  const perpendicularX=-uy, perpendicularY=ux;
  ctx.shadowColor=glowColor;ctx.shadowBlur=attack>0?12:(guarding||guard>0)?13:0;
  roundLine(pommelX,pommelY,gripX,gripY,7,'#3b2b26');
  roundLine(pommelX,pommelY,gripX,gripY,2,'#b59266');
  for(let i=0;i<4;i++){
    const t=.24+i*.17,hx=pommelX+(gripX-pommelX)*t,hy=pommelY+(gripY-pommelY)*t;
    roundLine(hx-perpendicularX*2,hy-perpendicularY*2,hx+perpendicularX*2,hy+perpendicularY*2,1.3,'#d1b488');
  }
  roundLine(gripX-perpendicularX*8,gripY-perpendicularY*8,gripX+perpendicularX*8,gripY+perpendicularY*8,4,'#60483b');
  ctx.beginPath();ctx.moveTo(gripX,gripY);ctx.quadraticCurveTo((gripX+tipX)/2+perpendicularX*3,(gripY+tipY)/2+perpendicularY*3,tipX,tipY);
  ctx.strokeStyle='#262b32';ctx.lineWidth=8;ctx.lineCap='round';ctx.stroke();
  ctx.beginPath();ctx.moveTo(gripX,gripY);ctx.quadraticCurveTo((gripX+tipX)/2+perpendicularX*3,(gripY+tipY)/2+perpendicularY*3,tipX,tipY);
  ctx.strokeStyle=bladeColor;ctx.lineWidth=4.5;ctx.stroke();
  ctx.beginPath();ctx.moveTo(gripX+perpendicularX*1.1,gripY+perpendicularY*1.1);ctx.quadraticCurveTo((gripX+tipX)/2+perpendicularX*4,(gripY+tipY)/2+perpendicularY*4,tipX,tipY);
  ctx.strokeStyle=attack>0?'#ffb0a7':(guarding||guard>0)?'#fff0ad':'#ffffff';ctx.lineWidth=1.2;ctx.stroke();
  ctx.shadowBlur=0;ctx.fillStyle='#b69263';ctx.beginPath();ctx.ellipse(pommelX,pommelY,4,3,swordAngle,0,Math.PI*2);ctx.fill();
  if(attack>0){
    ctx.globalAlpha*=Math.min(1,attack/.16);ctx.strokeStyle='#ff7770';ctx.lineWidth=3;
    ctx.beginPath();ctx.moveTo(gripX+ux*12,gripY+uy*12-8);ctx.quadraticCurveTo(gripX+ux*43,gripY+uy*43-18,tipX,tipY+9);ctx.stroke();
  }
  if(clash>0){
    const pulse=1-clash/.42,cx=gripX+ux*34,cy=gripY+uy*34;
    ctx.globalAlpha=1-pulse;ctx.strokeStyle='#fff0a4';ctx.lineWidth=2;
    for(let i=0;i<4;i++){const a=i*Math.PI/2+pulse*1.2,r=4+pulse*8;ctx.beginPath();ctx.moveTo(cx+Math.cos(a)*r,cy+Math.sin(a)*r);ctx.lineTo(cx+Math.cos(a)*(r+5),cy+Math.sin(a)*(r+5));ctx.stroke();}
  }
  ctx.restore();
}

function draw() {
  drawBackground();
  if(mode==='playing'||mode==='dead') {
    drawFighter(player,false); drawFighter(enemy,true);
  }
  if(mode==='intermission') {
    rect(0,0,480,270,'#090d18bd');ctx.fillStyle='#fff0d2';ctx.textAlign='center';
    ctx.font='14px monospace';ctx.fillText('LEVEL DOKONČEN',240,105);
    ctx.font='12px monospace';ctx.fillText(`DALŠÍ: ${levels[pendingLevelIndex].name}`,240,132);
    ctx.font='10px monospace';ctx.fillText('MEZERNÍK — POKRAČOVAT',240,164);
    ctx.fillText('R — ZPĚT DO MENU',240,183);
  }
  if(mode==='dead') {
    rect(0,0,480,270,'#090d18bd');ctx.fillStyle='#fff0d2';ctx.textAlign='center';
    ctx.font='16px monospace';ctx.fillText('PORÁŽKA',240,126);
    ctx.font='10px monospace';ctx.fillText('R — ZPĚT DO MENU',240,148);
  }
}

let last=performance.now();
function frame(now) {
  const dt=Math.min((now-last)/1000,.04);last=now;update(dt);draw();requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
