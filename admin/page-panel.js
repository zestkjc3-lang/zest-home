/* 관리자 화면 「페이지」 탭 — 홈페이지에 적힌 글 · 사진 · 칸 디자인 고치기.
   고칠 수 있는 목록은 미리보기(index.html 의 pageEdits.map())가 알려 준다 — 여기에 따로 적지 않는다.
   고친 것만 data/page.json 에 담는다(모양은 index.html 「페이지 글 · 디자인 고치기」 설명).
   쓰는 곳: admin/index.html 이 ZestPage({...}) 로 만들어 render · onMessage 를 부른다. */
(function(){
  var THEMES=[['','금색 (처음)','#9c7c3c'],['#7d2f36','와인','#7d2f36'],['#2d5a4c','초록','#2d5a4c'],['#24497a','남색','#24497a'],['#5b4a8a','보라','#5b4a8a'],['#3a362d','먹색','#3a362d']];
  var CREAMS=[['','크림 (처음)','#faf7f1'],['#f6f6f4','연회색','#f6f6f4'],['#f2f6fb','연파랑','#f2f6fb'],['#f1f7f3','연초록','#f1f7f3'],['#fbf3f3','연분홍','#fbf3f3']];
  var BGS=[['#ffffff','흰색'],['#faf7f1','크림'],['#f3ede1','베이지'],['#f6f6f4','연회색'],['#f2f6fb','연파랑'],['#f1f7f3','연초록'],['#fbf3f3','연분홍']];
  var DARKS=[['#1c1a15','검정'],['#24324a','남색'],['#2c4a3e','초록'],['#5e252b','와인'],['#7c6127','금색']];
  var INKS=[['#1c1a15','검정'],['#8b8574','회색'],['#9c7c3c','금색'],['#7d2f36','와인'],['#24497a','남색'],['#2d5a4c','초록'],['#ffffff','흰색']];
  var ORDER=['key','text','image','alt','color','size','weight','align','bg','pad','hide','cream','font'];

  window.ZestPage=function(c){
    var el=c.el,map=[],cur='',curKey='',openLook={};

    function items(){return c.items();}
    function find(key){return items().filter(function(i){return i.key===key;})[0]||{};}
    // 값이 비면(undefined · '' — 글만 '' 도 값) 그 칸을 지우고, 남은 칸이 없으면 줄도 지운다. 칸 순서를 늘 같게 — 처음으로 되돌리면 「고친 것 없음」이 되게
    function set(key,prop,val){
      var list=items(),old=find(key),next={key:key};
      ORDER.slice(1).forEach(function(p){
        var v=p===prop?val:old[p];
        if(v!==undefined&&v!==null&&(v!==''||p==='text'||p==='alt'))next[p]=v;
      });
      var out=list.filter(function(i){return i.key!==key;});
      if(Object.keys(next).length>1)out.push(next);
      out.sort(function(a,b){return a.key<b.key?-1:a.key>b.key?1:0;});
      list.splice.apply(list,[0,list.length].concat(out));
      c.changed();
    }
    function clear(keys){
      var list=items(),out=list.filter(function(i){return keys.indexOf(i.key)<0;});
      list.splice.apply(list,[0,list.length].concat(out));c.changed();
    }
    function secOf(k){return map.filter(function(s){return s.key===k;})[0];}
    function plain(t){return String(t||'').replace(/\*([^*\n]+)\*/g,'$1').replace(/\s+/g,' ').trim();}
    function textOf(it){var v=find(it.key).text;return typeof v==='string'?v:it.def;}

    function row(label,kid){return el('div',{'class':'drow'},[el('span',{text:label}),kid]);}
    function press(box,val){[].forEach.call(box.querySelectorAll('[data-v]'),function(b){b.setAttribute('aria-pressed',b.getAttribute('data-v')===(val||'')?'true':'false');});}
    // 색 고르기. list = [값, 이름, 보이는 색]
    function colors(key,prop,list,first){
      var box=el('div',{'class':'chips'}),pick=el('input',{type:'color',title:'다른 색 고르기','aria-label':'다른 색 고르기'});
      function now(){var v=find(key)[prop]||'';press(box,v);pick.value=/^#[0-9a-f]{6}$/i.test(v)?v:'#ffffff';}
      list.forEach(function(o){
        box.appendChild(el('button',{type:'button','class':'c','data-v':o[0],title:o[1],'aria-label':o[1],style:'background:'+(o[2]||o[0]),on:{click:function(){set(key,prop,o[0]);now();}}}));
      });
      if(first)box.appendChild(el('button',{type:'button','data-v':'',text:first,on:{click:function(){set(key,prop,'');now();}}}));
      pick.addEventListener('input',function(){set(key,prop,pick.value);press(box,pick.value);});
      box.appendChild(pick);now();return box;
    }
    function chips(key,prop,list){
      var box=el('div',{'class':'chips'});
      list.forEach(function(o){box.appendChild(el('button',{type:'button','data-v':o[0],text:o[1],on:{click:function(){set(key,prop,o[0]);press(box,o[0]);}}}));});
      press(box,find(key)[prop]);return box;
    }
    function sizer(key){
      var v=Math.round((find(key).size||1)*100),r=el('input',{type:'range',min:'60',max:'180',step:'5','aria-label':'글자 크기'}),l=el('b',{text:v+'%',style:'width:46px;text-align:right;font-size:13px'});
      r.value=v;
      r.addEventListener('input',function(){l.textContent=r.value+'%';set(key,'size',+r.value===100?undefined:+r.value/100);});
      return el('div',{style:'display:flex;flex:1;gap:8px;align-items:center;min-width:0'},[r,l]);
    }

    function send(scroll){c.send({type:'zest-page-mode',on:c.active(),key:curKey,sec:curKey?'':cur,scroll:!!scroll});}
    function go(sec,key,scroll){
      cur=sec||'';curKey=key||'';
      c.rerender();
      if(scroll)send(true);
      var f=curKey&&document.querySelector('[data-pf="'+curKey+'"]');
      if(f){
        // 휴대폰은 위아래 배치 — 붙어 있는 맨 위 줄 바로 아래에 그 글이 오게 내려간다
        if(!c.narrow())f.scrollIntoView({block:'center'});
        else setTimeout(function(){window.scrollTo({top:f.getBoundingClientRect().top+window.scrollY-document.querySelector('.topbar').offsetHeight-12,behavior:'smooth'});},30);
        var ta=f.querySelector('textarea');if(ta&&!c.narrow())ta.focus({preventScroll:true});
      }
    }

    function renderList(body){
      var tip=el('div',{'class':'tip'});
      tip.innerHTML='<b><span class="on-pc">왼쪽</span><span class="on-ph">위</span> 미리보기에서 고칠 글이나 사진을 바로 누르세요.</b><br>글 옆 빈 곳을 누르면 그 칸의 배경색 · 여백을 바꿀 수 있어요. 다 되면 맨 위 <b>「저장하기」</b>.';
      body.appendChild(tip);
      if(!map.length){body.appendChild(el('div',{'class':'hint',style:'color:var(--muted)',text:'미리보기를 불러오는 중이에요…'}));return;}
      body.appendChild(el('div',{'class':'field dt pg-box'},[
        el('h3',{text:'홈페이지 전체'}),
        row('대표 색',colors('@theme','color',THEMES)),
        row('바탕색',colors('@theme','cream',CREAMS)),
        row('제목 글씨',chips('@theme','font',[['','기본'],['noto','본고딕'],['myeongjo','명조'],['dodum','고운돋움']])),
        el('p',{'class':'cap',style:'margin:10px 0 0',text:'대표 색은 단추 · 아이콘 · 작은 제목에, 바탕색은 연한 색 칸에 쓰여요. 배너 · 카드 사진과 글 페이지는 바뀌지 않아요.'})
      ]));
      map.forEach(function(s){
        var n=items().filter(function(i){return i.key==='@'+s.key||i.key.indexOf(s.key+'.')===0;}).length,hid=find('@'+s.key).hide;
        var first=s.items.filter(function(i){return i.type==='text';}).slice(0,3).map(function(i){return plain(textOf(i));}).join(' / ');
        body.appendChild(el('div',{'class':'item'},[
          el('div',{'class':'t',on:{click:function(){go(s.key,'',true);}}},[el('b',{text:s.name+(hid?' (숨김)':'')}),el('small',{text:(n?'고친 곳 '+n+' · ':'')+first,style:'display:block;white-space:nowrap;overflow:hidden;text-overflow:ellipsis'})]),
          el('div',{'class':'ctl'},[c.zbtn('edit-btn','edit','수정',s.name+' 고치기',function(){go(s.key,'',true);})])
        ]));
      });
    }

    function look(it){
      var d=el('details',{'class':'dt pg-look'}),f=find(it.key);
      if(openLook[it.key]||f.color||f.size||f.weight||f.align)d.open=true;
      d.addEventListener('toggle',function(){openLook[it.key]=d.open;});
      d.appendChild(el('summary',{text:'글자 색 · 크기 · 모양'}));
      d.appendChild(row('색',colors(it.key,'color',INKS,'처음 색')));
      d.appendChild(row('크기',sizer(it.key)));
      d.appendChild(row('굵기',chips(it.key,'weight',[['','처음'],['400','보통'],['700','굵게'],['900','아주 굵게']])));
      if(it.block)d.appendChild(row('정렬',chips(it.key,'align',[['','처음'],['left','왼쪽'],['center','가운데'],['right','오른쪽']])));
      return d;
    }
    function textField(it){
      var ta=el('textarea',{rows:'1','class':'pg-text','aria-label':plain(it.def)}),box=el('div',{'class':'field pg-field','data-pf':it.key});
      function fit(){ta.style.height='auto';ta.style.height=(ta.scrollHeight+2)+'px';}
      ta.value=textOf(it);
      ta.addEventListener('input',function(){set(it.key,'text',ta.value===it.def?undefined:ta.value);fit();mark();});
      ta.addEventListener('focus',function(){if(curKey!==it.key){curKey=it.key;send(true);on();}});
      function on(){[].forEach.call(document.querySelectorAll('.pg-field'),function(x){x.classList.toggle('on',x===box);});}
      var reset=el('button',{type:'button','class':'pg-reset',text:'↺ 처음으로',on:{click:function(){clear([it.key]);delete openLook[it.key];c.rerender();}}});
      function mark(){reset.classList.toggle('hidden',!find(it.key).key);}
      box.appendChild(ta);box.appendChild(look(it));box.appendChild(reset);
      box.addEventListener('click',mark);box.addEventListener('input',mark);
      if(it.key===curKey)box.classList.add('on');
      mark();setTimeout(fit,0);
      return box;
    }
    function imageField(it){
      var f=find(it.key),src=f.image||it.src,input=el('input',{type:'file',accept:'image/png,image/jpeg,image/webp'});
      function put(u){set(it.key,'image',u);c.rerender();}
      input.addEventListener('change',function(){
        var file=input.files&&input.files[0];if(!file)return;
        c.readImage(file).then(put,function(err){c.toast(err.message,'err');});
      });
      var acts=el('div',{'class':'acts'},[el('label',{},[document.createTextNode('사진 바꾸기'),input]),el('button',{type:'button',text:'디자인 만들기',on:{click:function(){c.openDesign('banner',put);}}})]);
      if(f.key)acts.appendChild(el('button',{type:'button',text:'처음 사진',on:{click:function(){clear([it.key]);c.rerender();}}}));
      var alt=el('input',{type:'text','aria-label':'사진 설명'});alt.value=typeof f.alt==='string'?f.alt:it.alt;
      alt.addEventListener('input',function(){set(it.key,'alt',alt.value===it.alt?undefined:alt.value);});
      return el('div',{'class':'field pg-field'+(it.key===curKey?' on':''),'data-pf':it.key},[
        el('div',{'class':'photo'},[el('img',{src:c.imgSrc(src),alt:''}),acts]),
        el('span',{'class':'hint',text:'가로 사진 권장 (약 1024 × 717). 아래는 사진 설명 — 사진 속 핵심 문구를 적어요(검색 · 음성 안내용).'}),alt
      ]);
    }
    function renderSec(body,s){
      var k='@'+s.key;
      body.appendChild(el('button',{type:'button','class':'back',text:'← 목록으로',on:{click:function(){go('','');}}}));
      body.appendChild(el('h2',{'class':'pg-h',text:s.name}));
      if(s.opt.length){
        var d=el('div',{'class':'field dt pg-box'},[el('h3',{text:'칸 디자인'})]);
        if(s.opt.indexOf('bg')>=0)d.appendChild(row('배경색',colors(k,'bg',s.key==='contact'?DARKS:BGS,'처음 색')));
        if(s.opt.indexOf('pad')>=0)d.appendChild(row('위아래',chips(k,'pad',[['s','좁게'],['','처음'],['l','넓게']])));
        if(s.opt.indexOf('hide')>=0){
          var ck=el('input',{type:'checkbox'});ck.checked=!!find(k).hide;
          ck.addEventListener('change',function(){set(k,'hide',ck.checked?true:undefined);});
          d.appendChild(el('label',{'class':'pg-hide'},[ck,document.createTextNode(' 홈페이지에서 이 칸 숨기기')]));
          d.appendChild(el('p',{'class':'cap',style:'margin:4px 0 0',text:'미리보기에서는 흐리게 보여요. 이 칸으로 가는 메뉴 · 단추도 같이 숨겨져요.'}));
        }
        body.appendChild(d);
      }
      body.appendChild(el('p',{'class':'pg-cap',text:'글 — Enter 를 누르면 줄이 바뀌고, *별표* 로 감싼 글자는 강조돼요(제목은 대표 색, 나머지는 굵게).'}));
      s.items.forEach(function(it){body.appendChild(it.type==='image'?imageField(it):textField(it));});
      if(s.key==='teachers'||s.key==='blog'||s.key==='hero')body.appendChild(el('p',{'class':'pg-cap',text:{teachers:'강사 사진 · 소개는 「강사진」 탭에서',blog:'카드는 「공지 카드」 탭에서',hero:'가운데 큰 사진은 「메인 배너」 탭에서'}[s.key]+' 고쳐요.'}));
      if(['menu','float','location','contact','footer'].indexOf(s.key)>=0)body.appendChild(el('p',{'class':'pg-cap',text:'전화번호 · 이메일 · 사업자 정보는 전화 걸기 연결 · 예약 창과 함께 바뀌어야 해서 여기서는 못 고쳐요.'}));
      body.appendChild(el('div',{'class':'form-foot'},[
        el('button',{type:'button','class':'btn btn-danger',text:'이 칸 모두 처음으로',on:{click:function(){
          if(!confirm('「'+s.name+'」에서 고친 글 · 사진 · 디자인을 모두 처음으로 돌릴까요?'))return;
          clear([k].concat(s.items.map(function(i){return i.key;})));openLook={};c.rerender();
        }}}),
        el('button',{type:'button','class':'btn',text:'완료',on:{click:function(){go('','');}}})
      ]));
    }

    var css=document.createElement('style');
    css.textContent=
      '.pg-box{border:1px solid var(--z-line);border-radius:6px;padding:14px}.pg-box .drow>span,.pg-look .drow>span{width:58px}'+
      '.pg-h{margin:0 0 12px;font-size:19px}.pg-cap{font-size:13px;line-height:1.55;color:var(--muted);margin:14px 0 10px}'+
      '.dt .chips [aria-pressed="true"]{border-color:var(--ink);background-color:#efeee9;color:var(--ink);font-weight:700}.dt .chips .c[aria-pressed="true"]{box-shadow:0 0 0 2px #fff,0 0 0 4px var(--blue)}'+
      '.pg-field{border:1px solid var(--line);border-radius:10px;padding:8px;margin-bottom:10px}.pg-field.on{border-color:#f08c00;box-shadow:0 0 0 1px #f08c00}'+
      '.field textarea.pg-text{min-height:0;resize:none;overflow:hidden;display:block}'+
      '.pg-look{margin-top:6px}.pg-look summary{cursor:pointer;font-size:13px;color:var(--muted);padding:4px 2px}'+
      '.pg-reset{border:0;background:none;padding:4px 2px;font-size:13px;font-weight:700;color:var(--blue)}'+
      '.pg-hide{display:block;margin-top:14px;font-size:14px;font-weight:600;cursor:pointer}';
    document.head.appendChild(css);

    return {
      render:function(body){var s=cur&&secOf(cur);if(s)renderSec(body,s);else{cur='';curKey='';renderList(body);}},
      home:function(){cur='';curKey='';},
      ready:function(m){if(m)map=m;if(c.active()){c.rerender();}else send();},
      sync:function(){send();},
      // 미리보기에서 누른 글 · 칸을 연다. true = 관리자 화면이 수정 칸 맨 위로 내려 준다(글을 눌렀으면 go 가 그 글로 내려간다)
      open:function(d){
        var s=d.sec||String(d.key||'').split('.')[0];
        if(!secOf(s))return false;
        if(d.key&&!secOf(s).items.some(function(i){return i.key===d.key;}))return false;
        go(s,d.key||'');return !d.key;
      }
    };
  };
})();
