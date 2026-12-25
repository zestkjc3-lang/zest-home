// 관리자 화면 「방문 통계」 창 — 조회수 · 방문자 · 접속 지역. 숫자는 매니징 서버 GET /api/homepage/stats, 세는 쪽은 /visit.js.
// 고치면 admin/index.html 의 visit-stats.js?v= 를 올린다.
window.ZestVisitStats=function(opt){
  // opt: {box, load(days) → Promise, title(글 아이디) → 제목}
  var SIDO={11:'서울',26:'부산',27:'대구',28:'인천',29:'광주',30:'대전',31:'울산',36:'세종',41:'경기',42:'강원',43:'충북',44:'충남',45:'전북',46:'전남',47:'경북',48:'경남',49:'제주',50:'세종',51:'강원',52:'전북'};
  // 지역 서비스가 도시를 영어로 준다 — 자주 나올 곳만 한글로, 없는 이름은 온 그대로.
  var CITY={bucheon:'부천',siheung:'시흥',gwangmyeong:'광명',gimpo:'김포',ansan:'안산',anyang:'안양',gunpo:'군포',uiwang:'의왕',gwacheon:'과천',suwon:'수원',seongnam:'성남',yongin:'용인',hwaseong:'화성',osan:'오산',pyeongtaek:'평택',goyang:'고양',paju:'파주',uijeongbu:'의정부',namyangju:'남양주',guri:'구리',hanam:'하남',icheon:'이천',anseong:'안성',yangju:'양주',pocheon:'포천',dongducheon:'동두천',
    cheonan:'천안',asan:'아산',cheongju:'청주',chuncheon:'춘천',wonju:'원주',gangneung:'강릉',jeonju:'전주',changwon:'창원',gimhae:'김해',pohang:'포항',gumi:'구미',jeju:'제주',seogwipo:'서귀포',
    guro:'구로구',yangcheon:'양천구',gangseo:'강서구',yeongdeungpo:'영등포구',geumcheon:'금천구',gwanak:'관악구',dongjak:'동작구',mapo:'마포구',seodaemun:'서대문구',eunpyeong:'은평구',jongno:'종로구',yongsan:'용산구',seongdong:'성동구',gwangjin:'광진구',dongdaemun:'동대문구',jungnang:'중랑구',seongbuk:'성북구',gangbuk:'강북구',dobong:'도봉구',nowon:'노원구',seocho:'서초구',gangnam:'강남구',songpa:'송파구',gangdong:'강동구',jung:'중구',bupyeong:'부평구',gyeyang:'계양구',namdong:'남동구',yeonsu:'연수구',michuhol:'미추홀구'};
  var SAME=/^(seoul|busan|daegu|incheon|daejeon|ulsan|sejong)$/;  // 시·도와 같은 이름은 두 번 적지 않는다
  var DAYS=[[1,'오늘'],[7,'7일'],[30,'30일'],[90,'90일']];
  var box=opt.box,days=7,seq=0;
  function el(tag,cls,text){var e=document.createElement(tag);if(cls)e.className=cls;if(text!=null)e.textContent=text;return e;}
  function num(n){return Number(n||0).toLocaleString('ko-KR');}
  function country(c){try{return new Intl.DisplayNames(['ko'],{type:'region'}).of(c);}catch(e){return c;}}
  function place(r){
    if(!r.country)return '알 수 없음';
    var key=String(r.city||'').toLowerCase().replace(/[-\s](si|gun|gu)$/,''),city=CITY[key]||r.city||'';
    if(r.country!=='KR')return country(r.country)+(city?' '+city:'');
    var sido=SIDO[r.region]||'';
    if(SAME.test(key)||(sido==='광주'&&key==='gwangju')||city===sido)city='';
    else if(key==='gwangju')city='광주';
    return (sido+' '+city).trim()||'한국';
  }
  function pageName(p){
    if(p==='home')return '첫 화면';
    var id=p.replace(/^post:/,'');
    return opt.title(id)||'지운 글 ('+id+')';
  }
  function dayName(d){var t=new Date(d+'T00:00:00Z');return (t.getUTCMonth()+1)+'/'+t.getUTCDate()+' ('+'일월화수목금토'.charAt(t.getUTCDay())+')';}
  function table(title,heads,rows){
    var s=el('section'),t=el('table','vs-t'),tr=el('tr');
    s.appendChild(el('h3',null,title));
    if(!rows.length){s.appendChild(el('p','sub','아직 기록이 없어요.'));return s;}
    heads.forEach(function(h,i){tr.appendChild(el('th',i?'n':'',h));});
    var head=el('thead'),body=el('tbody');head.appendChild(tr);
    rows.forEach(function(r){var x=el('tr');r.forEach(function(v,i){x.appendChild(el('td',i?'n':'',i?num(v):v));});body.appendChild(x);});
    t.appendChild(head);t.appendChild(body);s.appendChild(t);
    return s;
  }
  function draw(d){
    box.textContent='';
    var sum=el('div','vs-sum');
    [['조회수',d.views],['방문자',d.visitors]].forEach(function(x){var c=el('div');c.appendChild(el('span',null,x[0]));c.appendChild(el('b',null,num(x[1])));sum.appendChild(c);});
    box.appendChild(sum);
    // 한글로 바꾼 뒤 같은 곳이 된 줄은 합친다.
    var m={};d.regions.forEach(function(r){var p=place(r);m[p]=(m[p]||0)+r.visitors;});
    var regions=Object.keys(m).map(function(k){return [k,m[k]];}).sort(function(a,b){return b[1]-a[1];});
    box.appendChild(table('방문 지역',['지역','방문자'],regions));
    box.appendChild(table('화면별 조회수',['화면','조회수'],d.pages.map(function(p){return [pageName(p.page),p.views];})));
    if(d.days.length>1)box.appendChild(table('날짜별',['날짜','조회수','방문자'],d.days.slice().reverse().map(function(x){return [dayName(x.day),x.views,x.visitors];})));
    box.appendChild(el('p','sub','방문자는 하루에 한 번씩 세고, 지역은 접속한 인터넷 주소로 어림한 값이에요.'));
  }
  function load(){
    var my=++seq;
    box.textContent='';box.appendChild(el('p','sub','불러오는 중…'));
    opt.load(days).then(function(d){if(my===seq)draw(d);},function(e){if(my!==seq)return;box.textContent='';box.appendChild(el('p','sub',e.message));});
  }
  return {
    open:load,
    tabs:function(seg){
      DAYS.forEach(function(x){
        var b=el('button',null,x[1]);b.type='button';b.setAttribute('aria-pressed',String(x[0]===days));
        b.addEventListener('click',function(){days=x[0];[].forEach.call(seg.children,function(c){c.setAttribute('aria-pressed',String(c===b));});load();});
        seg.appendChild(b);
      });
    }
  };
};
