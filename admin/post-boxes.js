// 디자인 상자 목록 — 글 편집기(admin/post-editor.js)와 관리자 화면 오른쪽 「디자인 도구」(admin/index.html)가 함께 쓴다.
// key = 이름표(메시지로 오간다) · thumb = 오른쪽 칸의 작은 그림(100×60) · html = 글에 들어가는 모양(꾸밈은 post.html 의 스타일)
(function(){
  var PH='data:image/svg+xml;charset=utf-8,'+encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="800" height="560"><rect width="100%" height="100%" fill="#f3ede1"/><text x="50%" y="50%" font-family="sans-serif" font-size="34" fill="#9c7c3c" text-anchor="middle" dominant-baseline="middle">사진을 누르고 「사진 바꾸기」</text></svg>');
  function r(x,y,w,h,fill,rx){return '<rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" rx="'+(rx==null?2:rx)+'" fill="'+fill+'"/>';}
  function svg(s){return '<svg viewBox="0 0 100 60" aria-hidden="true">'+s+'</svg>';}
  var L='#cfc8b8',C='#f3ede1',W='#7d2f36',P='#f6ecec',G='#9c7c3c';
  function row(y){return r(10,y,80,14,C,4)+'<circle cx="19" cy="'+(y+7)+'" r="4" fill="'+W+'"/>'+r(28,y+5,48,4,L);}
  function pic(x,y,w,h){return r(x,y,w,h,C,3)+'<path d="M'+(x+4)+' '+(y+h-4)+'l'+(w*.28)+' -'+(h*.45)+'l'+(w*.2)+' '+(h*.25)+'l'+(w*.12)+' -'+(h*.15)+'l'+(w*.2)+' '+(h*.35)+'z" fill="'+L+'"/>';}
  window.ZestBoxes={PH:PH,list:[
    {key:'reasons',name:'번호 카드',desc:'①②③ 번호가 붙은 설명 카드',thumb:svg(row(5)+row(23)+row(41)),
      html:'<ol class="reasons"><li><h3><span class="num">1</span>첫 번째 제목</h3><p>설명을 적어요.</p></li><li><h3><span class="num">2</span>두 번째 제목</h3><p>설명을 적어요.</p></li><li><h3><span class="num">3</span>세 번째 제목</h3><p>설명을 적어요.</p></li></ol>'},
    {key:'process',name:'단계 상자',desc:'STEP 1 · 2 · 3 나란히',thumb:svg([8,38,68].map(function(x){return r(x,12,24,36,C,4)+r(x+7,18,10,3,G)+r(x+5,26,14,4,L)+r(x+5,34,14,3,L);}).join('')),
      html:'<div class="process"><h2>단계 제목</h2><ol class="steps"><li><span class="kicker">STEP 1</span><h3>첫 단계</h3><p>설명</p></li><li><span class="kicker">STEP 2</span><h3>두 번째 단계</h3><p>설명</p></li><li><span class="kicker">STEP 3</span><h3>세 번째 단계</h3><p>설명</p></li></ol></div>'},
    {key:'hook',name:'강조 문구',desc:'가운데 크게, 위아래 줄',thumb:svg(r(10,14,80,1.5,L,0)+r(22,26,56,7,W)+r(10,44,80,1.5,L,0)),
      html:'<div class="hook"><p>“강조하고 싶은 한 문장”</p></div>'},
    {key:'closing',name:'강조 상자',desc:'분홍 배경 상자 (마무리 말 등)',thumb:svg(r(10,10,80,40,P,6)+r(18,19,62,4,L)+r(18,28,56,4,L)+r(18,37,40,4,W)),
      html:'<div class="closing"><p>강조하고 싶은 내용을 적어요.</p></div>'},
    {key:'pair',name:'사진 2칸',desc:'사진 두 장 나란히 + 설명',thumb:svg(pic(10,8,37,28)+pic(53,8,37,28)+r(10,41,28,4,L)+r(53,41,28,4,L)+r(10,48,20,3,C)+r(53,48,20,3,C)),
      html:'<div class="pair"><figure><img src="'+PH+'" alt=""><figcaption><b>이름 · 점수</b>설명을 적어요.</figcaption></figure><figure><img src="'+PH+'" alt=""><figcaption><b>이름 · 점수</b>설명을 적어요.</figcaption></figure></div>'},
    {key:'panel',name:'큰 사진',desc:'테두리 있는 큰 사진 칸',thumb:svg(pic(10,7,80,46)),
      html:'<div class="panel"><img src="'+PH+'" alt=""></div>'},
    {key:'table',name:'표',desc:'줄·칸을 더하고 뺄 수 있는 표',thumb:svg(r(10,8,80,11,G,2)+[22,33,44].map(function(y){return r(10,y,25,8,C,1)+r(37.5,y,25,8,C,1)+r(65,y,25,8,C,1);}).join('')),
      html:'<div class="ztable"><table><tbody><tr><th>제목 1</th><th>제목 2</th><th>제목 3</th></tr><tr><td>내용</td><td>내용</td><td>내용</td></tr><tr><td>내용</td><td>내용</td><td>내용</td></tr></tbody></table></div>'},
    {key:'hits',name:'항목 줄',desc:'왼쪽 항목 · 오른쪽 설명',thumb:svg([8,23,38].map(function(y,i){return r(10,y,80,14,i%2?'#fff':C,2)+r(15,y+5,16,4,W)+r(40,y+5,42,4,L);}).join('')),
      html:'<ul class="hits"><li><b>항목 1</b><span>내용을 적어요</span></li><li><b>항목 2</b><span>내용을 적어요</span></li><li><b>항목 3</b><span>내용을 적어요</span></li></ul>'},
    {key:'tags',name:'낱말 칩',desc:'짧은 낱말을 둥근 칩으로',thumb:svg(r(10,16,24,11,P,6)+r(38,16,32,11,P,6)+r(10,33,34,11,P,6)+r(48,33,22,11,P,6)),
      html:'<div class="tags"><span>낱말 1</span><span>낱말 2</span><span>낱말 3</span></div>'},
    {key:'button',name:'단추',desc:'누르면 이동하는 단추',thumb:svg(r(24,20,52,20,G,10)+r(36,28,28,4,'#fff')),
      html:'<p class="zbtnrow" style="text-align:center"><a class="btn" href="index.html#contact">상담 문의하기</a></p>'},
    {key:'article',name:'글 상자',desc:'제목·본문을 담는 흰 카드 (맨 아래에 추가)',thumb:svg('<rect x="14" y="5" width="72" height="50" rx="5" fill="#fff" stroke="'+L+'"/>'+r(22,12,18,3,W)+r(22,19,40,6,'#514c41')+r(22,31,54,3,L)+r(22,38,54,3,L)+r(22,45,34,3,L)),
      html:'<article class="article"><span class="eyebrow">작은 제목</span><h1>제목</h1><div class="lead"><p>내용을 적어요.</p></div></article>'}
  ]};
})();
