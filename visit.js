// 방문 통계 — 조회 1 을 매니징 서버(zmng-api /api/homepage/visit)로 보낸다. 보는 곳: /admin 「방문 통계」.
// 쿠키·브라우저 저장소를 쓰지 않는다. 지역은 접속 IP 로 어림한 시·도/도시(zmng-web /api/homepage-geo) — 기기 위치(GPS)는 묻지 않는다.
// 관리자 미리보기(iframe)와 내 컴퓨터(localhost)는 세지 않는다. 시험할 때만 localhost 에서 ?api=서버주소&geo=지역주소.
(function(){
  var API='https://zmng-api.up.railway.app/api/homepage',GEO='https://www.zestmng.co.kr/api/homepage-geo';
  var off=window.parent!==window;
  if(/^(localhost|127\.0\.0\.1)$/.test(location.hostname)){
    var q=new URLSearchParams(location.search);
    API=q.get('api');GEO=q.get('geo')||'data:,';
    if(!API)off=true;
  }
  var done={};
  window.zestVisit=function(page){
    if(off||done[page])return;
    done[page]=true;
    var sent=false;
    function send(g){
      if(sent)return;sent=true;
      g=g||{};
      fetch(API+'/visit',{method:'POST',headers:{'Content-Type':'application/json'},keepalive:true,
        body:JSON.stringify({page:page,country:String(g.country||''),region:String(g.region||''),city:String(g.city||'')})}).catch(function(){});
    }
    // 지역이 늦거나 그 전에 나가면 지역 없이 센다.
    setTimeout(function(){send();},3000);
    window.addEventListener('pagehide',function(){send();});
    fetch(GEO).then(function(r){return r.ok?r.json():null;}).then(send,function(){send();});
  };
})();
