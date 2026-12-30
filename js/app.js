{
const $=(s,r=document)=>r.querySelector(s),$$=(s,r=document)=>[...r.querySelectorAll(s)];
const root=document.documentElement,calm=matchMedia('(prefers-reduced-motion:reduce)').matches;
const isDark=()=>root.dataset.theme?root.dataset.theme==='dark':matchMedia('(prefers-color-scheme:dark)').matches;
const css=n=>getComputedStyle(root).getPropertyValue(n).trim();
const redraw=[];

// theme and menu
$('#theme').onclick=()=>{const t=isDark()?'light':'dark';root.dataset.theme=t;try{localStorage.setItem('theme',t)}catch{}redraw.forEach(f=>f())};
matchMedia('(prefers-color-scheme:dark)').addEventListener('change',()=>redraw.forEach(f=>f()));
const mb=$('#menubtn'),menu=$('#menu'),setMenu=o=>{menu.hidden=!o;mb.setAttribute('aria-expanded',o)};
mb.onclick=()=>{setMenu(menu.hidden);if(!menu.hidden)$('a',menu).focus({preventScroll:true})};
addEventListener('keydown',e=>{if(e.key==='Escape'&&!menu.hidden){setMenu(false);mb.focus()}
  if(!menu.hidden&&/^Arrow(Down|Up)$/.test(e.key)){const a=$$('a',menu),i=a.indexOf(document.activeElement);e.preventDefault();a[(i+(e.key==='ArrowDown'?1:-1)+a.length)%a.length].focus()}});
addEventListener('pointerdown',e=>{if(!menu.hidden&&!e.target.closest('#menu,#menubtn'))setMenu(false)});

// single-file version: one page visible at a time, chosen by the address hash
const pages=$$('[data-page]');
if(pages.length>1){
  const show=()=>{const id=location.hash.slice(1),p=pages.find(x=>x.dataset.page===id)||pages[0];
    if(id==='main')return;
    pages.forEach(x=>x.hidden=x!==p);document.title=p.dataset.title;setMenu(false);
    $$('#menu a').forEach(a=>a.getAttribute('href')==='#'+(p.dataset.nav||p.dataset.page)?a.setAttribute('aria-current','page'):a.removeAttribute('aria-current'));
    scrollTo(0,0);dispatchEvent(new Event('resize'))};
  addEventListener('hashchange',show);show();
}

// displacement field behind the coloured bands: the pointer pushes the vectors, as motion does in an image pair
$$('canvas.flow').forEach(c=>{
  const g=c.getContext('2d');let w=0,h=0,mx=-999,my=-999,vx=0,vy=0,on=true,col;
  const size=()=>{const r=c.getBoundingClientRect(),d=Math.min(devicePixelRatio||1,2);if(!r.width)return;w=r.width;h=r.height;c.width=w*d;c.height=h*d;g.setTransform(d,0,0,d,0,0);col=css('--accent');draw(performance.now())};
  const draw=t=>{t/=1000;g.clearRect(0,0,w,h);g.strokeStyle=col;g.lineCap='round';g.lineWidth=1.3;const s=w<600?26:34;
    for(let y=s/2;y<h;y+=s)for(let x=s/2;x<w;x+=s){
      const a=Math.sin(x/210+t*.22)+Math.cos(y/170-t*.17),b=Math.cos(x/250-t*.13)-Math.sin(y/190+t*.2);
      const dx=x-mx,dy=y-my,k=Math.exp(-(dx*dx+dy*dy)/16000);
      const u=a*5+k*vx,v=b*5+k*vy,m=Math.hypot(u,v);g.globalAlpha=Math.min(.12+m*.022,.6);
      g.beginPath();g.moveTo(x-u/2,y-v/2);g.lineTo(x+u/2,y+v/2);g.stroke();
      g.beginPath();g.arc(x+u/2,y+v/2,1.7,0,7);g.fillStyle=col;g.fill()}};
  let last=0;const loop=t=>{if(on&&w&&t-last>40){last=t;vx*=.93;vy*=.93;draw(t)}requestAnimationFrame(loop)};
  c.parentElement.addEventListener('pointermove',e=>{const r=c.getBoundingClientRect(),x=e.clientX-r.left,y=e.clientY-r.top;if(mx>-900){const q=v=>Math.max(-34,Math.min(34,v));vx=q(vx+(x-mx)*.9);vy=q(vy+(y-my)*.9)}mx=x;my=y});
  new IntersectionObserver(e=>on=e[0].isIntersecting).observe(c);
  new ResizeObserver(size).observe(c);redraw.push(size);size();if(!calm)requestAnimationFrame(loop)});

// bars: rows [name, value, label, highlighted]
const bars=(el,rows)=>{const top=Math.max(...rows.map(r=>r[1]));el.innerHTML=rows.map(r=>`<div class="${r[3]?'hot':''}"><span>${r[0]}</span><i style="--v:0">${r[2]}</i></div>`).join('');
  const go=()=>$$('i',el).forEach((i,n)=>i.style.setProperty('--v',rows[n][1]/top));calm?go():requestAnimationFrame(()=>requestAnimationFrame(go))};
const seg=(box,fn)=>{const b=$$('button',box);b.forEach((x,i)=>x.onclick=()=>{b.forEach(y=>y.setAttribute('aria-pressed',y===x));fn(i)});fn(0)};

// glomeruli: five training runs
const runs=$('#runs');if(runs){const R=[
 [.738,'A U-Net written by hand, trained on 48 images with a constant learning rate.'],
 [.884,'A cosine learning rate over 120 epochs. The largest single gain.'],
 [.922,'Stronger augmentation, to make 48 images go further.'],
 [.946,'A ResNet34 encoder pretrained on ImageNet.'],
 [.944,'Two learning rates, small for the encoder and larger for the decoder. I kept this run: the score is level with run 4, but its validation loss is about four times lower (0.103 against 0.440).']];
 seg($('#runs .seg'),k=>{bars($('.bars',runs),R.map((r,i)=>['Run '+(i+1),r[0],r[0].toFixed(3),i===k]));$('.read',runs).textContent=R[k][1]})}

// faces: autoencoder against VAE
const vae=$('#vae');if(vae)seg($('.seg',vae),k=>{$$('img',vae).forEach((im,i)=>im.hidden=i!==k);$('.read',vae).textContent=k?'The VAE was trained so that its codes follow the same law as the random numbers. The decoder recognises them and draws faces.':'The plain autoencoder gives grey texture. Its real codes sit about 28 units from the origin, so these random numbers land where it never learned anything.'});

// fungi: methods against the baseline
const fun=$('#fungi');if(fun)bars($('.bars',fun),[['Water alone (baseline)',1.019,'1.019'],['PLS',.872,'0.872'],['Ridge',.851,'0.851'],['PCR',.837,'0.837'],['Lasso',.825,'0.825'],['Stepwise (BIC)',.789,'0.789',1]]);

// covid
const cov=$('#covid');if(cov){const C=[['United States',20219878],['India',10286709],['Brazil',7681032],['Russia',3127347],['France',2677660],['United Kingdom',2496187],['Italy',2107166],['Spain',1928265],['Germany',1719737],['Colombia',1642775]],
 D=[['Peru',2834.17],['San Marino',1696.87],['Belgium',1692.41],['United Kingdom',1425.04],['North Macedonia',1348.51],['Slovenia',1282.81],['Italy',1247.65],['Bosnia and Herzegovina',1227.51],['Bulgaria',1156.52],['Moldova',1132.77]];
 const both=['United Kingdom','Italy'];
 seg($('.seg',cov),k=>{const S=k?D:C;bars($('.bars',cov),S.map(r=>[r[0],r[1],k?Math.round(r[1]).toLocaleString('en-US'):(r[1]/1e6).toFixed(1)+' M',both.includes(r[0])]));
  $('.read',cov).textContent=k?'Deaths per million inhabitants. The ranking changes almost completely: the United States drops to 16th.':'Confirmed cases by 31 December 2020, in millions. Only the two highlighted countries are in both top tens.'})}

// Poitiers: 74 August maxima and the fitted GEV law
const heat=$('#heat');if(heat){const T=[27.0, 33.0, 35.0, 33.8, 33.0, 35.9, 32.2, 30.0, 31.4, 28.4, 36.7, 32.7, 27.0, 33.6, 29.2, 31.6, 30.2, 29.8, 33.5, 33.2, 32.7, 31.1, 33.9, 36.8, 37.5, 31.1, 27.0, 29.2, 29.2, 32.3, 32.4, 28.2, 30.7, 31.5, 29.1, 32.5, 35.1, 31.2, 30.6, 37.5, 34.2, 34.4, 33.0, 35.0, 34.3, 31.9, 34.5, 37.2, 32.7, 35.3, 36.3, 31.6, 39.6, 33.5, 33.4, 27.6, 33.3, 32.6, 35.2, 34.1, 33.1, 38.0, 33.3, 26.3, 34.7, 36.2, 35.5, 36.1, 35.8, 39.4, 32.2, 37.3, 37.2, 35.9],Y=1951,mu=32.09,sg=3.12,ga=-.3474,sv=$('svg',heat),R=$('#years');
 const lev=n=>mu+sg/ga*((-Math.log(1-1/n))**-ga-1);
 const draw=()=>{const W=sv.clientWidth;if(!W)return;const H=W<520?300:360,l=38,r=8,b=30,t=14,n=Math.round(10**(+R.value)),q=lev(n);
  const x=i=>l+(W-l-r)*i/(T.length-1),y=v=>t+(H-t-b)*(42-v)/17;sv.setAttribute('viewBox',`0 0 ${W} ${H}`);sv.style.height=H+'px';
  let s='';for(const v of[26,30,34,38])s+=`<path d="M${l} ${y(v)}H${W-r}" stroke="var(--line)"/><text x="0" y="${y(v)+5}" fill="var(--soft)">${v} °C</text>`;
  for(const a of(W<520?[1960,1990,2020]:[1960,1980,2000,2020]))s+=`<text x="${x(a-Y)}" y="${H-6}" text-anchor="middle" fill="var(--soft)">${a}</text>`;
  s+=`<path d="M${l} ${y(41.07)}H${W-r}" stroke="var(--blue)" stroke-width="2" stroke-dasharray="3 5"/><text x="${l+6}" y="${y(41.07)-7+24}" fill="var(--blue)" font-weight="600">Estimated ceiling, 41.07 °C</text>`;
  s+=`<path d="${T.map((v,i)=>(i?'L':'M')+x(i)+' '+y(v)).join('')}" fill="none" stroke="var(--mute)"/>`;
  s+=T.map((v,i)=>`<circle cx="${x(i)}" cy="${y(v)}" r="${v>=q?6:3.6}" fill="var(${v>=q?'--accent':'--soft'})"><title>August ${Y+i}: ${v} °C</title></circle>`).join('');
  s+=`<path d="M${l} ${y(q)}H${W-r}" stroke="var(--accent)" stroke-width="2.5"/>`;sv.innerHTML=s;
  const over=T.filter(v=>v>=q).length;$('#yearsv').textContent=n+' years';
  $('.read',heat).textContent=`Expected about once every ${n} years: ${q.toFixed(1)} °C. Observed at or above that level: ${over} of the 74 years.`};
 R.oninput=draw;const ro=new ResizeObserver(draw);ro.observe(sv);addEventListener('resize',draw);draw()}

// Horn and Schunck optical flow, computed live on a synthetic square
const of=$('#flowdemo');if(of){const N=48,M=N*N,id=(x,y)=>Math.max(0,Math.min(N-1,y))*N+Math.max(0,Math.min(N-1,x));
 const [A,B,E]=$$('canvas',of),sh=$('#shift'),al=$('#alpha'),btn=$('#runflow');let I,J,u,v,it=0,go=0;
 const square=d=>{const a=new Float32Array(M),s=e=>1/(1+Math.exp(-e*1.4));for(let y=0;y<N;y++)for(let x=0;x<N;x++)a[y*N+x]=s(x-14-d)*s(30+d-x)*s(y-14-d/2)*s(30+d/2-y);return a};
 const warp=()=>{const o=new Float32Array(M);for(let y=0;y<N;y++)for(let x=0;x<N;x++){const i=y*N+x,X=x+u[i],Y=y+v[i],a=Math.floor(X),b=Math.floor(Y),p=X-a,q=Y-b;o[i]=(1-q)*((1-p)*J[id(a,b)]+p*J[id(a+1,b)])+q*((1-p)*J[id(a,b+1)]+p*J[id(a+1,b+1)])}return o};
 const mse=a=>a.reduce((s,z,i)=>s+(z-I[i])**2,0)/M;
 const step=k=>{const a2=(+al.value)**2;for(;k--;it++){const U=u.slice(),V=v.slice();for(let y=0;y<N;y++)for(let x=0;x<N;x++){const i=y*N+x;
   const ub=(U[id(x-1,y)]+U[id(x+1,y)]+U[id(x,y-1)]+U[id(x,y+1)])/4,vb=(V[id(x-1,y)]+V[id(x+1,y)]+V[id(x,y-1)]+V[id(x,y+1)])/4;
   const gx=(I[id(x+1,y)]-I[id(x-1,y)]+J[id(x+1,y)]-J[id(x-1,y)])/4,gy=(I[id(x,y+1)]-I[id(x,y-1)]+J[id(x,y+1)]-J[id(x,y-1)])/4,gt=J[i]-I[i];
   const c=(gx*ub+gy*vb+gt)/(a2+gx*gx+gy*gy);u[i]=ub-gx*c;v[i]=vb-gy*c}}};
 const paint=(c,a,f)=>{const P=336;c.width=c.height=P;const g=c.getContext('2d'),t=document.createElement('canvas');t.width=t.height=N;const h=t.getContext('2d'),m=h.createImageData(N,N);a.forEach((z,i)=>{const q=f?128+z*127:z*225+12;m.data.set([q,q,q,255],i*4)});h.putImageData(m,0,0);g.imageSmoothingEnabled=false;g.drawImage(t,0,0,P,P);return g};
 const show=()=>{const g=paint(A,I),k=336/N;g.strokeStyle='#ff5f9a';g.fillStyle='#ff5f9a';g.lineWidth=2;for(let y=2;y<N;y+=4)for(let x=2;x<N;x+=4){const i=y*N+x;if(Math.hypot(u[i],v[i])<.15)continue;const X=(x+.5)*k,Y=(y+.5)*k;g.beginPath();g.moveTo(X,Y);g.lineTo(X+u[i]*k,Y+v[i]*k);g.stroke();g.beginPath();g.arc(X+u[i]*k,Y+v[i]*k,2.6,0,7);g.fill()}
  paint(B,J);const w=warp();paint(E,w.map((z,i)=>z-I[i]),1);const m0=mse(J),m1=mse(w),d=100*(1-m1/m0);
  $('.read',of).textContent=`${it} iterations. Mismatch between the two images: ${d>=0?'down':'up'} ${Math.abs(d).toFixed(0)}%.`};
 const reset=()=>{$('#shiftv').textContent=sh.value+' pixels';$('#alphav').textContent=al.value;I=square(0);J=square(+sh.value);u=new Float32Array(M);v=new Float32Array(M);it=0};
 const run=()=>{const me=++go;reset();show();if(calm){step(400);show();return}const f=()=>{if(me!==go)return;step(it<40?2:12);show();if(it<400)requestAnimationFrame(f)};requestAnimationFrame(f)};
 btn.onclick=run;sh.oninput=al.oninput=run;run()}

// copy e-mail
const cp=$('#copy');if(cp)cp.onclick=async()=>{try{await navigator.clipboard.writeText(cp.dataset.v);cp.textContent='Copied'}catch{cp.textContent='Select the address above to copy it'}setTimeout(()=>cp.textContent='Copy address',2200)};
}
