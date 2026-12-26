/* After Dark: five compact offline adult-humor party games. */
(function () {
'use strict';
var levels=['Easy','Normal','Hard','Extreme'];
var modes=[
{id:'truth',name:'Truth or Dare',icon:'🎲'},
{id:'would',name:'Would You Rather?',icon:'🤔'},
{id:'rizz',name:'Rizz or Regret',icon:'💬'},
{id:'smash',name:'Smash or Pass',icon:'💘'},
{id:'redflag',name:'Red Flag Roulette',icon:'🚩'}
];
/* Each mode has a separate prompt pool for each global difficulty setting. */
var bank={
truth:[
{truth:['What is the most embarrassing thing you have done to impress a crush?','Who was your most unexpected crush?','Have you ever practiced a flirty text before sending it?'],dare:['Give someone a ridiculously dramatic compliment.','Deliver a pickup line with absolute confidence.','Do your best impression of someone trying way too hard to flirt.']},
{truth:['Have you ever flirted just to get free food or drinks?','What is the worst excuse you have used to escape a date?','Have you ever kept texting someone purely because you liked the attention?'],dare:['Invent a scandalous fake dating-app bio and read it aloud.','Read a harmless message in your most seductive movie-trailer voice.','Give a ten-second acceptance speech for being hot.']},
{truth:['Have you ever sent a risky text and immediately regretted it?','What dating red flag do you have that you pretend is a green flag?','Have you ever gone back to someone you swore you were done with?'],dare:['Give a one-minute defense of your worst romantic decision.','Make up an outrageous story about your most chaotic date.','Deliver a breakup speech to an imaginary situationship.']},
{truth:['What is the most shameless thing you have done because you were attracted to someone?','Have you ever entertained two people at once and nearly mixed up the messages?','What is the boldest move you have made when the tension was unbearable?'],dare:['Perform a dramatic confession about a completely fictional scandalous date.','Write and perform the most unhinged late-night text you can think of.','Give a brutally honest roast of your own flirting technique.']}
],
would:[
[
['Accidentally like an old photo from 2018','Accidentally wave at someone who was waving behind you'],
['Have a date show up 30 minutes early','Have a date show up 30 minutes late'],
['Have your crush read your search history','Have your friends read your unsent drafts']
],
[
['Date someone who texts every five minutes','Date someone who replies every three business days'],
['Have amazing chemistry but awful taste in music','Have identical taste but absolutely no chemistry'],
['Get caught stalking an ex online','Have an ex like every photo from the last year']
],
[
['A date who is dangerously charming but unreliable','A date who is reliable but painfully boring'],
['Have your crush see your thirst trap','Have your crush see the caption you almost posted'],
['Be the rebound','Accidentally date someone who is still not over their ex']
],
[
['Your entire dating history becomes a reality show','Your group chat chooses every person you date'],
['Every thought appears as a notification above your head','Every unsent text gets sent automatically'],
['Your worst date becomes famous','Your most embarrassing flirt becomes a viral sound']
]
],
rizz:[
[
['“Hey, how’s your night going?”',['“Better now, apparently.”','“Waiting for a plot twist.”','“You tell me.”']],
['“You look familiar.”',['“I have one of those faces.”','“Maybe you owe me money.”','“Try a better opening.”']]
],
[
['“So, are you always this quiet?”',['“Only when I’m being studied.”','“I’m saving my best material.”','“And you’re always this nosy?”']],
['“You’re trouble, aren’t you?”',['“Only on weekends.”','“Depends who’s asking.”','“You say that like it’s a complaint.”']]
],
[
['“I’m not looking for anything serious.”',['“Good. I left my serious shoes at home.”','“Then let’s be honest about what we want.”','“That’s what everyone says before catching feelings.”']],
['“We should keep this between us.”',['“I don’t do secret auditions.”','“Depends. Is this a spy movie?”','“If it’s respectful and mutual, talk to me.”']]
],
[
['“You’re going to be a bad influence.”',['“I prefer ‘memorable experience.’”','“Only if you ignore your common sense.”','“I can behave. I just rarely choose to.”']],
['“I probably shouldn’t text you.”',['“Then why are you doing it?”','“Your self-control seems negotiable.”','“If this is drama, I’m charging admission.”']]
]
],
smash:[
[
['Alex, 25 — remembers your coffee order and brings snacks for everyone.',['Smash','Pass']],
['Jordan, 27 — great style, but calls every movie “content.”',['Smash','Pass']]
],
[
['Sam, 26 — flirts confidently, then gets shy when you flirt back.',['Smash','Pass']],
['Taylor, 29 — plans thoughtful dates but sends “u up?” at 2 a.m.',['Smash','Pass']]
],
[
['Riley, 28 — incredible chemistry, but still follows every ex “for closure.”',['Smash','Pass']],
['Casey, 30 — emotionally available, funny, and suspiciously organized.',['Smash','Pass']]
],
[
['Morgan, 27 — says “I’m an open book,” has three locked phones, and calls every ex “a learning experience.”',['Smash','Pass']],
['Jamie, 31 — perfect on paper, but their group chat has a spreadsheet ranking every date.',['Smash','Pass']]
]
],
redflag:[
[
['Your date claps when the plane lands.',['Hear them out','Call it']],
['They say pineapple belongs on pizza and will debate it for hours.',['Agree to disagree','Call it']]
],
[
['They refer to every ex as “crazy.”',['Ask questions','Leave']],
['They are 40 minutes late and arrive with no explanation.',['Hear them out','Leave']]
],
[
['They still share a streaming account with an ex and know the password by heart.',['Discuss it','Run']],
['They post you online before asking if you are comfortable with it.',['Set a boundary','Run']]
],
[
['They say “I hate drama,” then reveal a feud involving six people and a group chat called The Council.',['Get the story','Escape']],
['They introduce you as “my future ex” and insist it is a joke.',['Demand an explanation','Block the number']]
]
]
};
function pick(a){return a[Math.floor(Math.random()*a.length)];}
function el(tag,cls,txt){var n=document.createElement(tag);if(cls)n.className=cls;if(txt!==undefined)n.textContent=txt;return n;}
function button(label,cls,fn){var b=el('button','btn '+(cls||''),label);b.type='button';b.addEventListener('click',fn);return b;}
function clear(n){while(n.firstChild)n.removeChild(n.firstChild);}
GF.register({
id:'afterdark',name:'After Dark',emoji:'🌙',tag:'Arcade · Adult party',blurb:'Five quick-fire adult party games. Four difficulty levels. Unlimited rounds.',
start:function(root){
var level=0,mode='truth',round=0,last='',skips=0,streak=0,score=0,resolved=false;
var panel=el('div','panel after-dark');
panel.appendChild(el('p','muted','Adult humor, shameless flirting, bad decisions, and dating chaos. All character profiles are fictional adults. Skip any prompt.'));
var settings=el('div','ad-settings');
var modeWrap=el('label','ad-label','MINI-GAME');
var modeSel=el('select','ad-select');
modes.forEach(function(m){var o=el('option','',m.icon+' '+m.name);o.value=m.id;modeSel.appendChild(o);});
modeWrap.appendChild(modeSel);
var levelWrap=el('label','ad-label','DIFFICULTY');
var levelSel=el('select','ad-select');
levels.forEach(function(l,i){var o=el('option','',l);o.value=i;levelSel.appendChild(o);});
levelWrap.appendChild(levelSel);
settings.appendChild(modeWrap);settings.appendChild(levelWrap);panel.appendChild(settings);
var card=el('div','ad-card');
var eyebrow=el('div','ad-eyebrow');
var prompt=el('div','ad-prompt','Choose a game and deal a prompt.');
var choices=el('div','ad-choices');
var feedback=el('div','ad-feedback');
card.appendChild(eyebrow);card.appendChild(prompt);card.appendChild(choices);card.appendChild(feedback);panel.appendChild(card);
var actions=el('div','ad-actions');
var skip=button('SKIP','alt',skipPrompt),next=button('NEXT PROMPT','',nextPrompt),random=button('RANDOM GAME','alt',function(){modeSel.value=pick(modes).id;deal();});
actions.appendChild(skip);actions.appendChild(next);panel.appendChild(actions);
panel.appendChild(random);
var stats=el('div','ad-stats');
var roundStat=el('div','ad-stat');var skipStat=el('div','ad-stat');var streakStat=el('div','ad-stat');var scoreStat=el('div','ad-stat');
[roundStat,skipStat,streakStat,scoreStat].forEach(function(n){stats.appendChild(n);});panel.appendChild(stats);
var counter=el('p','muted ad-counter','Unlimited prompts');panel.appendChild(counter);
function updateStats(){roundStat.textContent='ROUND '+round;skipStat.textContent='SKIPS '+skips;streakStat.textContent='NO-SKIP STREAK '+streak;scoreStat.textContent='SCORE '+score;}
function completePrompt(){if(resolved)return;resolved=true;streak++;score++;if(streak%5===0){score+=2;feedback.textContent='🔥 '+streak+'-prompt streak! +2 bonus points.';}updateStats();}
function skipPrompt(){skips++;streak=0;updateStats();deal();}
function nextPrompt(){completePrompt();deal();}
root.appendChild(panel);
function choose(list){var p=pick(list),key=JSON.stringify(p);if(list.length>1&&key===last)p=pick(list);last=JSON.stringify(p);return p;}
function option(text,fn){var b=button(text,'alt ad-choice',function(){Array.prototype.forEach.call(choices.children,function(x){x.disabled=true;});b.classList.add('chosen');fn();completePrompt();});choices.appendChild(b);}
function deal(){
mode=modeSel.value;level=Number(levelSel.value);round++;resolved=false;
clear(choices);feedback.textContent='';
var m=modes.filter(function(x){return x.id===mode;})[0];
eyebrow.textContent=m.icon+'  '+m.name.toUpperCase()+'  /  '+levels[level].toUpperCase();
counter.textContent='Complete prompts to earn points. Every 5 no-skip prompts earns +2 bonus points.';updateStats();
if(mode==='truth'){
var isTruth=Math.random()<.5,group=bank.truth[level][isTruth?'truth':'dare'];
prompt.textContent=(isTruth?'TRUTH: ':'DARE: ')+choose(group);
}else if(mode==='would'){
prompt.textContent='WOULD YOU RATHER…';choose(bank.would[level]).forEach(function(c,i){option((i?'B · ':'A · ')+c,function(){feedback.textContent='Locked in. Now defend that choice.';});});
}else if(mode==='rizz'){
var item=choose(bank.rizz[level]);prompt.textContent=item[0];item[1].forEach(function(c){option(c,function(){feedback.textContent=pick(['Smooth. You might actually pull this off.','Bold. The group chat will hear about this.','That was a choice. A questionable one.']);});});
}else if(mode==='smash'){
var item=choose(bank.smash[level]);prompt.textContent=item[0];item[1].forEach(function(c){option(c,function(){feedback.textContent='Decision made. No appeals.';});});
}else{
var item=choose(bank.redflag[level]);prompt.textContent=item[0];item[1].forEach(function(c){option(c,function(){feedback.textContent='The council has reviewed your decision.';});});
}
}
modeSel.addEventListener('change',deal);levelSel.addEventListener('change',deal);deal();
return function(){};
}
});
})();
