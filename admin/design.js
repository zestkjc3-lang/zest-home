// 디자인 만들기 — 템플릿을 골라 글자 · 사진 · 도형을 끌어서 고치고 그림(PNG/JPG)으로 만든다.
//  · 혼자 열면(admin/design.html) 내려받기만, 관리자 화면 안(iframe)에서 열면 「홈페이지에 넣기」로 그림을 돌려준다
//      디자인 → 관리자: {type:'zest-design-done', url, name} · {type:'zest-design-close'}
//  · doc = {v, name, w, h, bg:{fill,img,dim}, items:[{id, t:'text|image|shape|icon', x,y,w,h, rot, op, lock, …}]} — 좌표는 종이 픽셀, x·y 는 돌리기 전 왼쪽 위
//      사진(image): cut = 배경 지우는 정도(없으면 그대로) · flip = 좌우 뒤집기 · who = 선생님 자리(src 가 비면 사람 그림자) / 글자: slot = name|role|line|bio (선생님을 고르면 채워짐)
//  · 저장: 고칠 때마다 이 브라우저(IndexedDB)에. 화면과 내보내는 그림을 같은 함수(draw)로 그려 둘이 다르지 않다.
(function(){
  var Z=window.ZestDesign,$=function(i){return document.getElementById(i);};
  var Q=new URLSearchParams(location.search),HOST=window.parent!==window&&Q.get('host')==='1',WANT=Q.get('for')||'';
  var FONTS=Z.FONTS,ICONS={};Z.ICONS.forEach(function(i){ICONS[i[0]]=i;});
  var UI={prev:'m12 19-7-7 7-7M19 12H5',undo:'M9 14 4 9l5-5M4 9h10.5a5.5 5.5 0 0 1 0 11H11',redo:'m15 14 5-5-5-5M20 9H9.5a5.5 5.5 0 0 0 0 11H13',down:'M12 15V3M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4M7 10l5 5 5-5',
    tpl:'M3 3h18v7H3zM3 14h9v7H3zM16 14h5v7h-5z',text:'M4 7V4h16v3M9 20h6M12 4v16',photo:'M3 5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2zM21 15l-5-5L5 21M7 9a2 2 0 1 0 4 0a2 2 0 1 0-4 0',
    shape:'M3 14h8v7H3zM12 3l5 7H7zM14 17.5a3.5 3.5 0 1 0 7 0a3.5 3.5 0 1 0-7 0',bg:'M3 3h18v18H3zM3 12 12 3M3 21 21 3M12 21l9-9',who:'M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2M8 7a4 4 0 1 0 8 0a4 4 0 1 0-8 0',cut:'M3 6a3 3 0 1 0 6 0a3 3 0 1 0-6 0M3 18a3 3 0 1 0 6 0a3 3 0 1 0-6 0M20 4 8.1 15.9M14.5 14.5 20 20M8.1 8.1 12 12',flip:'M12 3v18M8 7l-5 10h5zM16 7l5 10h-5z',mine:'M3 6a2 2 0 0 1 2-2h4l2 3h8a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z',
    left:'M21 5H3M15 12H3M17 19H3',center:'M21 5H3M17 12H7M19 19H5',right:'M21 5H3M21 12H9M21 19H7',copy:'M8 8h13v13H8zM4 16H3V3h13v1',del:'M3 6h18M19 6v15H5V6M8 6V3h8v3M10 11v6M14 11v6',
    lock:'M4 11h16v10H4zM8 11V7a4 4 0 0 1 8 0v4',fwd:'M12 19V5M5 12l7-7 7 7',back:'M12 5v14M19 12l-7 7-7-7',midx:'M12 2v20M5 7h14M8 17h8',midy:'M2 12h20M7 5v14M17 8v8'};
  function icon(n){return '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="'+UI[n]+'"/></svg>';}
  [].forEach.call(document.querySelectorAll('[data-i]'),function(b){b.insertAdjacentHTML('afterbegin',icon(b.getAttribute('data-i')));});
  function el(tag,o,kids){var n=document.createElement(tag);Object.keys(o||{}).forEach(function(k){if(k==='text')n.textContent=o[k];else if(k==='html')n.innerHTML=o[k];else if(k==='on')Object.keys(o.on).forEach(function(e){n.addEventListener(e,o.on[e]);});else n.setAttribute(k,o[k]);});(kids||[]).forEach(function(c){if(c)n.appendChild(c);});return n;}
  function btn(label,fn,o){o=o||{};var b=el('button',Object.assign({type:'button',on:{click:fn}},o.a));if(o.i)b.innerHTML=icon(o.i);if(label)b.appendChild(document.createTextNode(label));if(o.t){b.title=o.t;b.setAttribute('aria-label',o.t);}return b;}
  function clone(o){return JSON.parse(JSON.stringify(o));}
  function clamp(v,a,b){return Math.min(b,Math.max(a,v));}
  var toastT;function toast(t){$('toast').textContent=t;$('toast').classList.remove('hidden');clearTimeout(toastT);toastT=setTimeout(function(){$('toast').classList.add('hidden');},3800);}

  // ---------- 그리기 ----------
  var IMG={};   // 주소 → {im, ok, p}
  function image(src){
    if(IMG[src])return IMG[src];
    var r=IMG[src]={im:new Image(),ok:false};
    r.p=new Promise(function(done){r.im.onload=function(){r.ok=true;done();};r.im.onerror=function(){r.bad=true;done();};});
    if(src)r.im.src=src;else{r.bad=true;r.p=Promise.resolve();}return r;
  }
  // ---------- 배경 지우기(누끼) ----------
  // 위 · 왼쪽 · 오른쪽 가장자리에서 이어진 배경색만 지운다(흰 셔츠처럼 안쪽의 같은 색은 남는다). 원본은 그대로 두고 그릴 때 쓴다.
  //  돌려주는 값 {ok, c:지운 그림(빈 둘레는 잘라 냄), box:원본에서의 자리, a:투명도}
  var CUT=16,CUTS={},cutKeys=[];
  function cutOf(src,tol){
    var key=tol+'|'+src;if(CUTS[key])return CUTS[key];
    var r=image(src);if(!r.ok)return null;
    if(cutKeys.length>30)delete CUTS[cutKeys.shift()];
    cutKeys.push(key);return CUTS[key]=cutout(r.im,tol);
  }
  function cutout(im,tol){
    var W=im.naturalWidth,H=im.naturalHeight,c=document.createElement('canvas'),x=c.getContext('2d',{willReadFrequently:true}),N=W*H,i,k,q;c.width=W;c.height=H;x.drawImage(im,0,0);
    var data=x.getImageData(0,0,W,H),d=data.data,edge=[],clear=0;
    for(i=0;i<W;i++)edge.push(i);for(i=1;i<H*.4;i++)edge.push(i*W,i*W+W-1);
    edge.forEach(function(p){if(d[p*4+3]<20)clear++;});
    if(clear<edge.length*.3){   // 이미 배경이 없는 그림이면 둘레만 자른다
      var B=[0,1,2].map(function(n){var v=edge.map(function(p){return d[p*4+n];}).sort(function(a,b){return a-b;});return v[v.length>>1];});
      var far=function(p){p*=4;return Math.max(Math.abs(d[p]-B[0]),Math.abs(d[p+1]-B[1]),Math.abs(d[p+2]-B[2]));};
      if(edge.filter(function(p){return far(p)<=Math.max(tol,24);}).length<edge.length*.6)return {ok:false};
      // lay: 1 = 배경, 2~12 = 배경에서 몇 칸 안쪽인지, 0 = 더 안쪽
      var lay=new Uint8Array(N),Qe=new Int32Array(N),n=0,h=0,push=function(p){if(!lay[p]&&far(p)<=tol){lay[p]=1;Qe[n++]=p;}};
      for(i=0;i<W;i++)push(i);for(i=0;i<H;i++){push(i*W);push(i*W+W-1);}
      while(h<n){q=Qe[h++];k=q%W;if(k)push(q-1);if(k<W-1)push(q+1);if(q>=W)push(q-W);if(q<N-W)push(q+W);}
      if(n<N*.03||n>N*.97)return {ok:false};
      // 머리카락 · 팔 사이에 갇힌 배경: 바깥 배경 가까이 있고 둘레가 어두운 작은 조각만 더 지운다
      var seen=new Uint8Array(N),R0=Math.round(W*.06),hole=new Int32Array(N),white=new Uint8Array(N),bits=[],shirt=false,m,g0;   // white = 남겨 둔 흰 옷과 그 둘레
      for(i=0;i<N;i++){
        if(lay[i]||seen[i]||far(i)>tol)continue;
        m=1;g0=0;var rim=0,rn=0,close=false;hole[0]=i;seen[i]=1;
        while(g0<m){q=hole[g0++];k=q%W;
          if(!close)close=[[-1,k],[1,W-1-k],[-W,(q-k)/W]].some(function(v){for(var e=1;e<=Math.min(R0,v[1]);e++)if(lay[q+v[0]*e]===1)return true;return false;});
          [k?q-1:-1,k<W-1?q+1:-1,q-W,q<N-W?q+W:-1].forEach(function(t){if(t<0||seen[t]||lay[t])return;var f=far(t);if(f<=tol){seen[t]=1;hole[m++]=t;}else{for(var z=t,e=0,mx=0;e<9&&z>=0&&z<N;e++,z+=t-q)mx=Math.max(mx,far(z));rim+=mx;rn++;}});}
        if(m>N*.01)shirt=true;
        if(m>3)bits.push([hole.slice(0,m),close&&m<N*.0025&&rn&&rim/rn>70]);
      }
      // 큰 흰 덩어리가 있으면 흰 옷을 입은 사진이라, 작은 조각도 옷일 수 있어 그대로 둔다
      bits.forEach(function(v){v[0].forEach(function(t){
        if(v[1]&&!shirt){lay[t]=1;Qe[n++]=t;}
        else if(v[0].length>30)for(var y=-3;y<=3;y++)for(var z=-3;z<=3;z++){q=t+y*W+z;if(q>=0&&q<N)white[q]=1;}});});
      var near4=function(p,fn){var m=p%W;if(m)fn(p-1);if(m<W-1)fn(p+1);if(p>=W)fn(p-W);if(p<N-W)fn(p+W);};
      var rings=[],from=Qe.subarray(0,n);
      for(k=2;k<=12;k++){var ring=[];from.forEach(function(p){near4(p,function(t){if(!lay[t]){lay[t]=k;ring.push(t);}});});rings.push(ring);from=ring;}
      // 경계 몇 칸은 안쪽 색을 기준으로 섞인 배경색을 덜어 내 흰 테가 남지 않게 한다
      var F=new Map();
      for(k=6;k>=2;k--)rings[k-2].forEach(function(p){
        var s=[0,0,0],m=0;near4(p,function(t){if(lay[t]===k+1||(k===6&&!lay[t])){var f=F.get(t)||[d[t*4],d[t*4+1],d[t*4+2]];s[0]+=f[0];s[1]+=f[1];s[2]+=f[2];m++;}});
        F.set(p,m?[s[0]/m,s[1]/m,s[2]/m]:[d[p*4],d[p*4+1],d[p*4+2]]);});
      // 머리카락: 배경색과 짙은 색 사이의 잿빛은 비치는 머리카락이다 — 둘레에서 가장 짙은 색으로 보고 그만큼 투명하게(살색 · 옷 색은 그 사이에 있지 않아 남는다)
      var hair=[],E=9;
      rings.forEach(function(g){g.forEach(function(p){
        if(white[p]||far(p)>170)return;var px=p%W,py=(p-px)/W,best=0,bt=-1,a,b;
        for(b=Math.max(0,py-E);b<=Math.min(H-1,py+E);b+=2)for(a=Math.max(0,px-E);a<=Math.min(W-1,px+E);a+=2){var f=far(b*W+a);if(f>best){best=f;bt=b*W+a;}}
        if(best<150)return;var o=p*4,z=bt*4,u=0,v=0,e=0,j,t;
        for(j=0;j<3;j++){t=d[z+j]-B[j];u+=(d[o+j]-B[j])*t;v+=t*t;}u=clamp(u/v,0,1);
        for(j=0;j<3;j++)e=Math.max(e,Math.abs(d[o+j]-B[j]-u*(d[z+j]-B[j])));
        if(e<16&&u<.85)hair.push([p,d[z],d[z+1],d[z+2],u]);});});
      var thin=new Uint8Array(N);
      hair.forEach(function(q){thin[q[0]]=1;});
      for(k=2;k<=4;k++)rings[k-2].forEach(function(p){
        if(thin[p])return;
        var f=F.get(p),o=p*4,u=0,v=0,j;for(j=0;j<3;j++){u+=(d[o+j]-B[j])*(f[j]-B[j]);v+=(f[j]-B[j])*(f[j]-B[j]);}
        var a=v<900?1:clamp(u/v,0,1);if(k===2)a=Math.min(a,.75);if(a>=.98)return;
        for(j=0;j<3;j++)d[o+j]=a<.1?f[j]:clamp((d[o+j]-(1-a)*B[j])/a,0,255);d[o+3]=Math.round(d[o+3]*a);});
      hair.forEach(function(q){var o=q[0]*4;d[o]=q[1];d[o+1]=q[2];d[o+2]=q[3];d[o+3]=Math.round(255*q[4]);});
      for(i=0;i<n;i++)d[Qe[i]*4+3]=0;
      // 사람에게서 떨어져 떠 있는 작은 부스러기는 버린다
      seen=new Uint8Array(N);
      for(i=0;i<N;i++){
        if(seen[i]||d[i*4+3]<90)continue;m=1;g0=0;hole[0]=i;seen[i]=1;
        while(g0<m)near4(hole[g0++],function(t){if(!seen[t]&&d[t*4+3]>=90){seen[t]=1;hole[m++]=t;}});
        if(m<N*.002)for(k=0;k<m;k++)d[hole[k]*4+3]=0;
      }
      x.putImageData(data,0,0);
    }
    var l=W,t=H,R=-1,b=-1;for(i=0;i<N;i++)if(d[i*4+3]>24){k=i%W;q=(i-k)/W;if(k<l)l=k;if(k>R)R=k;if(q<t)t=q;if(q>b)b=q;}
    if(R<l)return {ok:false};
    var w=R-l+1,g=b-t+1,o=document.createElement('canvas');o.width=w;o.height=g;o.getContext('2d').drawImage(c,-l,-t);
    var A=new Uint8Array(w*g);for(q=0;q<g;q++)for(k=0;k<w;k++)A[q*w+k]=d[((q+t)*W+k+l)*4+3];
    return {ok:true,c:o,a:A,box:{x:l,y:t,w:w,h:g},tint:{}};
  }
  // 사람 모양 그대로 한 색으로 칠한 그림(테두리용)
  function tint(cu,color){
    if(cu.tint[color])return cu.tint[color];var c=document.createElement('canvas'),x=c.getContext('2d');c.width=cu.c.width;c.height=cu.c.height;
    x.drawImage(cu.c,0,0);x.globalCompositeOperation='source-in';x.fillStyle=color;x.fillRect(0,0,c.width,c.height);return cu.tint[color]=c;
  }
  function cutNow(it){var c=it.cut&&it.src?cutOf(it.src,it.cut):null;return c&&c.ok?c:null;}
  function standing(it){return !!it.cut&&(it.k||'rect')==='rect';}   // 네모 틀 없이 사람만 서 있는 사진
  // 보이는 자리는 그대로 두고, 바탕 그림의 범위만 A → B 로 바꾼다(지우기 켜기 · 끄기 · 정도 바꾸기)
  function reframe(it,A,B){
    if(!standing(it)&&(it.k||'rect')!=='rect'){delete it.fx;delete it.fy;delete it.z;return;}
    var s=Math.max(it.w/A.w,it.h/A.h)*(it.z||1),w=it.w/s,h=it.h/s,x=A.x+(A.w-w)*(it.fx==null?.5:it.fx),y=A.y+(A.h-h)*(it.fy==null?.5:it.fy);
    var side=function(v,a,b,f){return Math.abs(v-a)<1.5?b:f(v,b);},l=side(x,A.x,B.x,Math.max),r=side(x+w,A.x+A.w,B.x+B.w,Math.min),t=side(y,A.y,B.y,Math.max),b=side(y+h,A.y+A.h,B.y+B.h,Math.min);
    if(r-l<8||b-t<8){l=B.x;r=B.x+B.w;t=B.y;b=B.y+B.h;}
    var dx=((l+r)/2-x-w/2)*s*(it.flip?-1:1),dy=((t+b)/2-y-h/2)*s,m=mid(it),c=rot({x:m.x+dx,y:m.y+dy},m,it.rot||0);
    it.w=(r-l)*s;it.h=(b-t)*s;it.x=c.x-it.w/2;it.y=c.y-it.h/2;
    it.z=Math.max(1,s/Math.max(it.w/B.w,it.h/B.h));it.fx=B.w-(r-l)<1?.5:clamp((l-B.x)/(B.w-r+l),0,1);it.fy=B.h-(b-t)<1?.5:clamp((t-B.y)/(B.h-b+t),0,1);
  }
  var CUTFAIL='배경이 한 가지 색이 아니라서 지우지 못했어요. 흰 벽처럼 배경이 깨끗한 사진을 써 주세요.';
  function setCut(it,tol){
    var r=image(it.src);if(!r.ok)return false;
    var full={x:0,y:0,w:r.im.naturalWidth,h:r.im.naturalHeight},was=cutNow(it),to=tol?cutOf(it.src,tol):null;if(tol&&!to.ok)return false;
    if(tol)it.cut=tol;else delete it.cut;
    reframe(it,was?was.box:full,to?to.box:full);return true;
  }
  // 사진만 바꾸기 — 배경을 지운 사진은 키와 발밑 자리를 지키고 너비만 새 사진에 맞춘다
  function swap(it,u){
    return image(u).p.then(function(){
      if(!image(u).ok){toast('사진을 열지 못했어요.');return false;}
      it.src=u;delete it.fx;delete it.fy;delete it.z;
      if(it.cut){var c=cutOf(u,it.cut);if(!c.ok){delete it.cut;toast(CUTFAIL);c={box:{w:image(u).im.naturalWidth,h:image(u).im.naturalHeight}};}
        if((it.k||'rect')==='rect'){var w=it.h*c.box.w/c.box.h;it.x+=(it.w-w)/2;it.w=w;}}
      return true;});
  }
  function fontCss(it){var f=FONTS[it.font]||FONTS[0];return f[2]+' '+it.size+'px '+f[1];}
  // 그리기 전에 필요한 글꼴·사진을 부른다
  function ready(doc){
    var jobs=[],seen={};
    if(doc.bg.img)jobs.push(image(doc.bg.img).p);
    doc.items.forEach(function(it){
      if(it.t==='image')jobs.push(image(it.src).p);
      if(it.t==='text'){var k=it.font+'|'+it.text;if(!seen[k]){seen[k]=1;var f=FONTS[it.font]||FONTS[0];jobs.push(document.fonts.load(f[2]+' 40px '+f[1],it.text||'가').catch(function(){}));}}
    });
    return Promise.all(jobs);
  }
  function paintOf(ctx,f,w,h){
    if(typeof f==='string')return f;
    var a=(f.a==null?90:f.a)*Math.PI/180,r=Math.abs(w/2*Math.cos(a))+Math.abs(h/2*Math.sin(a)),dx=Math.cos(a)*r,dy=Math.sin(a)*r;
    var g=ctx.createLinearGradient(-dx,-dy,dx,dy);f.g.forEach(function(c,i){g.addColorStop(i/(f.g.length-1),c);});return g;
  }
  function cssFill(f){return typeof f==='string'?f:'linear-gradient('+((f.a==null?90:f.a)+90)+'deg,'+f.g.join(',')+')';}
  var mctx=document.createElement('canvas').getContext('2d');
  function widthOf(s,it){var ls=(it.ls||0)*it.size;return mctx.measureText(s).width+(ls?ls*Math.max(0,Array.from(s).length-1):0);}
  // 상자 너비에 맞춰 낱말 단위로 줄을 바꾸고 상자 높이를 정한다(낱말이 너무 길면 글자 단위)
  function wrap(it){
    mctx.font=fontCss(it);var out=[];
    String(it.text).split('\n').forEach(function(line){
      var cur='';
      line.split(/(\s+)/).forEach(function(word){
        if(widthOf((cur+word).replace(/\s+$/,''),it)<=it.w+.5){cur+=word;return;}
        if(cur.trim()){out.push(cur.replace(/\s+$/,''));cur='';if(!word.trim())return;}
        Array.from(word).forEach(function(c){if(cur&&widthOf(cur+c,it)>it.w){out.push(cur);cur='';}cur+=c;});
      });
      out.push(cur.replace(/\s+$/,''));
    });
    it.h=Math.max(1,out.length)*it.size*(it.lh||1.3);return out;
  }
  function shapePath(k,w,h,rad){
    var p=new Path2D(),x=-w/2,y=-h/2,i,a,r;
    function poly(q){q.forEach(function(c,n){p[n?'lineTo':'moveTo'](x+c[0]*w,y+c[1]*h);});p.closePath();}
    if(k==='ellipse')p.ellipse(0,0,w/2,h/2,0,0,Math.PI*2);
    else if(k==='tri')poly([[.5,0],[1,1],[0,1]]);
    else if(k==='diamond')poly([[.5,0],[1,.5],[.5,1],[0,.5]]);
    else if(k==='hexa')poly([[.25,0],[.75,0],[1,.5],[.75,1],[.25,1],[0,.5]]);
    else if(k==='slant')poly([[Math.min(.3,.25*h/w),0],[1,0],[1-Math.min(.3,.25*h/w),1],[0,1]]);
    else if(k==='ribbon'){var c=Math.min(.2,.4*h/w);poly([[0,0],[1,0],[1-c,.5],[1,1],[0,1],[c,.5]]);}
    else if(k==='arrow')poly([[0,.28],[.6,.28],[.6,0],[1,.5],[.6,1],[.6,.72],[0,.72]]);
    else if(k==='bubble'){rr(p,x,y,w,h*.82,Math.min(w,h)*.16);p.moveTo(x+w*.2,y+h*.8);p.lineTo(x+w*.24,y+h);p.lineTo(x+w*.42,y+h*.8);p.closePath();}
    else if(k==='star'||k==='burst'){var n=k==='star'?5:16,inr=k==='star'?.42:.86;for(i=0;i<n*2;i++){a=-Math.PI/2+i*Math.PI/n;r=i%2?inr:1;p[i?'lineTo':'moveTo'](Math.cos(a)*r*w/2,Math.sin(a)*r*h/2);}p.closePath();}
    else rr(p,x,y,w,h,Math.min(rad||0,w/2,h/2));
    return p;
  }
  function rr(p,x,y,w,h,r){p.moveTo(x+r,y);p.arcTo(x+w,y,x+w,y+h,r);p.arcTo(x+w,y+h,x,y+h,r);p.arcTo(x,y+h,x,y,r);p.arcTo(x,y,x+w,y,r);p.closePath();}
  function cover(ctx,im,w,h,fx,fy,z){
    var iw=im.naturalWidth||im.width,ih=im.naturalHeight||im.height,s=Math.max(w/iw,h/ih)*(z||1),sw=w/s,sh=h/s;
    ctx.drawImage(im,(iw-sw)*(fx==null?.5:fx),(ih-sh)*(fy==null?.5:fy),sw,sh,-w/2,-h/2,w,h);
  }
  // 아직 선생님을 고르지 않은 자리
  function nobody(ctx,it){
    var w=it.w,h=it.h,p=new Path2D(),u=Math.min(w,h*.85);ctx.shadowColor='transparent';
    p.ellipse(0,-h*.24,u*.2,u*.25,0,0,Math.PI*2);p.moveTo(-u*.46,h/2);p.bezierCurveTo(-u*.46,h*.12,-u*.3,h*.08,0,h*.08);p.bezierCurveTo(u*.3,h*.08,u*.46,h*.12,u*.46,h/2);p.closePath();
    ctx.fillStyle='#c9c4b6';ctx.fill(p);ctx.fillStyle='#4a463b';ctx.textAlign='center';ctx.textBaseline='middle';ctx.font='700 '+u*.062+'px Pretendard, sans-serif';ctx.fillText('눌러서 선생님 고르기',0,h*.3);
  }
  function drawItem(ctx,it,S){
    if(it.t==='text')var lines=wrap(it);
    ctx.save();ctx.translate(it.x+it.w/2,it.y+it.h/2);ctx.rotate((it.rot||0)*Math.PI/180);ctx.globalAlpha=it.op==null?1:it.op;
    if(it.sh){ctx.shadowColor='rgba(0,0,0,.4)';ctx.shadowBlur=(it.t==='text'?it.size*.16:24)*S;ctx.shadowOffsetY=(it.t==='text'?it.size*.05:8)*S;}
    function plain(){ctx.shadowColor='transparent';}
    if(it.t==='text'){
      ctx.font=fontCss(it);ctx.textBaseline='middle';ctx.lineJoin='round';
      var lh=it.size*(it.lh||1.3),ls=(it.ls||0)*it.size,fill=paintOf(ctx,it.fill,it.w,it.h);
      var each=function(fn){lines.forEach(function(s,i){
        var tw=widthOf(s,it),x=it.al==='center'?-tw/2:it.al==='right'?it.w/2-tw:-it.w/2,y=-it.h/2+lh*(i+.5)+it.size*.04;
        if(!ls){fn(s,x,y);return;}
        Array.from(s).forEach(function(c){fn(c,x,y);x+=ctx.measureText(c).width+ls;});
      });};
      mctx.font=ctx.font;
      if(it.st){ctx.strokeStyle=it.st;ctx.lineWidth=it.size*(it.sw||.12);each(function(s,x,y){ctx.strokeText(s,x,y);});plain();}
      ctx.fillStyle=fill;each(function(s,x,y){ctx.fillText(s,x,y);});
    }else if(it.t==='image'){
      if(it.who&&!it.src){nobody(ctx,it);ctx.restore();return;}
      var r=image(it.src),cu=cutNow(it),pic=cu?cu.c:r.im,p=shapePath(it.k||'rect',it.w,it.h,it.r);
      if(it.flip)ctx.scale(-1,1);
      if(cu&&standing(it)){
        var show=function(g){cover(ctx,g,it.w,it.h,it.fx,it.fy,it.z);};
        if(it.sh||!it.st)show(pic);
        if(it.st){plain();var tc=tint(cu,it.st),e=it.sw||10;for(var n=0;n<32;n++){ctx.save();ctx.translate(Math.cos(n*Math.PI/16)*e,Math.sin(n*Math.PI/16)*e);show(tc);ctx.restore();}show(pic);}
        ctx.restore();return;
      }
      if(it.sh&&cu)plain();else if(it.sh){ctx.fillStyle='#fff';ctx.fill(p);plain();}
      ctx.save();ctx.clip(p);
      if(r.ok)cover(ctx,pic,it.w,it.h,it.fx,it.fy,it.z);else{ctx.fillStyle='#ddd6c6';ctx.fill(p);}
      ctx.restore();
      if(it.st){ctx.strokeStyle=it.st;ctx.lineWidth=it.sw||6;ctx.stroke(p);}
    }else if(it.t==='shape'){
      var q=shapePath(it.k,it.w,it.h,it.r);
      if(it.fill&&it.fill!=='none'){ctx.fillStyle=paintOf(ctx,it.fill,it.w,it.h);ctx.fill(q);if(it.st)plain();}
      if(it.st){ctx.strokeStyle=it.st;ctx.lineWidth=it.sw||4;ctx.lineJoin='round';ctx.stroke(q);}
    }else if(it.t==='icon'&&ICONS[it.k]){
      ctx.strokeStyle=paintOf(ctx,it.fill,it.w,it.h);
      var path=new Path2D(),m=new DOMMatrix().translate(-it.w/2,-it.h/2).scale(it.w/24,it.h/24);path.addPath(new Path2D(ICONS[it.k][2]),m);
      ctx.lineWidth=(it.sw||2)*it.w/24;ctx.lineCap=ctx.lineJoin='round';ctx.stroke(path);
    }
    ctx.restore();
  }
  function draw(ctx,doc,S,skip){
    ctx.setTransform(S,0,0,S,0,0);ctx.clearRect(0,0,doc.w,doc.h);
    ctx.save();ctx.translate(doc.w/2,doc.h/2);ctx.fillStyle=paintOf(ctx,doc.bg.fill||'#fff',doc.w,doc.h);ctx.fillRect(-doc.w/2,-doc.h/2,doc.w,doc.h);
    if(doc.bg.img){var r=image(doc.bg.img);if(r.ok)cover(ctx,r.im,doc.w,doc.h,doc.bg.fx,doc.bg.fy);if(doc.bg.dim){ctx.fillStyle='rgba(0,0,0,'+doc.bg.dim+')';ctx.fillRect(-doc.w/2,-doc.h/2,doc.w,doc.h);}}
    ctx.restore();
    doc.items.forEach(function(it){if(!skip||it.id!==skip)drawItem(ctx,it,S);});
  }
  function render(doc,width){
    var c=document.createElement('canvas'),S=width/doc.w;c.width=Math.round(width);c.height=Math.round(doc.h*S);
    return ready(doc).then(function(){draw(c.getContext('2d'),doc,S);return c;});
  }

  // ---------- 상태 · 되돌리기 · 저장 ----------
  var doc,docId=null,sel=[],hist=[],at=0,zoom=1,scale=1,drag=null,guides=[],hover=null,editing=null,clip=[],typeT=0,raf=0,tabNow='tpl';
  var cv=$('cv'),ov=$('ov'),stage=$('stage');
  var pics=[];   // 되돌리기 기록에는 사진 대신 번호만
  function pack(d){return JSON.stringify(d,function(k,v){if((k==='src'||k==='img')&&typeof v==='string'&&v.indexOf('data:')===0){var i=pics.indexOf(v);if(i<0)i=pics.push(v)-1;return 'pic:'+i;}
    return v&&v.t==='text'?Object.assign({},v,{h:0}):v;});}   // 글자 높이는 그릴 때마다 다시 재므로 기록에서 뺀다(글꼴이 늦게 오면 고친 것처럼 보인다)
  function unpack(s){var d=JSON.parse(s,function(k,v){return (k==='src'||k==='img')&&/^pic:\d+$/.test(v)?pics[+v.slice(4)]:v;});d.items.forEach(function(i){if(i.t==='text')wrap(i);});return d;}
  function newId(){return 'i'+Date.now().toString(36)+Math.random().toString(36).slice(2,6);}
  function find(id){return doc.items.filter(function(i){return i.id===id;})[0];}
  function picked(){return sel.map(find).filter(Boolean);}
  function free(){return picked().filter(function(i){return !i.lock;});}
  function commit(){
    clearTimeout(typeT);var s=pack(doc);
    if(s!==hist[at]){hist=hist.slice(0,at+1);hist.push(s);if(hist.length>100)hist.shift();at=hist.length-1;keep();}
    sync();
  }
  function later(){paint();clearTimeout(typeT);typeT=setTimeout(commit,500);}
  function go(d){
    stopEdit();commit();if(!hist[at+d])return;at+=d;var w=doc.w,h=doc.h;doc=unpack(hist[at]);
    sel=sel.filter(find);$('name').value=doc.name||'';keep();if(w!==doc.w||h!==doc.h)fit();sync();
  }
  function open(d,id){
    stopEdit();if(doc&&docId)flush();
    doc=clone(d);doc.items.forEach(function(i){i.id=i.id||newId();});docId=id||null;sel=[];pics=[];hist=[pack(doc)];at=0;zoom=1;
    $('name').value=doc.name||'';$('saved').textContent='';fit();sync();
  }
  function change(fn){free().forEach(fn);commit();}

  var dbp=null;
  function db(){return dbp||(dbp=new Promise(function(ok,no){var r=indexedDB.open('zest-design',1);r.onupgradeneeded=function(){r.result.createObjectStore('d',{keyPath:'id'});};r.onsuccess=function(){ok(r.result);};r.onerror=function(){no(r.error);};}));}
  function store(mode,fn){return db().then(function(d){return new Promise(function(ok,no){var t=d.transaction('d',mode),r=fn(t.objectStore('d'));t.oncomplete=function(){ok(r&&r.result);};t.onerror=t.onabort=function(){no(t.error);};});});}
  var keepT=0;
  function keep(){if(!docId)docId=newId();$('saved').textContent='저장 중…';clearTimeout(keepT);keepT=setTimeout(flush,700);}
  function flush(){
    if(!keepT)return Promise.resolve();
    clearTimeout(keepT);keepT=0;var id=docId,d=clone(doc);
    return render(d,240).then(function(c){return store('readwrite',function(s){return s.put({id:id,name:d.name||'',doc:d,thumb:c.toDataURL('image/jpeg',.8),at:Date.now()});});})
      .then(function(){if(id===docId)$('saved').textContent='이 브라우저에 저장됨';if(tabNow==='mine')side();},function(){$('saved').textContent='자동 저장 안 됨';});
  }
  document.addEventListener('visibilitychange',function(){if(document.hidden)flush();});

  // ---------- 화면 ----------
  function paint(){if(!raf)raf=requestAnimationFrame(function(){raf=0;if(!doc)return;draw(cv.getContext('2d'),doc,1,editing&&editing.id);overlay();});}
  function rot(p,c,deg){var a=deg*Math.PI/180,x=p.x-c.x,y=p.y-c.y;return {x:c.x+x*Math.cos(a)-y*Math.sin(a),y:c.y+x*Math.sin(a)+y*Math.cos(a)};}
  function mid(i){return {x:i.x+i.w/2,y:i.y+i.h/2};}
  function pt(i,hx,hy,o){return rot({x:i.x+i.w*(hx+1)/2,y:i.y+i.h*(hy+1)/2+(o||0)},mid(i),i.rot||0);}
  function handles(i){
    var h=[[-1,-1],[1,-1],[1,1],[-1,1]];
    if(i.t!=='icon')h.push([-1,0],[1,0]);
    if(i.t==='image'||i.t==='shape')h.push([0,-1],[0,1]);
    return h;
  }
  function overlay(){
    var s=scale,h='',poly=function(i,css){return '<polygon points="'+[[-1,-1],[1,-1],[1,1],[-1,1]].map(function(q){var p=pt(i,q[0],q[1]);return p.x+','+p.y;}).join(' ')+'" fill="none" stroke="#2f6fed" '+css+'/>';};
    if(!editing){
      var hv=hover&&sel.indexOf(hover)<0&&find(hover);if(hv)h+=poly(hv,'stroke-opacity=".5" stroke-width="'+1.5*s+'"');
      picked().forEach(function(i){
        h+=poly(i,'stroke-width="'+2*s+'"'+(i.lock?' stroke-dasharray="'+6*s+' '+4*s+'"':''));
        if(sel.length===1&&!i.lock){
          handles(i).forEach(function(q){var p=pt(i,q[0],q[1]);h+='<circle cx="'+p.x+'" cy="'+p.y+'" r="'+(q[0]&&q[1]?6:5)*s+'" fill="#fff" stroke="#2f6fed" stroke-width="'+2*s+'"/>';});
          var r=pt(i,0,1,28*s);h+='<circle cx="'+r.x+'" cy="'+r.y+'" r="'+8*s+'" fill="#2f6fed" stroke="#fff" stroke-width="'+2*s+'"/>';
        }
      });
    }
    if(drag&&drag.k==='box'&&drag.r){var b=drag.r;h+='<rect x="'+b.x+'" y="'+b.y+'" width="'+b.w+'" height="'+b.h+'" fill="#2f6fed" fill-opacity=".1" stroke="#2f6fed" stroke-width="'+s+'"/>';}
    guides.forEach(function(g){h+=(g.v?'<line x1="'+g.at+'" x2="'+g.at+'" y1="0" y2="'+doc.h+'"':'<line x1="0" x2="'+doc.w+'" y1="'+g.at+'" y2="'+g.at+'"')+' stroke="#e0319c" stroke-width="'+1.5*s+'"/>';});
    ov.innerHTML=h;
  }
  function fit(){
    if(!doc)return;
    var pad=matchMedia('(max-width:900px)').matches?28:52,css=Math.max(.04,Math.min((stage.clientWidth-pad)/doc.w,(stage.clientHeight-pad-16)/doc.h))*zoom;scale=1/css;
    if(cv.width!==doc.w||cv.height!==doc.h){cv.width=doc.w;cv.height=doc.h;}
    ov.setAttribute('viewBox','0 0 '+doc.w+' '+doc.h);$('page').style.width=doc.w*css+'px';$('page').style.height=doc.h*css+'px';
    $('zfit').textContent=Math.round(css*100)+'%';placeEdit();paint();
  }
  function setZoom(z){zoom=clamp(z,.5,6);fit();}
  function sync(){
    $('undo').disabled=at<=0;$('redo').disabled=at>=hist.length-1;
    var k=doc.w+'x'+doc.h,known=Z.SIZES.some(function(s){return s[1]+'x'+s[2]===k;});
    $('size').innerHTML='';Z.SIZES.concat(known?[]:[['지금 크기',doc.w,doc.h]]).forEach(function(s){$('size').appendChild(el('option',{value:s[1]+'x'+s[2],text:s[0]+' '+s[1]+'×'+s[2]}));});$('size').value=k;
    bar();ready(doc).then(paint);paint();
  }

  // ---------- 고른 것 꾸미기 줄 ----------
  function num(v,min,max,fn,label){
    var i=el('input',{type:'number',min:min,max:max,'aria-label':label});i.value=v;
    i.addEventListener('input',function(){var n=parseFloat(i.value);if(n>=min&&n<=max){free().forEach(function(x){fn(x,n);});paint();}});
    i.addEventListener('change',function(){var n=parseFloat(i.value);if(!isNaN(n))free().forEach(function(x){fn(x,clamp(n,min,max));});commit();});return i;
  }
  function range(v,min,max,step,fn,label){
    var i=el('input',{type:'range',min:min,max:max,step:step,'aria-label':label});i.value=v;
    i.addEventListener('input',function(){free().forEach(function(x){fn(x,+i.value);});paint();});i.addEventListener('change',commit);return i;
  }
  function lab(t,n){return el('label',{},[document.createTextNode(t),n]);}
  function colorBtn(text,now,fn,none){var c=el('span',{'class':'chip'});c.style.background=now?cssFill(now):'linear-gradient(135deg,#fff 45%,#d33 46%,#d33 54%,#fff 55%)';var b=btn('',function(){colorPop(b,now,fn,none);});b.appendChild(c);b.appendChild(document.createTextNode(text));return b;}
    function bar(){
    var B=$('bar'),L=picked(),i=L[0],one=L.length===1,sl=B.scrollLeft;
    if(B.contains(document.activeElement)&&document.activeElement.type==='number'&&typeT)return;
    closePop();B.innerHTML='';
    if(!i){B.appendChild(el('span',{'class':'mut',text:'고칠 것을 누르세요. 끌면 옮겨지고, 모서리를 끌면 크기가 바뀌고, 글자는 두 번 누르면 고쳐져요.'}));return;}
    var add=function(){[].forEach.call(arguments,function(n){B.appendChild(n);});};
    if(i.lock){add(el('span',{'class':'mut',text:'잠겨 있어요.'}),btn('잠금 풀기',function(){picked().forEach(function(x){delete x.lock;});commit();},{i:'lock'}));return;}
    var same=L.every(function(x){return x.t===i.t;});
    if(same&&i.t==='text'){
      if(one)add(btn('글 고치기',function(){startEdit(i);},{i:'text'}));
      var f=el('select',{'aria-label':'글씨체'});FONTS.forEach(function(q,k){f.appendChild(el('option',{value:k,text:q[0]}));});f.value=i.font;f.addEventListener('change',function(){change(function(x){x.font=+f.value;});});
      add(f,num(Math.round(i.size),8,600,function(x,v){x.size=v;},'글자 크기'),colorBtn('색',i.fill,function(c){change(function(x){x.fill=c;});}));
      ['left','center','right'].forEach(function(a){var b=btn('',function(){change(function(x){x.al=a;});},{i:a,t:{left:'왼쪽',center:'가운데',right:'오른쪽'}[a]+' 맞춤'});b.setAttribute('aria-pressed',(i.al||'left')===a);add(b);});
      add(lab('자간',num(Math.round((i.ls||0)*100),-20,100,function(x,v){x.ls=v/100;},'자간')),lab('줄 간격',num(Math.round((i.lh||1.3)*100),70,300,function(x,v){x.lh=v/100;},'줄 간격')),
        colorBtn('외곽선',i.st,function(c){change(function(x){if(c){x.st=typeof c==='string'?c:c.g[0];}else delete x.st;});},true));
    }else if(same&&i.t==='image'){
      if(i.who)add(btn(i.src?'다른 선생님':'선생님 고르기',function(){tabNow='who';side();},{i:'who'}));
      if(L.some(function(x){return !x.src;}))return tail();
      add(btn('사진 바꾸기',function(){pickFile(function(u){Promise.all(free().map(function(x){return swap(x,u);})).then(commit);});},{i:'photo'}));
      var cb=btn('배경 지우기',function(){var on=!i.cut,bad=false;free().forEach(function(x){if(!!x.cut!==on&&!setCut(x,on?CUT:0))bad=true;});commit();if(bad)toast(CUTFAIL);},{i:'cut'});cb.setAttribute('aria-pressed',!!i.cut);cb.title='사람만 남기고 배경을 투명하게';add(cb);
      if(i.cut){var ct=el('input',{type:'range',min:4,max:70,step:2,'aria-label':'배경 지우는 정도'});ct.value=i.cut;ct.title='배경이 남으면 오른쪽, 옷이나 얼굴이 지워지면 왼쪽으로';ct.addEventListener('change',function(){free().forEach(function(x){if(x.cut)setCut(x,+ct.value);});commit();});add(lab('지우는 정도',ct));}
      var fb=btn('좌우 뒤집기',function(){var on=!i.flip;change(function(x){if(on)x.flip=1;else delete x.flip;});},{i:'flip'});fb.setAttribute('aria-pressed',!!i.flip);add(fb);
      if(doc.items.some(function(x){return x.t==='text';})){var un=behind(L);add(btn(un?'글자 앞으로':'글자 뒤로',function(){layer(!un);},{i:un?'fwd':'back'}));}
      var s=el('select',{'aria-label':'사진 모양'});[['rect','네모'],['ellipse','동그라미'],['hexa','육각형'],['star','별']].forEach(function(q){s.appendChild(el('option',{value:q[0],text:q[1]}));});s.value=i.k||'rect';s.addEventListener('change',function(){change(function(x){x.k=s.value;});});
      add(s);if(!i.cut&&(i.k||'rect')==='rect')add(lab('모서리',range(i.r||0,0,200,2,function(x,v){x.r=v;},'모서리 둥글기')));
      add(lab('확대',range(i.z||1,1,4,.05,function(x,v){x.z=v;},'사진 확대')),lab('좌우',range(i.fx==null?.5:i.fx,0,1,.01,function(x,v){x.fx=v;},'보이는 곳 좌우')),lab('위아래',range(i.fy==null?.5:i.fy,0,1,.01,function(x,v){x.fy=v;},'보이는 곳 위아래')),
        colorBtn('테두리',i.st,function(c){change(function(x){if(c)x.st=typeof c==='string'?c:c.g[0];else delete x.st;});},true));if(i.st)add(lab('두께',num(i.sw||(standing(i)?10:6),1,80,function(x,v){x.sw=v;},'테두리 두께')));
      if(!i.cut)add(btn('배경으로',function(){doc.bg.img=i.src;doc.items=doc.items.filter(function(x){return x!==i;});sel=[];commit();side();}));
    }else if(same&&(i.t==='shape'||i.t==='icon')){
      add(colorBtn('색',i.fill==='none'?null:i.fill,function(c){change(function(x){x.fill=c||'none';});},i.t==='shape'));
      if(i.t==='shape'){
        add(colorBtn('테두리',i.st,function(c){change(function(x){if(c)x.st=typeof c==='string'?c:c.g[0];else delete x.st;});},true));
        if(i.st)add(lab('두께',num(i.sw||4,1,80,function(x,v){x.sw=v;},'테두리 두께')));
        if(i.k==='rect')add(lab('모서리',range(i.r||0,0,Math.round(Math.min(i.w,i.h)/2),1,function(x,v){x.r=v;},'모서리 둥글기')));
      }else add(lab('굵기',num(i.sw||2,1,4,function(x,v){x.sw=v;},'선 굵기')));
    }else add(el('span',{'class':'mut',text:L.length+'개 고름'}));
    tail();
    function tail(){
    var sh=btn('그림자',function(){var on=!i.sh;change(function(x){if(on)x.sh=1;else delete x.sh;});});sh.setAttribute('aria-pressed',!!i.sh);
    add(sh,lab('투명도',range(i.op==null?1:i.op,.05,1,.05,function(x,v){x.op=v;},'투명도')));
    // 늘 보이게 오른쪽에 붙는 묶음
    var fixed=el('span',{'class':'fixed'},[
      btn('',function(){order(1);},{i:'fwd',t:'앞으로 (Ctrl+])'}),btn('',function(){order(-1);},{i:'back',t:'뒤로 (Ctrl+[)'}),
      btn('',function(){middle('x');},{i:'midx',t:'가로 한가운데로'}),btn('',function(){middle('y');},{i:'midy',t:'세로 한가운데로'}),
      btn('',dup,{i:'copy',t:'복제 (Ctrl+D)'}),btn('',function(){picked().forEach(function(x){x.lock=1;});commit();},{i:'lock',t:'잠금 — 실수로 움직이지 않게'}),btn('',remove,{i:'del',t:'지우기 (Delete)'})]);add(fixed);
    B.scrollLeft=sl;
    }
  }
  // 고른 것이 모든 글자보다 뒤에 있나 / 글자 바로 뒤(판 · 배경 도형보다는 앞)로 보내거나 맨 앞으로
  function firstText(L){for(var k=0;k<doc.items.length;k++)if(doc.items[k].t==='text'&&L.indexOf(doc.items[k])<0)return k;return doc.items.length;}
  function behind(L){var k=firstText(L);return L.every(function(x){return doc.items.indexOf(x)<k;});}
  function layer(back){
    var L=doc.items.filter(function(x){return free().indexOf(x)>=0;});doc.items=doc.items.filter(function(x){return L.indexOf(x)<0;});
    doc.items.splice.apply(doc.items,[back?firstText([]):doc.items.length,0].concat(L));commit();
  }
  function order(d){
    var ids=free().map(function(i){return i.id;}),A=doc.items;if(d>0)A.reverse();
    for(var k=1;k<A.length;k++)if(ids.indexOf(A[k].id)>=0&&ids.indexOf(A[k-1].id)<0){var t=A[k];A[k]=A[k-1];A[k-1]=t;}
    if(d>0)A.reverse();commit();
  }
  function bounds(L){
    var r=null;L.forEach(function(i){[[-1,-1],[1,-1],[1,1],[-1,1]].forEach(function(q){var p=pt(i,q[0],q[1]);if(!r)r={l:p.x,r:p.x,t:p.y,b:p.y};r.l=Math.min(r.l,p.x);r.r=Math.max(r.r,p.x);r.t=Math.min(r.t,p.y);r.b=Math.max(r.b,p.y);});});return r;
  }
  function middle(a){var b=bounds(free());if(!b)return;var d=a==='x'?doc.w/2-(b.l+b.r)/2:doc.h/2-(b.t+b.b)/2;change(function(i){i[a]+=d;});}
  function paste(L){var made=clone(L);made.forEach(function(i){i.id=newId();i.x+=24;i.y+=24;delete i.lock;});doc.items=doc.items.concat(made);sel=made.map(function(i){return i.id;});commit();}
  function dup(){if(sel.length)paste(picked());}
  function remove(){var g=free().map(function(i){return i.id;});if(!g.length)return;doc.items=doc.items.filter(function(i){return g.indexOf(i.id)<0;});sel=[];commit();}
  function put(it){it.id=newId();doc.items.push(it);sel=[it.id];commit();return it;}

  // ---------- 색 창 ----------
  function closePop(){$('pop').classList.add('hidden');$('pop').innerHTML='';}
  function swatches(list,fn){var g=el('div',{'class':'sw'});list.forEach(function(c){var b=btn('',function(){fn(c);},{t:typeof c==='string'?c:'그라데이션'});b.style.background=cssFill(c);g.appendChild(b);});return g;}
  function colorPop(at,now,fn,none){
    var p=$('pop');if(!p.classList.contains('hidden')&&p._b===at){closePop();return;}
    p.innerHTML='';p._b=at;var pick=el('input',{type:'color','aria-label':'직접 고르기'});if(typeof now==='string'&&/^#[0-9a-f]{6}$/i.test(now))pick.value=now;
    pick.addEventListener('change',function(){fn(pick.value);});
    p.appendChild(el('p',{text:'한 가지 색'}));p.appendChild(swatches(Z.COLORS,fn));p.appendChild(el('p',{text:'금색 · 그라데이션'}));p.appendChild(swatches(Z.GRADS,fn));
    p.appendChild(el('div',{'class':'row'},[lab('직접 ',pick),none?btn('없음',function(){fn(null);}):null]));
    p.classList.remove('hidden');var r=at.getBoundingClientRect();p.style.left=clamp(r.left,8,Math.max(8,innerWidth-p.offsetWidth-8))+'px';p.style.top=Math.min(r.bottom+6,innerHeight-p.offsetHeight-8)+'px';
  }
  document.addEventListener('pointerdown',function(e){var p=$('pop');if(!p.classList.contains('hidden')&&!p.contains(e.target)&&!(p._b&&p._b.contains(e.target)))closePop();},true);

  // ---------- 글 고치기 (종이 위에서 바로) ----------
  function startEdit(i){
    if(i.lock)return;stopEdit();sel=[i.id];
    var ta=el('textarea',{id:'inline',spellcheck:'false','aria-label':'글 고치기'});ta.value=i.text;editing={id:i.id,ta:ta};$('page').appendChild(ta);
    ta.addEventListener('input',function(){i.text=ta.value;ready({bg:{},items:[i]}).then(placeEdit);placeEdit();});
    ta.addEventListener('blur',function(){if(editing&&editing.ta===ta)stopEdit();});
    placeEdit();ta.focus();ta.select();paint();
  }
  function placeEdit(){
    if(!editing)return;var i=find(editing.id),t=editing.ta.style,s=1/scale,f=FONTS[i.font];wrap(i);
    t.left=i.x*s+'px';t.top=i.y*s+'px';t.width=(i.w+2)*s+'px';t.height=Math.max(i.h,i.size)*s+'px';t.font=f[2]+' '+i.size*s+'px/'+(i.lh||1.3)+' '+f[1];
    t.letterSpacing=(i.ls||0)+'em';t.textAlign=i.al||'left';t.transform=i.rot?'rotate('+i.rot+'deg)':'';t.color=typeof i.fill==='string'?i.fill:i.fill.g[Math.floor(i.fill.g.length/2)];
  }
  function stopEdit(){
    if(!editing)return;var e=editing,i=find(e.id);editing=null;e.ta.remove();
    if(i&&!i.text.trim()){doc.items=doc.items.filter(function(x){return x!==i;});sel=[];}
    commit();
  }

  // ---------- 마우스 · 손가락 ----------
  function at2(e){var r=ov.getBoundingClientRect();return {x:(e.clientX-r.left)*doc.w/r.width,y:(e.clientY-r.top)*doc.h/r.height};}
  // 배경을 지운 사진의 빈 곳 — 누르면 그 뒤에 있는 글자가 골라지게
  function hollow(i,q){
    var c=i.t==='image'&&standing(i)&&cutNow(i);if(!c)return false;
    var u=(q.x-i.x)/i.w,v=(q.y-i.y)/i.h,W=c.box.w,H=c.box.h,s=Math.max(i.w/W,i.h/H)*(i.z||1),w=i.w/s,h=i.h/s;if(i.flip)u=1-u;
    var x=Math.floor((W-w)*(i.fx==null?.5:i.fx)+u*w),y=Math.floor((H-h)*(i.fy==null?.5:i.fy)+v*h);return x<0||y<0||x>=W||y>=H||c.a[y*W+x]<24;
  }
  function hit(p){
    for(var k=doc.items.length-1;k>=0;k--){var i=doc.items[k],q=rot(p,mid(i),-(i.rot||0)),m=Math.max(4*scale,(12*scale-Math.min(i.w,i.h))/2);if(q.x>=i.x-m&&q.x<=i.x+i.w+m&&q.y>=i.y-m&&q.y<=i.y+i.h+m&&!hollow(i,q))return i;}
    return null;
  }
  function near(a,b,r){return Math.hypot(a.x-b.x,a.y-b.y)<r*scale;}
  function grab(p,touch){
    var i=sel.length===1&&find(sel[0]);if(!i||i.lock)return null;var R=touch?20:11;
    if(near(p,pt(i,0,1,28*scale),R))return {k:'rot',i:i};
    var H=handles(i);for(var n=0;n<H.length;n++)if(near(p,pt(i,H[n][0],H[n][1]),R))return {k:'size',i:i,hx:H[n][0],hy:H[n][1],o:clone(i)};
    return null;
  }
  function magnet(m,T,v){var b=null;m.forEach(function(a){T.forEach(function(t){var d=t-a;if(Math.abs(d)<=6*scale&&(!b||Math.abs(d)<Math.abs(b.d)))b={d:d,at:t,v:v};});});return b;}
  // 모서리 = 비율 그대로, 옆 점 = 한쪽만 늘리기 (도형은 Shift+모서리도 자유롭게)
  function resize(d,p,free2){
    var o=d.o,i=d.i,c=mid(o),q=rot(p,c,-(o.rot||0)),lx=q.x-c.x,ly=q.y-c.y,fx=-d.hx*o.w/2,fy=-d.hy*o.h/2,w=o.w,h=o.h,min=12;
    if(d.hx&&d.hy&&!(free2&&i.t==='shape')){
      var ax=d.hx*o.w,ay=d.hy*o.h,s=Math.max(((lx-fx)*ax+(ly-fy)*ay)/(ax*ax+ay*ay),min/Math.min(o.w,o.h),i.t==='text'?8/o.size:0);w=o.w*s;h=o.h*s;
      if(i.t==='text')i.size=o.size*s;
    }else{if(d.hx)w=Math.max(min,(lx-fx)*d.hx);if(d.hy)h=Math.max(d.i.t==='shape'?2:min,(ly-fy)*d.hy);}
    i.w=w;i.h=h;if(i.t==='text'){wrap(i);h=i.h;if(!d.hy)fy=-o.h/2;}
    var n=rot({x:c.x+(d.hx?fx+d.hx*w/2:0),y:c.y+(d.hy?fy+d.hy*h/2:i.t==='text'?fy+h/2:0)},c,o.rot||0);i.x=n.x-w/2;i.y=n.y-h/2;
  }
  ov.addEventListener('pointerdown',function(e){
    if(e.button||drag)return;e.preventDefault();stopEdit();stage.focus({preventScroll:true});
    var p=at2(e),g=grab(p,e.pointerType==='touch');
    if(g)drag=g;else{
      var i=hit(p);
      if(!i){if(!e.shiftKey)sel=[];drag={k:'box',base:sel.slice()};}
      else{
        if(e.shiftKey)sel=sel.indexOf(i.id)>=0?sel.filter(function(x){return x!==i.id;}):sel.concat(i.id);else if(sel.indexOf(i.id)<0)sel=[i.id];
        var mv=free(),X=[0,doc.w/2,doc.w],Y=[0,doc.h/2,doc.h];doc.items.forEach(function(q){if(mv.indexOf(q)<0){var b=bounds([q]);X.push(b.l,(b.l+b.r)/2,b.r);Y.push(b.t,(b.t+b.b)/2,b.b);}});
        drag={k:'move',L:mv,s:mv.map(function(q){return [q.x,q.y];}),b:bounds(mv),X:X,Y:Y};
      }
      bar();
    }
    drag.p=p;drag.id=e.pointerId;drag.cx=e.clientX;drag.cy=e.clientY;try{ov.setPointerCapture(e.pointerId);}catch(x){}paint();
  });
  ov.addEventListener('pointermove',function(e){
    var p=at2(e);
    if(!drag){var g=grab(p),i=g?null:hit(p);ov.style.cursor=g?(g.k==='rot'?'grab':g.hx&&g.hy?'nwse-resize':g.hx?'ew-resize':'ns-resize'):i?(i.lock?'default':'move'):'default';var id=i&&i.id;if(id!==hover){hover=id;overlay();}return;}
    if(e.pointerId!==drag.id)return;if(!drag.on&&Math.hypot(e.clientX-drag.cx,e.clientY-drag.cy)<3)return;drag.on=true;guides=[];
    if(drag.k==='move'){
      var dx=p.x-drag.p.x,dy=p.y-drag.p.y,b=drag.b;
      if(b&&!e.altKey){var mx=magnet([b.l+dx,(b.l+b.r)/2+dx,b.r+dx],drag.X,true),my=magnet([b.t+dy,(b.t+b.b)/2+dy,b.b+dy],drag.Y,false);if(mx){dx+=mx.d;guides.push(mx);}if(my){dy+=my.d;guides.push(my);}}
      drag.L.forEach(function(q,n){q.x=drag.s[n][0]+dx;q.y=drag.s[n][1]+dy;});
    }else if(drag.k==='size')resize(drag,p,e.shiftKey);
    else if(drag.k==='rot'){var c=mid(drag.i),a=Math.atan2(p.y-c.y,p.x-c.x)*180/Math.PI-90;a=((a+540)%360)-180;var n=Math.round(a/45)*45;if(!e.altKey&&Math.abs(a-n)<4)a=n;drag.i.rot=Math.round(a*10)/10;}
    else{
      drag.r={x:Math.min(p.x,drag.p.x),y:Math.min(p.y,drag.p.y),w:Math.abs(p.x-drag.p.x),h:Math.abs(p.y-drag.p.y)};var r=drag.r;
      sel=drag.base.concat(doc.items.filter(function(q){var b=bounds([q]);return !q.lock&&drag.base.indexOf(q.id)<0&&b.l>=r.x&&b.r<=r.x+r.w&&b.t>=r.y&&b.b<=r.y+r.h;}).map(function(q){return q.id;}));
    }
    paint();
  });
  function drop(e){if(!drag||e.pointerId!==drag.id)return;var d=drag;drag=null;guides=[];if(d.on&&d.k!=='box')commit();else{bar();paint();var o=!d.on&&picked()[0];if(o&&sel.length===1&&o.who&&!o.src&&tabNow!=='who'){tabNow='who';side();}}}
  ['pointerup','pointercancel','lostpointercapture'].forEach(function(t){ov.addEventListener(t,drop);});
  ov.addEventListener('dblclick',function(e){var i=hit(at2(e));if(i&&i.t==='text')startEdit(i);else if(i&&i.t==='image'&&!i.lock&&!i.who)pickFile(function(u){swap(i,u).then(commit);});});
  stage.addEventListener('pointerdown',function(e){if(e.target===stage){stopEdit();sel=[];bar();paint();}});
  stage.addEventListener('wheel',function(e){if(e.ctrlKey||e.metaKey){e.preventDefault();setZoom(zoom*(e.deltaY<0?1.1:1/1.1));}},{passive:false});

  document.addEventListener('keydown',function(e){
    if(e.isComposing||!doc)return;var typing=/^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName),mod=e.ctrlKey||e.metaKey,c=e.code;
    if(e.key==='Escape'){if(editing){stopEdit();stage.focus();}else if(!$('pop').classList.contains('hidden'))closePop();else{sel=[];bar();paint();}return;}
    if(typing)return;
    var ar={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,-1],ArrowDown:[0,1]}[e.key],hitKey=true;
    if(mod&&c==='KeyZ')go(e.shiftKey?1:-1);else if(mod&&c==='KeyY')go(1);else if(mod&&c==='KeyD')dup();
    else if(mod&&c==='KeyA'){sel=doc.items.filter(function(i){return !i.lock;}).map(function(i){return i.id;});bar();paint();}
    else if(mod&&c==='KeyC'&&sel.length){clip=clone(picked());hitKey=false;}
    else if(mod&&c==='KeyX'&&sel.length){clip=clone(picked());remove();}
    else if(mod&&c==='BracketRight')order(1);else if(mod&&c==='BracketLeft')order(-1);
    else if(mod&&c==='KeyS'){keep();flush();}
    else if(ar&&sel.length&&!mod){var s=e.shiftKey?10:1;free().forEach(function(i){i.x+=ar[0]*s;i.y+=ar[1]*s;});later();}
    else if((e.key==='Delete'||e.key==='Backspace')&&sel.length)remove();
    else if(e.key==='Enter'&&sel.length===1&&find(sel[0]).t==='text')startEdit(find(sel[0]));
    else hitKey=false;
    if(hitKey)e.preventDefault();
  });
  document.addEventListener('paste',function(e){
    if(/^(INPUT|TEXTAREA)$/.test(e.target.tagName))return;var f=files(e.clipboardData);
    if(f.length){e.preventDefault();addFiles(f);}else if(clip.length){e.preventDefault();paste(clip);clip.forEach(function(i){i.x+=24;i.y+=24;});}
  });
  document.addEventListener('dragover',function(e){e.preventDefault();});
  document.addEventListener('drop',function(e){e.preventDefault();var f=files(e.dataTransfer);if(f.length)addFiles(f);});

  // ---------- 사진 ----------
  var ups=[];
  function files(d){return [].slice.call(d&&d.files||[]).filter(function(f){return /^image\//.test(f.type);});}
  function readImage(file){
    return new Promise(function(ok,no){
      if(!/^image\/(png|jpeg|webp)$/.test(file.type))return no(new Error('JPG, PNG, WEBP 사진만 넣을 수 있어요.'));
      if(file.size>20*1024*1024)return no(new Error('사진이 너무 커요 (20MB 이하).'));
      var r=new FileReader();r.onerror=function(){no(new Error('사진을 읽지 못했어요.'));};
      r.onload=function(){var im=new Image();im.onerror=function(){no(new Error('사진을 열지 못했어요.'));};im.onload=function(){
        var k=Math.min(1,1800/Math.max(im.naturalWidth,im.naturalHeight));if(k===1&&file.size<1.5*1024*1024)return ok(r.result);
        var c=document.createElement('canvas');c.width=Math.round(im.naturalWidth*k);c.height=Math.round(im.naturalHeight*k);c.getContext('2d').drawImage(im,0,0,c.width,c.height);
        ok(file.type==='image/jpeg'?c.toDataURL('image/jpeg',.9):c.toDataURL(file.type==='image/webp'?'image/webp':'image/png',.9));};im.src=r.result;};
      r.readAsDataURL(file);
    });
  }
  function pickFile(cb,many){var i=el('input',{type:'file',accept:'image/png,image/jpeg,image/webp'});i.multiple=!!many;i.onchange=function(){[].reduce.call(i.files,function(q,f){return q.then(function(){return readImage(f).then(function(u){if(ups.indexOf(u)<0)ups.unshift(u);cb(u);});});},Promise.resolve()).catch(function(e){toast(e.message);}).then(function(){if(tabNow==='photo')side();});};i.click();}
  function addFiles(f){f.reduce(function(q,x){return q.then(function(){return readImage(x).then(function(u){ups.unshift(u);return addImage(u);});});},Promise.resolve()).catch(function(e){toast(e.message);}).then(function(){if(tabNow==='photo')side();});}
  function addImage(u){
    var r=image(u);return r.p.then(function(){if(!r.ok){toast('사진을 열지 못했어요.');return;}
      var k=Math.min(doc.w*.5/r.im.naturalWidth,doc.h*.5/r.im.naturalHeight),w=r.im.naturalWidth*k,h=r.im.naturalHeight*k;put({t:'image',src:u,x:(doc.w-w)/2,y:(doc.h-h)/2,w:w,h:h});});
  }

  // ---------- 왼쪽 칸 ----------
  var TABS=[['tpl','템플릿'],['who','선생님'],['text','글자'],['photo','사진'],['shape','도형'],['bg','배경'],['mine','내 디자인']],cat=WANT==='banner'?'배너':'전체',site=null,token=0;
  TABS.forEach(function(t){$('rail').appendChild(btn(t[1],function(){tabNow=t[0];side();},{i:t[0],a:{'data-t':t[0]}}));});
  function touched(){return at>0||hist.length>1;}
  function useTemplate(t){
    if(touched()){flush();toast('만들던 디자인은 「내 디자인」에 있어요.');}
    var d=t.make();d.name=t.name;open(d);
  }
  // 선생님 넣기: 고른 선생님 사진이 있으면 바꾸고, 없으면 템플릿의 빈 자리, 그것도 없으면 새로 세운다
  var staff=null;
  function teachers(){return staff||(staff=fetch('../data/teachers.json').then(function(r){if(!r.ok)throw 0;return r.json();}).then(function(d){return (d.items||[]).filter(function(t){return t.photo;});}).catch(function(){staff=null;return null;}));}
  function bios(t){return [].concat(t.edu||[],t.career||[]).slice(0,3).map(function(s){return '· '+s;}).join('\n');}
  function setWho(t){
    var u=/^(data:|https?:)/.test(t.photo)?t.photo:'/'+t.photo.replace(/^\/+/,''),d=doc;
    var L=d.items.filter(function(i){return i.who&&!i.lock;}),it=L.filter(function(i){return sel.length===1&&sel[0]===i.id;})[0]||L.filter(function(i){return !i.src;})[0];
    stopEdit();
    return image(u).p.then(function(){
      if(d!==doc)return;if(!image(u).ok){toast('사진을 열지 못했어요.');return;}
      if(it&&d.items.indexOf(it)<0)it=null;
      if(!it){
        // 큰 판(카드)이 있으면 그 아랫변에, 없으면 종이 아랫변에 세운다
        var base=d.items.filter(function(i){return i.t==='shape'&&i.k==='rect'&&!i.rot&&i.fill!=='none'&&i.w>d.w*.7&&i.w<d.w&&i.h>d.h*.3;})[0]||{x:0,y:0,w:d.w,h:d.h},h=Math.min(d.h*.5,base.h*.75);
        it={t:'image',who:1,cut:CUT,src:'',x:0,y:base.y+base.h-h,w:h,h:h};
        return swap(it,u).then(function(){it.x=base.x+base.w-it.w-d.w*.01;put(it);});
      }
      var first=d.items.filter(function(i){return i.who;})[0]===it;
      if(!it.src&&!it.cut)it.cut=CUT;
      return swap(it,u).then(function(){
        var say={name:t.name,role:t.role,line:t.card||(t.name&&'한마디를 적어 주세요'),bio:bios(t)||(t.name&&'· 약력을 적어 주세요')};
        if(first)d.items.forEach(function(i){if(i.t==='text'&&say[i.slot])i.text=say[i.slot];});
        sel=[it.id];commit();});
    });
  }
  function side(){
    var S=$('side'),my=++token,add=function(n){S.appendChild(n);return n;};S.innerHTML='';S.scrollTop=0;
    [].forEach.call($('rail').children,function(b){b.setAttribute('aria-pressed',b.getAttribute('data-t')===tabNow);});
    if(tabNow==='tpl'){
      var c=add(el('div',{'class':'cats'}));['전체'].concat(Z.CATS).forEach(function(n){var b=btn(n,function(){cat=n;side();});b.setAttribute('aria-pressed',cat===n);c.appendChild(b);});
      var g=add(el('div',{'class':'tpl'}));
      Z.TEMPLATES.filter(function(t){return cat==='전체'||t.cat.indexOf(cat)>=0;}).forEach(function(t){
        var b=btn('',function(){useTemplate(t);},{a:{'class':'t'},t:t.name}),d=t.make(),ph=el('canvas');ph.width=220;ph.height=Math.round(220*d.h/d.w);b.appendChild(ph);b.appendChild(el('span',{text:t.name}));g.appendChild(el('div',{},[b]));
        if(t.pic)ph.getContext('2d').drawImage(t.pic,0,0);else render(d,220).then(function(cn){t.pic=cn;ph.getContext('2d').drawImage(cn,0,0);});
      });
    }else if(tabNow==='who'){
      add(el('p',{text:'누르면 배경을 지운 사진이 들어가요. 사진을 고른 채로 누르면 그 선생님으로 바뀌고, 종이 빈 곳을 누른 뒤에 누르면 한 분 더 들어가요.'}));
      var gw=add(el('div',{'class':'g3 who'}));
      add(btn('다른 사진 올리기',function(){pickFile(function(u){setWho({photo:u});});},{i:'photo'})).className='wide';
      add(el('p',{text:'올리는 사진은 흰 벽처럼 배경이 한 가지 색이어야 깨끗하게 지워져요.'})).style.marginTop='8px';
      teachers().then(function(L){if(my!==token)return;if(!L){gw.replaceWith(el('p',{text:'강사 목록을 불러오지 못했어요. 잠시 뒤 다시 눌러 주세요.'}));return;}
        L.forEach(function(t){var b=btn('',function(){setWho(t);},{t:t.name+' 선생님 넣기'});b.appendChild(el('img',{src:/^(data:|https?:)/.test(t.photo)?t.photo:'/'+t.photo.replace(/^\/+/,''),alt:''}));b.appendChild(el('span',{text:t.name}));gw.appendChild(b);});});
    }else if(tabNow==='text'){
      var bx=add(el('div',{'class':'txt'})),W=doc.w;
      [['제목 넣기',3,.085,'제목을 입력하세요',26],['소제목 넣기',2,.048,'소제목을 입력하세요',19],['본문 넣기',1,.03,'내용을 입력하세요',14]].forEach(function(q){
        var b=btn(q[0],function(){startEdit(put({t:'text',text:q[3],font:q[1],size:Math.round(W*q[2]),fill:'#1c1a15',al:'center',x:W*.1,y:doc.h*.42,w:W*.8,h:10}));});b.style.fontSize=q[4]+'px';b.style.fontWeight=q[2]>.08?800:600;bx.appendChild(b);});
      add(el('h2',{text:'꾸민 글자'}));var fx=add(el('div',{'class':'txt'}));
      Z.TEXTS.forEach(function(q){var b=btn(q.text,function(){startEdit(put(Object.assign({t:'text',al:'center',x:W*.1,y:doc.h*.4,w:W*.8,h:10,size:Math.round(W*.09)},clone(q.o),{text:q.text})));}),f=FONTS[q.o.font];
        b.style.font=f[2]+' 22px '+f[1];b.style.justifyContent='center';b.style.background=q.back||'#fff';if(typeof q.o.fill==='string')b.style.color=q.o.fill;else{var s=el('span',{text:q.text});s.style.cssText='background:'+cssFill(q.o.fill)+';-webkit-background-clip:text;background-clip:text;color:transparent';b.textContent='';b.appendChild(s);}
        if(q.o.st)b.style.webkitTextStroke='1px '+q.o.st;fx.appendChild(b);});
    }else if(tabNow==='photo'){
      var up=add(btn('내 사진 올리기',function(){pickFile(function(u){addImage(u);},true);},{i:'photo'}));up.className='wide';add(el('p',{text:'사진을 이 화면에 끌어다 놓거나 붙여넣어도(Ctrl+V) 돼요.'})).style.marginTop='8px';
      var grid=function(L){var g=add(el('div',{'class':'g3'}));L.forEach(function(u){g.appendChild(btn('',function(){addImage(u);},{t:'이 사진 넣기'})).appendChild(el('img',{src:u,alt:'',loading:'lazy'}));});};
      if(ups.length){add(el('h2',{text:'올린 사진'}));grid(ups);}
      add(el('h2',{text:'홈페이지에 있는 사진'}));
      (site||(site=Promise.all(['banners','posts'].map(function(n){return fetch('../data/'+n+'.json').then(function(r){return r.json();}).then(function(d){return (d.items||[]).map(function(i){return i.photo||i.image;});}).catch(function(){return [];});})).then(function(a){
        var L=['/images/logo-mark.png'];[].concat.apply([],a).forEach(function(u){if(typeof u!=='string'||/^(https?:|data:)/.test(u))return;u='/'+u.replace(/^\/+/,'');if(L.indexOf(u)<0)L.push(u);});return L;}))).then(function(L){if(my===token)grid(L);});
    }else if(tabNow==='shape'){
      var M=Math.min(doc.w,doc.h);
      add(el('h2',{text:'도형'}));var gs=add(el('div',{'class':'g4'}));
      Z.SHAPES.forEach(function(q){var c=el('canvas');c.width=c.height=60;var x=c.getContext('2d'),r=q[2]||1;x.translate(30,30);x.fillStyle='#7d2f36';x.fill(shapePath(q[0],50,50/r,r>9?0:q[3]?10:0));c.style.width='30px';
        gs.appendChild(btn('',function(){var w=M*(r>1?.6:.34),h=w/r;put({t:'shape',k:q[0],fill:'#7d2f36',r:q[3]||0,x:(doc.w-w)/2,y:(doc.h-h)/2,w:w,h:Math.max(4,h)});},{t:q[1]})).appendChild(c);});
      add(el('h2',{text:'아이콘'}));var gi=add(el('div',{'class':'g4'}));
      Z.ICONS.forEach(function(q){gi.appendChild(btn('',function(){var w=M*.18;put({t:'icon',k:q[0],fill:'#7d2f36',x:(doc.w-w)/2,y:(doc.h-w)/2,w:w,h:w});},{t:q[1]})).innerHTML='<svg class="ic" viewBox="0 0 24 24"><path d="'+q[2]+'"/></svg>';});
    }else if(tabNow==='bg'){
      var setBg=function(o){Object.assign(doc.bg,o);commit();side();};
      add(el('h2',{text:'배경 색'}));add(swatches(Z.COLORS,function(c){setBg({fill:c,img:'',dim:0});}));add(el('h2',{text:'그라데이션'}));add(swatches(Z.BGS.concat(Z.GRADS),function(c){setBg({fill:clone(c),img:'',dim:0});}));
      var pk=el('input',{type:'color','aria-label':'배경 색 직접 고르기'});if(/^#[0-9a-f]{6}$/i.test(doc.bg.fill))pk.value=doc.bg.fill;pk.addEventListener('change',function(){setBg({fill:pk.value,img:'',dim:0});});add(el('div',{'class':'row'},[lab('직접 고르기 ',pk)]));
      add(el('h2',{text:'배경 사진'}));add(btn(doc.bg.img?'배경 사진 바꾸기':'배경 사진 올리기',function(){pickFile(function(u){setBg({img:u});});},{i:'photo'})).className='wide';
      if(doc.bg.img){
        var rg=function(t,k,def,max){var i=el('input',{type:'range',min:0,max:max,step:.01,'aria-label':t});i.value=doc.bg[k]==null?def:doc.bg[k];i.addEventListener('input',function(){doc.bg[k]=+i.value;paint();});i.addEventListener('change',commit);add(el('div',{'class':'row'},[el('span',{text:t,style:'width:48px'}),i]));};
        rg('어둡게','dim',0,.85);rg('좌우','fx',.5,1);rg('위아래','fy',.5,1);add(btn('배경 사진 빼기',function(){setBg({img:'',dim:0});})).className='wide';
      }
    }else{
      add(el('p',{text:'고치면 저절로 저장돼요. 이 컴퓨터의 이 브라우저에만 남아요. 다른 컴퓨터로 옮기려면 파일로 저장하세요.'}));
      add(el('div',{'class':'cats'},[btn('파일로 저장',exportFile),btn('파일 열기',importFile),btn('빈 종이',function(){if(touched())flush();open({v:1,name:'',w:doc.w,h:doc.h,bg:{fill:'#ffffff'},items:[]});})]));
      var box=add(el('div',{'class':'tpl'}));
      store('readonly',function(s){return s.getAll();}).then(function(L){
        if(my!==token)return;if(!L.length){box.replaceWith(el('p',{text:'아직 없어요.'}));return;}
        L.sort(function(a,b){return b.at-a.at;}).forEach(function(d){
          var b=btn('',function(){flush().then(function(){open(d.doc,d.id);});},{a:{'class':'t'},t:d.name||'이름 없는 디자인'});b.appendChild(el('img',{src:d.thumb,alt:''}));b.appendChild(el('span',{text:d.name||'이름 없는 디자인'}));
          var x=btn('',function(){if(!confirm('「'+(d.name||'이름 없는 디자인')+'」을(를) 지울까요? 되살릴 수 없어요. (홈페이지에 넣은 그림은 그대로예요)'))return;
            if(docId===d.id){clearTimeout(keepT);keepT=0;docId=null;$('saved').textContent='';}store('readwrite',function(s){return s.delete(d.id);}).then(side);},{i:'del',t:'지우기',a:{'class':'x'}});
          box.appendChild(el('div',{},[b,x]));});
      }).catch(function(){toast('이 브라우저에서는 디자인을 저장할 수 없어요. 파일로 저장해 주세요.');});
    }
  }

  // ---------- 파일 · 내보내기 ----------
  function safe(s){return (String(s||'').replace(/[\\\/:*?"<>|]/g,'').trim())||'디자인';}
  function save(blob,name){var a=el('a',{download:name});a.href=URL.createObjectURL(blob);document.body.appendChild(a);a.click();setTimeout(function(){URL.revokeObjectURL(a.href);a.remove();},1000);}
  function exportFile(){stopEdit();save(new Blob([JSON.stringify(doc)],{type:'application/json'}),safe(doc.name)+'.zdesign.json');}
  // 남이 준 파일일 수도 있어 아는 값만 골라 받는다
  function checkDoc(d){
    var n=function(v,a,b,def){v=Number(v);return isFinite(v)?clamp(v,a,b):def;},hex=function(c){return typeof c==='string'&&/^#[0-9a-f]{3,8}$/i.test(c)?c:null;};
    var fill=function(f){return hex(f)||(f==='none'?f:f&&Array.isArray(f.g)&&f.g.length>1&&f.g.every(hex)?{g:f.g.slice(0,8),a:n(f.a,-360,360,90)}:'#1c1a15');},src=function(s){return typeof s==='string'&&/^(data:image\/(png|jpeg|webp);base64,|\/images\/)/.test(s)?s:'';};
    if(!d||!Array.isArray(d.items)||!d.bg)throw 0;
    return {v:1,name:String(d.name||'').slice(0,40),w:Math.round(n(d.w,100,4000,1080)),h:Math.round(n(d.h,100,4000,1080)),bg:{fill:fill(d.bg.fill),img:src(d.bg.img),dim:n(d.bg.dim,0,1,0),fx:n(d.bg.fx,0,1,.5),fy:n(d.bg.fy,0,1,.5)},
      items:d.items.slice(0,500).map(function(i){
        var o={id:newId(),t:i.t,x:n(i.x,-9999,9999,0),y:n(i.y,-9999,9999,0),w:n(i.w,1,9999,200),h:n(i.h,1,9999,200),rot:n(i.rot,-360,360,0),op:n(i.op,0,1,1)};if(i.lock)o.lock=1;if(i.sh)o.sh=1;if(hex(i.st))o.st=i.st;if(i.sw)o.sw=n(i.sw,.01,80,4);if(i.r)o.r=n(i.r,0,999,0);if(i.k)o.k=String(i.k);
        if(i.t==='text')Object.assign(o,{text:String(i.text||''),font:FONTS[+i.font]?+i.font:0,size:n(i.size,4,2000,40),fill:fill(i.fill),al:/^(center|right)$/.test(i.al)?i.al:'left',ls:n(i.ls,-.5,3,0),lh:n(i.lh,.5,4,1.3)},/^(name|role|line|bio)$/.test(i.slot)?{slot:i.slot}:{});
        else if(i.t==='image'){o.src=src(i.src);if(i.who)o.who=1;if(!o.src&&!o.who)return null;if(i.cut)o.cut=n(i.cut,1,100,CUT);if(i.flip)o.flip=1;o.fx=n(i.fx,0,1,.5);o.fy=n(i.fy,0,1,.5);o.z=n(i.z,1,10,1);}
        else if(i.t==='shape'||(i.t==='icon'&&ICONS[i.k]))o.fill=fill(i.fill);else return null;
        return o;}).filter(Boolean)};
  }
  function importFile(){var i=el('input',{type:'file',accept:'.json'});i.onchange=function(){var f=i.files[0];if(!f)return;f.text().then(function(t){var d=checkDoc(JSON.parse(t));if(touched())flush();open(d);keep();}).catch(function(){toast('디자인 파일이 아니에요. 「파일로 저장」으로 만든 파일을 골라 주세요.');});};i.click();}
  function make(){stopEdit();commit();var bad=false;if(doc.items.some(function(i){return i.who&&!i.src;}))return Promise.reject(new Error('선생님 자리가 비어 있어요. 눌러서 선생님을 고르거나 그 자리를 지워 주세요.'));return render(doc,doc.w).then(function(c){doc.items.forEach(function(i){if(i.t==='image'&&!image(i.src).ok)bad=true;});if(doc.bg.img&&!image(doc.bg.img).ok)bad=true;if(bad)throw new Error('불러오지 못한 사진이 있어요. 인터넷 연결을 확인하거나 그 사진을 바꿔 주세요.');return c;});}
  $('down').addEventListener('click',function(){make().then(function(c){c.toBlob(function(b){save(b,safe(doc.name)+'.png');},'image/png');}).catch(function(e){toast(e.message);});});
  // 뒤로 = 홈페이지 편집 화면. 자동 저장(0.7초 뒤)을 기다리지 않고 바로 저장한 다음 나간다
  $('back').addEventListener('click',function(e){
    if(e.ctrlKey||e.metaKey||e.shiftKey)return;
    e.preventDefault();var to=this.href;stopEdit();clearTimeout(typeT);commit();
    flush().then(function(){if($('saved').textContent!=='자동 저장 안 됨'||confirm('이 디자인이 저장되지 않았어요. 그래도 나갈까요?'))location.href=to;});
  });
  if(HOST){
    $('back').classList.add('hidden');   // 관리자 화면 위에 띄웠을 때는 「닫기」가 뒤로다
    $('use').classList.remove('hidden');$('close').classList.remove('hidden');
    $('use').addEventListener('click',function(){
      var b=this;b.disabled=true;
      // 글자가 또렷한 PNG 로, 무거우면(약 500KB 넘으면) 홈페이지가 느려지지 않게 JPG 로
      make().then(function(c){var u=c.toDataURL('image/png');if(u.length>7e5)u=c.toDataURL('image/jpeg',.92);if(!keepT)keep();return flush().then(function(){window.parent.postMessage({type:'zest-design-done',url:u,name:doc.name||''},location.origin);});}).catch(function(e){toast(e.message);}).then(function(){b.disabled=false;});
    });
    $('close').addEventListener('click',function(){stopEdit();flush().then(function(){window.parent.postMessage({type:'zest-design-close'},location.origin);});});
  }

  $('undo').addEventListener('click',function(){go(-1);});$('redo').addEventListener('click',function(){go(1);});
  $('zin').addEventListener('click',function(){setZoom(zoom*1.25);});$('zout').addEventListener('click',function(){setZoom(zoom/1.25);});$('zfit').addEventListener('click',function(){setZoom(1);});
  $('name').addEventListener('input',function(){doc.name=this.value;clearTimeout(typeT);typeT=setTimeout(commit,500);});
  // 크기를 바꾸면 내용은 비율을 지켜 줄이거나 늘려 가운데에
  $('size').addEventListener('change',function(){
    var q=this.value.split('x'),w=+q[0],h=+q[1],k=Math.min(w/doc.w,h/doc.h),dx=(w-doc.w*k)/2,dy=(h-doc.h*k)/2;
    doc.items.forEach(function(i){i.x=i.x*k+dx;i.y=i.y*k+dy;i.w*=k;i.h*=k;if(i.size)i.size*=k;if(i.r)i.r*=k;if(i.sw&&(i.t==='shape'||i.t==='image'))i.sw*=k;});
    doc.w=w;doc.h=h;zoom=1;commit();fit();
  });
  new ResizeObserver(fit).observe(stage);
  window.__design={get doc(){return doc;},render:render};

  var first=Z.TEMPLATES.filter(function(t){return WANT==='banner'?t.cat.indexOf('배너')>=0:true;})[0];
  open(Object.assign(first.make(),{name:first.name}));side();
})();
