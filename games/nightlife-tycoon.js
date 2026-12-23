/* NIGHTLIFE TYCOON — Pocket Arcade mini management game */
(function () {
  'use strict';
  var KEY = 'pa_nightlife_tycoon_v1';
  var defaults = {name:'Nova',style:'Neon',hair:'Midnight',look:'Glam',cash:850,rep:12,level:1,day:1,club:0,staff:0,marketing:0,events:0};
  function load(){try{return Object.assign({},defaults,JSON.parse(localStorage.getItem(KEY)||'{}'));}catch(e){return Object.assign({},defaults);}}
  function save(s){try{localStorage.setItem(KEY,JSON.stringify(s));}catch(e){}}
  function el(tag,cls,txt){var n=document.createElement(tag);if(cls)n.className=cls;if(txt!==undefined)n.textContent=txt;return n;}
  function start(root){
    var s=load(),timer=null;
    root.innerHTML='';
    var wrap=el('div','nt-game');
    var head=el('div','nt-head');
    head.append(el('div','nt-kicker','NIGHT CITY / MANAGEMENT SIM'),el('h2','nt-title','NIGHTLIFE TYCOON'),el('p','nt-sub','Build your club. Shape your scene. Own the night.'));
    wrap.appendChild(head);
    var stats=el('div','nt-stats');
    var main=el('div','nt-layout');
    var left=el('section','nt-card'),right=el('section','nt-card');
    var notice=el('p','nt-notice','Your first night starts now. Make it count.');
    function button(label,fn,cls){var b=el('button','nt-btn '+(cls||''),label);b.type='button';b.addEventListener('click',fn);return b;}
    function field(label,value,opts,onchange){
      var box=el('label','nt-field');box.appendChild(el('span','',label));
      var sel=el('select','nt-select');
      opts.forEach(function(v){var o=el('option','',v);o.value=v;sel.appendChild(o);});
      sel.value=value;sel.addEventListener('change',function(){onchange(sel.value);save(s);});
      box.appendChild(sel);return box;
    }
    function render(){
      stats.innerHTML='';
      [['CASH','$'+s.cash.toLocaleString()],['REPUTATION',s.rep],['LEVEL',s.level],['NIGHT',s.day]].forEach(function(x){var d=el('div','nt-stat');d.append(el('small','',x[0]),el('b','',String(x[1])));stats.appendChild(d);});
      left.innerHTML='';right.innerHTML='';
      left.appendChild(el('h3','nt-h3','01 / YOUR CHARACTER'));
      var avatar=el('div','nt-avatar');
      avatar.innerHTML='<div class="nt-avatar-halo"></div><div class="nt-avatar-head">●</div><div class="nt-avatar-body"></div><div class="nt-avatar-caption"></div>';
      avatar.querySelector('.nt-avatar-caption').textContent=s.name+' / '+s.look;
      avatar.style.setProperty('--avatar-tone',s.style==='Neon'?'#f05bc8':s.style==='Ice'?'#59e6ff':'#b18aff');
      left.appendChild(avatar);
      var name=el('input','nt-input');name.maxLength=16;name.value=s.name;name.placeholder='Character name';name.setAttribute('aria-label','Character name');
      name.addEventListener('change',function(){s.name=name.value.trim()||'Nova';save(s);render();});
      left.appendChild(name);
      left.appendChild(field('Aesthetic',s.style,['Neon','Ice','Violet'],function(v){s.style=v;render();}));
      left.appendChild(field('Hair',s.hair,['Midnight','Silver','Crimson','Electric Blue'],function(v){s.hair=v;render();}));
      left.appendChild(field('Outfit',s.look,['Glam','Streetwear','Executive','After-hours'],function(v){s.look=v;render();}));
      left.appendChild(el('p','nt-muted','Customize your adult character with fashion-forward looks and a nightlife aesthetic.'));
      right.appendChild(el('h3','nt-h3','02 / BUILD YOUR CLUB'));
      var clubNames=['Empty Loft','地下 / Basement','Neon Lounge','Skyline Club','The Afterglow'];
      var club=el('div','nt-club');
      club.append(el('div','nt-club-lights','✦  ✧  ✦'),el('strong','',clubNames[Math.min(s.club,4)]),el('span','',('★'.repeat(Math.min(5,s.club+1))+'☆'.repeat(4-s.club))));
      right.appendChild(club);
      right.appendChild(el('p','nt-muted','Each upgrade increases your nightly income and reputation.'));
      right.appendChild(button('UPGRADE CLUB — $'+(500+s.club*650),function(){
        var cost=500+s.club*650;if(s.club>=4){notice.textContent='Your club is fully upgraded.';return;}
        if(s.cash<cost){notice.textContent='Not enough cash yet. Run another night.';return;}
        s.cash-=cost;s.club++;s.rep+=8;notice.textContent='Club upgraded. The city is noticing.';save(s);render();
      }));
      right.appendChild(button('HIRE STAFF — $350',function(){if(s.cash<350){notice.textContent='Not enough cash.';return;}s.cash-=350;s.staff++;s.rep+=2;notice.textContent='A new staff member joined your crew.';save(s);render();},'secondary'));
      right.appendChild(button('PROMOTE TONIGHT — $250',function(){if(s.cash<250){notice.textContent='Not enough cash.';return;}s.cash-=250;s.marketing++;notice.textContent='Promotion is live. Expect a bigger crowd.';save(s);render();},'secondary'));
      right.appendChild(button('HOST TONIGHT’S EVENT',night,'primary'));
      var bottom=el('div','nt-bottom');
      bottom.append(el('h3','nt-h3','03 / NIGHTLY REPORT'),notice);
      bottom.appendChild(button('RESET SAVE',function(){if(confirm('Reset all Nightlife Tycoon progress?')){s=Object.assign({},defaults);save(s);notice.textContent='New game started.';render();}},'danger'));
      wrap.append(stats,main,bottom);main.append(left,right);root.appendChild(wrap);
    }
    function night(){
      var crowd=18+s.club*16+s.staff*5+s.marketing*9+Math.floor(Math.random()*12);
      var income=crowd*(12+s.club*4)+s.staff*35;
      s.cash+=income;s.rep+=Math.max(2,Math.floor(crowd/8));s.day++;s.events++;s.marketing=Math.max(0,s.marketing-1);
      var newLevel=Math.floor(s.rep/30)+1;if(newLevel>s.level){s.level=newLevel;notice.textContent='BIG NIGHT! Reputation level '+s.level+' unlocked.';}else{notice.textContent='Night closed: '+crowd+' guests, $'+income+' earned. Keep building.';}
      save(s);render();
    }
    render();return function(){if(timer)clearInterval(timer);};
  }
  GF.register({id:'nightlife-tycoon',name:'Nightlife Tycoon',emoji:'🌃',tag:'Strategy',blurb:'Create your character, build a club and run the city after dark.',start:start});
})();