// 글 편집기 — 관리자 미리보기(post.html?edit=1)에서만 불러온다.
//  · 위 도구 막대 = 문서편집 (매니징 문서편집 기능줄 MinutesDocToolbar 를 본뜸: 아이콘 · 풍선 설명 · 줄간격 · 들여쓰기 · 색표 · 링크 창)
//  · 디자인 상자 = 넣기 · 옮기기 · 복제 · 칸 더하기/빼기 · 꾸미기. 오른쪽 칸(admin/index.html 「디자인 도구」)과 메시지로 이어진다
//      관리자 → 글: {type:'zest-tool', cmd, value} / 글 → 관리자: {type:'zest-box', box, img} · {type:'zest-article-edit', id, html}
//  · 되돌리기는 브라우저 기능 대신 글 전체를 사진 찍듯 기억한다 — 상자 옮기기처럼 스크립트로 바꾼 것도 되돌아가게.
window.ZestPostEditor=function(host){
  var content=host.content,origin=location.origin,id=host.id;
  var BOXES=window.ZestBoxes.list,PH=window.ZestBoxes.PH;
  var ready=false,lastRange=null,notifyTimer=null,commitTimer=null,selImg=null,selBox=null,composing=false;
  document.body.classList.add('editing');

  var IC={
    undo:'<path d="M9 14 4 9l5-5"/><path d="M4 9h10.5a5.5 5.5 0 0 1 5.5 5.5a5.5 5.5 0 0 1-5.5 5.5H11"/>',
    redo:'<path d="m15 14 5-5-5-5"/><path d="M20 9H9.5A5.5 5.5 0 0 0 4 14.5A5.5 5.5 0 0 0 9.5 20H13"/>',
    bold:'<path d="M6 12h9a4 4 0 0 1 0 8H7a1 1 0 0 1-1-1V5a1 1 0 0 1 1-1h7a4 4 0 0 1 0 8"/>',
    italic:'<path d="M19 4h-9M14 20H5M15 4 9 20"/>',
    underline:'<path d="M6 4v6a6 6 0 0 0 12 0V4M4 20h16"/>',
    strike:'<path d="M16 4H9a3 3 0 0 0-2.83 4"/><path d="M14 12a4 4 0 0 1 0 8H6M4 12h16"/>',
    color:'<path d="m7 15 5-11 5 11M9 11h6"/>',
    mark:'<path d="m9 11-6 6v3h9l3-3"/><path d="m22 12-4.6 4.6a2 2 0 0 1-2.8 0l-5.2-5.2a2 2 0 0 1 0-2.8L14 4"/>',
    left:'<path d="M21 5H3M15 12H3M17 19H3"/>',center:'<path d="M21 5H3M17 12H7M19 19H5"/>',right:'<path d="M21 5H3M21 12H9M21 19H7"/>',
    ul:'<path d="M3 5h.01M3 12h.01M3 19h.01M8 5h13M8 12h13M8 19h13"/>',
    ol:'<path d="M11 5h10M11 12h10M11 19h10M4 4h1v5M4 9h2M6.5 20H3.4c0-1 2.6-1.925 2.6-3.5a1.5 1.5 0 0 0-2.6-1.02"/>',
    outdent:'<path d="M21 5H11M21 12H11M21 19H11M7 8l-4 4 4 4"/>',indent:'<path d="M21 5H11M21 12H11M21 19H11M3 8l4 4-4 4"/>',
    space:'<path d="M5 4v16M2 7l3-3 3 3M2 17l3 3 3-3M11 6h10M11 12h10M11 18h10"/>',
    link:'<path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71"/><path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71"/>',
    hr:'<path d="M5 12h14"/>',
    image:'<path d="M16 5h6M19 2v6"/><path d="M21 11.5V19a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h7.5"/><path d="m21 15-3.086-3.086a2 2 0 0 0-2.828 0L6 21"/><circle cx="9" cy="9" r="2"/>',
    clear:'<path d="M4 7V4h16v3M5 20h6M13 4 8 20M15 15l5 5M20 15l-5 5"/>',
    box:'<rect width="18" height="7" x="3" y="3" rx="1"/><rect width="9" height="7" x="3" y="14" rx="1"/><rect width="5" height="7" x="16" y="14" rx="1"/>',
    up:'<path d="m5 12 7-7 7 7M12 19V5"/>',down:'<path d="M12 5v14M19 12l-7 7-7-7"/>',
    copy:'<rect width="14" height="14" x="8" y="8" rx="2"/><path d="M4 16c-1.1 0-2-.9-2-2V4c0-1.1.9-2 2-2h10c1.1 0 2 .9 2 2"/>',
    plus:'<path d="M5 12h14M12 5v14"/>',
    del:'<path d="M10 11v6M14 11v6M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6M3 6h18M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/>',
    car:'<path d="m6 9 6 6 6-6"/>'
  };
  function ic(n,cls){return '<svg'+(cls?' class="'+cls+'"':'')+' viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+IC[n]+'</svg>';}
  function all(sel,root){return [].slice.call((root||content).querySelectorAll(sel));}
  function elOf(n){return n&&(n.nodeType===1?n:n.parentElement);}

  var hint=document.createElement('p');hint.className='edit-hint';
  hint.textContent='글자를 바로 눌러 고치세요. 위 = 글자 꾸미기, 「디자인 도구」 칸 = 상자 넣기와 꾸미기. 상자나 사진을 누르면 전용 도구가 나와요.';
  document.querySelector('header').after(hint);

  // ---------- 관리자 화면과 주고받기 ----------
  function post(m){window.parent.postMessage(m,origin);}
  function serialize(){
    var c=content.cloneNode(true);
    all('.sel',c).forEach(function(x){x.classList.remove('sel');if(!x.className)x.removeAttribute('class');});
    return c.innerHTML;
  }
  var first={};   // 처음 열었을 때 — 모두 되돌리면 저장된 글자 그대로 돌려준다(브라우저가 태그를 다르게 적어 「저장 안 됨」이 남지 않게)
  function notify(now){
    clearTimeout(notifyTimer);
    var send=function(){
      var a=host.current();if(!ready||!a)return;
      var h=serialize();post({type:'zest-article-edit',id:a.id,html:h===first.dom?first.html:h});
    };
    if(now)send();else notifyTimer=setTimeout(send,250);
  }
  window.addEventListener('message',function(e){
    if(e.origin!==origin||e.source!==window.parent||!e.data)return;
    if(e.data.type==='zest-tool'){if(ready)runTool(e.data.cmd,e.data.value);return;}
    if(e.data.type!=='zest-article')return;
    var a=e.data.article,cur=host.current();
    if(!a){ready=false;content.contentEditable='false';host.render(null);return;}
    // 쓰는 중에는 본문을 다시 그리지 않는다(커서가 튀지 않게). 처음·다른 글·되돌리기 때만 다시 그린다
    if(!ready||e.data.force||!cur||cur.id!==a.id){
      host.render(a);content.contentEditable='true';content.spellcheck=false;
      document.execCommand('defaultParagraphSeparator',false,'p');
      lastRange=null;selImg=selBox=null;ready=true;first={dom:serialize(),html:a.html};hist=[];at=-1;commit();refresh();
    }else host.update(a);
  });

  // ---------- 되돌리기 · 다시 하기 ----------
  var hist=[],at=-1,pics=[];
  // 새로 넣은 사진(긴 글자)은 한 번만 들고 있고 기록에는 번호만 남긴다
  function pack(h){return h.replace(/data:image\/[^"]+/g,function(u){var k=pics.indexOf(u);if(k<0)k=pics.push(u)-1;return 'zest-pic:'+k+';';});}
  function unpack(h){return h.replace(/zest-pic:(\d+);/g,function(_,k){return pics[+k];});}
  function pathOf(node,off){
    var p=[];
    while(node&&node!==content){p.unshift([].indexOf.call(node.parentNode.childNodes,node));node=node.parentNode;}
    return node?{p:p,o:off}:null;
  }
  function nodeAt(s){
    var n=content;
    for(var i=0;i<s.p.length;i++){if(!n.childNodes[s.p[i]])return null;n=n.childNodes[s.p[i]];}
    return {n:n,o:Math.min(s.o,n.nodeType===3?n.length:n.childNodes.length)};
  }
  function commit(){
    clearTimeout(commitTimer);
    var h=pack(serialize()),r=lastRange&&content.contains(lastRange.startContainer)?lastRange:null;
    var s=r&&{a:pathOf(r.startContainer,r.startOffset),b:pathOf(r.endContainer,r.endOffset)};
    if(at>=0&&hist[at].h===h){hist[at].s=s||hist[at].s;return;}
    hist=hist.slice(0,at+1);hist.push({h:h,s:s});
    if(hist.length>120)hist.shift();
    at=hist.length-1;paintBar();
  }
  function go(d){
    commit();
    if(!hist[at+d])return;
    at+=d;
    var y=window.scrollY,s=hist[at].s;
    content.innerHTML=unpack(hist[at].h);selImg=selBox=null;lastRange=null;
    var a=s&&s.a&&nodeAt(s.a),b=s&&s.b&&nodeAt(s.b);
    if(a&&b){lastRange=document.createRange();lastRange.setStart(a.n,a.o);lastRange.setEnd(b.n,b.o);restore();}
    window.scrollTo(0,y);
    notify(true);refresh();
  }
  // 바꾸는 일은 모두 여기로 — 바꾸기 전 상태를 먼저 기억하고, 바꾼 뒤 관리자 화면에 알린다
  function change(fn){commit();fn();keepRange();commit();notify();refresh();}

  // ---------- 커서 기억 (도구를 눌러도 선택이 사라지지 않게) ----------
  function keepRange(){
    var s=window.getSelection();
    if(s.rangeCount&&content.contains(s.getRangeAt(0).commonAncestorContainer))lastRange=s.getRangeAt(0).cloneRange();
  }
  document.addEventListener('selectionchange',function(){keepRange();later();});
  function restore(){
    content.focus({preventScroll:true});
    if(lastRange&&content.contains(lastRange.startContainer)){var s=window.getSelection();s.removeAllRanges();s.addRange(lastRange);}
  }
  function caretIn(el,select){
    var r=document.createRange();r.selectNodeContents(el);if(!select)r.collapse(false);
    lastRange=r;restore();
  }
  // 태그를 벗기거나 상자를 옮기면 브라우저가 선택을 풀어 버린다 — root 안의 몇 번째 글자였는지 적어 두었다가 다시 고른다
  function holdSel(root,fn){
    var r=lastRange;
    if(!r||!root.contains(r.startContainer)||!root.contains(r.endContainer)){fn();return;}
    function count(n,o){var x=document.createRange();x.setStart(root,0);x.setEnd(n,o);return x.toString().length;}
    var a=count(r.startContainer,r.startOffset),b=r.collapsed?a:count(r.endContainer,r.endOffset);
    var n0=r.startContainer,o0=r.startOffset,flat=r.collapsed;
    fn();
    var out=document.createRange();
    if(flat&&root.contains(n0)&&o0<=(n0.nodeType===3?n0.length:n0.childNodes.length)){out.setStart(n0,o0);lastRange=out;restore();return;}   // 커서만 있으면 그 자리 그대로(빈 칸도)
    var w=document.createTreeWalker(root,NodeFilter.SHOW_TEXT),t,sum=0,s=null,e=null;
    while((t=w.nextNode())){
      if(!s&&a<sum+t.length)s=[t,a-sum];
      if(b<=sum+t.length){e=[t,b-sum];break;}
      sum+=t.length;
    }
    if(!s||!e)return;
    out.setStart(s[0],s[1]);out.setEnd(e[0],e[1]);lastRange=out;restore();
  }
  function here(){return lastRange&&content.contains(lastRange.startContainer)?elOf(lastRange.startContainer):null;}
  function raw(cmd,val){document.execCommand('styleWithCSS',false,true);document.execCommand(cmd,false,val==null?null:val);}
  function exec(cmd,val){change(function(){restore();raw(cmd,val);});}

  // 고른 글이 걸친 가장 안쪽 문단들
  var BLOCK='p,li,h1,h2,h3,h4,figcaption,blockquote,td,th';
  function blocks(){
    if(!here())return [];
    var hit=all(BLOCK).filter(function(b){return lastRange.intersectsNode(b);});
    hit=hit.filter(function(b){return !hit.some(function(c){return c!==b&&b.contains(c);});});
    if(!hit.length){var one=here().closest(BLOCK);if(one&&content.contains(one))hit=[one];}
    return hit;
  }

  // ---------- 글자 · 문단 ----------
  // 글자 크기: 브라우저 기본 명령은 7단계뿐이라, 가장 큰 단계로 적용한 뒤 원하는 px 로 바꾼다
  function setFontSize(px){
    change(function(){
      restore();raw('fontSize','7');keepRange();
      holdSel(content,function(){all('span[style*="font-size"],font[size="7"]').forEach(function(el){
        if(el.tagName!=='FONT'&&!/xxx-large/.test(el.style.fontSize))return;
        var sp=el;
        if(el.tagName==='FONT'){sp=document.createElement('span');while(el.firstChild)sp.appendChild(el.firstChild);el.replaceWith(sp);}
        all('span',sp).forEach(function(x){x.style.fontSize='';x.style.lineHeight='';if(!x.getAttribute('style'))x.removeAttribute('style');});
        sp.style.fontSize=px+'px';sp.style.lineHeight='1.5';
      });});
    });
  }
  var KINDS=[['p','','본문'],['h2','sec-title','소제목'],['h3','','작은 제목'],['p','sec-sub','보조 설명']];
  function setBlock(k){
    change(function(){
      restore();raw('formatBlock',KINDS[k][0]);keepRange();
      blocks().forEach(function(b){
        if(b.tagName.toLowerCase()!==KINDS[k][0])return;
        if(KINDS[k][1])b.className=KINDS[k][1];else b.removeAttribute('class');
      });
    });
  }
  function kindNow(){
    var b=blocks()[0];if(!b)return -1;
    for(var i=KINDS.length-1;i>=0;i--)if(b.tagName.toLowerCase()===KINDS[i][0]&&(!KINDS[i][1]||b.classList.contains(KINDS[i][1])))return i;
    return -1;
  }
  function setSpacing(v){
    change(function(){
      blocks().forEach(function(b){
        b.style.lineHeight=v;
        if(v)all('span',b).forEach(function(s){s.style.lineHeight='';});
        if(!b.getAttribute('style'))b.removeAttribute('style');
      });
    });
  }
  function plainList(){var h=here(),l=h&&h.closest('ul,ol');return l&&content.contains(l)&&!l.className?l:null;}
  function indent(d){
    var li=here()&&here().closest('li');
    if(li&&plainList()){exec(d>0?'indent':'outdent');return;}
    change(function(){
      blocks().forEach(function(b){
        if(!/^(P|H\d)$/.test(b.tagName))return;
        var v=Math.max(0,Math.min(192,(parseFloat(b.style.marginLeft)||0)+d*24));
        b.style.marginLeft=v?v+'px':'';if(!b.getAttribute('style'))b.removeAttribute('style');
      });
    });
  }
  function setList(tag,style){
    change(function(){
      restore();
      var cur=plainList();
      if(!cur||cur.tagName.toLowerCase()!==tag){raw(tag==='ul'?'insertUnorderedList':'insertOrderedList');keepRange();cur=plainList();}
      if(!cur)return;
      // 크롬이 목록을 문단(p) 안에 넣으면 저장한 뒤 모양이 깨진다 — 밖으로 꺼낸다
      var p=cur.parentElement;
      if(p&&p.tagName==='P')holdSel(content,function(){unwrap(p);});
      cur.style.listStyleType=style;cur.style.paddingLeft='1.6em';
    });
  }
  function toggleList(tag){
    var cur=plainList();
    if(cur&&cur.tagName.toLowerCase()===tag)exec(tag==='ul'?'insertUnorderedList':'insertOrderedList');
    else setList(tag,tag==='ul'?'disc':'decimal');
  }
  function unwrap(el){el.replaceWith.apply(el,[].slice.call(el.childNodes));}
  function dropSpans(sel){if(lastRange){var hit=all(sel).filter(function(m){return lastRange.intersectsNode(m);});holdSel(content,function(){hit.forEach(unwrap);});}}
  function hilite(c){
    change(function(){
      restore();raw('hiliteColor',c||'transparent');keepRange();
      if(!c){dropSpans('span.mark');holdSel(content,function(){all('span').forEach(function(s){if(s.style.backgroundColor==='transparent'){s.style.backgroundColor='';if(!s.getAttribute('style')&&!s.className)unwrap(s);}});});}
    });
  }
  function clearFormat(){
    change(function(){
      restore();raw('removeFormat');raw('unlink');keepRange();
      dropSpans('span.mark,span.em,span.sky');
      blocks().forEach(function(b){['lineHeight','marginLeft','textAlign'].forEach(function(k){b.style[k]='';});if(!b.getAttribute('style'))b.removeAttribute('style');});
    });
  }

  // ---------- 디자인 상자 ----------
  // 위에서부터 이름을 찾는다. 옮겨 온 옛 글의 꾸밈(points · hit · solo …)도 같은 도구로 다룬다
  var NAMES=[['.reasons,.points','번호 카드'],['.process,.steps','단계 상자'],['.hook','강조 문구'],['.closing','강조 상자'],['.pair,.awards','사진 2칸'],['.panel','큰 사진'],
    ['.ztable,.table-wrap','표'],['.hits','항목 줄'],['.tags,.words','낱말 칩'],['.zbtnrow','단추'],['.hit','비교 상자'],['.solo,.fig,.figure,.award','사진'],['.gallery','사진 모음'],['.bullets,.checks,.info','목록 상자'],['.letter','편지 상자']];
  var BOX_SEL=NAMES.map(function(n){return n[0];}).join(',');
  function boxAt(n){
    var el=elOf(n),out=null,first=content.querySelector('.article');
    while(el&&el!==content){
      if(el.matches(BOX_SEL))out=el;                              // 가장 바깥 상자를 고른다(단계 상자 안의 단계 줄이 아니라)
      else if(!out&&el.matches('.article')&&el!==first)out=el;    // 더 넣은 글 상자는 통째로 지울 수 있게
      el=el.parentElement;
    }
    return out;
  }
  function boxName(b){
    if(b.matches('.article'))return '글 상자';
    for(var i=0;i<NAMES.length;i++)if(b.matches(NAMES[i][0]))return NAMES[i][1];
    return '상자';
  }
  // 옮겨 온 옛 글에는 새 글 디자인이 꺼져 있어 새 상자를 .zbox 로 감싼다 — 옮기거나 지울 때는 감싼 것까지 함께
  function unit(b){var p=b.parentElement;return p&&p!==content&&p.classList.contains('zbox')&&p.children.length===1?p:b;}
  function holder(b){
    if(b.matches('.panel,.hook,.closing,.article,.solo,.fig,.figure,.award,.zbtnrow,.letter'))return null;
    if(b.matches('ol,ul,.pair,.gallery,.awards,.tags,.words'))return b;
    return b.querySelector('tbody')||b.querySelector('ol,ul,.hit-body');
  }
  function items(b){var h=holder(b);return h?[].slice.call(h.children).filter(function(x){return !x.matches('.flow');}):[];}
  function itemNow(b){
    var h=holder(b),n=here();if(!h)return null;
    while(n&&n.parentElement!==h)n=n.parentElement;
    if(n&&n.matches('.flow'))n=n.previousElementSibling;
    return n||items(b).pop()||null;
  }
  function renumber(b){
    items(b).forEach(function(it,i){
      all('.num,.n,.kicker',it).slice(0,1).forEach(function(x){
        if(/^\s*\d+\s*$/.test(x.textContent))x.textContent=i+1;
        else if(/^\s*STEP\s*\d+\s*$/i.test(x.textContent))x.textContent='STEP '+(i+1);
      });
    });
  }
  function setText(el,t){
    var keep=[].slice.call(el.children).filter(function(c){return c.matches('.num,.n,.kicker');});
    el.textContent='';keep.forEach(function(k){el.appendChild(k);});el.appendChild(document.createTextNode(t));
  }
  // 고른 칸과 같은 모양의 빈 칸
  function blankItem(src){
    var n=src.cloneNode(true),leaf=all('h3,h4,p,figcaption',n);
    all('.sel',n).forEach(function(x){x.classList.remove('sel');});
    all('img',n).forEach(function(im){im.src=PH;['width','height','style','loading'].forEach(function(a){im.removeAttribute(a);});im.alt='';});
    if(n.tagName==='TR'){
      [].slice.call(n.children).forEach(function(c){var d=document.createElement('td');if(c.colSpan>1)d.colSpan=c.colSpan;d.appendChild(document.createElement('br'));c.replaceWith(d);});
      return n;
    }
    all('.words,.tags',n).forEach(function(w){w.innerHTML='<span>낱말</span>';});
    if(leaf.length)leaf.forEach(function(x){setText(x,/^H/.test(x.tagName)?'새 제목':'설명을 적어요.');});
    else if(n.querySelector('b'))[].slice.call(n.children).forEach(function(x){x.textContent=x.tagName==='B'?'항목':'내용을 적어요';});
    else if(!n.querySelector('img'))setText(n,'새 칸');
    return n;
  }
  function addItem(b){
    var it=itemNow(b);if(!it)return;
    change(function(){
      var n=blankItem(it),flow=holder(b).querySelector('.flow');
      it.after(n);if(flow)it.after(flow.cloneNode(true));
      renumber(b);
      caretIn(n.querySelector('h3,h4,p,figcaption,td,b')||n);
      n.scrollIntoView({block:'nearest'});
    });
  }
  function delItem(b){
    var list=items(b),it=itemNow(b);if(!it)return;
    if(list.length<2){delBox(b);return;}
    change(function(){
      var k=list.indexOf(it),near=list[k+1]||list[k-1];
      var fl=it.nextElementSibling&&it.nextElementSibling.matches('.flow')?it.nextElementSibling:it.previousElementSibling&&it.previousElementSibling.matches('.flow')?it.previousElementSibling:null;
      if(fl)fl.remove();it.remove();selImg=null;renumber(b);
      caretIn(near.querySelector('h3,h4,p,figcaption,td,th,b')||near);
    });
  }
  function column(b,add){
    var cell=here()&&here().closest('td,th'),rows=all('tr',b);
    if(rows.some(function(r){return [].some.call(r.children,function(c){return c.colSpan>1||c.rowSpan>1;});})){alert('합쳐진 칸이 있는 표는 세로 줄을 더하거나 뺄 수 없어요.');return;}
    var k=cell&&b.contains(cell)?cell.cellIndex:rows[0].children.length-1;
    if(!add&&rows[0].children.length<2)return;
    change(function(){
      rows.forEach(function(r){
        var c=r.children[k];if(!c)return;
        if(!add){c.remove();return;}
        var n=document.createElement(c.tagName);n.innerHTML='<br>';c.after(n);
      });
      caretIn(rows[0].children[add?k+1:Math.max(0,k-1)]);
    });
  }
  function moveBox(b,d){
    var u=unit(b),s=d<0?u.previousElementSibling:u.nextElementSibling,p=u.parentElement;
    if(!s&&!(p&&p.matches('.lead')))return;
    change(function(){
      holdSel(b,function(){
        if(!s)p[d<0?'before':'after'](u);          // 머리글 칸(.lead) 끝에 닿으면 밖으로
        else s[d<0?'before':'after'](u);
      });
    });
    b.scrollIntoView({block:'nearest'});
  }
  function copyBox(b){change(function(){var u=unit(b),n=u.cloneNode(true);all('.sel',n).forEach(function(x){x.classList.remove('sel');});u.after(n);selImg=null;selBox=n.matches(BOX_SEL+',.article')?n:n.firstElementChild;caretIn(selBox.querySelector(BLOCK)||selBox);});}
  function delBox(b){
    change(function(){
      var u=unit(b),near=u.nextElementSibling||u.previousElementSibling,p=u.parentElement;
      u.remove();selImg=selBox=null;
      if(!near){near=newLine();p.appendChild(near);}
      var t=near.matches(BLOCK)?near:near.querySelector(BLOCK);
      if(t)caretIn(t);else lastRange=null;
    });
  }
  function newLine(){var p=document.createElement('p');p.innerHTML='<br>';return p;}
  function lineAfter(b){change(function(){var p=newLine();unit(b).after(p);caretIn(p);p.scrollIntoView({block:'nearest'});});}

  // 상자 넣기 — 커서가 있는 문단(상자 안이면 그 상자) 바로 아래에
  function insertBlock(html,whole){
    var made;
    change(function(){
      var tmp=document.createElement('div');tmp.innerHTML=html;
      made=tmp.firstElementChild;var put=made;
      if(content.classList.contains('legacy')){put=document.createElement('div');put.className='zbox';put.appendChild(made);}
      var cur=here(),b=cur&&boxAt(cur);
      if(cur===content)cur=content.children[Math.min(lastRange.startOffset,content.children.length-1)]||null;
      if(b)cur=unit(b);
      if(whole||!cur){
        var arts=all('.article'),last=arts[arts.length-1];
        if(whole||!last)content.appendChild(put);
        else last.appendChild(put);
      }else{
        while(cur.parentElement!==content&&!cur.parentElement.matches('.article,.lead,.zbox'))cur=cur.parentElement;
        // 글 상자 자체가 잡히면(빈 곳을 누름) 그 안 맨 끝에
        if(cur.matches('.article,.lead'))cur.appendChild(put);
        else{cur.after(put);if(cur.tagName==='P'&&!cur.textContent.trim()&&!cur.querySelector('img'))cur.remove();}
      }
      if(!put.nextElementSibling&&!whole)put.after(newLine());   // 상자 아래에 이어 쓸 자리
      var im=made.querySelector('img');
      selBox=boxAt(made);setImg(im&&!made.querySelector('h1,h3')?im:null);
      var t=made.matches(BLOCK)?made:made.querySelector('h1,h3,p,figcaption,b,th,a,span');
      if(t)caretIn(t,!t.querySelector('.num'));
    });
    made.scrollIntoView({block:'center',behavior:'smooth'});
  }
  function insertBox(key){BOXES.forEach(function(o){if(o.key===key)insertBlock(o.html,key==='article');});}

  // 꾸미기 — 번호 카드·단계·사진 칸은 칸마다, 나머지는 상자에
  function skins(b){
    if(b.matches('.reasons,.points,.process,.steps,.pair,.gallery,.awards,.tags,.words'))return items(b);
    if(b.matches('.zbtnrow'))return all('a',b);
    return [b];
  }
  var SKIN=['background','borderColor','borderWidth','borderStyle','borderRadius','padding'];
  function skin(b,k,v){
    change(function(){
      if(k==='align'){b.style.textAlign=v;all(BLOCK,b).forEach(function(x){x.style.textAlign=v;if(!x.getAttribute('style'))x.removeAttribute('style');});}
      else if(k==='space'){b.style.marginTop=v;b.style.marginBottom=v;}
      else if(k==='reset'){
        skins(b).concat(b).forEach(function(x){SKIN.concat('marginTop','marginBottom','textAlign').forEach(function(p){x.style[p]='';});});
        all(BLOCK,b).forEach(function(x){x.style.textAlign='';if(!x.getAttribute('style'))x.removeAttribute('style');});
        if(b.matches('.zbtnrow'))b.style.textAlign='center';
      }else skins(b).forEach(function(x){
        if(k==='bg')x.style.background=v;
        if(k==='border'){x.style.borderStyle=v==='none'?'none':v?'solid':'';x.style.borderWidth=v&&v!=='none'?'2px':'';x.style.borderColor=v==='none'?'':v;}
        if(k==='radius')x.style.borderRadius=v;
        if(k==='pad')x.style.padding=v;
      });
      skins(b).concat(b).forEach(function(x){if(!x.getAttribute('style'))x.removeAttribute('style');});
    });
  }

  // ---------- 사진 ----------
  function readImage(file){
    return new Promise(function(resolve,reject){
      if(!/^image\/(png|jpeg|webp)$/.test(file.type))return reject(new Error('JPG, PNG, WEBP 사진만 넣을 수 있어요.'));
      if(file.size>20*1024*1024)return reject(new Error('사진이 너무 커요 (20MB 이하).'));
      var fr=new FileReader();
      fr.onerror=function(){reject(new Error('사진을 읽지 못했어요.'));};
      fr.onload=function(){
        var url=fr.result,img=new Image();
        img.onerror=function(){reject(new Error('사진을 열지 못했어요.'));};
        img.onload=function(){
          var MAX=1600;
          if(img.naturalWidth<=MAX&&file.size<=1.2*1024*1024)return resolve(url);
          var w=Math.min(MAX,img.naturalWidth),h=Math.round(img.naturalHeight*w/img.naturalWidth);
          var c=document.createElement('canvas');c.width=w;c.height=h;c.getContext('2d').drawImage(img,0,0,w,h);
          resolve(file.type==='image/png'?c.toDataURL('image/png'):c.toDataURL('image/jpeg',0.88));
        };
        img.src=url;
      };
      fr.readAsDataURL(file);
    });
  }
  function pickImage(cb,many){
    var inp=document.createElement('input');inp.type='file';inp.accept='image/png,image/jpeg,image/webp';inp.multiple=!!many;
    inp.onchange=function(){readAll([].slice.call(inp.files||[]),cb);};
    inp.click();
  }
  function readAll(files,cb){Promise.all(files.map(readImage)).then(function(us){if(us.length)cb(us);}).catch(function(e){alert(e.message);});}
  function putImages(us){us.forEach(function(u){insertBlock('<figure class="fig"><img src="'+u+'" alt=""><figcaption>사진 설명 (지워도 돼요)</figcaption></figure>');});}
  function setImg(im){all('img.sel').forEach(function(x){x.classList.remove('sel');});selImg=im||null;if(im)im.classList.add('sel');}
  function imgWidth(v){
    if(!selImg)return;
    change(function(){var s=selImg.style,on=v&&v<100;s.width=on?v+'%':'';s.display=on?'block':'';s.marginLeft=s.marginRight=on?'auto':'';if(!selImg.getAttribute('style'))selImg.removeAttribute('style');});
  }
  function delImg(){
    if(!selImg)return;
    var f=selImg.closest('figure'),b=boxAt(selImg),one=b&&b.querySelectorAll('img').length===1;
    // 사진만 있는 상자(큰 사진 · 사진)는 상자째, 여러 장짜리는 그 칸만
    if(one&&b.matches('.panel,.fig,.solo,.figure,.award')){delBox(b);return;}
    change(function(){var t=f&&content.contains(f)&&f.querySelectorAll('img').length===1?f:selImg;t.remove();selImg=null;});
  }
  var imgTools=bar('imgTools');
  [['작게',40],['중간',70],['원래 크기',100]].forEach(function(o){tool(imgTools,o[0],'',function(){imgWidth(o[1]);});});
  tool(imgTools,'사진 바꾸기','',function(){var im=selImg;pickImage(function(us){if(content.contains(im))change(function(){im.src=us[0];im.removeAttribute('width');im.removeAttribute('height');if(im.parentElement.tagName==='A'&&/\.(png|jpe?g|webp)/i.test(im.parentElement.getAttribute('href')||''))unwrap(im.parentElement);});});});
  tool(imgTools,ic('del'),'사진 지우기',delImg);

  // ---------- 고른 상자 · 사진 위의 작은 도구 ----------
  function bar(idn){var d=document.createElement('div');d.id=idn;d.className='hidden';document.body.appendChild(d);d.addEventListener('mousedown',function(e){e.preventDefault();});return d;}
  function tool(p,label,tip,fn){
    var b=document.createElement('button');b.type='button';b.innerHTML=label;
    if(tip){b.setAttribute('data-tip',tip);b.setAttribute('aria-label',tip);}
    b.addEventListener('click',fn);p.appendChild(b);return b;
  }
  var mark=document.createElement('div');mark.id='boxMark';mark.className='hidden';document.body.appendChild(mark);
  var boxTools=bar('boxTools'),boxLabel=document.createElement('b');boxTools.appendChild(boxLabel);
  function onBox(cmd){return function(){boxCmd(cmd);};}
  tool(boxTools,ic('up'),'위로 옮기기',onBox('up'));
  tool(boxTools,ic('down'),'아래로 옮기기',onBox('down'));
  var bAdd=tool(boxTools,ic('plus')+'칸','같은 칸 하나 더',onBox('add'));
  tool(boxTools,ic('copy'),'상자 복제',onBox('copy'));
  tool(boxTools,ic('del'),'상자 지우기',onBox('del'));
  function boxCmd(cmd,v){
    var b=selBox;if(!b||!content.contains(b))return;
    ({up:function(){moveBox(b,-1);},down:function(){moveBox(b,1);},add:function(){addItem(b);},remove:function(){delItem(b);},copy:function(){copyBox(b);},del:function(){delBox(b);},
      line:function(){lineAfter(b);},colAdd:function(){column(b,true);},colDel:function(){column(b,false);},skin:function(){skin(b,v[0],v[1]);}}[cmd]||function(){})();
  }
  // 오른쪽 「디자인 도구」 칸에서 온 일
  function runTool(cmd,v){
    if(cmd==='insert')insertBox(v);
    // 「디자인 만들기」에서 완성한 그림 — 관리자 화면이 zest-design-open 을 받아 창을 띄우고 돌려준다
    else if(cmd==='putImage'){if(/^data:image\/(png|jpeg);base64,[A-Za-z0-9+\/=]+$/.test(String(v)))putImages([v]);}
    else if(cmd==='imgWidth')imgWidth(+v);
    else if(cmd==='imgAlt'){if(selImg){selImg.alt=String(v);clearTimeout(commitTimer);commitTimer=setTimeout(commit,500);notify();}}
    else boxCmd(cmd,v);
  }
  function place(){
    var top=tb.getBoundingClientRect().bottom+4;
    function put(el,r,x,y){
      var show=r&&r.bottom>top+20&&r.top<window.innerHeight;
      el.classList.toggle('hidden',!show);if(!show)return;
      el.style.left=Math.max(4,Math.min(x,window.innerWidth-el.offsetWidth-4))+'px';el.style.top=Math.max(top,y)+'px';
    }
    var b=selBox&&selBox.getBoundingClientRect(),m=selImg&&selImg.getBoundingClientRect();
    mark.classList.toggle('hidden',!b);
    if(b){mark.style.left=(b.left-5)+'px';mark.style.top=(b.top-5)+'px';mark.style.width=(b.width+10)+'px';mark.style.height=(b.height+10)+'px';}
    put(boxTools,b,b?b.right-boxTools.offsetWidth:0,b?b.top-42:0);
    put(imgTools,m,m?m.left+8:0,m?Math.max(m.top+8,top+(b&&b.top-42<top?38:0)):0);
  }
  window.addEventListener('scroll',place,{passive:true});window.addEventListener('resize',place);
  if(window.ResizeObserver)new ResizeObserver(place).observe(content);

  // 커서가 바뀌면 — 도구 막대 켜짐 · 고른 상자 · 오른쪽 칸을 맞춘다
  var wait=0,lastState='';
  function later(){if(!wait)wait=requestAnimationFrame(function(){wait=0;refresh();});}
  function refresh(){
    if(!ready)return;
    if(selImg&&!content.contains(selImg))selImg=null;
    var h=here();selBox=selImg?boxAt(selImg):h?boxAt(h):null;
    if(selBox){boxLabel.textContent=boxName(selBox);bAdd.classList.toggle('hidden',!holder(selBox));}
    place();paintBar();
    var s=selBox&&(skins(selBox)[0]||selBox),cs=s&&getComputedStyle(s);
    var state={type:'zest-box',
      box:selBox?{name:boxName(selBox),items:items(selBox).length,table:!!selBox.querySelector('table'),bg:cs.backgroundColor,styled:!!s.getAttribute('style')}:null,
      img:selImg?{width:parseInt(selImg.style.width,10)||100,alt:selImg.getAttribute('alt')||''}:null};
    var j=JSON.stringify(state);if(j!==lastState){lastState=j;post(state);}
  }

  content.addEventListener('click',function(e){
    var im=e.target.closest('img');setImg(im&&content.contains(im)?im:null);
    if(im){var r=document.createRange();r.selectNode(im);r.collapse(false);lastRange=r;}
    if(e.target.closest('a'))e.preventDefault();
    refresh();
  });
  content.addEventListener('input',function(){
    if(selImg)setImg(null);
    notify();later();
    clearTimeout(commitTimer);commitTimer=setTimeout(function(){if(!composing)commit();},500);
  });
  content.addEventListener('compositionstart',function(){composing=true;});
  content.addEventListener('compositionend',function(){composing=false;clearTimeout(commitTimer);commitTimer=setTimeout(commit,500);});
  content.addEventListener('beforeinput',function(e){
    if(e.inputType==='historyUndo'){e.preventDefault();go(-1);}
    if(e.inputType==='historyRedo'){e.preventDefault();go(1);}
  });
  document.addEventListener('keydown',function(e){
    if(e.isComposing)return;
    if(e.key==='Escape'&&pop){e.preventDefault();closePop();restore();return;}
    if(!content.contains(document.activeElement))return;
    var mod=e.metaKey||e.ctrlKey,k=e.key.toLowerCase(),c=e.code;
    if(mod&&c==='KeyS'){e.preventDefault();commit();notify(true);}
    else if(mod&&c==='KeyZ'){e.preventDefault();go(e.shiftKey?1:-1);}
    else if(mod&&c==='KeyY'){e.preventDefault();go(1);}
    else if(mod&&c==='KeyK'){e.preventDefault();linkPop(bLink);}
    else if(mod&&!e.shiftKey&&(c==='KeyB'||c==='KeyI'||c==='KeyU')){e.preventDefault();exec({KeyB:'bold',KeyI:'italic',KeyU:'underline'}[c]);}
    else if(k==='tab'){
      e.preventDefault();
      var cell=here()&&here().closest('td,th');
      if(!cell){indent(e.shiftKey?-1:1);return;}
      var cells=all('td,th',cell.closest('table')),n=cells[cells.indexOf(cell)+(e.shiftKey?-1:1)];
      if(n)caretIn(n,true);else if(!e.shiftKey&&selBox&&holder(selBox))addItem(selBox);
    }
    else if(/^arrow/.test(k)&&selImg)setImg(null);
    else if((k==='delete'||k==='backspace')&&selImg){e.preventDefault();delImg();}
  });

  // 붙여넣기: 사진 파일은 사진으로, 다른 곳에서 복사한 글은 꾸밈을 정리해서, 표(엑셀·한글)는 표 상자로
  content.addEventListener('paste',function(e){
    var cd=e.clipboardData;if(!cd)return;
    var html=cd.getData('text/html'),files=[].slice.call(cd.files||[]).filter(function(f){return /^image\//.test(f.type);});
    var TABLE=['table','tbody','thead','tr','td','th'],TEXT=['p','br','b','strong','i','em','u','s','a','ul','ol','li','h2','h3','blockquote'];
    if(/<table/i.test(html)&&window.DOMPurify){          // 엑셀은 표와 함께 그림 파일도 준다 — 표를 먼저 본다
      var d=document.createElement('div');d.innerHTML=DOMPurify.sanitize(html,{ALLOWED_TAGS:TABLE.concat('br','b','strong'),ALLOWED_ATTR:['colspan','rowspan']});
      var ts=d.querySelectorAll('table'),rest=d.cloneNode(true);all('table',rest).forEach(function(t){t.remove();});
      if(ts.length===1&&!rest.textContent.trim()&&!(here()&&here().closest('table'))){
        e.preventDefault();
        if(!ts[0].querySelector('th')&&ts[0].rows.length>1)[].slice.call(ts[0].rows[0].cells).forEach(function(c){   // 첫 줄은 제목 줄로
          var h=document.createElement('th');if(c.colSpan>1)h.colSpan=c.colSpan;if(c.rowSpan>1)h.rowSpan=c.rowSpan;h.innerHTML=c.innerHTML;c.replaceWith(h);
        });
        insertBlock('<div class="ztable">'+ts[0].outerHTML+'</div>');return;
      }
    }
    if(files.length&&!cd.getData('text/plain')){e.preventDefault();readAll(files,putImages);return;}
    if(html&&window.DOMPurify){
      e.preventDefault();
      change(function(){restore();raw('insertHTML',DOMPurify.sanitize(html,{ALLOWED_TAGS:TEXT,ALLOWED_ATTR:['href']}));});
      return;
    }
    var t=cd.getData('text/plain');
    if(t){e.preventDefault();change(function(){restore();document.execCommand('insertText',false,t);});}
  });
  // 사진 파일 끌어다 놓기 — 놓은 자리의 문단 아래에
  document.addEventListener('dragover',function(e){if([].indexOf.call(e.dataTransfer.types,'Files')>=0)e.preventDefault();});
  document.addEventListener('drop',function(e){
    var fs=[].slice.call(e.dataTransfer.files||[]);if(!fs.length)return;
    e.preventDefault();
    var r=document.caretRangeFromPoint&&document.caretRangeFromPoint(e.clientX,e.clientY);
    if(r&&content.contains(r.startContainer))lastRange=r;
    readAll(fs,putImages);
  });

  // ---------- 펼침 창 ----------
  var pop=null,popBtn=null;
  function closePop(){if(pop){pop.remove();pop=null;popBtn.setAttribute('aria-expanded','false');popBtn=null;}}
  document.addEventListener('mousedown',function(e){if(pop&&!pop.contains(e.target)&&!popBtn.contains(e.target))closePop();});
  window.addEventListener('blur',function(){if(document.activeElement!==document.body)return;closePop();});
  function openPop(btn,build){
    var again=popBtn===btn;closePop();if(again)return;
    pop=document.createElement('div');pop.className='zpop';popBtn=btn;btn.setAttribute('aria-expanded','true');
    build(pop);document.body.appendChild(pop);
    pop.addEventListener('mousedown',function(e){if(!e.target.closest('input'))e.preventDefault();});
    var r=btn.getBoundingClientRect();
    pop.style.left=Math.max(8,Math.min(r.left,window.innerWidth-pop.offsetWidth-8))+'px';pop.style.top=(r.bottom+6)+'px';
    var f=pop.querySelector('[data-focus]');if(f){f.focus();f.select();}
  }
  function button(p,label,cls,fn){var b=document.createElement('button');b.type='button';b.textContent=label;if(cls)b.className=cls;b.addEventListener('click',fn);p.appendChild(b);return b;}
  var BRAND=['#1c1a15','#514c41','#8b8574','#7d2f36','#c8463d','#e0663a','#9c7c3c','#2d5a4c','#24497a','#2f6fed'];
  var PALETTE=['#000000','#434343','#666666','#999999','#b7b7b7','#cccccc','#d9d9d9','#efefef','#f3f3f3','#ffffff',
    '#980000','#ff0000','#ff9900','#ffff00','#00ff00','#00ffff','#4a86e8','#0000ff','#9900ff','#ff00ff',
    '#e6b8af','#f4cccc','#fce5cd','#fff2cc','#d9ead3','#d0e0e3','#c9daf8','#cfe2f3','#d9d2e9','#ead1dc',
    '#dd7e6b','#ea9999','#f9cb9c','#ffe599','#b6d7a8','#a2c4c9','#a4c2f4','#9fc5e8','#b4a7d6','#d5a6bd',
    '#a61c00','#cc0000','#e69138','#f1c232','#6aa84f','#45818e','#3c78d8','#3d85c6','#674ea7','#a64d79',
    '#5b0f00','#660000','#783f04','#7f6000','#274e13','#0c343d','#1c4587','#073763','#20124d','#4c1130'];
  function colorPop(btn,first,firstName,none,fn){
    openPop(btn,function(p){
      function sw(name,cs){
        var l=document.createElement('div');l.className='lbl';l.textContent=name;p.appendChild(l);
        var w=document.createElement('div');w.className='sw';p.appendChild(w);
        cs.forEach(function(c){var b=button(w,'','',function(){closePop();fn(c);});b.style.background=c;b.title=c;b.setAttribute('aria-label',c);});
      }
      sw(firstName,first);sw('전체 색',PALETTE);
      var f=document.createElement('div');f.className='foot';p.appendChild(f);
      var i=document.createElement('input');i.type='color';i.value='#7d2f36';i.title='다른 색 고르기';i.addEventListener('change',function(){closePop();fn(i.value);});f.appendChild(i);
      button(f,none,'',function(){closePop();fn('');});
    });
  }
  function menuPop(btn,opts,now,fn){
    openPop(btn,function(p){
      var m=document.createElement('div');m.className='menu';p.appendChild(m);
      opts.forEach(function(o){button(m,o[1],'',function(){closePop();fn(o[0]);}).setAttribute('aria-checked',o[0]===now?'true':'false');});
    });
  }
  function linkNow(){var a=here()&&here().closest('a');return a&&content.contains(a)?a:null;}
  function linkPop(btn){
    if(!here())return;
    var a=linkNow(),keep=lastRange.cloneRange(),picked=a?a.textContent:String(keep);
    openPop(btn,function(p){
      function row(label,val,ph){
        var l=document.createElement('label'),i=document.createElement('input');l.appendChild(document.createTextNode(label));
        i.type='text';i.value=val;i.placeholder=ph;l.appendChild(i);p.appendChild(l);
        i.addEventListener('keydown',function(e){if(e.key==='Enter'&&!e.isComposing){e.preventDefault();ok();}});return i;
      }
      // 이미 고른 글자가 있으면 글자는 그대로 두고 주소만 건다(꾸밈이 풀리지 않게)
      var txt=picked?null:row('글자','','비우면 주소를 그대로 써요');
      var url=row('주소',a?a.getAttribute('href')||'':'','https://…  또는 전화번호');url.setAttribute('data-focus','');
      var err=document.createElement('p');err.className='err hidden';err.textContent='연결할 주소를 적어 주세요.';p.appendChild(err);
      var f=document.createElement('div');f.className='foot';p.appendChild(f);
      if(a)button(f,'링크 없애기','',function(){closePop();change(function(){unwrap(a);});});
      button(f,'취소','',function(){closePop();restore();});
      button(f,'적용','pri',ok);
      function ok(){
        var u=url.value.trim();
        if(!u||/^\s*(javascript|data|vbscript):/i.test(u)){err.classList.remove('hidden');url.focus();return;}
        if(/^[\d-]{8,14}$/.test(u))u='tel:'+u.replace(/-/g,'');
        else if(/^[^\s@\/]+@[^\s@\/]+\.\w+$/.test(u))u='mailto:'+u;
        else if(!/^(https?:|mailto:|tel:|#|\/|[\w-]+\.html)/i.test(u))u='https://'+u;
        var t=txt&&(txt.value.trim()||u);
        closePop();lastRange=keep;
        change(function(){
          if(a){a.setAttribute('href',u);return;}
          restore();
          if(t){var n=document.createElement('a');n.href=u;n.textContent=t;raw('insertHTML',n.outerHTML);}
          else raw('createLink',u);
        });
      }
    });
  }

  // ---------- 위 도구 막대 ----------
  var tb=document.createElement('div');tb.id='tb';tb.setAttribute('role','toolbar');tb.setAttribute('aria-label','문서 편집');
  document.body.insertBefore(tb,document.body.firstChild);
  function sep(){var s=document.createElement('span');s.className='sep';tb.appendChild(s);}
  function btn(html,tip,fn){
    var b=document.createElement('button');b.type='button';b.innerHTML=html;b.setAttribute('data-tip',tip);b.setAttribute('aria-label',tip);
    b.addEventListener('mousedown',function(e){e.preventDefault();});b.addEventListener('click',function(){fn(b);});tb.appendChild(b);return b;
  }
  function select(cls,tip,opts,fn){
    var s=document.createElement('select');s.className=cls;s.setAttribute('data-tip',tip);s.setAttribute('aria-label',tip);
    [['',tip]].concat(opts).forEach(function(o,i){var op=document.createElement('option');op.value=o[0];op.textContent=o[1];op.hidden=!i;s.appendChild(op);});
    s.addEventListener('change',function(){var v=s.value;s.selectedIndex=0;if(v!=='')fn(v);});
    tb.appendChild(s);return s;
  }
  var car=ic('car','car');
  var bUndo=btn(ic('undo'),'실행취소 (Ctrl+Z)',function(){go(-1);}),bRedo=btn(ic('redo'),'재실행 (Ctrl+Y)',function(){go(1);});
  sep();
  var FONTS=[['Pretendard, sans-serif','프리텐다드'],['"Nanum Myeongjo", serif','나눔명조'],['GmarketSansMedium, sans-serif','G마켓 산스'],['GmarketSansBold, sans-serif','G마켓 굵게']];
  var sKind=select('s-block','문단 모양',KINDS.map(function(k,i){return [String(i),k[2]];}),function(v){setBlock(+v);});
  var sFont=select('s-font','글씨체',FONTS,function(v){exec('fontName',v);});
  var sSize=select('s-size','글씨 크기',[12,13,14,15,16,17,18,20,22,24,28,32,38,46].map(function(n){return [String(n),String(n)];}),function(v){setFontSize(+v);});
  sep();
  var states=[['bold','굵게 (Ctrl+B)','bold'],['italic','기울임 (Ctrl+I)','italic'],['underline','밑줄 (Ctrl+U)','underline'],['strike','취소선','strikeThrough']].map(function(o){return [btn(ic(o[0]),o[1],function(){exec(o[2]);}),o[2]];});
  var bColor=btn(ic('color')+'<i></i>','글자색',function(b){colorPop(b,BRAND,'제스트 색','기본 색',function(c){if(c)exec('foreColor',c);else change(function(){
    restore();raw('foreColor','#010203');keepRange();
    holdSel(content,function(){all('span,font').forEach(function(s){if(s.style.color==='rgb(1, 2, 3)'){all('span',s).forEach(function(x){x.style.color='';if(!x.getAttribute('style'))x.removeAttribute('style');});s.style.color='';if(!s.getAttribute('style')&&!s.className)unwrap(s);}});});
  });});});bColor.className='cbar';
  btn(ic('mark'),'형광펜',function(b){colorPop(b,['#ffe56a','#fff3bf','#ffd8a8','#ffc9c9','#d3f9d8','#c5f6fa','#d0ebff','#e5dbff','#f6ecec','#f1f3f5'],'형광펜','형광펜 지우기',hilite);});
  btn(ic('clear'),'서식 초기화 — 고른 글자의 꾸밈 지우기',clearFormat);
  sep();
  [['left','왼쪽 정렬','justifyLeft'],['center','가운데 정렬','justifyCenter'],['right','오른쪽 정렬','justifyRight']].forEach(function(o){states.push([btn(ic(o[0]),o[1],function(){exec(o[2]);}),o[2]]);});
  btn(ic('space')+car,'줄간격',function(b){
    var x=blocks()[0],now=x?x.style.lineHeight:'';
    menuPop(b,[['','기본'],['1.2','한 줄 간격'],['1.5','1.5'],['1.75','1.75'],['2','두 줄 간격'],['2.4','아주 넓게']],now,setSpacing);
  });
  sep();
  var bUl=btn(ic('ul'),'점 목록',function(){toggleList('ul');});
  var bOl=btn(ic('ol'),'번호 목록',function(){toggleList('ol');});
  btn(car,'목록 모양 고르기',function(b){
    var l=plainList(),now=l?l.tagName.toLowerCase()+'|'+l.style.listStyleType:'';
    menuPop(b,[['ul|disc','● 점'],['ul|circle','○ 동그라미'],['ul|square','■ 네모'],['ol|decimal','1. 2. 3.'],['ol|upper-alpha','A. B. C.'],['ol|lower-alpha','a. b. c.'],['ol|upper-roman','I. II. III.'],['ol|hangul','가. 나. 다.']],now,function(v){v=v.split('|');setList(v[0],v[1]);});
  });
  btn(ic('outdent'),'내어쓰기 (Shift+Tab)',function(){indent(-1);});
  btn(ic('indent'),'들여쓰기 (Tab)',function(){indent(1);});
  sep();
  var bLink=btn(ic('link'),'링크 (Ctrl+K)',linkPop);
  btn(ic('hr'),'가로 구분선',function(){insertBlock('<hr>');});
  btn(ic('image')+'사진','사진 넣기 (여러 장 가능)',function(){pickImage(putImages,true);});
  btn(ic('image')+'디자인 만들기','템플릿으로 그림을 만들어 커서 아래에 넣기',function(){window.parent.postMessage({type:'zest-design-open'},location.origin);});
  btn(ic('box')+'디자인 상자'+car,'커서 아래에 디자인 상자 넣기',function(b){menuPop(b,BOXES.map(function(o){return [o.key,o.name];}),null,insertBox);});

  function cmdState(c){try{return document.queryCommandState(c);}catch(e){return false;}}
  function paintBar(){
    bUndo.disabled=at<=0;bRedo.disabled=at>=hist.length-1;
    var h=here(),l=plainList();
    states.forEach(function(s){s[0].setAttribute('aria-pressed',h&&cmdState(s[1])?'true':'false');});
    bUl.setAttribute('aria-pressed',l&&l.tagName==='UL'?'true':'false');bOl.setAttribute('aria-pressed',l&&l.tagName==='OL'?'true':'false');
    bLink.setAttribute('aria-pressed',linkNow()?'true':'false');
    if(!h)return;
    var cs=getComputedStyle(h),k=kindNow(),fam=cs.fontFamily.toLowerCase(),fn=FONTS.filter(function(f){return fam.replace(/"/g,'').indexOf(f[0].split(',')[0].replace(/"/g,'').toLowerCase())===0;})[0];
    sKind.options[0].textContent=k<0?'문단 모양':KINDS[k][2];
    sFont.options[0].textContent=fn?fn[1]:'글씨체';
    sSize.options[0].textContent=String(Math.round(parseFloat(cs.fontSize)));
    bColor.querySelector('i').style.background=cs.color;
  }
  paintBar();

  // 풍선 설명 — 매니징 기능줄처럼 0.4초 뒤에(마우스만)
  var tip=null,tipTimer=0,tipEl=null;
  function hideTip(){clearTimeout(tipTimer);if(tip){tip.remove();tip=null;}tipEl=null;}
  document.addEventListener('mouseover',function(e){
    var t=e.target.closest&&e.target.closest('[data-tip]');if(t===tipEl)return;
    hideTip();if(!t||!window.matchMedia('(hover:hover)').matches)return;
    tipEl=t;tipTimer=setTimeout(function(){
      tip=document.createElement('div');tip.className='ztip';tip.textContent=t.getAttribute('data-tip');document.body.appendChild(tip);
      var r=t.getBoundingClientRect(),half=tip.offsetWidth/2+4;
      tip.style.left=Math.max(half,Math.min(r.left+r.width/2,window.innerWidth-half))+'px';tip.style.top=(r.bottom+6)+'px';
    },400);
  });
  document.addEventListener('pointerdown',hideTip,true);

  post({type:'zest-ready',page:'post',id:id});
};
