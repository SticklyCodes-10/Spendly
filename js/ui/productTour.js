// Guided first-run tour for Spendly's main navigation.
import { h } from '../utils/dom.js';
import { Button } from './components.js';
import { icon } from './icons.js';

const STEPS=[
 {selector:'.nav-item[data-route="home"]',title:'Home',body:'Your money at a glance. See this month’s savings, income and expenses.'},
 {selector:'.nav-item[data-route="savings"]',title:'Goals',body:'Create personal savings goals, customize each card and track contributions.'},
 {selector:'.nav-add',title:'Quick add',body:'Tap + to record money coming in or going out.'},
 {selector:'.nav-item[data-route="history"]',title:'History',body:'Explore your income and expenses, with a dedicated ledger for each.'},
 {selector:'.nav-item[data-route="settings"]',title:'Settings',body:'Change your theme and currency, update your profile, and manage app preferences.'}
];
let active=false;\nlet resizeHandler=null;
export function offerProductTour(){
  if(active)return;
  try { if(localStorage.getItem('spendly.tour.seen')==='1')return; } catch {}
  active=true;
  const prompt=h('div',{class:'tour-prompt','role':'dialog','aria-modal':'true','aria-labelledby':'tour-prompt-title'});
  const panel=h('div',{class:'tour-prompt__panel'},
    h('div',{class:'tour-prompt__art','aria-hidden':'true'},icon('sparkle',{size:'xl'})),
    h('h2',{id:'tour-prompt-title'},'Want a quick tour?'),
    h('p',{},'We can show you around Spendly and explain what each menu does. You can move through it at your own pace.'),
    h('div',{class:'tour-prompt__actions'},
      Button({label:'Not now',variant:'text',onClick:finishPrompt}),
      Button({label:'Yes, show me',onClick:()=>{prompt.remove();runStep(0);}})
    )
  );
  prompt.append(panel); document.body.append(prompt);
  function finishPrompt(){try{localStorage.setItem('spendly.tour.seen','1');}catch{}prompt.remove();active=false;}
  function runStep(index){
    document.querySelector('.tour-scrim')?.remove();
    document.querySelector('.tour-spotlight')?.remove();
    document.querySelector('.tour-card')?.remove();
    if(index>=STEPS.length){try{localStorage.setItem('spendly.tour.seen','1');}catch{}document.querySelector('.tour-scrim')?.remove();document.querySelector('.tour-spotlight')?.remove();document.querySelector('.tour-card')?.remove();if(resizeHandler)window.removeEventListener('resize',resizeHandler);active=false;return;}
    const step=STEPS[index],target=document.querySelector(step.selector);
    if(!target){runStep(index+1);return;}
    target.scrollIntoView({block:'nearest',behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth'});
    requestAnimationFrame(()=>{
      const rect=target.getBoundingClientRect();
      const scrim=h('div',{class:'tour-scrim','aria-hidden':'true'});
      const spotlight=h('div',{class:'tour-spotlight','aria-hidden':'true',style:`top:${rect.top-5}px;left:${rect.left-5}px;width:${rect.width+10}px;height:${rect.height+10}px`});
      const card=h('section',{class:'tour-card','role':'dialog','aria-modal':'true','aria-labelledby':'tour-title'},
        h('div',{class:'tour-card__top'},h('span',{class:'tour-card__count'},`STEP ${index+1} OF ${STEPS.length}`),Button({label:'Skip tour',variant:'text',onClick:()=>runStep(STEPS.length)})),
        h('h2',{id:'tour-title'},step.title),h('p',{},step.body),
        h('div',{class:'tour-card__actions'},Button({label:index===STEPS.length-1?'Finish':'Next',onClick:()=>runStep(index+1)}))
      );
      document.body.append(scrim,spotlight,card);\n      if(resizeHandler)window.removeEventListener('resize',resizeHandler);\n      resizeHandler=()=>{const r=target.getBoundingClientRect();spotlight.style.cssText=`top:${r.top-5}px;left:${r.left-5}px;width:${r.width+10}px;height:${r.height+10}px`;};\n      window.addEventListener('resize',resizeHandler);
    });
  }
}
