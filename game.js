'use strict'
const $=q=>document.querySelector(q), main=$('main'),nav=$('nav'),dlg=$('dialog'),song=$('#song'),bell=$('#chime')
const paths={
heart:'M12 21C-7 9 5-2 12 6C19-2 31 9 12 21Z',
map:'M3 5L9 2L15 5L21 2V19L15 22L9 19L3 22ZM9 2V19M15 5V22',
star:'M12 2Q13 11 22 12Q13 13 12 22Q11 13 2 12Q11 11 12 2Z',
gift:'M3 8H21V12H3ZM5 12V21H19V12M12 8V21M12 8C1 8 6-4 12 8C23 8 18-4 12 8',
photo:'M3 3H21V21H3ZM3 17L9 11L14 16L17 13L21 17M15 8a1.5 1.5 0 1 0 .1 0',
video:'M2 5H16V19H2ZM16 10L22 6V18L16 14',
music:'M9 17V5L20 3V15M9 17a3.5 3 0 1 0 0 .1M20 15a3.5 3 0 1 0 0 .1',
mute:'M3 9H7L12 4V20L7 15H3ZM16 9L22 15M22 9L16 15',
check:'M4 13L9 18L20 6',back:'M20 12H4M11 5L4 12L11 19',next:'M9 5L16 12L9 19',
tree:'M12 2L5 10H8L3 18H21L16 10H19ZM12 18V22',pin:'M12 22Q-3 6 12 2Q27 6 12 22ZM12 7a2.5 2.5 0 1 0 .01 0',
text:'M4 4H20V20H4ZM8 9H16M8 13H14',lock:'M5 10H19V21H5ZM8 10V7a4 4 0 0 1 8 0V10',x:'M5 5L19 19M5 19L19 5'}
const ico=n=>'<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round"><path d="'+paths[n]+'"/></svg>'
const esc=v=>String(v??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
const btn=(a,t,c='primary',disabled=false)=>'<button data-a="'+a+'" class="'+c+'" '+(disabled?'disabled':'')+'>'+t+'</button>'
const row=(a,i,t,s='',v='')=>btn(a,ico(i)+'<span>'+t+'<small>'+s+'</small></span><b>'+v+'</b>'+ico('next'),'item')
const group=t=>'<div class="list">'+t+'</div>', label=t=>'<div class="kicker">'+t+'</div>'
const head=(t,p='')=>'<h1>'+t+'</h1>'+(p?'<p>'+p+'</p>':'')
const footer='<footer>'+btn('info','Сведения о сайте · Разработка','')+'</footer>'
const ornaments=[4,12,88,96].map((x,i)=>'<i class="orn" style="left:'+x+'%;height:'+[115,70,62,136][i]+'px"></i>').join('')
$('#snow').innerHTML=Array.from({length:86},()=>'<i style="left:'+100*Math.random()+'%;width:'+(1+Math.random()*3)+'px;aspect-ratio:1;opacity:'+Math.random()*.6+';animation-delay:-'+Math.random()*32+'s;animation-duration:'+(13+Math.random()*20)+'s"></i>').join('')
let photos,L,db,tasks={},page='cover',arg='',from='play',urls=[],busy=false,timer,ready=false
const scope='winter:'+location.pathname.replace(/index\.html$/,''), keyName=scope+'-key'
let S=JSON.parse(localStorage.getItem(scope)||'null')||{started:false,stage:0,arrived:{},done:{},answers:{},hints:{},bought:[],extra:false,music:true,fx:true,colors:['красного','жёлтого'],skips:{},files:{},finish:false}
function save(){localStorage.setItem(scope,JSON.stringify(S))}
const balance=()=>Object.values(S.done).reduce((a,b)=>a+b,0)-S.bought.reduce((s,n)=>s+gifts[n][1],0)-Object.values(S.hints).reduce((a,b)=>a+b,0)
function toast(t){clearTimeout(timer);$('#toast').textContent=t;timer=setTimeout(()=>$('#toast').textContent='',3500)}
function modal(t,h){dlg.innerHTML='<div class="row"><h2>'+t+'</h2>'+btn('close',ico('x'),'round')+'</div>'+h;if(!dlg.open)dlg.showModal()}
function sound(){if(S.music&&S.started&&song.paused&&![...document.querySelectorAll('video')].some(v=>!v.paused)){song.volume=.27;song.play().catch(()=>{})}if(!S.music)song.pause()}
function win(){if(S.fx){bell.currentTime=0;bell.play().catch(()=>{})}}
function openDB(){return new Promise((ok,no)=>{const r=indexedDB.open(scope,1);r.onupgradeneeded=()=>r.result.createObjectStore('shots');r.onsuccess=()=>{db=r.result;ok()};r.onerror=()=>no(r.error)})}
function tx(mode,fn){return new Promise((ok,no)=>{let t=db.transaction('shots',mode),r=fn(t.objectStore('shots'));t.oncomplete=()=>ok(r?.result);t.onabort=()=>no(t.error)})}
const get=id=>tx('readonly',o=>o.get(id))
function gate(msg=''){main.innerHTML='<div class="cover">'+ornaments+label('Личное приглашение')+'<h1>Веселый<br>Новый год</h1><div style="font-size:82px;margin:32px 0;color:var(--gold)">✧</div><h2>Вечер для двоих</h2><p>Введи ключ из приглашения, чтобы открыть ваш семейный альбом.</p><input type="password" id="key" placeholder="Ключ приглашения" autocomplete="off">'+btn('unlock','Открыть приглашение')+'<p role="alert">'+msg+'</p><small>Ключ сохранится на этом устройстве.</small></div>'}
async function unlock(k){
 if(!crypto.subtle||location.protocol==='file:')return gate('Открой сайт по HTTPS через GitHub Pages.')
 let bytes;try{let r=await fetch('album.bin');if(!r.ok)throw Error();bytes=new Uint8Array(await r.arrayBuffer())}catch{return gate('Не удалось загрузить альбом. Проверь интернет и файл album.bin.')}
 try{let key=await crypto.subtle.importKey('raw',Uint8Array.from(atob(k.replaceAll('-','+').replaceAll('_','/')),c=>c.charCodeAt(0)),'AES-GCM',false,['decrypt'])
 ;[photos,L]=JSON.parse(new TextDecoder().decode(await crypto.subtle.decrypt({name:'AES-GCM',iv:bytes.slice(0,12)},key,bytes.slice(12))))
 }catch(e){console.error(e);return gate('Ключ не подошёл. Скопируй его целиком.')}
 try{await openDB();localStorage.setItem(keyName,k)}catch{return gate('Разреши хранение данных сайта в браузере.')}
 photos=photos.map(s=>URL.createObjectURL(new Blob([Uint8Array.from(atob(s),c=>c.charCodeAt(0))],{type:'image/jpeg'})))
 init();ready=true;go(S.started?'play':'cover')
}
const stages=[
 ['Кофе на двоих','Беляево · любая кофейня','Выбирай место, где хочется задержаться на чашку кофе. По дороге присматривайся к машинам.',4,'coffee red yellow q0 q1','37.5261,55.6428'],
 ['Большая примерка','Калужская · Спортмастер','ТЦ «Калужский», Профсоюзная, 61А. Сегодня у вас съёмки. Один в кадре, второй за камерой. Постарайтесь не снимать посторонних.',0,'shoes coat odd ad q2','37.54056,55.65583'],
 ['Письмо из будущего','Калужская · тихий уголок ТЦ','Выберите уютное место вдвоём. Вспомните, с чего всё началось, и оставьте привет себе через год.',1,'thing repeat kiss poem best future q3 q4','37.54056,55.65583'],
 ['Северная звезда','Новые Черёмушки · у метро','Найдите самый красивый свет рядом со станцией.',6,'light q5 q6','37.5544,55.6702'],
 ['Праздничная почта','Профсоюзная · у метро','Прогуляйтесь до первой нарядной витрины.',5,'wish q7 q8','37.5625,55.6777'],
 ['До следующей зимы','Беляево · у метро','На обратном пути договоритесь о следующем свидании.',3,'date q9','37.5261,55.6428'],
 ['Перед выездом','Дом · секретная точка','Молодцы! Возвращайтесь домой, согрейтесь и сделайте совместное селфи. После проверки получите координаты следующей остановки.',3,'home','']]
const side=['trees','dog','car']
const gifts=[['Долгие обнимания',100,'Обниматься, пока оба не забудете, кто первый попросил.'],['Страстные поцелуи',150,'Телефоны в сторону. Этот момент останется только у вас.'],['Массаж',300,'Вечерний массаж от Стёпы. Музыку выбирает Алина.'],['Месяц под одним одеялом',500,'Спать под одним одеялом целый месяц. Перетягивание на свою сторону обсуждается за завтраком.']]
function init(){
 function add(id,t,d,n=80,type='photo',pic){tasks[id]={id,t,d,n,type,pic}}
 add('coffee','Кофе для Алины',L.coffee,50)
 S.colors.forEach((c,i)=>add(i?'yellow':'red','Машина '+esc(c)+' цвета','Сделай фото с кофе рядом с машиной '+esc(c)+' цвета. Пусть в кадре будут и ты, и стаканчик, и машина.',i?70:50))
 add('trees','Десять ёлок','Сфотографируйся с десятью разными ёлками. Добавляй по одному кадру или сразу несколько. Альбом открыт всю прогулку.',150)
 add('dog','Охота за кудряшками','Найдите на улице той-пуделя или любую другую собаку. Спросите хозяина, можно ли сделать кадр. Выберите, кто вам встретился.',200)
 add('car','Счастливые цифры','Найди на номере машины любую из комбинаций 808, 888, 008 или 800. Сфотографируй только цифры с тротуара.',100)
 add('shoes','Туфли для сугробов','Примерь самую смешную пару обуви в Спортмастере. Покажи, как ты вошла бы в ней на модный показ.',100)
 add('coat','Пуховик haute couture','Теперь примерь самую забавную куртку. Стёпа снимает обложку зимнего журнала.',100)
 add('odd','Что это вообще?','Найди в магазине самую нелепую вещь. Сфотографируй и придумай, зачем она Деду Морозу.',70)
 add('ad','Рекламная пауза',L.ad,150,'video')
 add('thing','В точности как ты','Найди предмет, который напоминает тебе о Стёпе. Сделай снимок, а он пусть угадает, почему ты выбрала именно это.',70)
 add('repeat','Тогда и сейчас','Выберите старый снимок ниже и повторите позу и выражения лиц. Место может быть другим.',110,'photo',0)
 add('kiss','Поцелуй на память','Найдите красивый свет и сделайте совместное фото с поцелуем. Как тогда, только сегодня.',100,'photo',5)
 add('poem','В эфире Дед Мороз','Расскажи Деду Морозу стихотворение на видео. Можно сочинить своё. Если забудешь слова, Стёпа подскажет рифму.',100,'video')
 add('best','Три счастливых момента','По очереди назовите по три самых счастливых момента вашего года. Запишите их здесь, чтобы перечитать следующей зимой.',100,'text')
 add('future','Открыть через год','Запишите видео вместе. Начните со слов «Привет, это мы из прошлого!» Расскажите, что сейчас любите делать вместе, какой видите свою семью через пять лет, загадайте общее желание и пообещайте друг другу по одной вещи. Сохраните ролик и пересмотрите через год.',200,'video',6)
 add('light','Свет на ладони','Сделайте фото так, будто один из вас держит фонарь или огонёк гирлянды на ладони.')
 add('wish','Открытка друг другу','Напишите друг другу по одной строчке, которую приятно будет прочесть в самый обычный вторник.',80,'text')
 add('date','Свидание без повода','Куда пойдём только вдвоём? Каждый предлагает идею, а в капсулу запишите обе.',80,'text')
 add('home','Подтвердите прибытие','Уже дома? Сделайте новое селфи вдвоём. Держите телефон под рукой, следующая точка пока зашифрована.',100)
 L.riddles.forEach(([t,d],i)=>add('q'+i,t,d,60,'quiz'))
}
const list=i=>stages[i][4].split(' '),done=id=>id in S.done||!!S.skips[id],files=id=>S.files[id]||[]
const route=()=>S.extra?[0,1,2,3,4,5,6]:[0,1,2,6]
function taskRow(id){let a=tasks[id];return row('task:'+id,done(id)?'check':a.type==='quiz'?'star':a.type,a.t,S.skips[id]?'Пропущено':done(id)?'Выполнено':a.type==='quiz'?'Загадка':a.type==='photo'?'Фотография':a.type==='video'?'Видео':'Вместе',S.skips[id]?'':id==='dog'&&!done(id)?'50 / 200':'+'+(S.done[id]||a.n))}
function trees(){let n=files('trees').length;return btn('task:trees',ico('tree')+'<span class="grow">Десять ёлок по пути<div class="track">'+Array.from({length:10},(_,i)=>'<i class="'+(i<n?'on':'')+'"></i>').join('')+'</div></span>'+n+' / 10 '+ico('next'),'strip')}
function banner(i,t,s){return '<div class="banner"><img src="'+photos[i]+'" alt=""><div>'+label(s)+'<h2>'+t+'</h2></div></div>'}
function cover(){return '<div class="cover">'+ornaments+label('Москва · свидание для двоих')+'<h1>Веселый<br>Новый год</h1><div class="arch"><img src="'+photos[4]+'" alt="Зимний поцелуй"><span class="seal">♡</span></div><div class="signature">'+L.names+'</div><p>'+L.intro+'</p>'+btn('start','Начать приключение '+ico('next'))+btn('audio',ico(S.music?'music':'mute')+' Музыка и звуки','small')+'</div>'}
function play(){
 if(S.finish)return end()
 if(S.puzzle&&S.stage===6)return banner(3,'Координаты получены','Дом')+btn('final','Вернуться к шифру')+btn('history','Все задания','outline')
 let i=S.stage,[title,loc,d,p]=stages[i],ids=list(i),arr=S.arrived[i],n=ids.filter(done).length
 return (i===6?'':trees())+banner(p,title,loc)+(arr?'<div class="row"><h3>Задания</h3><small>'+n+' из '+ids.length+'</small></div>'+group(ids.map(taskRow).join(''))+(n===ids.length?btn('next',i===6?'Получить координаты':'Открыть следующую точку '+ico('next')):''):'<p>'+d+'</p>'+btn('arrive',i===6?'Мы дома':'Я на месте')+(i===6?'':btn('map',ico('map')+' Посмотреть карту','outline')))+(i===6?'':'<br><br><h3>По пути</h3><small>Можно вернуться даже после финала</small>'+group(side.map(taskRow).join('')))+btn('history','Все открытые задания','outline')
}
function historyPage(){return head('Все задания')+group(side.map(taskRow).join(''))+route().filter(i=>S.arrived[i]).map(i=>'<h3>'+stages[i][0]+'</h3>'+group(list(i).map(taskRow).join(''))).join('')}
function mapPage(){
 let i=S.stage,place=stages[i],pt=place[5],link='https://yandex.ru/maps/213/moscow/?ll='+pt+'&z=16&pt='+pt+',pm2rdm'
 return head('Карта прогулки')+(pt?'<iframe title="Яндекс Карты" src="https://yandex.ru/map-widget/v1/?ll='+pt+'&z=15&pt='+pt+',pm2rdm"></iframe><p>'+place[1]+(i===0?' · метка у метро, кофейню выбираете сами':'')+'</p><a class="outline" href="'+link+'" rel="noopener" target="_blank">Открыть в Яндекс Картах ↗</a>':'<p>Домашний адрес остаётся вашим секретом.</p>')+group(route().map(j=>j===i||S.arrived[j]?row(j===i?'play':'history',j===i?'pin':'check',stages[j][0],stages[j][1]):'<div class="item">'+ico('lock')+'<span>Секретная точка</span></div>').join(''))+btn('history','Вернуться к заданиям','outline')
}
function shop(){return head('Желания','Обменяй звёзды на время вдвоём. Купленные желания останутся здесь и в капсуле.')+'<div class="note">'+balance()+' ✦ <small>на вашем счету</small></div>'+gifts.map(([n,v,d],i)=>'<div class="panel"><h3>'+n+'</h3><p>'+d+'</p>'+(S.bought.includes(i)?'<span class="gold">♡ Куплено · покажи Стёпе</span>':btn('buy:'+i,'Купить за '+v+' ✦','outline',balance()<v))+'</div>').join('')+'<small>Подсказки к загадкам можно открыть в самом задании.</small>'}
function hint(id,txt){return id in S.hints?'<div class="note">'+txt+'</div>':btn('hint:'+id,balance()>=30?'Подсказка за 30 ✦':'Подсказка от Стёпы бесплатно','outline')}
function field(id,desc){return '<textarea id="answer" placeholder="'+desc+'">'+esc(S.drafts?.[id]??S.answers[id])+'</textarea>'+btn('write:'+id,done(id)?'Сохранить изменения':'Записать в капсулу')}
let pick=0
function task(id){
 let a=tasks[id],q=a.type==='quiz'?L.riddles[Number(id.slice(1))]:null
 let h=label((done(id)?'✓ Уже пройдено':id==='dog'?'50 или 200 ✦':'+'+a.n+' ✦')+' · '+({quiz:'Загадка',photo:'Фото',video:'Видео',text:'Вместе'})[a.type])+head(a.t,a.d)
 if(a.pic!==undefined)h+='<img class="photo" src="'+photos[id==='repeat'?pick:a.pic]+'" alt="Ваше фото">'+(id==='repeat'?'<div class="row">'+btn('prevPic','‹ Назад','pill')+'<small>'+(pick+1)+' / 7</small>'+btn('nextPic','Дальше ›','pill')+'</div>':'')
 if(q)h+=done(id)?'<div class="note">'+esc(S.answers[id]||'Пропущено')+'<p>'+q[4]+'</p></div>':'<input id="answer" placeholder="Твой ответ">'+btn('solve:'+id,'Проверить ответ')+hint(id,q[3])
 else if(a.type==='text')h+=field(id,'Напишите здесь…')
 else{
 if(id==='dog')h+='<select id="dog"><option value="50">Другая собака · 50 ✦</option><option value="200" '+(S.done.dog===200?'selected':'')+'>Той-пудель · 200 ✦</option></select>'
 if(id==='trees')h+=trees().replace('data-a="task:trees"','disabled')
 if(id==='repeat'&&S.photoIndex!==undefined)h+='<small>В капсуле сохранён образец № '+(S.photoIndex+1)+'</small>'
 h+='<div id="media" class="grid"></div>'
 if(id!=='trees'||files(id).length<10)h+='<label class="pick">'+ico(a.type)+' '+(files(id).length&&id!=='trees'?'Заменить':id==='trees'?'Добавить ёлки':'Выбрать из галереи')+'<input type="file" id="file" hidden accept="'+(a.type==='video'?'video/*':'image/*')+'" '+(id==='trees'?'multiple':'')+'></label>'
 h+='<p class="small">Файлы остаются на устройстве. '+(a.type==='video'?'Для надёжного экспорта выбирай короткие ролики.':'')+'</p>'
 }
 return h+btn('back','К заданиям','outline')
}
function album(){
 let ids=Object.keys(S.files).filter(i=>files(i).length),count=ids.reduce((n,i)=>n+files(i).length,0)
 return head('Капсула времени','Сохраните этот день и откройте его вместе через год.')+banner(5,'Ваша история',count+' файлов · '+S.bought.length+' желаний')+btn('zip','Скачать всё в ZIP')+'<p class="small">В архиве будут ваши отчёты, ответы и желания. Скачайте до очистки данных браузера. Каждый файл можно сохранить отдельно.</p><div id="media" class="grid"></div>'+Object.entries(S.answers).map(([id,t])=>'<div class="note"><small>'+tasks[id].t+'</small><p>'+esc(t)+'</p></div>').join('')+btn('past','Старые фотографии · 7','outline')+btn('history','Все задания','outline')
}
let epoch=0
async function media(e){
 const box=$('#media');if(!box)return
 for(let id of page==='album'?Object.keys(S.files):[arg]){
 let a=tasks[id];for(let [n,key] of files(id).entries()){
 let blob=await get(key);if(e!==epoch)return
 if(!blob){box.insertAdjacentHTML('beforeend',row('task:'+id,'photo','Добавить заново',a.t));continue}
 let u=URL.createObjectURL(blob);urls.push(u)
 box.insertAdjacentHTML('beforeend','<div class="tile">'+(a.type==='video'?'<video playsinline controls preload="metadata" src="'+u+'"></video>':'<img loading="lazy" src="'+u+'" alt="'+a.t+'">')+'<small>'+a.t+(id==='trees'?' '+(n+1):'')+'</small><div class="row"><a href="'+u+'" download="'+filename(id,n,blob)+'">Скачать</a>'+(id==='trees'&&page==='task'?btn('remove:'+n,'Убрать',''):'')+'</div></div>')
 }}
}
const puzzle=[['КОФЕ',2,2],['ПОЦЕЛУЙ',1,1],['СНЕЖИНКА',7,6],['МОРОЗ',2,7],['ПОДАРОК',3,3],['ТЁПЛЫЙ',2,4],['РОДНОЙ',6,8],['ПЛЕЧО',2,5]]
function final(){
 return label('Точка зашифрована')+head('Остался один адрес','В навигаторе перепутались открытки. На каждой стоит время и число звёзд. Восстанови послание из двух слов, и ты узнаешь, где искать следующую подсказку.')+'<div class="grid">'+puzzle.map(([w,x,t])=>'<div class="tile"><small>00:0'+t+'</small><h3 style="font-size:18px;margin:6px 0">'+w+'</h3><span class="gold">'+'✦'.repeat(x)+'</span></div>').join('')+'</div><input id="answer" placeholder="Где искать?" autocomplete="off">'+btn('solve:final','Проверить адрес')+hint('final','От раннего времени к позднему. Звёзды подскажут номер буквы в слове. Считай слева с единицы. Пробел после третьей буквы.')
}
function end(){return banner(4,'С Новым годом, Алина!','Все точки пройдены')+'<div class="note">'+L.letter+'</div>'+btn('album','Открыть капсулу времени')+btn('shop','Исполнить желания','outline')+btn('history','Вернуться к заданиям','outline')}
function go(p,a=''){
 if(p==='task'&&page!=='task')from=page
 page=p;arg=a;epoch++;urls.forEach(u=>URL.revokeObjectURL(u));urls=[];dlg.close()
 let back={task:from,history:'play',past:'album',final:'play'}[p]
 let bar='<header>'+(back?btn(back,ico('back')+' Назад',''):btn('history',ico('text')+' Задания',''))+'<div class="flex">'+btn('shop',ico('star')+balance(),'pill')+btn('audio',ico(S.music?'music':'mute'),'round')+'</div></header>'
 main.innerHTML=(p==='cover'?'':bar)+({play,cover,history:historyPage,map:mapPage,shop,album,task:()=>task(a),final,past:()=>head('Семейный альбом')+photos.map(u=>'<img class="photo" src="'+u+'" alt="">').join('')})[p]()+footer
 nav.hidden=p==='cover'
 nav.innerHTML=[['play','heart','Игра'],['map','map','Карта'],['shop','gift','Желания'],['album','photo','Капсула']].map(([id,i,t])=>btn(id,ico(i)+t,(p===id||id==='play'&&!['map','shop','album','past'].includes(p))?'active':'')).join('')
 window.scrollTo(0,0);media(epoch).catch(()=>toast('Не удалось прочитать файл.'))
}
function dev(){
 modal('Разработка','<p>Переход сохранит отчёты и покупки.</p><select id="jump">'+stages.map(([t],i)=>'<option value="'+i+'" '+(S.stage===i?'selected':'')+'>'+t+(i>=3&&i<=5?' · доп.':'')+'</option>').join('')+'<option value="7">Домашняя загадка</option><option value="8">Финальное письмо</option></select>'+btn('jump','Перейти к этапу')+btn('undo','Отменить последний переход','outline',!S.undo)+btn('fast','Сразу к финальной загадке','outline')+'<p><label><input style="width:auto;min-height:auto" type="checkbox" id="extra" '+(S.extra?'checked':'')+'> Ещё 3 точки и 5 загадок</label></p><small>Цвета машин в родительном падеже</small>'+S.colors.map((c,i)=>'<input maxlength="24" id="color'+i+'" value="'+esc(c)+'">').join('')+btn('apply','Сохранить настройки')+'<p>Если выполнить задание невозможно</p><select id="skip">'+[...new Set([...side,...list(S.stage)])].map(id=>'<option value="'+id+'">'+(S.skips[id]?'Вернуть · ':'')+tasks[id].t+'</option>').join('')+'</select>'+btn('skip','Пропустить / вернуть','outline')+'<p>Ответы</p><small>'+L.riddles.map(q=>q[0]+' — '+q[2].split('|')[0]).join('<br>')+'<br>Финал — под ёлкой</small>')
}
function jump(n){
 S.undo={puzzle:S.puzzle,stage:S.stage,finish:S.finish,extra:S.extra,arrived:{...S.arrived},p:page==='final'?'final':'play'}
 if(n>=3&&n<6)S.extra=true
 S.puzzle=n===7;S.stage=Math.min(6,n);S.finish=n===8;S.started=true
 for(let i of route())if(i<=S.stage)S.arrived[i]=true
 save();go(n===7?'final':'play')
}
function audioPanel(){modal('Звук',btn('music','Музыка · '+(S.music?'вкл':'выкл'),'outline')+btn('fx','Звуки наград · '+(S.fx?'вкл':'выкл'),'outline'))}
const norm=v=>v.toLowerCase().replaceAll('ё','е').replace(/[^а-я0-9]+/g,' ').trim()
function award(id,v){S.done[id]=v;delete S.skips[id];save();win()}
function act(s){
 let [a,b]=s.split(':'),n=Number(b)
 if(a==='unlock')return unlock($('#key').value.trim())
 if(a==='close')return dlg.close()
 if(!ready)return
 sound()
 switch(a){
 case 'info':return modal('Сведения о сайте','<p>Веселый Новый год · 1.0</p><small>Фото и видео хранятся в этом браузере. Автоматическая проверка игровая. Карты используют интернет.</small>'+btn('login','Разработка','outline'))
 case 'login':return modal('Разработка','<input type="password" inputmode="numeric" id="pin" placeholder="Пароль">'+btn('enter','Войти'))
 case 'enter':if($('#pin').value==='1111')dev();else $('#pin').value='', $('#pin').placeholder='Неверный пароль';return
 case 'apply':S.extra=$('#extra').checked;if(!S.extra&&S.stage>=3&&S.stage<=5)S.stage=2;S.colors=S.colors.map((v,i)=>$('#color'+i).value.trim()||v);init();save();go(page,arg);return toast('Настройки сохранены')
 case 'skip':{let id=$('#skip').value;if(done(id)&&!S.skips[id])return dlg.close(),toast('Задание уже выполнено');S.skips[id]=!S.skips[id];save();return go('play')}
 case 'jump':return jump(+$('#jump').value)
 case 'fast':return jump(7)
 case 'undo':{let u=S.undo;S.puzzle=u.puzzle;S.stage=u.stage;S.finish=u.finish;S.arrived=u.arrived;S.extra=u.extra;delete S.undo;save();return go(u.p)}
 case 'audio':return audioPanel()
 case 'music':S.music=!S.music;save();sound();audioPanel();if($('header .round'))$('header .round').innerHTML=ico(S.music?'music':'mute');return
 case 'fx':S.fx=!S.fx;save();win();return audioPanel()
 case 'start':S.started=true;save();sound();return go('play')
 case 'arrive':S.arrived[S.stage]=true;save();return go('play')
 case 'next':if(!list(S.stage).every(done))return
 if(S.stage===6){S.puzzle=true;save();return go('final')}
 S.stage=route()[route().indexOf(S.stage)+1];save();win();return go('play')
 case 'back':return go(from)
 case 'prevPic':case 'nextPic':pick=(pick+(a==='nextPic'?1:6))%7;return go('task','repeat')
 case 'buy':return modal(gifts[n][0],'<p>'+gifts[n][2]+'</p>'+btn('confirm:'+n,'Обменять '+gifts[n][1]+' ✦'))
 case 'confirm':if(!S.bought.includes(n)&&balance()>=gifts[n][1]){S.bought.push(n);save();win()}return go('shop')
 case 'hint':{let v=$('#answer').value;if(!(b in S.hints))S.hints[b]=balance()>=30?30:0;save();go(page,arg);$('#answer').value=v;return}
 case 'solve':{
 let v=norm($('#answer').value)
 if(b==='final'&&v.replaceAll(' ','')==='поделкой'){win();return modal('Координаты найдены','<p>До цели несколько шагов. Загляни под ёлку. Когда найдёшь свой сюрприз, нажми кнопку.</p>'+btn('found','Я нашла!'))}
 if(b!=='final'&&L.riddles[+b.slice(1)][2].split('|').includes(v)){S.answers[b]=$('#answer').value.trim();award(b,60);return go('task',b)}
 return toast('Пока не сходится. Попробуй ещё раз ♡')}
 case 'found':S.finish=true;save();win();return go('play')
 case 'write':if(!$('#answer').value.trim())return toast('Добавь пару слов');S.answers[b]=$('#answer').value.trim();if(S.drafts)delete S.drafts[b];award(b,tasks[b].n);go(from);return toast('Записано в капсулу')
 case 'remove':return removeTree(n)
 case 'zip':return downloadAll()
 default:if(a==='task'&&b==='repeat')pick=S.photoIndex??0;return go(a,b)
 }}
document.addEventListener('click',async e=>{let b=e.target.closest('[data-a]');if(!b||busy)return;try{await act(b.dataset.a)}catch(err){console.error(err);dlg.close();toast('Не удалось сохранить. Проверь свободное место.')}})
document.addEventListener('input',e=>{if(e.target.tagName==='TEXTAREA'){S.drafts??={};S.drafts[arg]=e.target.value;save()}})
document.addEventListener('keydown',e=>{if(e.key==='Enter'&&e.target.tagName==='INPUT'){e.preventDefault();e.target.parentElement.querySelector('.primary')?.click()}})
document.addEventListener('play',e=>{if(e.target.tagName==='VIDEO')song.pause()},true)
document.addEventListener('pause',e=>{if(e.target.tagName==='VIDEO'&&document.visibilityState==='visible')sound()},true)
dlg.addEventListener('cancel',e=>{if(busy)e.preventDefault()})
async function removeTree(n){
 let id=files('trees')[n];if(!confirm('Убрать этот кадр из альбома?'))return
 if(S.done.trees&&balance()<150)return toast('Баллы уже потрачены. Для удаления нужно 150 звёзд.')
 await tx('readwrite',o=>o.delete(id));S.files.trees.splice(n,1);delete S.done.trees;save();go('task','trees')
}
document.addEventListener('change',async e=>{
 if(e.target.id!=='file'||busy)return
 const id=arg,a=tasks[id],multi=id==='trees',prev=files(id),arr=[...e.target.files],v=id==='dog'?+$('#dog').value:a.n
 if(!arr.length)return
 if(arr.length>(multi?10-prev.length:1))return toast('Выбери не больше '+(10-prev.length)+' фото')
 if(arr.some(f=>!f.size||!(f.type.startsWith(a.type==='video'?'video/':'image/')||(!f.type&&/\.(heic|mov|mp4|jpe?g)$/i.test(f.name)))))return toast('Проверь формат файла')
 if(id==='dog'&&S.done.dog>v&&balance()<150)return toast('Баллы за пуделя уже потрачены')
 busy=true
 modal('Проверяем отчёт','<p id="status">Принимаем файл…</p><progress style="width:100%"></progress>')
 try{
 let keys=arr.map((f,i)=>id+'-'+Date.now()+'-'+i)
 await tx('readwrite',o=>{arr.forEach((f,i)=>o.put(f.slice(0,f.size,f.type),keys[i]))})
 S.files[id]=multi?prev.concat(keys):keys
 if(id==='repeat')S.photoIndex=pick
 let gained=0
 if(!multi||files(id).length===10){gained=v-(S.done[id]||0);S.done[id]=v;delete S.skips[id]}
 save()
 if(!multi&&prev.length)await tx('readwrite',o=>prev.forEach(k=>o.delete(k)))
 $('#status').textContent='Проверяем праздничное настроение…'
 await new Promise(r=>setTimeout(r,5000));win();go('task',id);toast('Сохранено в капсуле'+(gained>0?' · +'+gained+' ✦':''))
 }catch(err){console.error(err);dlg.close();toast('Файл не сохранён. Проверь память или выбери файл поменьше.')}finally{busy=false}
})
if('serviceWorker'in navigator)navigator.serviceWorker.register('./sw.js').catch(()=>{})
const k=location.hash.slice(1)||localStorage.getItem(keyName)
if(location.hash)history.replaceState(null,'',location.pathname)
if(k)unlock(k).catch(e=>{console.error(e);gate('Проверь настройки браузера.')});else gate()
