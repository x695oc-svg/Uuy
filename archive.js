function filename(id,n,b){let ext=({'image/jpeg':'jpg','image/png':'png','image/heic':'heic','image/heif':'heif','video/quicktime':'mov','video/mp4':'mp4','video/webm':'webm','image/webp':'webp'})[b.type]||b.type.split('/')[1]?.replace(/[^a-z0-9]/gi,'')||'bin'
return id+'-'+(n+1)+'.'+ext}
const table=Uint32Array.from({length:256},(_,c)=>{for(let i=0;i<8;i++)c=c&1?0xedb88320^(c>>>1):c>>>1;return c})
async function makeZip(entries){
 const enc=new TextEncoder(),parts=[],central=[]
 let pos=0,cs=0
 function pack(...nums){let a=[];for(let [n,v] of nums)for(let i=0;i<n;i++)a.push(v>>>(8*i)&255);return new Uint8Array(a)}
 const w=x=>[2,x],d=x=>[4,x],today=new Date(),date=(today.getFullYear()-1980)*512+(today.getMonth()+1)*32+today.getDate()
 for(let [name,b] of entries){
 if(!b||pos+b.size+1024>0xffffffff)throw Error('size')
 let crc=0xffffffff
 for(let p=0;p<b.size;p+=1048576){let data=new Uint8Array(await b.slice(p,p+1048576).arrayBuffer());for(let x of data)crc=table[(crc^x)&255]^(crc>>>8)}
 let nm=enc.encode(name),common=[w(20),w(2048),w(0),w(0),w(date),d(crc^0xffffffff),d(b.size),d(b.size),w(nm.length),w(0)]
 let h=pack(d(0x04034b50),...common),c=pack(d(0x02014b50),w(20),...common,w(0),w(0),w(0),d(0),d(pos))
 parts.push(h,nm,b);central.push(c,nm);pos+=h.length+nm.length+b.size;cs+=c.length+nm.length
 }
 return new Blob([...parts,...central,pack(d(0x06054b50),w(0),w(0),w(entries.length),w(entries.length),d(cs),d(pos),w(0))],{type:'application/zip'})
}
async function downloadAll(){
 busy=true;modal('Собираем капсулу','<p>Оставь окно открытым до завершения.</p><progress></progress>')
 try{
 let entries=[],lines=[L.names,'Веселый Новый год','',...Object.entries(S.answers).map(([id,t])=>tasks[id].t+'\n'+t+'\n'),'Наши желания',...S.bought.map(n=>gifts[n][0]),'','Наши кадры']
 for(let [id,keys] of Object.entries(S.files))for(let [n,key] of keys.entries()){
 let blob=await get(key);if(!blob)throw Error('missing');let name=filename(id,n,blob);entries.push([name,blob]);lines.push(name+' — '+tasks[id].t)
 }
 if(S.photoIndex!==undefined)entries.push(['then.jpg',await (await fetch(photos[S.photoIndex])).blob()])
 entries.push(['memories.txt',new Blob(['\ufeff'+lines.join('\r\n')])])
 let z=await makeZip(entries),url=URL.createObjectURL(z);urls.push(url)
 modal('Капсула готова','<p>'+entries.length+' файлов · '+(z.size/1048576).toFixed(2)+' МБ</p><a class="primary" href="'+url+'" download="Our-Winter.zip">Сохранить ZIP</a><p class="small">Храните этот архив у себя. Для чтения его содержимого ключ не нужен.</p>')
 }catch{modal('Архив не собран','<p>Проверь, что все кадры доступны. Большие видео можно скачать отдельно в капсуле.</p>')}finally{busy=false}
}
