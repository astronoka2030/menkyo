const app=document.querySelector('#app');
let answers, current, deadline, timer, deck, review, finalScore;
function el(tag,parent,text,cls){
  const node=document.createElement(tag);
  if(text!==undefined)node.textContent=text;
  if(cls)node.className=cls;
  parent.append(node);
  return node;
}
function action(parent,label,click,cls){
  const node=el('button',parent,label,cls);
  node.type='button';
  node.addEventListener('click',click);
  return node;
}
function heading(text){
  const title=el('h2',app,text);
  title.tabIndex=-1;
  return title;
}
const fixedDeck=Array.from({length:95},(_,i)=>i);
const textBank=questions.flatMap((q,i)=>q.scene?[]:[i]);
const sceneBank=questions.flatMap((q,i)=>q.scene?[i]:[]);
const textTopics=[...new Set(textBank.map(i=>questions[i].topic))];
let lastRandomDeck;
function shuffled(indices){
  const result=[...indices];
  for(let i=result.length-1;i>0;i--){
    const j=Math.floor(Math.random()*(i+1));
    [result[i],result[j]]=[result[j],result[i]];
  }
  return result;
}
function randomDeck(){
  const selected=textTopics.flatMap(topic=>shuffled(textBank.filter(i=>questions[i].topic===topic)).slice(0,10));
  const illustrations=shuffled(sceneBank).slice(0,5);
  let next=[...shuffled(selected),...illustrations];
  if(lastRandomDeck && next.every(i=>lastRandomDeck.includes(i))){
    const replacement=sceneBank.find(i=>!illustrations.includes(i));
    next=[...next.slice(0,-1),replacement];
  }
  lastRandomDeck=next;
  return next;
}
function questionNumber(position){
  return review?reviewNumbers.get(deck[position]):position+1;
}
let reviewNumbers;
function intro(){
  app.replaceChildren();
  heading('交易便、出発前の確認');
  el('p',app,'制限時間は50分。100点満点で90点以上が合格ライン。');
  el('p',app,'文章は１問１点。イラストは１場面につき３つの○×、全部合って２点。');
  el('p',app,'○×を選ぶと自動で次へ。イラスト問題は３つ答えると進みます。最後の問題に答えたら「採点する」を押してください。');
  const modes=el('div',app,undefined,'buttons');
  action(modes,'固定95問で始める',()=>start(fixedDeck,false),'primary');
  action(modes,'ランダム95問で始める',()=>start(randomDeck(),false),'primary');
  el('p',app,'固定は前と同じ問題・順番。ランダムは文章108問とイラスト８問から選びます。','muted');
}
function start(indices,isReview){
  clearInterval(timer);
  deck=indices;
  if(!isReview)reviewNumbers=new Map(deck.map((i,k)=>[i,k+1]));
  review=isReview;
  answers=questions.map(q=>q.items.map(()=>null));
  current=0;
  deadline=isReview?null:Date.now()+50*60*1000;
  render(true);
  if(deadline)timer=setInterval(updateClock,250);
}
function updateClock(){
  if(!deadline)return;
  const remaining=Math.max(0,Math.ceil((deadline-Date.now())/1000));
  if(!remaining){finish(true);return;}
  const clock=document.querySelector('#clock');
  if(clock)clock.textContent=String(Math.floor(remaining/60)).padStart(2,'0')+':'+String(remaining%60).padStart(2,'0');
}
function completed(i){return answers[i].every(a=>a!==null);}
function move(index){
  stopSpeech();
  current=index;
  render(true);
}
function drawScene(q,parent){
  const canvas=el('canvas',parent,undefined,'map');
  canvas.width=500;
  canvas.height=180;
  canvas.setAttribute('role','img');
  canvas.setAttribute('aria-label',q.scene);
  const ctx=canvas.getContext('2d');
  if(!ctx)return;
  const rect=(x,y,w,h,color)=>{ctx.fillStyle=color;ctx.fillRect(x,y,w,h);};
  const label=(x,y,txt,color='#fff1d5',size=15)=>{
    ctx.fillStyle=color;ctx.font='bold '+size+'px sans-serif';ctx.textAlign='center';ctx.fillText(txt,x,y);
  };
  const car=(x,y,color,name)=>{
    rect(x,y,67,27,color);label(x+33,y+18,name,'#121b1b',13);
  };
  rect(0,0,500,180,'#334b37');
  rect(0,39,500,108,'#353a40');
  for(let x=8;x<500;x+=35)rect(x,92,19,3,'#e9d7aa');
  if(q.map==='cross'){
    for(let y=43;y<147;y+=13)rect(331,y,39,7,'#fff1d5');
    car(58,55,'#80d0ff','自車 →');car(246,55,'#ffd789','トラック');
    label(350,35,'歩行者 ↓'); label(350,169,'横断歩道');
  }else if(q.map==='rain'){
    ctx.strokeStyle='#87bad1';ctx.lineWidth=2;
    for(let x=5;x<480;x+=34){ctx.beginPath();ctx.moveTo(x,45);ctx.lineTo(x+16,18);ctx.stroke();}
    car(55,55,'#80d0ff','自車 →');car(300,55,'#ffac99','前車 →');
    label(335,169,'ブレーキ点灯');
  }else if(q.map==='rail'){
    rect(244,0,7,180,'#dce5dd');rect(275,0,7,180,'#dce5dd');
    for(let y=3;y<176;y+=16)rect(234,y,57,4,'#c9a678');
    car(105,55,'#80d0ff','自車 →');car(292,55,'#ffb497','渋滞');car(365,55,'#ffb497','渋滞');car(430,55,'#ffb497','渋滞');
    label(260,28,'踏切');label(187,168,'● 青信号','#b3f8a7');
  }else if(q.map==='turn'){
    rect(244,148,82,32,'#353a40');rect(244,0,82,39,'#353a40');
    rect(240,92,88,3,'#353a40');
    car(405,110,'#ffb497','← 対向車');car(145,55,'#80d0ff','自車 →');
    ctx.strokeStyle='#80d0ff';ctx.lineWidth=3;
    ctx.beginPath();ctx.moveTo(224,69);ctx.lineTo(259,69);
    ctx.quadraticCurveTo(283,69,283,96);ctx.lineTo(283,130);ctx.stroke();
    label(283,147,'▼','#80d0ff',16);label(283,171,'右折先');
  }else if(q.map==='merge'){
    // 上から加速車線、合流先の左車線、右車線。全車が右へ進む。
    rect(0,0,500,180,'#334b37');
    rect(0,65,500,84,'#353a40');
    for(let x=8;x<500;x+=35)rect(x,107,19,3,'#e9d7aa');
    ctx.fillStyle='#353a40';
    ctx.beginPath();ctx.moveTo(0,19);ctx.lineTo(230,19);ctx.lineTo(459,65);
    ctx.lineTo(459,72);ctx.lineTo(0,72);ctx.fill();
    for(let x=8;x<444;x+=32)rect(x,65,17,2,'#f0eee0');
    car(182,28,'#80d0ff','自車 →');
    car(66,75,'#ffb497','本線車 →');
    label(111,43,'加速車線 →');
    label(318,57,'↘ 右へ合流','#9cdcff');
    label(420,95,'本線・左車線 →');
    label(420,135,'本線・右車線 →');
  }else if(q.map==='queue'){
    rect(214,0,82,180,'#353a40');
    rect(214,90,82,6,'#353a40');
    car(92,55,'#80d0ff','自車 →');
    car(300,55,'#ffb497','渋滞');car(371,55,'#ffb497','渋滞');
    label(175,30,'● 青信号','#b3f8a7');label(254,166,'交差点');
  }else if(q.map==='wall'){
    for(let y=43;y<147;y+=13)rect(333,y,39,7,'#fff1d5');
    rect(245,17,80,18,'#98866b');label(285,14,'塀');
    car(130,55,'#80d0ff','自車 →');label(353,168,'横断歩道');
  }else if(q.map==='shop'){
    rect(0,27,500,12,'#a99e81');
    rect(244,0,84,27,'#6b6949');label(286,19,'店舗');
    label(365,35,'← 歩行者','#1b231e',13);
    car(155,55,'#80d0ff','自車 →');label(279,71,'↰','#80d0ff',32);
    label(451,23,'歩道');
  }
}
const speechEngine=window.speechSynthesis;
let speechRate=0.85;
let currentSpeech=null;
function stopSpeech(){
  if(!currentSpeech)return;
  currentSpeech=null;
  speechEngine.cancel();
}
function addSpeechControls(question){
  if(!speechEngine || typeof window.SpeechSynthesisUtterance!=='function'){
    el('small',app,'このブラウザーでは読み上げを利用できません。');
    return;
  }
  const controls=el('div',app,undefined,'speech');
  const message=el('span',controls,undefined,'speech-status');
  message.setAttribute('role','status');
  const read=action(controls,'🔊 問題を読み上げ',()=>{
    stopSpeech();
    const text=question.scene
      ? [question.scene,...question.items.map(([prompt],i)=>['ア。','イ。','ウ。'][i]+prompt)].join(' ')
      : question.items[0][0];
    const voice=new window.SpeechSynthesisUtterance(text);
    voice.lang='ja-JP';
    voice.rate=speechRate;
    const japanese=speechEngine.getVoices().find(option=>/^ja(?:[-_]|$)/i.test(option.lang));
    if(japanese)voice.voice=japanese;
    currentSpeech=voice;
    message.textContent='読み上げ中';
    stop.disabled=false;
    const done=error=>{
      if(currentSpeech!==voice)return;
      currentSpeech=null;
      stop.disabled=true;
      message.textContent=error?'読み上げできませんでした。端末の日本語音声設定を確認してください。':'';
    };
    voice.onend=()=>done(false);
    voice.onerror=()=>done(true);
    try{speechEngine.speak(voice);}catch{done(true);}
  });
  const stop=action(controls,'停止',()=>{
    stopSpeech();
    stop.disabled=true;
    message.textContent='';
    read.focus();
  });
  stop.disabled=true;
  const rate=el('select',controls,undefined,'jump');
  rate.setAttribute('aria-label','読み上げ速度');
  for(const [value,label] of [[0.7,'かなりゆっくり'],[0.85,'ゆっくり'],[1,'ふつう']]){
    el('option',rate,label).value=value;
  }
  rate.value=speechRate;
  rate.addEventListener('change',()=>{speechRate=Number(rate.value);});
}
function render(focus=false){
  app.replaceChildren();
  const i=deck[current], q=questions[i];
  const count=deck.filter(completed).length;
  const status=el('div',app,undefined,'status');
  el('strong',status,review?'ミスした問題の再戦':'回答済み '+count+' / '+deck.length+' 問');
  if(!review)el('span',status,'50:00','clock').id='clock';
  const route=el('div',app,undefined,'route');
  route.setAttribute('aria-hidden','true');
  el('span',route,undefined,'road');
  const truck=el('span',route,'🚚','truck');
  truck.style.setProperty('--distance',(count/deck.length*88)+'%');
  const title=heading('第'+questionNumber(current)+'問 · '+(q.scene?'イラスト問題':q.topic));
  if(q.scene){el('p',app,q.scene);drawScene(q,app);}
  addSpeechControls(q);
  const last=current===deck.length-1;
  const answeredHere=new Set();
  q.items.forEach(([prompt],j)=>{
    const item=el('div',app,undefined,'item');
    el('p',item,(q.scene?['ア　','イ　','ウ　'][j]:'')+prompt);
    const choices=el('div',item,undefined,'choices');
    const buttons=[1,0].map(a=>{
      const b=action(choices,a?'○ 正しい':'× 誤り',()=>{
        answers[i][j]=a;
        buttons.forEach((other,k)=>other.setAttribute('aria-pressed',String(a===[1,0][k])));
        answeredHere.add(j);
        if(last){
          grade.hidden=!completed(i);
          if(!review)status.firstChild.textContent='回答済み '+deck.filter(completed).length+' / '+deck.length+' 問';
          truck.style.setProperty('--distance',(deck.filter(completed).length/deck.length*88)+'%');
        }else if(answeredHere.size===q.items.length){
          move(current+1);
        }
      });
      b.setAttribute('aria-pressed',String(answers[i][j]===a));
      if(q.scene)b.setAttribute('aria-label',['ア','イ','ウ'][j]+(a?'は正しい':'は誤り'));
      return b;
    });
  });
  const nav=el('div',app,undefined,'buttons');
  action(nav,'← 戻る',()=>move(current-1)).disabled=current===0;
  let grade;
  if(last){
    grade=action(nav,'採点する',()=>finish(false),'primary');
    grade.hidden=!completed(i);
  }
  updateClock();
  if(focus&&title.isConnected)title.focus();
}
function finish(expired){
  stopSpeech();
  clearInterval(timer);
  deadline=null;
  const missed=deck.filter(i=>questions[i].items.some((item,j)=>item[1]!==answers[i][j]));
  const points=i=>questions[i].scene?2:1;
  const max=deck.reduce((sum,i)=>sum+points(i),0);
  finalScore=max-missed.reduce((sum,i)=>sum+points(i),0);
  app.replaceChildren();
  const title=heading(finalScore+' / '+max+' 点');
  const result=review?(missed.length?'再戦結果':'🏁 再戦クリア'):(finalScore>=90?'🏁 配達完了・合格ライン到達':'🚧 合格ラインまであと'+(90-finalScore)+'点');
  el('p',app,result,'verdict');
  if(expired)el('p',app,'時間切れ。未回答は０点で採点しました。');
  if(missed.length){
    el('h3',app,'ツッコミ付き答え合わせ');
    missed.forEach(i=>{
      const q=questions[i];
      const detail=el('details',app,undefined,'wrong');
      el('summary',detail,'第'+reviewNumbers.get(i)+'問 · '+q.topic);
      if(q.scene)el('p',detail,q.scene);
      q.items.forEach(([prompt,key,feedback],j)=>{
        const answer=answers[i][j];
        el('p',detail,prompt);
        el('p',detail,'あなたの回答 '+(answer===null?'未回答':answer?'○':'×')+' ／ 正解 '+(key?'○':'×'));
        const parts=feedback.match(/^(.+?[！い？])(?:\s+)(.*)$/);
        if(answer!==key && parts){
          el('p',detail,parts[1],'joke');
          el('p',detail,parts[2]);
        }else if(answer!==key){
          el('p',detail,feedback,'joke');
        }
      });
    });
    action(el('div',app,undefined,'buttons'),'ミスした問題だけ再戦',()=>start(missed,true),'primary');
  }
  action(el('div',app,undefined,'buttons'),'模試の入口へ戻る',intro);
  title.focus();
}
intro();
