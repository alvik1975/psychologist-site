/* Общий скрипт для /ru/, /en/, /hu/. Тексты берёт из window.SITE на каждой странице.
   ДЕМО: ничего не отправляет и не сохраняет. Нет сетевых запросов, нет cookies и localStorage. */
(function(){
  var T=window.SITE;
  /* Если страницу открыли с диска (двойным кликом), ссылки вида ../en/ ведут на index.html */
  if(location.protocol==='file:') document.querySelectorAll('a[href$="/"]').forEach(function(a){
    var h=a.getAttribute('href'); if(!/^[a-z]+:/i.test(h)) a.setAttribute('href',h+'index.html');
  });
  var overlay=document.getElementById('overlay'), dialog=document.getElementById('dialog');
  var views={bot:'viewBot',form:'viewForm',done:'viewDone',pay:'viewPay'};
  var titles={bot:'dlgTitle',form:'formTitle',done:'doneTitle',pay:'payTitle'};
  var opener=null;

  /* v3: меню-«бургер» */
  var burger=document.getElementById('burger'), mnav=document.getElementById('mnav');
  function menuOpen(){
    mnav.hidden=false; mnav.classList.add('open');
    burger.setAttribute('aria-expanded','true'); burger.setAttribute('aria-label',T.menuClose);
    var b=document.getElementById('mbar'); if(b){b.classList.remove('show');document.body.classList.remove('bar-on')}
    setTimeout(function(){mnav.querySelector('a').focus()},20);
  }
  function menuClose(focusBack){
    if(mnav.hidden) return;
    mnav.hidden=true; mnav.classList.remove('open');
    burger.setAttribute('aria-expanded','false'); burger.setAttribute('aria-label',T.menuOpen);
    if(focusBack) burger.focus();
    window.dispatchEvent(new Event('scroll'));
  }
  burger.addEventListener('click',function(){ mnav.hidden?menuOpen():menuClose(true) });
  mnav.addEventListener('click',function(e){ if(e.target.closest('a')||e.target.closest('[data-bot]')) menuClose(false) });
  document.addEventListener('click',function(e){ if(!mnav.hidden&&!e.target.closest('#mnav')&&!e.target.closest('#burger')) menuClose(false) });
  document.addEventListener('keydown',function(e){ if(e.key==='Escape'&&!mnav.hidden) menuClose(true) });
  window.addEventListener('resize',function(){ if(window.innerWidth>900) menuClose(false) });

  function show(name){
    Object.keys(views).forEach(function(k){var v=document.getElementById(views[k]); if(v) v.hidden=(k!==name)});
    dialog.setAttribute('aria-labelledby',titles[name]);
    var first=dialog.querySelector('#'+views[name]+' input, #'+views[name]+' .btn');
    setTimeout(function(){(first||dialog.querySelector('.close')).focus()},20);
  }
  function open(name,btn){
    opener=btn||document.activeElement;
    overlay.classList.add('open'); overlay.setAttribute('aria-hidden','false');
    document.body.style.overflow='hidden';
    show(name);
  }
  function close(){
    overlay.classList.remove('open'); overlay.setAttribute('aria-hidden','true');
    document.body.style.overflow='';
    if(opener&&opener.focus) opener.focus();
  }

  document.querySelectorAll('[data-bot]').forEach(function(b){
    b.addEventListener('click',function(){
      document.getElementById('botTag').textContent='?start='+T.lang+'_'+b.getAttribute('data-bot');
      open('bot',b);
    });
  });
  document.querySelectorAll('[data-form]').forEach(function(b){b.addEventListener('click',function(){resetForm();open('form',b)})});
  /* v4: оплата. Пока адреса нет (T.payUrl пустой) — показываем демо-окно. */
  document.querySelectorAll('[data-pay]').forEach(function(b){b.addEventListener('click',function(e){
    if(T.payUrl){ window.location.href=T.payUrl; return }
    e.preventDefault(); open('pay',b);
  })});
  /* v4: язык — закрыть список по клику мимо и по Esc */
  var lang=document.querySelector('.lang');
  if(lang){
    document.addEventListener('click',function(e){ if(lang.open&&!e.target.closest('.lang')) lang.open=false });
    document.addEventListener('keydown',function(e){ if(e.key==='Escape'&&lang.open){lang.open=false;lang.querySelector('summary').focus()} });
    lang.addEventListener('toggle',function(){ if(lang.open) menuClose(false) });
  }
  dialog.addEventListener('click',function(e){
    if(e.target.closest('[data-close]')) close();
  });
  document.getElementById('toForm').addEventListener('click',function(){resetForm();show('form')});
  document.getElementById('dlgClose').addEventListener('click',close);
  overlay.addEventListener('click',function(e){if(e.target===overlay) close()});
  document.addEventListener('keydown',function(e){
    if(!overlay.classList.contains('open')) return;
    if(e.key==='Escape'){close();return}
    if(e.key==='Tab'){
      var f=Array.prototype.filter.call(dialog.querySelectorAll('button,input,textarea,a[href]'),function(el){return el.offsetParent!==null&&!el.disabled});
      if(!f.length) return;
      var a=f[0], z=f[f.length-1];
      if(e.shiftKey&&document.activeElement===a){e.preventDefault();z.focus()}
      else if(!e.shiftKey&&document.activeElement===z){e.preventDefault();a.focus()}
    }
  });

  /* Форма */
  var form=document.getElementById('demoForm'), msg=document.getElementById('msg'), cnt=document.getElementById('msgCount');
  msg.addEventListener('input',function(){cnt.textContent=msg.value.length+' / 500';cnt.classList.toggle('warn',msg.value.length>=450)});
  var summary=document.getElementById('summary');
  var names=T.fieldNames;
  var checks={
    'f-name':function(){var v=document.getElementById('name').value.trim();return v.length>=2&&v.length<=50},
    'f-contact':function(){var v=document.getElementById('contact').value.trim();return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v)||/^@[A-Za-z0-9_]{5,32}$/.test(v)},
    'f-consent':function(){return document.getElementById('consent').checked}
  };
  var contactErr=document.getElementById('e-contact');
  function contactMsg(){
    var v=document.getElementById('contact').value.trim();
    if(!v) return T.cEmpty;
    if(v.charAt(0)==='@') return T.cTg;
    if(v.indexOf('@')<0) return T.cAt;
    return T.cMail;
  }
  function setInvalid(id,bad){
    var f=document.getElementById(id); f.classList.toggle('invalid',bad);
    if(id==='f-contact'&&bad) contactErr.textContent=contactMsg();
    if(id!=='f-consent') f.classList.toggle('valid',!bad&&f.querySelector('input').value.trim()!=='');
    var inp=f.querySelector('input'); if(inp) inp.setAttribute('aria-invalid',bad?'true':'false');
  }
  Object.keys(checks).forEach(function(id){
    var inp=document.getElementById(id).querySelector('input');
    ['input','change'].forEach(function(ev){inp.addEventListener(ev,function(){
      if(document.getElementById(id).classList.contains('invalid')&&checks[id]()){setInvalid(id,false);updSummary()}
    })});
    /* проверка при уходе из поля, если в нём что-то введено */
    if(inp.type==='text') inp.addEventListener('blur',function(){ if(inp.value.trim()!=='') setInvalid(id,!checks[id]()) });
  });
  function updSummary(){
    var bad=Object.keys(checks).filter(function(id){return document.getElementById(id).classList.contains('invalid')});
    if(!bad.length){summary.classList.remove('on');summary.textContent='';return}
    summary.textContent=T.check+bad.map(function(id){return names[id]}).join(', ')+'.';
    summary.classList.add('on');
  }
  function resetForm(){form.reset();cnt.textContent='0 / 500';cnt.classList.remove('warn');Object.keys(checks).forEach(function(id){setInvalid(id,false);document.getElementById(id).classList.remove('valid')});updSummary()}
  form.addEventListener('submit',function(e){
    e.preventDefault(); /* ДЕМО: никакой отправки */
    var firstBad=null;
    Object.keys(checks).forEach(function(id){var bad=!checks[id]();setInvalid(id,bad);if(bad&&!firstBad)firstBad=id});
    updSummary();
    if(firstBad){document.getElementById(firstBad).querySelector('input').focus();return}
    resetForm();
    show('done');
  });

  /* FAQ: открыт максимум один вопрос */
  var qs=document.querySelectorAll('#faqList .qa button');
  qs.forEach(function(b){
    b.addEventListener('click',function(){
      var willOpen=b.getAttribute('aria-expanded')!=='true';
      qs.forEach(function(o){o.setAttribute('aria-expanded','false');document.getElementById(o.getAttribute('aria-controls')).hidden=true});
      if(willOpen){b.setAttribute('aria-expanded','true');document.getElementById(b.getAttribute('aria-controls')).hidden=false}
    });
  });

  /* Тень у шапки */
  var top=document.getElementById('top');
  window.addEventListener('scroll',function(){top.classList.toggle('scrolled',window.scrollY>8)},{passive:true});

  /* Появление блоков и подсветка шагов пути */
  var reduce=window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var items=document.querySelectorAll('.reveal');
  var steps=document.querySelectorAll('#path li');
  if(reduce||!('IntersectionObserver' in window)){
    items.forEach(function(el){el.classList.add('in')});
  }else{
    var io=new IntersectionObserver(function(en){en.forEach(function(x){if(x.isIntersecting){x.target.classList.add('in');io.unobserve(x.target)}})},{threshold:.12});
    items.forEach(function(el){io.observe(el)});
    var so=new IntersectionObserver(function(en){en.forEach(function(x){x.target.classList.toggle('lit',x.isIntersecting)})},{rootMargin:'-40% 0px -40% 0px'});
    steps.forEach(function(el){so.observe(el)});
  }

  /* v2: линия пути заполняется при прокрутке */
  var path=document.getElementById('path');
  function fillPath(){
    if(reduce){path.style.setProperty('--p',1);return}
    var r=path.getBoundingClientRect(), vh=window.innerHeight;
    var p=(vh*0.65-r.top)/r.height; p=Math.max(0,Math.min(1,p));
    path.style.setProperty('--p',p.toFixed(3));
  }

  /* v2: кнопка внизу экрана телефона */
  var bar=document.getElementById('mbar');
  var heroBtn=document.querySelector('.hero .btn'), final=document.querySelector('.final');
  function updBar(){
    var vh=window.innerHeight;
    var heroGone=heroBtn.getBoundingClientRect().bottom<0;
    var fr=final.getBoundingClientRect(); var finalSeen=fr.top<vh&&fr.bottom>0;
    var show=heroGone&&!finalSeen&&!overlay.classList.contains('open')&&mnav.hidden;
    bar.classList.toggle('show',show);
    document.body.classList.toggle('bar-on',show);
  }

  /* v3: кнопка «наверх» */
  var totop=document.getElementById('totop');
  function updTop(){ totop.classList.toggle('show', window.scrollY>window.innerHeight*1.5 && !overlay.classList.contains('open')) }
  totop.addEventListener('click',function(){
    window.scrollTo({top:0,behavior:reduce?'auto':'smooth'});
    document.querySelector('.brand').focus({preventScroll:true});
  });

  var ticking=false;
  function onScroll(){ if(ticking) return; ticking=true; requestAnimationFrame(function(){ticking=false;fillPath();updBar();updTop()}) }
  window.addEventListener('scroll',onScroll,{passive:true});
  window.addEventListener('resize',onScroll);
  new MutationObserver(updBar).observe(overlay,{attributes:true,attributeFilter:['class']});
  fillPath(); updBar(); updTop();
})();
