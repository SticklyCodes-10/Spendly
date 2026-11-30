// Animated first-run setup: collect only the preferences needed to make Spendly useful.
import { h } from '../utils/dom.js';
import { APP, NAME_MAX_LENGTH } from '../config.js';
import { appStore } from '../core/appState.js';
import { updatePreference } from '../core/actions.js';
import { navigate } from '../core/router.js';
import { validatePreference } from '../utils/validate.js';
import { Button, Segmented } from '../ui/components.js';
import { icon } from '../ui/icons.js';
import { showToast } from '../ui/feedback.js';

const CURRENCIES = ['USD','EUR','GBP','LKR','INR','AUD','CAD','SGD','AED','JPY','NZD','CHF'];
const STEPS = [
  { icon:'sparkle', tone:'primary', eyebrow:'WELCOME TO SPENDLY', title:'A fresh start for your money.', body:'Let’s set up a few essentials so your dashboard speaks your language.' },
  { icon:'person', tone:'secondary', eyebrow:'YOUR PROFILE', title:'What should we call you?', body:'A name is optional. It helps make your Spendly experience feel like yours.' },
  { icon:'wallet', tone:'tertiary', eyebrow:'YOUR CURRENCY', title:'Choose your money language.', body:'This is the currency used for new entries and your reporting totals. You can change it later in Settings.' },
  { icon:'chart', tone:'secondary', eyebrow:'YOUR MONEY RHYTHM', title:'How often do you get paid?', body:'This helps Spendly shape useful reminders and summaries. You can skip this.' },
  { icon:'target', tone:'tertiary', eyebrow:'YOUR PRIORITY', title:'What matters most right now?', body:'Choose what you want to focus on first. You can change direction whenever you like.' },
  { icon:'sun', tone:'primary', eyebrow:'YOUR LOOK', title:'Make yourself at home.', body:'Choose how Spendly should look. You can change this any time.' }
];

export function WelcomeScreen() {
  const root=h('div',{class:'onboarding onboarding--setup'});
  let step=0, name=appStore.getState().preferences.displayName||'', currency='USD', busy=false;
  try { const saved=JSON.parse(localStorage.getItem('spendly.finance.v1')||'{}'); if(CURRENCIES.includes(saved.baseCurrency)) currency=saved.baseCurrency; } catch {}
  let theme=appStore.getState().preferences.theme||'system';
  let payFrequency='monthly', focus='save';

  async function finish(){
    if(busy)return; busy=true;
    const checked=validatePreference('displayName',name);
    if(!checked.ok){busy=false;showToast(checked.error,{tone:'error'});return;}
    const results=await Promise.all([
      updatePreference('displayName',checked.value),
      updatePreference('theme',theme),
      updatePreference('onboarded',true)
    ]);
    try {
      const key='spendly.finance.v1', data=JSON.parse(localStorage.getItem(key)||'{}');
      data.baseCurrency=currency; data.payFrequency=payFrequency; data.primaryFocus=focus; localStorage.setItem(key,JSON.stringify(data)); window.dispatchEvent(new Event('spendly:finance'));
    } catch { showToast('Currency could not be saved on this device.',{tone:'error'}); }
    busy=false;
    if(results.some(r=>!r.saved))showToast('Some preferences could not be saved on this device.',{tone:'error'});
    try { localStorage.removeItem('spendly.tour.seen'); } catch {}
    navigate('home');
    window.setTimeout(()=>window.dispatchEvent(new Event('spendly:offer-tour')),450);
  }

  function render(){
    const data=STEPS[step], isLast=step===STEPS.length-1;
    const top=h('div',{class:'onboarding__top'},
      h('div',{class:'onboarding__brand'},h('img',{src:'assets/icon.svg',alt:''}),'Spendly'),
      h('span',{class:'onboarding__step-label'},`${step+1} / ${STEPS.length}`)
    );
    const art=h('div',{class:'onboarding__art onboarding__art--animated','aria-hidden':'true'},
      h('span',{class:'onboarding__sat onboarding__sat--1'}),
      h('span',{class:'onboarding__sat onboarding__sat--2'}),
      h('span',{class:'onboarding__sat onboarding__sat--3'}),
      h('div',{class:`blob blob--${data.tone} onboarding__blob`},icon(data.icon))
    );
    const content=h('div',{class:'onboarding__content'},
      h('p',{class:'home-eyebrow'},data.eyebrow),
      h('h1',{class:'t-display',tabindex:'-1'},data.title),
      h('p',{class:'t-body t-muted'},data.body)
    );
    if(step===1){
      const nameInput=h('input',{class:'input',id:'welcome-name',type:'text',maxlength:NAME_MAX_LENGTH,autocomplete:'nickname',placeholder:'Your name (optional)',value:name,onInput:e=>{name=e.target.value;}});
      content.append(h('div',{class:'onboarding__extra'},h('label',{class:'field'},h('span',{class:'field__label'},'Your name'),nameInput)));
    }
    if(step===2){
      const currencySelect=h('select',{class:'input',value:currency,onChange:e=>{currency=e.target.value;}},...CURRENCIES.map(code=>h('option',{value:code,selected:code===currency},code)));
      content.append(h('div',{class:'onboarding__extra'},h('label',{class:'field'},h('span',{class:'field__label'},'Reporting currency'),currencySelect),h('p',{class:'field__hint'},'New users start with US dollars (USD). Changing currency later does not automatically convert old entries.')));
    }
    if(step===3){
      const choices=[['weekly','Weekly'],['biweekly','Every 2 weeks'],['monthly','Monthly'],['irregular','It varies']];
      content.append(h('div',{class:'onboarding__extra'},h('span',{class:'field__label'},'Pay frequency'),h('div',{class:'welcome-choice-grid'},...choices.map(([value,label])=>Button({label,variant:payFrequency===value?'filled':'outlined',onClick:()=>{payFrequency=value;render();}})))));
    }
    if(step===4){
      const choices=[['save','Build savings'],['spend','Understand spending'],['budget','Stick to a budget'],['debt','Pay down debt']];
      content.append(h('div',{class:'onboarding__extra'},h('span',{class:'field__label'},'My main focus'),h('div',{class:'welcome-choice-grid'},...choices.map(([value,label])=>Button({label,variant:focus===value?'filled':'outlined',onClick:()=>{focus=value;render();}})))));
    }
    if(isLast){
      const themes=Segmented({label:'Theme',value:theme,options:[{value:'light',label:'Light',icon:'sun'},{value:'dark',label:'Dark',icon:'moon'},{value:'system',label:'System',icon:'phone'}],onChange:value=>{theme=value;}});
      content.append(h('div',{class:'onboarding__extra'},themes));
    }
    const dots=h('div',{class:'dots','aria-hidden':'true'},...STEPS.map((_,i)=>h('span',{class:`dot${i===step?' is-active':''}`})));
    const actions=h('div',{class:'onboarding__actions'},
      step>0&&Button({label:'Back',variant:'outlined',icon:'arrowLeft',onClick:()=>{step--;render();}}),
      isLast?Button({label:'Finish setup',iconEnd:'check',onClick:finish}):Button({label:'Continue',iconEnd:'arrowRight',onClick:()=>{step++;render();}})
    );
    root.replaceChildren(top,art,content,h('div',{class:'onboarding__footer'},dots,h('p',{class:'sr-only',role:'status'},`Step ${step+1} of ${STEPS.length}`),actions));
    root.classList.remove('is-step-entering'); void root.offsetWidth; root.classList.add('is-step-entering');
  }
  render();
  return root;
}
