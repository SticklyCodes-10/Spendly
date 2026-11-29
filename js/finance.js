// Spendly finance features. Offline-first: financial records stay in this browser's local storage.
import { h } from './utils/dom.js';
import { Card, CardHeader, Button, Chip } from './ui/components.js';
import { showToast, confirmDialog } from './ui/feedback.js';

const KEY = 'spendly.finance.v1';
const CURRENCIES = ['USD','EUR','GBP','LKR','INR','AUD','CAD','SGD','AED','JPY','NZD','CHF'];
const CATEGORIES = ['Food','Transport','Housing','Bills','Shopping','Health','Education','Entertainment','Salary','Freelance','Gifts','Savings','Other'];
const today = () => new Date().toISOString().slice(0,10);
const monthKey = (d=today()) => d.slice(0,7);
const id = () => globalThis.crypto?.randomUUID?.() || `${Date.now()}-${Math.random().toString(16).slice(2)}`;
const blank = () => ({ transactions: [], budgets: [], goals: [], kids: [], baseCurrency: 'LKR', pocketEnabled: false });
function read() {
  try { return { ...blank(), ...JSON.parse(localStorage.getItem(KEY) || '{}') }; }
  catch { return blank(); }
}
let data = read();
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(data)); window.dispatchEvent(new Event('spendly:finance')); return true; } catch { showToast('Could not save on this device. Check storage space.', {tone:'error'}); return false; } };
const money = (n, currency=data.baseCurrency) => new Intl.NumberFormat(undefined,{style:'currency',currency,maximumFractionDigits:2}).format(Number(n)||0);
const field = (label, input) => h('label',{class:'field'},h('span',{class:'field__label'},label),input);
const input = (type='text', extra={}) => h('input',{class:'input',type,...extra});
const select = (options, value, name) => h('select',{class:'input',name},...options.map(([v,l])=>h('option',{value:v,selected:v===value},l)));
const heading = (title, iconName) => CardHeader({title,icon:iconName,tone:'primary'});
const panel = (...children) => Card({variant:'elevated'},...children);
const empty = (text) => h('p',{class:'t-muted'},text);
const line = (label,value) => h('div',{class:'list-row'},h('span',{class:'list-row__label'},label),h('strong',{class:'list-row__value'},value));
const formButton = (label) => Button({label,type:'submit',block:true});
function formSubmit(form, callback) { form.addEventListener('submit', async e=>{e.preventDefault(); await callback(new FormData(form));}); return form; }
function currentMonthRows() { return data.transactions.filter(t=>t.date.startsWith(monthKey())); }
function baseValue(t) { return Number(t.baseAmount ?? t.amount * (t.rate||1)); }
function categoryOptions() { return CATEGORIES.map(c=>[c,c]); }
function currencyOptions() { return CURRENCIES.map(c=>[c,c]); }
function saveToast(message) { if(save()) showToast(message); }

export function TransactionsScreen() {
  const type=select([['expense','Expense'],['income','Income']], 'expense', 'type');
  const amount=input('number',{name:'amount',min:'0.01',step:'0.01',required:true,placeholder:'0.00'});
  const currency=select(currencyOptions(),data.baseCurrency,'currency');
  const rate=input('number',{name:'rate',min:'0.000001',step:'any',value:'1',required:true});
  const category=select(categoryOptions(),'Food','category');
  const date=input('date',{name:'date',value:today(),required:true});
  const note=input('text',{name:'note',maxlength:'100',placeholder:'What was it for?'});
  const kid=select([['','Personal / family'],...data.kids.map(k=>[k.id,k.name])],'','kid');
  const form=h('form',{class:'stack'});
  form.append(field('Type',type),field('Amount',amount),field('Currency',currency),field(`Exchange rate (1 ${currency.value} = base currency)`,rate),field('Category',category),field('Date',date),field('Note',note),field('Pocket-money profile (optional)',kid),formButton('Save transaction'));
  form.addEventListener('submit',e=>{
    e.preventDefault();
    // Read the controls directly rather than relying on FormData, which can
    // be unreliable in embedded/mobile webviews with dynamically-built forms.
    const n=Number(amount.value), fx=Number(rate.value);
    if(!Number.isFinite(n)||n<=0||!Number.isFinite(fx)||fx<=0) return showToast('Enter a valid amount and exchange rate.',{tone:'error'});
    data.transactions.unshift({id:id(),type:type.value,amount:n,currency:currency.value,rate:fx,baseAmount:n*fx,category:category.value,date:date.value,note:String(note.value||'').trim(),kidId:kid.value,createdAt:Date.now()});
    saveToast('Transaction saved'); amount.value=''; note.value=''; renderList();
  });
  currency.addEventListener('change',()=>{rate.value=currency.value===data.baseCurrency?'1':'';});
  const list=h('div',{class:'stack'});
  function renderList(){
    list.replaceChildren(...data.transactions.slice(0,100).map(t=>Card({variant:'outlined',className:'transaction-row'},
      h('div',{class:'row row--between'},h('div',{},h('strong',{},t.note||t.category),h('p',{class:'t-small t-muted'},`${t.date} · ${t.category}${t.kidId?' · pocket money':''}`)),h('strong',{class:t.type==='income'?'positive':'negative'},`${t.type==='income'?'+':'−'}${money(t.amount,t.currency)}`)),
      h('div',{class:'row row--between'},h('small',{class:'t-muted'},t.currency===data.baseCurrency?'':`≈ ${money(baseValue(t))} base`),Button({label:'Delete',variant:'danger',onClick:async()=>{if(await confirmDialog({title:'Delete transaction?',body:'This cannot be undone.',confirmLabel:'Delete',danger:true})){data.transactions=data.transactions.filter(x=>x.id!==t.id);saveToast('Transaction deleted');renderList();}}}))
    )));
    if(!data.transactions.length) list.append(empty('Your transactions will appear here. Add your first income or expense above.'));
  }
  renderList();
  return h('div',{class:'screen'},panel(heading('Add a transaction','receipt'),h('p',{class:'t-small t-muted'},`All amounts are converted using the rate you enter. Base currency: ${data.baseCurrency}.`),form),panel(heading('Recent activity','receipt'),list));
}

export function BudgetsScreen() {
  const baseCurrency=select(currencyOptions(),data.baseCurrency);
  const currencyPanel=panel(heading('Currency settings','wallet'),field('Reporting currency',baseCurrency),h('p',{class:'t-small t-muted'},'Amounts in different currencies are converted using the exchange rate entered with each transaction. To avoid silently changing historical values, reporting currency can only be changed before recording financial data.'));
  baseCurrency.disabled=Boolean(data.transactions.length||data.budgets.length||data.goals.length);
  baseCurrency.addEventListener('change',()=>{data.baseCurrency=baseCurrency.value;saveToast('Reporting currency updated');});
  const name=input('text',{name:'name',required:true,placeholder:'e.g. Groceries'});
  const limit=input('number',{name:'limit',min:'0.01',step:'0.01',required:true,placeholder:'Monthly limit'});
  const cat=select(categoryOptions(),'Food','category');
  const budgetForm=h('form',{class:'stack'});
  budgetForm.append(field('Budget name',name),field('Category',cat),field(`Monthly limit (${data.baseCurrency})`,limit),formButton('Create budget'));
  budgetForm.addEventListener('submit',e=>{
    e.preventDefault();
    const n=Number(limit.value), budgetName=String(name.value||'').trim();
    if(!Number.isFinite(n)||n<=0) return showToast('Enter a positive budget.',{tone:'error'});
    if(!budgetName) return showToast('Enter a budget name.',{tone:'error'});
    data.budgets.push({id:id(),name:budgetName,category:cat.value,limit:n}); saveToast('Budget created'); name.value='';limit.value='';paint();
  });
  const budgets=h('div',{class:'stack'});
  function paint(){
    budgets.replaceChildren(...data.budgets.map(b=>{
      const spent=currentMonthRows().filter(t=>t.type==='expense'&&t.category===b.category).reduce((s,t)=>s+baseValue(t),0);
      const pct=Math.min(100,spent/b.limit*100);
      return panel(h('div',{class:'row row--between'},h('strong',{},b.name),Chip({label:`${Math.round(pct)}% used`,tone:pct>=100?'error':'secondary'})),line('Spent this month',money(spent)),line('Monthly limit',money(b.limit)),h('div',{class:'progress'},h('span',{style:`width:${pct}%`})),Button({label:'Remove budget',variant:'danger',onClick:()=>{data.budgets=data.budgets.filter(x=>x.id!==b.id);saveToast('Budget removed');paint();}}));
    }));
    if(!data.budgets.length) budgets.append(empty('No budgets yet. Set category limits to keep spending on track.'));
  }
  const goalName=input('text',{name:'name',required:true,placeholder:'e.g. New laptop'});
  const target=input('number',{name:'target',min:'0.01',step:'0.01',required:true,placeholder:'Target amount'});
  const initial=input('number',{name:'saved',min:'0',step:'0.01',value:'0'});
  const goalForm=h('form',{class:'stack'});
  goalForm.append(field('Goal name',goalName),field(`Target (${data.baseCurrency})`,target),field('Already saved',initial),formButton('Create savings goal'));
  goalForm.addEventListener('submit',e=>{
    e.preventDefault();
    const t=Number(target.value),s=Number(initial.value),goalTitle=String(goalName.value||'').trim();
    if(!Number.isFinite(t)||t<=0||!Number.isFinite(s)||s<0)return showToast('Check the goal amounts.',{tone:'error'});
    if(!goalTitle)return showToast('Enter a goal name.',{tone:'error'});
    data.goals.push({id:id(),name:goalTitle,target:t,saved:s,createdAt:today()});saveToast('Savings goal created');goalName.value='';target.value='';initial.value='0';paintGoals();
  });
  const goals=h('div',{class:'stack'});
  function paintGoals(){goals.replaceChildren(...data.goals.map(g=>{
    const pct=Math.min(100,g.saved/g.target*100);
    const add=input('number',{min:'0.01',step:'0.01',placeholder:'Add contribution'});
    return panel(h('div',{class:'row row--between'},h('strong',{},g.name),Chip({label:`${Math.round(pct)}% saved`,tone:'secondary'})),line('Progress',`${money(g.saved)} of ${money(g.target)}`),h('div',{class:'progress'},h('span',{style:`width:${pct}%`})),h('form',{class:'row',onSubmit:e=>{e.preventDefault();const n=Number(add.value);if(!(n>0))return;g.saved+=n;saveToast('Contribution added');paintGoals();}},add,Button({label:'Add',variant:'tonal',type:'submit'})),Button({label:'Remove goal',variant:'danger',onClick:()=>{data.goals=data.goals.filter(x=>x.id!==g.id);saveToast('Goal removed');paintGoals();}}));
  }));if(!data.goals.length)goals.append(empty('Create a goal and track progress as you save.'));}
  paint();paintGoals();
  return h('div',{class:'screen'},currencyPanel,panel(heading('Monthly budgets','pie'),budgetForm,budgets),panel(heading('Savings goals','sparkle'),goalForm,goals),PocketMoneyPanel());
}

function PocketMoneyPanel(){
  const name=input('text',{name:'name',required:true,placeholder:'Child profile name'});
  const allowance=input('number',{name:'allowance',min:'0.01',step:'0.01',required:true,placeholder:'Weekly allowance'});
  const profileForm=h('form',{class:'stack'});
  profileForm.append(field('Child name',name),field(`Weekly allowance (${data.baseCurrency})`,allowance),formButton('Add child profile'));
  profileForm.addEventListener('submit',e=>{
    e.preventDefault();
    const a=Number(allowance.value),childName=String(name.value||'').trim();
    if(!Number.isFinite(a)||a<=0)return showToast('Enter a valid allowance.',{tone:'error'});
    if(!childName)return showToast('Enter a child name.',{tone:'error'});
    data.kids.push({id:id(),name:childName,allowance:a});saveToast('Pocket-money profile added');name.value='';allowance.value='';paint();
  });
  const list=h('div',{class:'stack'});
  function paint(){
    list.replaceChildren(...data.kids.map(k=>{
      const rows=data.transactions.filter(t=>t.kidId===k.id);
      const balance=rows.reduce((s,t)=>s+(t.type==='income'?1:-1)*baseValue(t),0);
      const spend=input('number',{min:'0.01',step:'0.01',placeholder:'Spend amount'});
      const spendForm=h('form',{class:'row',onSubmit:e=>{e.preventDefault();const n=Number(spend.value);if(!(n>0))return;data.transactions.unshift({id:id(),type:'expense',amount:n,currency:data.baseCurrency,rate:1,baseAmount:n,category:'Other',date:today(),note:'Pocket-money spending',kidId:k.id,createdAt:Date.now()});saveToast('Pocket-money spending recorded');paint();}});
      spendForm.append(spend,Button({label:'Record spend',variant:'tonal',type:'submit'}));
      return panel(h('div',{class:'row row--between'},h('strong',{},k.name),Chip({label:money(balance),tone:balance<0?'error':'secondary'})),line('Weekly allowance',money(k.allowance)),spendForm,Button({label:'Pay weekly allowance',variant:'tonal',onClick:()=>{data.transactions.unshift({id:id(),type:'income',amount:k.allowance,currency:data.baseCurrency,rate:1,baseAmount:k.allowance,category:'Other',date:today(),note:'Weekly pocket-money allowance',kidId:k.id,createdAt:Date.now()});saveToast('Allowance paid');paint();}}),Button({label:'Remove profile',variant:'danger',onClick:()=>{data.kids=data.kids.filter(x=>x.id!==k.id);saveToast('Profile removed (history retained)');paint();}}));
    }));
    if(!data.kids.length)list.append(empty('Add a child profile to track allowances and spending separately.'));
  }
  paint();
  return panel(heading('Kids’ pocket money','wallet'),h('p',{class:'t-small t-muted'},'Parent-managed profiles on this device. No child login, payments or bank connection.'),profileForm,list);
}

export function InsightsScreen(){
  const rows=currentMonthRows();
  const income=rows.filter(t=>t.type==='income').reduce((s,t)=>s+baseValue(t),0);
  const expense=rows.filter(t=>t.type==='expense').reduce((s,t)=>s+baseValue(t),0);
  const byCategory={};rows.filter(t=>t.type==='expense').forEach(t=>byCategory[t.category]=(byCategory[t.category]||0)+baseValue(t));
  const ranked=Object.entries(byCategory).sort((a,b)=>b[1]-a[1]);
  const max=Math.max(1,...ranked.map(x=>x[1]));
  const recommendations=[];
  if(expense>income&&income>0)recommendations.push('Spending is higher than income this month. Review flexible categories and upcoming bills.');
  if(ranked[0])recommendations.push(`${ranked[0][0]} is your largest spending category at ${money(ranked[0][1])}. Check whether it matches your plan.`);
  const over=data.budgets.filter(b=>(byCategory[b.category]||0)>b.limit);
  if(over.length)recommendations.push(`You are over budget in ${over.map(b=>b.name).join(', ')}. Consider adjusting limits or spending.`);
  if(!recommendations.length)recommendations.push('Keep recording transactions. Spendly will surface useful patterns as your history grows.');
  const bars=h('div',{class:'stack'},...ranked.map(([cat,n])=>h('div',{class:'chart-row'},h('div',{class:'row row--between'},h('span',{},cat),h('strong',{},money(n))),h('div',{class:'progress'},h('span',{style:`width:${n/max*100}%`})))));
  const months=Array.from({length:6},(_,i)=>{const d=new Date();d.setDate(1);d.setMonth(d.getMonth()-(5-i));return d.toISOString().slice(0,7);});
  const trend=h('div',{class:'chart-bars'},...months.map(m=>{const spent=data.transactions.filter(t=>t.date.startsWith(m)&&t.type==='expense').reduce((s,t)=>s+baseValue(t),0);const top=Math.max(1,...months.map(mm=>data.transactions.filter(t=>t.date.startsWith(mm)&&t.type==='expense').reduce((s,t)=>s+baseValue(t),0)));return h('div',{class:'chart-bar-wrap'},h('span',{class:'chart-bar-value'},spent?money(spent):'—'),h('div',{class:'chart-bar',style:`height:${Math.max(3,spent/top*100)}%`}),h('small',{},m.slice(5)));}));
  const exportButton=Button({label:'Export backup (JSON)',variant:'tonal',icon:'database',onClick:()=>{
    const blob=new Blob([JSON.stringify({version:1,exportedAt:new Date().toISOString(),...data},null,2)],{type:'application/json'});
    const url=URL.createObjectURL(blob);const a=h('a',{href:url,download:`spendly-backup-${today()}.json`});document.body.append(a);a.click();a.remove();URL.revokeObjectURL(url);
  }});
  return h('div',{class:'screen'},panel(heading('This month','bars'),exportButton,h('div',{class:'grid-2'},line('Income',money(income)),line('Spending',money(expense))),line('Net cash flow',money(income-expense)),line('Savings rate',income>0?`${Math.round((income-expense)/income*100)}%`:'—')),panel(heading('Spending by category','pie'),ranked.length?bars:empty('Add expenses to see category analytics.')),panel(heading('Six-month spending trend','trendUp'),trend),panel(heading('Monthly recommendations','sparkle'),...recommendations.map(t=>h('p',{class:'recommendation'},t))));
}

export function HomeScreen(){
  const rows=currentMonthRows();
  const income=rows.filter(t=>t.type==='income').reduce((sum,t)=>sum+baseValue(t),0);
  const expense=rows.filter(t=>t.type==='expense').reduce((sum,t)=>sum+baseValue(t),0);
  const savings=income-expense;
  const monthLabel=new Intl.DateTimeFormat(undefined,{month:'long',year:'numeric'}).format(new Date());
  const metric=(label,value,glyph,tone)=>h('div',{class:`money-metric money-metric--${tone}`},
    h('span',{class:'money-metric__icon','aria-hidden':'true'},h('span',{class:'money-metric__glyph'},glyph)),
    h('div',{class:'money-metric__copy'},h('p',{class:'money-metric__label'},label),h('p',{class:'money-metric__value'},money(value)))
  );
  return h('div',{class:'screen home-screen'},
    h('section',{class:'home-intro'},h('p',{class:'home-eyebrow'},'YOUR MONEY, IN ONE PLACE'),h('h2',{class:'home-title'},'A clearer view\nof your money.'),h('p',{class:'home-period'},monthLabel)),
    h('section',{class:'overview-card','aria-label':'Monthly savings, income and expenses'},
      h('div',{class:'overview-card__top'},h('div',{},h('p',{class:'overview-card__eyebrow'},'SAVINGS THIS MONTH'),h('p',{class:'overview-card__savings'},money(savings))),h('span',{class:'overview-card__badge'},'NET SAVINGS')),
      h('div',{class:'overview-card__divider'}),
      h('div',{class:'overview-card__metrics'},metric('Income',income,'↙','income'),metric('Expenses',expense,'↗','expense'))
    ),
    h('p',{class:'home-footnote'},'Savings are calculated as income minus expenses for this month. Your financial data stays on this device.')
  );
}
