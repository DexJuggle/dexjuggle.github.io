(() => {
'use strict';
const $ = selector => document.querySelector(selector);
const all = selector => [...document.querySelectorAll(selector)];
const label = (el,text) => el.setAttribute('aria-label',text);
const icon = (el,id) => el.querySelector('use').setAttribute('href','#'+id);
const pressed = (el,yes) => el.setAttribute('aria-pressed',String(yes));
const active = (el,yes) => {
  if (yes) el.setAttribute('aria-current','location');
  else el.removeAttribute('aria-current');
};
const params=new URLSearchParams(location.search);
let zh=params.get('lang')==='zh';
function shareState(key,value){
  if(!/^https?:$/.test(location.protocol))return;
  const url=new URL(location.href);
  if(value)url.searchParams.set(key,value);
  else url.searchParams.delete(key);
  history.replaceState(null,'',url);
}
const t=(english,chinese)=>zh?chinese:english;
const translations=all('[data-zh]').map(el=>[el,el.innerHTML,el.dataset.zh]);
const pageLinks=all('#nav a');
const sections=pageLinks.map(a=>$(a.hash));
function showNav(open){
  $('#nav').classList.toggle('open',open);
  $('#toggle').setAttribute('aria-expanded',open);
  icon($('#toggle'),open?'close':'menu');
}
$('#toggle').onclick=()=>showNav(!$('#nav').classList.contains('open'));
document.addEventListener('click',e=>{if(!e.target.closest('#toggle')) showNav(false)});
let navIndex=-1;
function updateNav(){
  let i=0;
  sections.forEach((section,j)=>{if(section.getBoundingClientRect().top<=innerHeight*.32+40)i=j});
  if(scrollY+innerHeight>=document.documentElement.scrollHeight-2)i=sections.length-1;
  if(i!==navIndex)pageLinks.forEach((a,j)=>active(a,j===i));
  navIndex=i;
}
window.addEventListener('scroll',updateNav,{passive:true});
window.addEventListener('resize',updateNav);

// Video visibility and explicit controls share the same playback state.
const hero=$('#demo'),method=$('#methodClip'),stage=$('#stage'),dialog=$('#modal'),movie=$('#movie');
const loops=[hero,method];
const reduce=matchMedia('(prefers-reduced-motion: reduce)');
const paused=new Set(reduce.matches||navigator.connection?.saveData?loops:[]);
const visible=new Set();
const playerBtn=v=>$('[data-player="'+v.id+'"]');
const isBig=()=>stage.classList.contains('big');
function playerIcon(v){
  const btn=playerBtn(v);
  icon(btn,v.paused?'play':'pause');
  label(btn,(v.paused?t('Play ','播放'):t('Pause ','暂停'))+(v===hero?t('replay','真机演示'):t('method clip','方法片段')));
}
function sync(){
  loops.forEach(v=>{
    const shouldPlay=!document.hidden&&!dialog.open&&!paused.has(v)&&(isBig()?v===hero:visible.has(v));
    if(!shouldPlay)v.pause();
    else if(v.paused)v.play().catch(()=>playerIcon(v));
  });
}
const observer=new IntersectionObserver(entries=>{
  for(const e of entries) e.isIntersecting ? visible.add(e.target) : visible.delete(e.target);
  sync();
});
loops.forEach(v=>{
  v.muted=true;
  observer.observe(v);
  for(const event of ['play','pause','emptied']) v.addEventListener(event,()=>playerIcon(v));
  playerBtn(v).onclick=()=>{
    if(v.paused){paused.delete(v);visible.add(v)}else paused.add(v);
    sync();
  };
});
reduce.addEventListener('change',e=>{if(e.matches){loops.forEach(v=>paused.add(v));sync()}});
document.addEventListener('visibilitychange',sync);
function expand(value){
  stage.classList.toggle('big',value);
  icon($('#expandBtn'),value?'close':'expand');
  label($('#expandBtn'),value?t('Close expanded view','退出放大'):t('Expand recording','放大视频'));
  for(const el of [$('#header'),$('.intro'),$('.choices'),...all('main>section:not(#overview)'),$('footer')])el.inert=value;
  sync();
}
$('#expandBtn').onclick=()=>expand(!isBig());
document.addEventListener('keydown',e=>{
  if(e.key==='Escape'){
    if(isBig())expand(false);
    if($('#nav').classList.contains('open')){showNav(false);$('#toggle').focus()}
  }
});

// Scores describe all 10 trials per object. The replay is one illustrative recording.
const recordings=[
  ['duck','Duck','小鸭子',13.3,2.57,2.97,'#da8d00','#fffaeb',94.7],
  ['tetrahedron','Tetrahedron','四面体',14.2,1.88,2.53,'#365ed4','#f1f5ff',65.05],
  ['cube','Cube','立方体',15.7,2.14,2.72,'#da3743','#fff3f5',35.45],
  ['sphere','Sphere','球体',13.8,1.59,2.42,'#f46829','#fff5ef',5.7]
];
const seek=$('#scrub'),speed=$('#speed'),path=$('#path'),ctx=path.getContext('2d');
// Draw the flight path from original exposures only. The object mask follows
// every frame of the stabilized 60 fps replay, on the same 1200 × 810 grid.
ctx.setTransform(path.width/1200,0,0,path.height/810,0,0);
let objectIndex=0,track=window.tracks[recordings[0][0]],rate=1,showPath=true,frame=-1,dragging=false;
recordings.forEach((r,i)=>{
  const button=document.createElement('button');
  button.className='choice';
  button.setAttribute('aria-controls','stage');
  button.style.setProperty('--hue',r[6]);
  button.style.setProperty('--tint',r[7]);
  button.style.setProperty('--x',r[8]+'%');
  button.innerHTML='<span class="thumb" aria-hidden="true"></span><span><b></b><small></small></span>';
  button.onclick=()=>{
    if(objectIndex!==i)beginRecording(i);
    shareState('object',i?r[0]:null);
    if($('.art').getBoundingClientRect().top<0)stage.scrollIntoView({block:'center'});
  };
  $('#choices').append(button);
});
function recordingText(){
  all('.choice').forEach((b,i)=>{
    const [id,en,cn,score]=recordings[i];
    pressed(b,i===objectIndex);
    b.querySelector('b').textContent=t(en,cn);
    b.querySelector('small').textContent=score+t(' exchanges',' 次抛接');
  });
  const [,en,cn]=recordings[objectIndex];
  label(hero,t('Two dexterous hands throwing and catching a '+en.toLowerCase(),'双手连续抛接'+cn));
}
function setRate(){
  hero.defaultPlaybackRate=hero.playbackRate=rate;
  speed.textContent=rate+'×';
  $('#recordingRate').textContent=speed.textContent;
  label(speed,t('Playback speed ','播放速度 ')+speed.textContent);
  speed.title=t('Change playback speed · Stabilized and interpolated to 60 fps','切换播放速度 · 真机录像经稳像、插帧至 60 帧/秒');
}
speed.onclick=()=>{rate=rate===1 ? .5 : rate===.5 ? .25 : 1;setRate()};
function beginRecording(i){
  $('#replayNotice').hidden=true;
  objectIndex=i;
  const id=recordings[i][0],base='assets/trials/'+id;
  track=window.tracks[id];
  stage.dataset.id=id;
  $('#closeup').hidden=id!=='duck';
  seek.max=track.frames-1;
  frame=-1;
  paint(track.start);
  recordingText();
  hero.poster=base+'.jpg';
  if(hero.getAttribute('src')!==base+'.mp4')hero.src=base+'.mp4';
  setRate();
  if(hero.readyState>=1)goToStart();
  sync();
}
function goToStart(){
  setRate();
  hero.currentTime=(track.start+.1)/track.fps;
}
hero.addEventListener('loadedmetadata',goToStart);
hero.addEventListener('error',()=>{$('#replayNotice').hidden=false});
$('#retryDemo').onclick=()=>{
  $('#replayNotice').hidden=true;
  hero.load();
  paused.delete(hero);
  sync();
};
function paint(f){
  f=Math.min(track.frames-1,Math.max(0,f));
  if(frame===f)return;
  frame=f;
  if(!dragging)seek.value=f;
  seek.style.setProperty('--progress',Number(seek.value)/Number(seek.max)*100+'%');
  seek.setAttribute('aria-valuetext',(f/track.fps).toFixed(2)+t(' seconds',' 秒'));
  ctx.clearRect(0,0,path.width,path.height);
  if(!showPath)return;
  const range=track.flights.filter(([a])=>a<=f).pop();
  if(!range)return;
  const [a,b]=range,samples=track.sampleFrames[track.flights.indexOf(range)];
  const alpha=Math.max(0,1-Math.max(0,f-b)/(track.fps*.4));
  if(alpha===0)return;
  const color=['#ffb943','#78aeff','#ff6578','#ff9140'][objectIndex],points=track.points;
  const [cx,cy]=points[f];
  const circle=(x,y,r)=>{ctx.beginPath();ctx.arc(x,y,r,0,Math.PI*2)};
  ctx.save();
  ctx.globalAlpha=alpha;
  ctx.strokeStyle=color;ctx.lineWidth=2.8;ctx.lineCap='round';
  ctx.setLineDash([5,10]);
  ctx.beginPath();ctx.moveTo(...points[a]);
  for(let i=1;i<samples.length-1;i++){
    const [x,y]=points[samples[i]],[u,v]=points[samples[i+1]];
    ctx.quadraticCurveTo(x,y,(x+u)/2,(y+v)/2);
  }
  ctx.lineTo(...points[b]);ctx.stroke();ctx.setLineDash([]);
  ctx.fillStyle=color;ctx.lineWidth=2;ctx.strokeStyle='#151820';
  for(const i of samples){
    circle(...points[i],i<=f?5.8:4);ctx.fill();ctx.stroke();
  }
  if(cx>0){
    ctx.globalCompositeOperation='destination-out';ctx.globalAlpha=1;
    circle(cx,cy,[76,86,76,54][objectIndex]);ctx.fill();
  }
  ctx.restore();
}
function frameAt(s){return Math.floor(s*track.fps+.0001)}
if(hero.requestVideoFrameCallback){
  const next=(_,meta)=>{
    if(!hero.seeking&&hero.readyState>=2)paint(Math.round(meta.mediaTime*track.fps));
    hero.requestVideoFrameCallback(next);
  };
  hero.requestVideoFrameCallback(next);
}else{
  const tick=()=>{paint(frameAt(hero.currentTime));if(!hero.paused)requestAnimationFrame(tick)};
  hero.addEventListener('play',tick);
}
hero.addEventListener('seeked',()=>paint(frameAt(hero.currentTime)));
seek.oninput=()=>{
  const f=Number(seek.value);
  if(hero.readyState)hero.currentTime=(f+.12)/track.fps;
  paint(f);
};
seek.onpointerdown=()=>{dragging=true};
for(const e of ['change','pointerup','pointercancel','blur'])seek.addEventListener(e,()=>{dragging=false});
$('#trace').onclick=()=>{
  showPath=!showPath;pressed($('#trace'),showPath);
  const last=frame;frame=-1;paint(last);
};

const steps=[
 {file:'catch',title:['Catch and throw back','接住，再抛回'],
  text:['Watch the fingers close around the duck as the palm moves down. The same hand then swings up, opens its fingers and sends the duck back across. The two hands repeat this sequence with every exchange.','手掌顺势下移，手指合拢，握住翻转中的小鸭子。紧接着，同一只手向上摆动，张开手指把鸭子抛回去。另一只手接住后再重复这一动作。'],
  caption:['Real robot · 0.25× with enhanced catch detail.','真机 0.25 倍速 · 接鸭定格已增强']},
 {file:'roles',title:['Switch roles after each catch','每次接住后交换角色'],
  text:['In simulation, Dynamic Role-Factorized PPO (DRF-PPO) trains a teacher policy that sees the full state. After a catch, the hands swap throwing and catching modules. Each physical hand keeps credit for the actions that set up its next throw.','在仿真中，教师策略能访问完整状态。动态角色分解 PPO（DRF-PPO）在每次接住物体后切换双手的抛接模块，仍按同一只手追踪回报，让它学会为下一次抛出做好准备。'],
  caption:['The catcher becomes the thrower in simulation.','仿真中，接住物体的手随即负责抛出。']},
 {file:'tracking',title:['Predict the flight','预测飞行轨迹'],
  text:['The Object Dynamics World Model (ODWM) estimates the object’s 3D position and forecasts 32 steps ahead. Each new RGB-D observation corrects its estimate. When fingers block the camera, the model continues tracking using the dynamics it learned.','物体动力学世界模型（ODWM）估计物体的三维位置，并预测未来 32 步的轨迹。每次收到 RGB-D 观测时，模型都会校正估计。手指遮挡相机时，模型根据学到的动力学继续推算。'],
  caption:['Position correction and the first 300 ms of the forecast.','位置校正及 800 毫秒预测窗口中的前 300 毫秒。']},
 {file:'vision',title:['Transfer to the robot','从仿真迁移到真机'],
  text:['A vision-based student policy learns from the teacher through online DAgger. On the robot, a fixed RealSense D435i camera tracks the object. The policy uses the estimated position, forecast and joint angles to control two Tianji arms and two Revo 3 hands without further training.','视觉学生策略通过在线 DAgger 模仿教师策略。真机使用一台固定的 RealSense D435i 相机跟踪物体。策略结合位置估计、预测轨迹和关节角度控制两条天机机械臂和两只 Revo 3 灵巧手，无需真机微调。'],
  caption:['RGB-D camera and joint angles during a throw.','抛接时的 RGB-D 相机画面和关节角度。']}
];
let step=0;
steps.forEach((s,i)=>{
 const d=document.createElement('div');
 d.className='step';
 d.innerHTML='<button aria-controls="step'+i+'"></button><p id="step'+i+'"></p>';
 d.firstChild.onclick=()=>{step=i;showStep()};
 $('#steps').append(d);
});
function showStep(){
  all('.step').forEach((el,i)=>{
    const [btn,desc]=el.children;
    btn.textContent=t(...steps[i].title);
    btn.setAttribute('aria-expanded',step===i);
    btn.setAttribute('aria-disabled',step===i);
    desc.textContent=t(...steps[i].text);
    desc.hidden=i!==step;
  });
  const s=steps[step],file='assets/'+s.file;
  if(method.getAttribute('src')!==file+'.mp4'){
    method.poster=file+'.jpg';method.src=file+'.mp4';
  }
  $('#openFigure').hidden=s.file==='catch';
  $('#watchCatch').hidden=s.file!=='catch';
  $('#methodCaption').textContent=t(...s.caption);
  label(method,t(...s.caption));sync();
}
$('#openFigure').onclick=()=>openFigure(steps[step].file==='tracking'?'odwm_arch':'pipeline');

// Rotations are applied to the repository meshes in object coordinates.
const mesh=$('#mesh'),shapeData=window.benchmark;
const names=['葫芦','哑铃','牛角包','蘑菇','L 形块','瓶子','胶囊','圆环','六棱柱','八面体'];
const shapeButtons=[];
let shapeIndex=2,yaw=0,pitch=0,grab=null,scheduled=false;
function draw(){
  scheduled=false;
  window.DexMesh.draw(mesh,shapeData[shapeIndex][0],yaw,pitch);
}
function redraw(){if(!scheduled){scheduled=true;requestAnimationFrame(draw)}}
function reset(){yaw=pitch=0;draw()}
function showMesh(){
  const [id,en,mass,dims]=shapeData[shapeIndex];
  shapeButtons.forEach((btn,i)=>{
    btn.lastChild.textContent=t(shapeData[i][1],names[i]);
    pressed(btn,i===shapeIndex);
  });
  const title=t(en,names[shapeIndex]);
  $('#shapeName').textContent=title;
  $('#mass').textContent=mass+' g';
  $('#dims').textContent=dims.map(d=>d.toFixed(1)).join(' × ')+' cm';
  $('#download').href='assets/stl/'+id+'.stl';
  label($('#download'),t('Download STL for ','下载 STL 文件 ')+title);
  label(mesh,title+t('. Drag or use the arrow keys to rotate.','，拖动或按方向键旋转。'));
  draw();
}
shapeData.forEach(([id,en,,,,split],i)=>{
  const b=document.createElement('button');
  b.className='shape';b.setAttribute('aria-controls','mesh');
  b.innerHTML='<canvas width="210" height="150" aria-hidden="true"></canvas><span></span>';
  $(split==='seen'?'#train':'#test').append(b);
  window.DexMesh.draw(b.firstChild,id);
  b.onclick=()=>{
    shapeIndex=i;
    yaw=pitch=0;
    showMesh();
    const viewport=$('.viewer');
    if(viewport.getBoundingClientRect().top < $('#header').offsetHeight){
      viewport.scrollIntoView({block:'start'});
    }
  };
  shapeButtons.push(b);
});
mesh.onpointerdown=e=>{
 if(!e.isPrimary)return;
 mesh.setPointerCapture(e.pointerId);grab=[e.clientX,e.clientY,yaw,pitch];
};
mesh.onpointermove=e=>{
  if(!grab||!e.isPrimary)return;
  yaw=grab[2]+(e.clientX-grab[0])*.013;
  pitch=grab[3]+(e.clientY-grab[1])*.013;
  redraw();
};
mesh.onlostpointercapture=()=>{grab=null};
mesh.onkeydown=e=>{
  if(!['ArrowLeft','ArrowRight','ArrowUp','ArrowDown','Home'].includes(e.key))return;
  e.preventDefault();
  if(e.key==='Home')return reset();
  if(e.key==='ArrowLeft'||e.key==='ArrowRight')yaw+=e.key==='ArrowLeft'?-.2:.2;
  else pitch+=e.key==='ArrowUp'?-.2:.2;
  redraw();
};
$('#resetView').onclick=reset;


// Simulation reports mean and standard deviation over three seeds on the held-out set.
// Pairs for each method: clean train, clean held-out, noisy train, noisy held-out.
const sim=[
 ['DexJuggle',[25.58,.72],[24.96,1.10],[19.19,.55],[17.90,.63]],
 ['Dynamic Handover',[25.09,1.52],[24.13,.40],[9.29,.70],[9.12,.72]],
 ['Ballistic RANSAC',[19.98,.77],[18.65,.93],[9.12,1.57],[8.61,.92]],
 ['Modular LSTM',[23.02,.44],[23.27,.67],[7.36,.67],[6.68,.68]],
 ['Catch It!',[19.50,1.40],[17.94,.77],[7.33,.74],[6.74,.44]]
];
const fmt=pair=>pair[0].toFixed(2)+' ± '+pair[1].toFixed(2);
const conditions=[
 {title:['The same policy averaged <strong>14.25 exchanges</strong> on the robot without fine-tuning.','同一个策略无需真机微调，平均连续抛接 <strong>14.25 次</strong>。'],
  text:['A throw followed by a successful catch counts as one exchange. Each trial ends at the first drop. We tested each policy variant 10 times per object, for 40 trials per variant.','抛出并成功接住一次计为一次抛接，首次掉落时试验结束。每种策略在每个物体上测试 10 次，共 40 次。']},
 {title:['On unseen shapes with RGB-D noise, DexJuggle averaged <strong>17.90 exchanges</strong>. Dynamic Handover averaged 9.12.','在带噪声的 RGB-D 观测下，DexJuggle 在未见形状上平均连续抛接 <strong>17.90 次</strong>，Dynamic Handover 为 9.12 次。'],
  text:['We simulated camera delay, calibration bias, jitter, outliers and missing frames. Values are means ± one standard deviation over three seeds on four held-out shapes.','仿真模拟了相机延迟、标定偏差、抖动、离群点与丢帧。结果为四种未见形状上三个随机种子的均值 ± 一个标准差。']},
 {title:['With exact positions, the gap between the top two methods narrowed to <strong>0.83 exchanges</strong>.','在物体位置准确可见时，前两种方法的平均抛接次数仅相差 <strong>0.83 次</strong>。'],
  text:['The same four simulated shapes are fully visible, with no observation noise or delay. Values are means ± one standard deviation over three seeds.','相同的四种仿真形状始终可见，观测无噪声或延迟。结果为三个随机种子的均值 ± 一个标准差。']}
];
let condition=0;
function chart(){
  all('[data-condition]').forEach((el,i)=>pressed(el,i===condition));
  $('#takeaway').innerHTML=t(...conditions[condition].title);
  $('#detail').textContent=t(...conditions[condition].text);
  $('#kind').textContent=condition?t('Method','方法'):t('Policy variant','策略版本');
  $('#compareText').textContent=condition?t('All simulation results','完整仿真结果'):t('Errors by object','各物体的运动估计误差');
  const idx=condition===1?4:2;
  const rows=condition?sim.map(row=>[row[0],...row[idx]]).sort((a,b)=>b[1]-a[1]):[
   ['DexJuggle',14.25],[t('Without predictor–corrector','移除预测校正机制'),9.80],[t('Without trajectory forecast','移除轨迹预测'),9.03],[t('Without both','两者均移除'),5.33]];
  $('#bars').replaceChildren(...rows.map(([name,mean,sd])=>{
    const el=document.createElement('div');
    el.className='bar';
    el.style.setProperty('--size',mean/(condition?26:16)*100+'%');
    el.innerHTML='<div><span>'+name+'</span><b>'+mean.toFixed(2)+(sd?'<small> ± '+sd.toFixed(2)+'</small>':'')+'</b></div><i aria-hidden="true"></i>';
    return el;
  }));
}
all('[data-condition]').forEach((b,i)=>b.onclick=()=>{condition=i;chart()});

function openModal(view,title){
  dialog.dataset.view=view;
  for(const pane of ['film','figure','table'])$('#'+pane+'View').hidden=pane!==view;
  $('#dialogTitle').textContent=title;
  dialog.showModal();
  dialog.scrollTop=0;
  sync();
}
$('#closeModal').onclick=()=>dialog.close();
dialog.onclick=e=>{
  const r=dialog.getBoundingClientRect();
  if(e.target===dialog&&(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom))dialog.close();
};
dialog.onclose=()=>{
  if(dialog.open)return;
  movie.pause();
  stopStream();
  sync();
};
const figures={
 pipeline:[['Training pipeline','训练流程'],['A teacher policy learns from simulator state. Online DAgger transfers the behavior to the vision-based student.','教师策略使用仿真状态学习，视觉学生策略通过在线 DAgger 模仿教师策略。']],
 odwm_arch:[['Object Dynamics World Model','物体动力学世界模型'],['The two decoders estimate the current position and predict future positions.','两个解码器分别估计当前位置和预测未来轨迹。']],
 drf_ppo_results:[['Teacher learning efficiency','教师策略学习效率'],['The curve shows mean exchanges. DRF-PPO took 481.6 million steps on average to reach 30 or more exchanges in at least 70% of episodes.','曲线表示平均抛接次数。DRF-PPO 平均用 4.816 亿步达到训练目标，即至少 70% 的回合完成 30 次或更多连续抛接。']],
 odwm_forecast_results:[['Trajectory forecasting','轨迹预测'],['A trajectory forecast helps the palm move closer to the contact point. These results cover all ten simulation objects.','完整的轨迹预测使接球手掌能更靠近接触位置。此图统计了全部十种仿真物体。']]
};
function openFigure(id){
  const [title,desc]=figures[id];
  $('#figure').src=$('#figureFull').href='assets/'+id+'.png';
  $('#figure').alt=t(...title);
  $('#figureDesc').textContent=t(...desc);
  openModal('figure',t(...title));
}
all('[data-figure]').forEach(b=>b.onclick=()=>openFigure(b.dataset.figure));
$('#compare').onclick=()=>{
 const simulated=condition>0;
 const heading=simulated?t(['Method','Clean · Seen','Clean · Unseen','Noisy · Seen','Noisy · Unseen'],['方法','无噪声 · 已见','无噪声 · 未见','带噪声 · 已见','带噪声 · 未见']):
  t(['Test object','Exchanges','Position error','100 ms forecast error'],['测试物体','抛接次数','位置误差','100 毫秒预测误差']);
 const rows=simulated?sim.map(([name,...pairs])=>[name,...pairs.map(fmt)]):
  recordings.map(([,en,cn,score,pos,pred])=>[t(en,cn),score,pos.toFixed(2)+' cm',pred.toFixed(2)+' cm']);
 $('#columns').innerHTML='<tr>'+heading.map(v=>'<th scope="col">'+v+'</th>').join('')+'</tr>';
 $('#dataRows').innerHTML=rows.map(row=>'<tr>'+row.map(v=>'<td>'+v+'</td>').join('')+'</tr>').join('');
 const csv=simulated
  ? [['method','observation','split','seeds','mean_exchanges','sd_exchanges'],
    ...sim.flatMap(([name,...pairs])=>pairs.map(([avg,sd],i)=>
      [name,i<2?'clean':'noisy',i%2?'held-out':'training',3,avg,sd]))]
  : [['object','trials','mean_exchanges','position_error_cm','forecast_100ms_error_cm'],
    ...recordings.map(([,name,,score,pos,pred])=>[name,10,score,pos,pred])];
 const download=$('#measurements');
 download.download='DexJuggle-'+(simulated?'simulation':'real-world')+'.csv';
 download.href='data:text/csv;charset=utf-8,'+encodeURIComponent(csv.map(row=>row.join(',')).join('\r\n')+'\r\n');
 $('#tableNote').textContent=simulated?t('Mean consecutive exchanges ± one standard deviation over three seeds. Training used six shapes. The other four were held out for testing.','连续抛接次数为三个随机种子的均值 ± 一个标准差。六种形状参与训练，另四种形状仅用于测试。'):
 t('Each exchange count is the mean of 10 trials. Errors measure the mean 3D distance from an offline flight reference, at the current time or 100 ms ahead. The policy never sees this reference.','每种物体的抛接次数为 10 次试验的均值。误差为当前或 100 毫秒后的三维位置与离线飞行参考轨迹之间的平均距离，策略无法访问该参考轨迹。');
 openModal('table',simulated?t('Simulation benchmark','仿真测试结果'):t('Real-world measurements','真机实验指标'));
};

// Keep the subtitle data inline so the player also works from a local file.
// The matching WebVTT files are included for standalone playback.
const films={
  full:{
    file:'DexJuggle',
    chapters:[[0,'Opening','开场'],[14,'Prediction','预测'],[33,'Teacher','教师策略'],[62,'Student','学生策略'],
              [69,'Simulation','仿真'],[105,'Hardware','真机'],[130,'Duck catch','抓握特写'],[138,'Results','结果']],
    cues:[
      [1.367,4.867,"DexJuggle 让两只灵巧手来回抛接物体。"],
      [5.033,7.733,"只要有一次没接住，连续抛接就会中断。"],
      [8.067,11.7,"物体在空中通常只飞行 0.4 秒。"],
      [11.7,14.8,"出手时的细微变化就会改变落点。"],
      [14.9,18.233,"等传感器数据传来，球已经移到了别处。"],
      [18.467,22.067,"世界模型根据物体过去的运动预测其位置。"],
      [22.2,25.5,"每收到一次新观测，模型就会修正位置估计。"],
      [25.633,29.0,"随后，模型预测物体飞向手掌的轨迹。"],
      [29.267,32.733,"灵巧手就能提前调整位置，对准来球。"],
      [33.1,36.833,"在仿真中，教师策略学习让每只手既能抛，也能接。"],
      [36.833,41.0,"同一只手随后回抛的表现，也计入这次接球的回报。"],
      [41.133,44.433,"我们用同一目标训练四种方法。"],
      [44.433,48.667,"目标是在至少 70% 的回合中连续抛接 30 次以上。"],
      [48.667,53.833,"相比三种基线，教师策略的训练步数减少了 29% 至 50%。"],
      [54.067,58.333,"价值网络对两个抛掷方向的特征编码也更一致。"],
      [58.4,61.767,"接球机械臂在关节空间中的运动路径更短。"],
      [62.167,65.133,"学生策略通过模仿教师策略进行学习。"],
      [65.167,68.733,"它只需关节角度和一台深度相机提供的信息。"],
      [69.0,74.567,"我们测试了 Modular LSTM、Ballistic RANSAC、Dynamic Handover 和 Catch It!"],
      [74.567,77.9,"加入噪声后，这四种方法的平均抛接次数都不到 10 次。"],
      [77.9,81.0,"DexJuggle 平均能连续抛接 17.90 次。"],
      [81.333,85.333,"我们分别测试了观测延迟、异常值和丢帧的影响。"],
      [85.7,88.167,"每种干扰都设有两档强度。"],
      [88.4,92.533,"在全部六项测试中，校正都提高了跟踪和预测精度。"],
      [93.033,96.967,"我们单独或同时移除预测校正模块和轨迹预测模块。"],
      [97.0,100.5,"即使观测没有噪声，轨迹预测依然有帮助。"],
      [100.667,104.6,"当观测含有噪声时，预测校正模块的作用最大。"],
      [105.3,108.967,"我们将学生策略直接部署在真实机器人上。"],
      [109.367,112.933,"同一策略就能抛接四种训练时未见的物体。"],
      [112.933,117.333,"每种策略对每个物体测试 10 次，每次到首次掉落为止。"],
      [117.333,121.5,"移除预测校正模块后，平均能连续抛接 9.80 次。"],
      [121.5,124.767,"移除轨迹预测模块后，平均为 9.03 次。"],
      [124.767,128.3,"同时移除两者后，平均降至 5.33 次。"],
      [128.3,130.533,"这是完整策略的表现。"],
      [130.767,133.533,"请看手指如何合拢，握住小鸭子。"],
      [133.867,136.5,"接着，这只手又把小鸭子抛了回去。"],
      [138.1,144.933,"在 40 次真机试验中，DexJuggle 平均连续抛接 14.25 次。"]
    ]
  },
  highlights:{
    file:'short',
    chapters:[
      [0, "Real robot", "真机"],
      [10.4, "DexJuggle", "项目"],
      [16, "Catch", "特写"],
      [19.834, "DRF-PPO", "教师策略"],
      [23.634, "Vision", "视觉"],
      [27.134, "Correction", "位置校正"],
      [30.334, "Forecast", "轨迹预测"],
      [34.434, "Results", "结果"]
    ],
    cues:[
      [0, 3.3, "真机原速回放"],
      [5.18, 10.1, "同一策略抛接四种未见物体，画面为 0.5 倍速回放。"],
      [10.55, 13.25, "DexJuggle · 面向连续抛接的双手灵巧操作学习"],
      [13.25, 15.85, "完整代码已开源。"],
      [16.05, 19.78, "手指合拢接住小鸭，为下一次抛出做准备。"],
      [19.87, 23.59, "通过 DRF-PPO 训练，双手学会在每次接住后交换角色。"],
      [23.68, 27.08, "学生策略利用视觉和关节角度模仿教师策略。"],
      [27.16, 30.3, "世界模型用新观测校正对小鸭位置的估计。"],
      [30.34, 34.38, "模型预测小鸭的飞行轨迹，图中展示前 300 毫秒。"],
      [34.48, 39.98, "四种未见物体，40 次真机试验，平均连续抛接 14.25 次。"]
    ]
  }
};
const filmTrack=movie.addTextTrack('subtitles','中文','zh-CN');
const translation=$('#translation');
let selectedFilm,stream;
const playlist=movie.dataset.playlist;
function stopStream(){
  if(stream){
    stream.destroy();
    stream=null;
  }
}
function playbackError(){
  const message=$('#filmError');
  message.textContent=t('Video unavailable. Choose the other version or try again.','视频加载失败，请切换版本或重试。');
  message.hidden=false;
}
movie.addEventListener('error',()=>{
  if(dialog.open&&dialog.dataset.view==='film'&&!stream)playbackError();
});
function loadFilm(base,start){
  stopStream();
  $('#filmError').hidden=true;
  if(selectedFilm!==films.full||!playlist){
    const file=base+'.mp4';
    if(movie.getAttribute('src')!==file||movie.error)movie.src=file;
  }else if(window.Hls?.isSupported()){
    const hls=new Hls({autoStartLoad:false,startPosition:start,maxBufferLength:18,maxMaxBufferLength:32,enableWorker:false});
    stream=hls;
    hls.on(Hls.Events.ERROR,(_,data)=>{
      if(stream===hls&&data.fatal){
        stopStream();
        playbackError();
      }
    });
    hls.once(Hls.Events.MANIFEST_PARSED,()=>hls.startLoad(start));
    hls.loadSource(playlist);
    hls.attachMedia(movie);
  }else if(movie.canPlayType('application/vnd.apple.mpegurl')){
    if(movie.getAttribute('src')!==playlist||movie.error)movie.src=playlist;
  }else{
    movie.removeAttribute('src');
    movie.load();
    playbackError();
  }
}
function syncFilm(){
  if(!selectedFilm)return;
  const time=movie.currentTime;
  if(!translation.hidden){
    const cue=selectedFilm.cues.find(([a,b])=>a<=time&&time<b);
    const text=cue?cue[2]:'';
    if(translation.textContent!==text)translation.textContent=text;
  }
  const buttons=all('[data-time]');
  const now=buttons.filter(b=>Number(b.dataset.time)<=time).pop();
  buttons.forEach(b=>b===now?b.setAttribute('aria-current','true'):b.removeAttribute('aria-current'));
}
function setCaptions(){
  translation.hidden=!zh;
  filmTrack.mode='hidden';
  for(const cue of Array.from(filmTrack.cues||[]))filmTrack.removeCue(cue);
  if(window.VTTCue){
    for(const [start,end,text] of selectedFilm.cues)filmTrack.addCue(new VTTCue(start,end,text));
  }
  filmTrack.mode='disabled';
}
function adjustTrack(){
  if(zh)filmTrack.mode=(document.fullscreenElement===movie||movie.webkitDisplayingFullscreen)?'showing':'disabled';
}
document.addEventListener('fullscreenchange',adjustTrack);
movie.addEventListener('webkitbeginfullscreen',adjustTrack);
movie.addEventListener('webkitendfullscreen',adjustTrack);
movie.addEventListener('timeupdate',syncFilm);
movie.addEventListener('seeked',syncFilm);
function seekMovie(at){
  movie.currentTime=at;
  syncFilm();
  movie.play().catch(()=>{});
}
function showFilm(which,start=0){
  selectedFilm=films[which];
  const base='assets/'+selectedFilm.file;
  movie.poster=base+'.jpg';
  loadFilm(base,start);
  label(movie,which==='full'?t('DexJuggle project video','DexJuggle 项目视频'):t('DexJuggle highlights','DexJuggle 精简版'));
  all('[data-edit]').forEach(b=>pressed(b,b.dataset.edit===which));
  const sequence=selectedFilm.chapters;
  $('#chapters').style.setProperty('--chapters',sequence.length);
  $('#chapters').replaceChildren(...sequence.map(([at,en,cn])=>{
    const b=document.createElement('button');
    b.dataset.time=at;
    b.innerHTML='<small>'+String(Math.floor(at/60)).padStart(2,'0')+':'+String(Math.floor(at%60)).padStart(2,'0')+'</small>'+t(en,cn);
    b.onclick=()=>seekMovie(at);
    return b;
  }));
  setCaptions();
  if(!dialog.open)openModal('film','DexJuggle');
  if($('#filmError').hidden)seekMovie(start);
}
all('[data-film]').forEach(b=>b.onclick=()=>showFilm(b.dataset.film,Number(b.dataset.start||0)));
all('[data-edit]').forEach(b=>b.onclick=()=>{
  if(selectedFilm!==films[b.dataset.edit])showFilm(b.dataset.edit);
});

function language(){
  document.documentElement.lang=zh?'zh-CN':'en';
  for(const [el,en,cn] of translations) el.innerHTML=t(en,cn);
  if(zh){
    $('.title').innerHTML='面向连续抛接的<br>双手灵巧操作学习';
    $('.lede').innerHTML='同一个策略只在仿真中训练。在四种未见物体的 40 次真机试验中，平均<strong>连续抛接 14.25 次</strong>。';
  }
  $('#uni').href=t('https://www.hkust-gz.edu.cn/','https://www.hkust-gz.edu.cn/zh/');
  $('#uni img').src=t('assets/hkust-gz.png','assets/hkust-gz-zh.png');
  $('#uni img').alt=t('The Hong Kong University of Science and Technology (Guangzhou)','香港科技大学（广州）');
  $('#brain').href=t('https://www.brainco.cn/en-US','https://www.brainco.cn/');
  $('#brain img').alt=t('BrainCo','BrainCo 强脑科技');
  $('#lang span').lang=t('zh-CN','en');
  $('#lang span').textContent=t('中文','EN');
  label($('#lang'),t('切换至中文','Switch to English'));
  label($('#toggle'),t('Main menu','主菜单'));
  label($('#nav'),t('Main','主导航'));
  label($('#choices'),t('Choose a recording','选择真机片段'));
  label(stage,t('Real-world replay','真机回放'));
  label(seek,t('Video frame','视频帧'));
  label($('#edits'),t('Video version','视频版本'));
  label($('#closeModal'),t('Close','关闭'));
  label($('.settings'),t('Evaluation setting','实验条件'));
  label($('#train'),t('Training objects','训练物体'));
  label($('#test'),t('Held-out objects','测试物体'));
  $('#trace').title=t('Show positions measured in the original camera frames','显示从原始真机录像实测的物体位置');
  label($('#trace'),$('#trace').title);
  recordingText();setRate();expand(isBig());showStep();showMesh();chart();loops.forEach(playerIcon);updateNav();
}
$('#lang').onclick=()=>{zh=!zh;language();shareState('lang',zh?'zh':null)};
beginRecording(Math.max(0,recordings.findIndex(([id])=>id===params.get('object'))));
language();
})();

