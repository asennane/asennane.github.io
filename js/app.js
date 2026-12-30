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

// gradient descent behind the coloured bands: short strokes point downhill on a loss surface, and dots follow them
// to a minimum. The pointer digs a small valley of its own.
$$('canvas.flow').forEach(c=>{
  const g=c.getContext('2d');let w=0,h=0,mx=-999,my=-999,dig=0,on=true,col,dots=[];
  const slope=(x,y,t)=>{let u=Math.sin(x/150+t*.05)+.6*Math.sin((x+y)/210),v=Math.sin(y/120-t*.04)+.6*Math.sin((x+y)/210);
    const dx=mx-x,dy=my-y,k=dig*Math.exp(-(dx*dx+dy*dy)/22000)/45;return[u+dx*k,v+dy*k]};
  const seed=()=>({x:Math.random()*w,y:Math.random()*h,p:[],n:0});
  const step=(d,t)=>{const[u,v]=slope(d.x,d.y,t);d.p.push([d.x,d.y]);if(d.p.length>46)d.p.shift();d.x+=u*1.5;d.y+=v*1.5;d.n++;return Math.hypot(u,v)>.07&&d.n<420&&d.x>-20&&d.y>-20&&d.x<w+20&&d.y<h+20};
  const size=()=>{const r=c.getBoundingClientRect(),d=Math.min(devicePixelRatio||1,2);if(!r.width)return;w=r.width;h=r.height;c.width=w*d;c.height=h*d;g.setTransform(d,0,0,d,0,0);col=css('--accent');
    dots=Array.from({length:Math.max(6,Math.round(w*h/42000))},seed);dots.forEach(q=>{for(let i=0;i<40;i++)step(q,0)});draw(performance.now(),true)};
  const draw=(t,still)=>{t/=1000;g.clearRect(0,0,w,h);g.strokeStyle=g.fillStyle=col;g.lineCap='round';g.lineWidth=1.2;const s=w<600?26:34;
    for(let y=s/2;y<h;y+=s)for(let x=s/2;x<w;x+=s){const[u,v]=slope(x,y,t),m=Math.hypot(u,v)||1,l=3+Math.min(m,2)*4;g.globalAlpha=.1+Math.min(m,2)*.09;
      g.beginPath();g.moveTo(x-u/m*l,y-v/m*l);g.lineTo(x+u/m*l,y+v/m*l);g.stroke()}
    g.lineWidth=2;dots.forEach((q,i)=>{if(!still&&!step(q,t)){dots[i]=seed();return}
      for(let k=1;k<q.p.length;k++){g.globalAlpha=.42*k/q.p.length;g.beginPath();g.moveTo(...q.p[k-1]);g.lineTo(...q.p[k]);g.stroke()}
      g.globalAlpha=.7;g.beginPath();g.arc(q.x,q.y,3.2,0,7);g.fill()})};
  let last=0;const loop=t=>{if(on&&w&&t-last>40){last=t;dig*=.985;draw(t)}requestAnimationFrame(loop)};
  c.parentElement.addEventListener('pointermove',e=>{const r=c.getBoundingClientRect();mx=e.clientX-r.left;my=e.clientY-r.top;dig=1});
  new IntersectionObserver(e=>on=e[0].isIntersecting).observe(c);
  new ResizeObserver(size).observe(c);redraw.push(size);size();if(!calm)requestAnimationFrame(loop)});

// bars: rows [name, value, label, highlighted]
const bars=(el,rows)=>{const top=Math.max(...rows.map(r=>r[1]));el.innerHTML=rows.map(r=>`<div class="${r[3]?'hot':''}"><span>${r[0]}</span><i style="--v:0">${r[2]}</i></div>`).join('');
  const go=()=>$$('i',el).forEach((i,n)=>i.style.setProperty('--v',rows[n][1]/top));calm?go():requestAnimationFrame(()=>requestAnimationFrame(go))};
const seg=(box,fn,at=0)=>{const b=$$('button',box);b.forEach((x,i)=>x.onclick=()=>{b.forEach(y=>y.setAttribute('aria-pressed',y===x));fn(i)});b[at].click()};

// glomeruli: five training runs
const runs=$('#runs');if(runs){const R=[
 [.738,'A U-Net written by hand, trained on 48 images with a constant learning rate.'],
 [.884,'A cosine learning rate over 120 epochs. The largest single gain.'],
 [.922,'Stronger augmentation, to make 48 images go further.'],
 [.946,'A ResNet34 encoder pretrained on ImageNet.'],
 [.944,'Two learning rates, small for the encoder and larger for the decoder. I kept this run: the score is level with run 4, but its validation loss is about four times lower (0.103 against 0.440).']];
 seg($('#runs .seg'),k=>{bars($('.bars',runs),R.map((r,i)=>['Run '+(i+1),r[0],r[0].toFixed(3),i===k]));$('.read',runs).textContent=R[k][1]})}

// faces: autoencoder against VAE
$$('.vae').forEach(vae=>seg($('.seg',vae),k=>{$$('img',vae).forEach((im,i)=>im.hidden=i!==k);$('.read',vae).textContent=k?'The VAE was trained so that its codes follow the same law as the random numbers. The decoder recognises them and draws faces.':'The plain autoencoder gives grey texture. Its real codes sit about 28 units from the origin, so these random numbers land where it never learned anything.'},1));

// fungi: methods against the baseline
const fun=$('#fungi');if(fun)bars($('.bars',fun),[['Water alone (baseline)',1.019,'1.019'],['PLS',.872,'0.872'],['Ridge',.851,'0.851'],['PCR',.837,'0.837'],['Lasso',.825,'0.825'],['Stepwise (BIC)',.789,'0.789',1]]);

// covid
const cov=$('#covid');if(cov){const C=[['United States',20219878],['India',10286709],['Brazil',7681032],['Russia',3127347],['France',2677660],['United Kingdom',2496187],['Italy',2107166],['Spain',1928265],['Germany',1719737],['Colombia',1642775]],
 D=[["Peru", 2834.17], ["San Marino", 1696.87], ["Belgium", 1692.41], ["United Kingdom", 1424.95], ["Slovenia", 1282.81], ["Italy", 1247.65], ["Bosnia and Herzegovina", 1227.51], ["Bulgaria", 1156.52], ["Moldova", 1132.77], ["Montenegro", 1088.43]],G=[["Afghanistan",56.0,-6.26],["Albania",416.2,-5.38],["Algeria",62.6,-5.9],["Andorra",1085.6,-13.2],["Angola",12.1,-4.94],["Antigua and Barbuda",54.4,-22.04],["Argentina",956.9,-7.9],["Armenia",953.2,-14.8],["Australia",35.4,-2.29],["Austria",839.5,-8.07],["Azerbaijan",261.7,-6.68],["Bahamas",429.4,-19.25],["Bahrain",239.1,-7.96],["Bangladesh",45.5,-4.43],["Barbados",24.8,-15.71],["Belarus",151.8,-2.12],["Belgium",1692.4,-7.24],["Belize",634.6,-18.17],["Benin",3.4,-3.02],["Bhutan",0.0,-15.97],["Bolivia",775.6,-10.95],["Bosnia and Herzegovina",1227.5,-5.9],["Botswana",17.8,-11.76],["Brazil",934.9,-4.5],["Bulgaria",1156.5,-7.0],["Burkina Faso",4.0,-3.88],["Burundi",0.2,-1.49],["Cambodia",0.0,-11.49],["Cameroon",17.1,-3.22],["Canada",413.8,-6.95],["Central African Republic",12.5,-2.2],["Chad",6.0,-5.8],["Chile",857.4,-6.78],["China",3.5,-3.73],["Colombia",853.5,-10.37],["Comoros",12.5,0.38],["Congo (Brazzaville)",18.8,-7.39],["Congo (Kinshasa)",6.2,-2.65],["Costa Rica",434.0,-6.69],["Croatia",1001.5,-11.41],["Cuba",13.1,-10.79],["Cyprus",92.1,-9.1],["Denmark",222.6,-3.49],["Djibouti",55.2,-4.34],["Dominica",0.0,-19.65],["Dominican Republic",219.3,-12.82],["Ecuador",799.8,-9.41],["Egypt",69.8,-2.0],["El Salvador",212.8,-10.33],["Equatorial Guinea",50.1,0.69],["Estonia",172.2,-6.61],["Ethiopia",16.2,-2.3],["Fiji",2.2,-16.46],["Finland",107.1,-3.84],["France",957.9,-9.47],["Gabon",27.6,-5.76],["Gambia",49.3,-5.63],["Georgia",672.9,-11.67],["Germany",397.7,-5.08],["Ghana",10.5,-5.99],["Greece",452.2,-11.47],["Grenada",0.0,-14.43],["Guatemala",277.3,-5.8],["Guinea",6.1,-0.91],["Guinea-Bissau",22.4,-3.44],["Guyana",203.1,38.13],["Haiti",21.0,-1.58],["Honduras",309.3,-11.52],["Hungary",986.2,-9.42],["Iceland",79.1,-8.8],["India",106.2,-9.65],["Indonesia",80.6,-7.08],["Iran",629.5,6.4],["Iraq",304.2,-17.55],["Ireland",443.9,2.12],["Israel",360.8,-5.73],["Italy",1247.7,-9.3],["Jamaica",106.7,-10.81],["Japan",27.7,-3.77],["Jordan",352.9,-2.85],["Kazakhstan",141.1,-7.0],["Kenya",32.0,-5.39],["South Korea",17.7,-2.95],["Kosovo",744.1,-10.1],["Kuwait",212.3,-7.08],["Latvia",334.1,-4.14],["Lebanon",257.4,-14.48],["Lesotho",22.8,-6.74],["Liberia",16.1,-0.52],["Libya",209.8,-18.26],["Lithuania",640.5,-4.63],["Luxembourg",785.2,-3.26],["Madagascar",9.0,-11.55],["Malawi",9.7,-4.92],["Malaysia",13.9,-9.87],["Maldives",95.6,-39.83],["Mali",12.4,-6.17],["Malta",424.8,-7.44],["Marshall Islands",0.0,-13.23],["Mauritania",75.4,-3.5],["Mauritius",7.9,-17.44],["Mexico",992.2,-7.96],["Moldova",1132.8,-11.83],["Monaco",78.8,-20.36],["Mongolia",0.3,-10.16],["Montenegro",1088.4,-19.37],["Morocco",201.9,-10.07],["Mozambique",5.4,-3.54],["Namibia",75.1,-7.26],["Nepal",64.1,-9.03],["Netherlands",660.8,-6.17],["New Zealand",5.1,-2.62],["Nicaragua",25.1,0.66],["Niger",4.4,-2.39],["Nigeria",6.0,-4.0],["Norway",81.0,-2.4],["Oman",331.5,-2.25],["Pakistan",43.3,-3.77],["Panama",936.8,-20.92],["Papua New Guinea",0.9,-7.65],["Paraguay",342.5,-0.42],["Peru",2834.2,-13.17],["Philippines",82.5,-15.64],["Poland",761.1,-6.62],["Portugal",670.7,-10.95],["Qatar",87.7,-4.25],["Romania",818.4,-7.6],["Russia",387.4,-4.85],["Rwanda",7.0,-12.82],["Samoa",0.0,-7.56],["San Marino",1696.9,-8.71],["Saudi Arabia",197.2,-5.46],["Senegal",24.4,-3.27],["Serbia",465.4,-5.7],["Seychelles",0.0,-17.25],["Sierra Leone",9.6,-6.76],["Singapore",5.1,-5.12],["Slovenia",1282.8,-7.59],["Solomon Islands",0.0,-5.13],["South Africa",470.1,-6.43],["Spain",1073.4,-12.9],["Sri Lanka",9.3,-4.4],["Sudan",31.4,-1.45],["Suriname",199.2,-17.14],["Sweden",842.9,-4.55],["Switzerland",911.4,-3.28],["Tajikistan",9.2,-3.0],["Tanzania",0.3,-3.81],["Thailand",0.9,-8.16],["Timor-Leste",0.0,8.55],["Togo",7.8,-2.93],["Trinidad and Tobago",92.9,-9.37],["Tunisia",390.5,-10.6],["United States",1057.4,-4.75],["Uganda",5.6,-3.49],["Ukraine",431.5,-6.95],["United Arab Emirates",71.2,-6.07],["United Kingdom",1425.0,-11.92],["Uruguay",53.3,-8.29],["Uzbekistan",18.3,-5.22],["Vanuatu",0.0,-8.23],["West Bank and Gaza",291.5,-12.68],["Zambia",20.4,-4.23],["Zimbabwe",23.4,-1.48]];
 const both=['United Kingdom','Italy'];
 const sv=$('svg',cov),bx=$('.bars',cov);
 const scatter=()=>{const W=sv.clientWidth;if(!W)return;const H=W<520?320:380,l=46,b=46,x=v=>l+(W-l-10)*v/3000,y=v=>12+(H-b-12)*(40-v)/80;sv.setAttribute('viewBox',`0 0 ${W} ${H}`);sv.style.height=H+'px';
  sv.innerHTML=[-40,-20,0,20,40].map(v=>`<path d="M${l} ${y(v)}H${W-10}" stroke="var(${v?'--line':'--soft'})"/><text x="0" y="${y(v)+5}" fill="var(--soft)">${v>0?'+':''}${String(v).replace('-','−')}</text>`).join('')+[0,1000,2000,3000].map(v=>`<text x="${x(v)}" y="${H-26}" text-anchor="${v===3000?'end':'middle'}" fill="var(--soft)">${v.toLocaleString('en-US')}</text>`).join('')+`<text x="${W-10}" y="${H-6}" text-anchor="end" fill="var(--soft)">Deaths per million</text>`
   +G.map(r=>`<circle cx="${x(r[1])}" cy="${y(r[2])}" r="4.5" fill="var(--accent)" fill-opacity=".55"><title>${r[0]}: ${Math.round(r[1])} deaths per million, growth ${r[2]>0?'+':''}${r[2].toFixed(1)} points</title></circle>`).join('')
   +G.filter(r=>r[0]==='Peru').map(r=>`<text x="${x(r[1])}" y="${y(r[2])+22}" text-anchor="middle" fill="var(--ink)" font-weight="600">${r[0]}</text>`).join('')};
 new ResizeObserver(scatter).observe(sv);
 seg($('.seg',cov),k=>{sv.toggleAttribute('hidden',k!==2);bx.hidden=k===2;if(k<2){const S=k?D:C;bars(bx,S.map(r=>[r[0],r[1],k?Math.round(r[1]).toLocaleString('en-US'):(r[1]/1e6).toFixed(1)+' M',both.includes(r[0])]))}else scatter();
  $('.read',cov).textContent=['Confirmed cases by 31 December 2020, in millions. Only the two highlighted countries are in both top tens.','Deaths per million inhabitants. The ranking changes almost completely: the United States drops to 13th.','Change in GDP growth from 2019 to 2020, in percentage points. Growth was lower in 157 of 164 countries. The link with deaths is weak: rank correlation of −0.24.'][k]})}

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
const cp=$('#copy');if(cp)cp.onclick=async()=>{try{await navigator.clipboard.writeText(cp.dataset.v);cp.textContent='Copied'}catch{cp.textContent='Select the address above to copy it'}setTimeout(()=>cp.textContent='Copy e-mail',2200)};
}
