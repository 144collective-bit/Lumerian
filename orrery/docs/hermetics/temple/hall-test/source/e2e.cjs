const {chromium}=require('playwright'),http=require('http'),fs=require('fs'),path=require('path');
const dir=path.join(__dirname,'site'),mt={'.html':'text/html','.js':'text/javascript','.json':'application/json','.webp':'image/webp'};
const srv=http.createServer((q,r)=>{const f=path.join(dir,q.url=='/'?'index.html':q.url.split('?')[0]);fs.readFile(f,(e,b)=>{r.writeHead(e?404:200,{'content-type':mt[path.extname(f)]||'application/octet-stream'});r.end(b)})}).listen(0);
const mode=process.argv[2]; const ok=(n,v,x='')=>console.log(mode,v?'PASS':'FAIL',n,x);
(async()=>{ const b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
 const vp={lesson:[390,780],small:[320,568],side:[780,360],desk:[960,600],calm:[390,780],broken:[390,780]}[mode]; const c=await b.newContext({viewport:{width:vp[0],height:vp[1]},hasTouch:true,reducedMotion:mode=='calm'?'reduce':'no-preference'}); const p=await c.newPage(); const errs=[]; p.on('pageerror',e=>errs.push(e.message)); p.on('console',m=>{if(m.type()=='error'&&!/ERR_FAILED/.test(m.text()))errs.push(m.text().slice(0,300))});
 await p.route(/fonts\.g/,r=>r.abort()); if(mode=='broken')await p.route(/w4\.webp/,r=>r.abort());
 await p.goto('http://localhost:'+srv.address().port); const S=()=>p.evaluate(()=>hall.state()),step=s=>p.evaluate(s=>{hall.step(s);hall.draw()},s); const near=t=>p.locator('.spot',{hasText:t}).first();
 if(mode=='broken'){ await p.waitForFunction(()=>document.querySelector('#lt').textContent.includes('could not')); ok('says so when a file is missing',1); await b.close();srv.close();return }
 await p.waitForFunction(()=>window.hall,null,{timeout:80000}); await step(1);
 const noScroll=await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth); ok('no sideways scroll',noScroll);
 const tap=async t=>{const q=await near(t).boundingBox(); await p.touchscreen.tap(q.x+q.width/2,q.y+22)};
 const fits=async n=>{await p.waitForTimeout(700); const r=await p.evaluate(()=>{const q=document.querySelector('#card').getBoundingClientRect();return[q.top,q.bottom,innerHeight]}); ok(n,r[0]>=0&&r[1]<=r[2]+1,r.map(Math.round).join())};
 await p.waitForTimeout(600); await tap('Walk to the pendulum'); ok('tap starts the walk',(await S()).walk||(await S()).at=='bell'); await step(9); ok('reaches pendulum',(await S()).at=='bell'); await fits('rhythm card fits'); await p.screenshot({path:`e_${mode}1.png`});
 if(mode=='lesson'){ const q=await near('Push').boundingBox(),x=q.x+q.width/2,y=q.y+22; await p.mouse.move(x,y);await p.mouse.down();await p.mouse.move(x+70,y,{steps:6}); const a=(await S()).a; ok('dragging moves the pendulum',Math.abs(a)>.03,a.toFixed(3)); await p.mouse.up(); await step(1);}
 else await p.getByRole('button',{name:'Give it a push'}).click();
 ok('push starts it',(await S()).phase=='watch'); let mx=0; for(let i=0;i<30;i++){await p.evaluate(()=>hall.step(.1));mx=Math.max(mx,Math.abs((await S()).a))} ok('swings',mx>.03&&mx<.3,mx.toFixed(3)); await step(24); let s=await S(); ok('star finishes, question comes',s.star>6.9&&s.phase=='ask'); await fits('question fits'); await p.screenshot({path:`e_${mode}2.png`});
 await p.getByRole('button',{name:/A stone/}).click(); ok('wrong answer helps',(await p.locator('#hint').textContent()).startsWith('A still stone')&&!(await S()).learned);
 await p.getByRole('button',{name:/The tide/}).click(); ok('right answer learns',(await S()).learned); await fits('answered card fits'); await p.getByRole('button',{name:'Walk to Thoth'}).last().click(); await step(14); s=await S(); ok('Thoth wakes, signs lit',s.at=='thoth'&&s.signs>.99); await fits('Thoth card fits'); await p.screenshot({path:`e_${mode}3.png`});
 await p.getByRole('button',{name:'Start again'}).click(); await step(12); s=await S(); ok('start again resets',s.at=='bell'&&!s.learned&&s.star<.05&&s.signs<.05,JSON.stringify(s)); ok('no errors',!errs.length,errs.join('|'));
 await b.close();srv.close()})().catch(e=>{console.log(mode,'FAIL crash',e.message.slice(0,400));process.exit(1)});
