// Spendly finance features. Offline-first: financial records stay in this browser's local storage.
import { h } from './utils/dom.js';
import { Card, CardHeader, Button, Chip } from './ui/components.js';
import { showToast, confirmDialog } from './ui/feedback.js';

const KEY = 'spendly.finance.v1';
const CURRENCIES = ['USD','EUR','GBP','LKR','INR','AUD','CAD','SGD','AED','JPY','NZD','CHF'];
const CATEGORIES = ['Food','Transport','Housing','Bills','Shopping','Health','Education','Entertainment','Salary','Freelance','Gifts','Savings','Other'];
const today = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`; };
const monthKey = (d=today()) => d.slice(0,7);
const id = () => globalThis.crypto?.randomUUID?.() || `${Date.now()}-${Math.random().toString(16).slice(2)}`;
const blank = () => ({ transactions: [], budgets: [], goals: [], kids: [], baseCurrency: 'USD', pocketEnabled: false });
function read() {
  try {
    const stored = JSON.parse(localStorage.getItem(KEY) || '{}');
    if (!stored || typeof stored !== 'object' || Array.isArray(stored)) return blank();
    const result = { ...blank(), ...stored };
    // Old or hand-edited local data should never make a screen crash.
    for (const key of ['transactions', 'budgets', 'goals', 'kids']) {
      result[key] = Array.isArray(result[key])
        ? result[key].filter((item) => item && typeof item === 'object' && !Array.isArray(item))
        : [];
    }
    result.baseCurrency = CURRENCIES.includes(result.baseCurrency) ? result.baseCurrency : 'USD';
    result.transactions = result.transactions.map((t, index) => ({
      ...t,
      id: t.id == null ? `legacy-${index}` : String(t.id),
      date: typeof t.date === 'string' ? t.date : '',
      createdAt: Number.isFinite(Number(t.createdAt)) ? Number(t.createdAt) : 0
    }));
    result.goals = result.goals.map((goal) => ({
      ...goal,
      target: Number.isFinite(Number(goal.target)) && Number(goal.target) > 0 ? Number(goal.target) : 1,
      saved: Number.isFinite(Number(goal.saved)) && Number(goal.saved) >= 0 ? Number(goal.saved) : 0
    }));
    return result;
  } catch {
    return blank();
  }
}
let data = read();
// Keep the finance module in sync when Settings changes the reporting currency.
window.addEventListener('spendly:finance', () => { data = read(); });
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
function currentMonthRows() { return data.transactions.filter(t=>t && typeof t.date === 'string' && t.date.startsWith(monthKey())); }
function baseValue(t) {
  const value = Number(t.baseAmount ?? (Number(t.amount) * (Number(t.rate) || 1)));
  return Number.isFinite(value) ? value : 0;
}
function categoryOptions() { return CATEGORIES.map(c=>[c,c]); }
function currencyOptions() { return CURRENCIES.map(c=>[c,c]); }
function saveToast(message) { if(save()) showToast(message); }
function commitChange(change, message) {
  const previous = JSON.parse(JSON.stringify(data));
  change();
  if (save()) { if (message) showToast(message); return true; }
  data = previous;
  return false;
}

export function HistoryScreen() {
  const screen=h('div',{class:'screen history-screen'});
  const intro=h('section',{class:'page-intro'},h('p',{class:'home-eyebrow'},'YOUR MONEY STORY'),h('h2',{class:'home-title'},'Where it comes\nand where it goes.'),h('p',{class:'t-muted'},'Choose a stream to explore your transactions.'));
  const makeTile=(type,label,arrow)=>{
    const rows=data.transactions.filter(t=>t.type===type).slice().sort((a,b)=>(b.date||'').localeCompare(a.date||'')||(b.createdAt||0)-(a.createdAt||0));
    const tile=h('button',{type:'button',class:`history-tile history-tile--${type}`,'aria-label':`Open ${label.toLowerCase()} transactions`,onClick:()=>openLedger(type,label)});
    tile.append(h('span',{},label),h('span',{class:'history-tile__arrow','aria-hidden':'true'},arrow));
    return tile;
  };
  function openLedger(type,label){
    const rows=data.transactions.filter(t=>t.type===type).slice().sort((a,b)=>(b.date||'').localeCompare(a.date||'')||(b.createdAt||0)-(a.createdAt||0));
    let total=rows.length?baseValue(rows[0]):0;
    const counted=new Set(rows.length?[rows[0].id]:[]);
    const overlay=h('section',{class:`ledger-fullscreen ledger-fullscreen--${type}`,'aria-label':`${label} transactions`});
    const top=h('header',{class:'ledger-header'},h('div',{},h('p',{class:'home-eyebrow'},'TRANSACTION TOTAL'),h('h2',{class:'ledger-title'},label)),h('button',{type:'button',class:'ledger-close','aria-label':'Close transactions',onClick:close},'×'));
    const counter=h('p',{class:'ledger-counter','aria-live':'polite'},money(total));
    const hint=h('p',{class:'ledger-hint'},rows.length?'Scroll down to add each transaction to the running total.':'Your transactions will appear here.');
    const scroller=h('div',{class:'ledger-scroll'});
    const list=h('div',{class:'ledger-list'});
    function updateCounter(){counter.textContent=money(total);counter.classList.remove('is-counting');void counter.offsetWidth;counter.classList.add('is-counting');}
    function onScroll(){
      let changed=false;
      for(const row of list.children){
        const txId=row.dataset.transactionId;
        if(!counted.has(txId)&&row.getBoundingClientRect().bottom<=scroller.getBoundingClientRect().top+8){
          const tx=rows.find(t=>t.id===txId);
          if(tx){total+=baseValue(tx);counted.add(txId);changed=true;}
        }
      }
      if(changed)updateCounter();
    }
    rows.forEach((t,index)=>{
      const row=h('article',{class:'ledger-transaction','data-transaction-id':t.id},
        h('div',{class:'ledger-transaction__copy'},h('strong',{},t.note||t.category||'Transaction'),h('small',{},`${t.date||'Undated'} · ${t.category||'Other'}`)),
        h('strong',{class:'ledger-transaction__amount'},money(baseValue(t)))
      );
      if(index===0)row.classList.add('is-counted-first');
      list.append(row);
    });
    if(!rows.length)list.append(empty(`No ${label.toLowerCase()} transactions yet.`));
    scroller.addEventListener('scroll',onScroll,{passive:true});
    scroller.append(list);
    overlay.append(top,counter,hint,scroller);
    function close(){scroller.removeEventListener('scroll',onScroll);overlay.classList.remove('is-visible');document.removeEventListener('keydown',onKey);window.setTimeout(()=>overlay.remove(),220);}
    const onKey=e=>{if(e.key==='Escape')close();};
    document.addEventListener('keydown',onKey);
    document.body.append(overlay);
    requestAnimationFrame(()=>overlay.classList.add('is-visible'));
    updateCounter();
  }
  screen.append(intro,h('div',{class:'history-tiles'},makeTile('income','Income','→'),makeTile('expense','Expense','→')));
  return screen;
}

export function SavingsScreen() {
  const goalName=input('text',{required:true,maxlength:'60',placeholder:'e.g. A little getaway'});
  const target=input('number',{min:'0.01',step:'any',required:true,placeholder:'Target amount'});
  const initial=input('number',{min:'0',step:'any',value:'0'});
  const goalIcon=select([['✦','Star'],['✈','Travel'],['⌂','Home'],['▣','Tech'],['♡','For me'],['☀','Experience'],['♧','Other']],'✦','icon');
  const goalColor=select([['#6750a4','Violet'],['#006b5f','Teal'],['#a34b00','Amber'],['#315da8','Blue'],['#a13d65','Rose']], '#6750a4','color');
  const targetDate=input('date',{});
  const note=input('text',{maxlength:'100',placeholder:'A little note (optional)'});
  const goalForm=h('form',{class:'stack goal-create-form'});
  goalForm.append(field('Name your goal',goalName),field(`Target amount (${data.baseCurrency})`,target),field('Already saved',initial),field('Choose an icon',goalIcon),field('Choose a colour',goalColor),field('Target date (optional)',targetDate),field('Personal note (optional)',note),Button({label:'Create my goal',type:'submit',block:true}));
  const goals=h('div',{class:'goals-grid'});
  function paintGoals(){
    goals.replaceChildren(...data.goals.map(g=>{
      const pct=Math.max(0,Math.min(100,g.saved/g.target*100));
      const contribution=input('number',{min:'0.01',step:'any',placeholder:'Add contribution','aria-label':`Contribution to ${g.name}`});
      const contributionForm=h('form',{class:'row goal-contribution',onSubmit:e=>{e.preventDefault();const n=Number(contribution.value);if(!Number.isFinite(n)||n<=0)return showToast('Enter a positive contribution.',{tone:'error'});commitChange(()=>{g.saved+=n;},'Goal progress updated');paintGoals();}});
      contributionForm.append(contribution,Button({label:'Add',variant:'tonal',type:'submit'}));
      const details=[g.targetDate?line('Target date',g.targetDate):null,g.note?h('p',{class:'goal-card__note'},g.note):null].filter(Boolean);
      return h('article',{class:'goal-card',style:`--goal-accent:${g.color||'#6750a4'}`},
        h('div',{class:'goal-card__top'},h('span',{class:'goal-card__icon','aria-hidden':'true'},g.icon||'✦'),Chip({label:`${Math.round(pct)}% complete`,tone:'secondary'})),
        h('h3',{class:'goal-card__name'},g.name),
        h('p',{class:'goal-card__saved'},money(g.saved)),
        h('p',{class:'goal-card__target'},`of ${money(g.target)}`),
        h('div',{class:'progress'},h('span',{style:`width:${pct}%;background:var(--goal-accent)`})),
        ...details,contributionForm,
        Button({label:'Delete goal',variant:'danger',onClick:async()=>{if(await confirmDialog({title:'Delete this goal?',body:'Your transactions will not be changed.',confirmLabel:'Delete',danger:true})){commitChange(()=>{data.goals=data.goals.filter(x=>x.id!==g.id);},'Goal deleted');paintGoals();}}})
      );
    }));
    if(!data.goals.length)goals.append(empty('Your next big thing starts with a small goal. Create one above.'));
  }
  goalForm.addEventListener('submit',e=>{
    e.preventDefault();
    const t=Number(target.value),s=Number(initial.value),name=String(goalName.value||'').trim();
    if(!name||!Number.isFinite(t)||t<=0||!Number.isFinite(s)||s<0)return showToast('Check the goal name and amounts.',{tone:'error'});
    if(!commitChange(()=>data.goals.push({id:id(),name,target:t,saved:s,icon:goalIcon.value,color:goalColor.value,targetDate:targetDate.value,note:String(note.value||'').trim(),createdAt:today()}),'Goal created'))return;
    goalName.value='';target.value='';initial.value='0';targetDate.value='';note.value='';paintGoals();
  });
  paintGoals();
  const rows=currentMonthRows();
  const income=rows.filter(t=>t.type==='income').reduce((s,t)=>s+baseValue(t),0);
  const expense=rows.filter(t=>t.type==='expense').reduce((s,t)=>s+baseValue(t),0);
  return h('div',{class:'screen goals-screen'},
    h('section',{class:'page-intro'},h('p',{class:'home-eyebrow'},'GROW AT YOUR OWN PACE'),h('h2',{class:'home-title'},'Make room for\nwhat matters.'),h('p',{class:'t-muted'},'Every goal gets its own look, details and progress.')),
    h('section',{class:'goals-summary'},h('div',{},h('small',{},'THIS MONTH'),h('strong',{},money(income-expense))),h('div',{},h('small',{},'INCOME'),h('strong',{},money(income))),h('div',{},h('small',{},'SPENT'),h('strong',{},money(expense)))),
    panel(heading('Create a goal','sparkle'),goalForm),
    h('section',{class:'goals-section'},h('div',{class:'row row--between'},h('h2',{class:'section-title'},'Your goals'),Chip({label:String(data.goals.length),tone:'secondary'})),goals)
  );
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
  // Build month keys in local time (to match transaction dates and the monthly totals).
  const months=Array.from({length:6},(_,i)=>{
    const d=new Date();
    d.setDate(1);
    d.setMonth(d.getMonth()-(5-i));
    return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}`;
  });
  const monthlySpend=months.map((m)=>data.transactions
    .filter(t=>t && typeof t.date==='string' && t.date.startsWith(m) && t.type==='expense')
    .reduce((sum,t)=>sum+baseValue(t),0));
  const trendMax=Math.max(1,...monthlySpend);
  const trend=h('div',{class:'chart-bars'},...months.map((m,index)=>{
    const spent=monthlySpend[index];
    return h('div',{class:'chart-bar-wrap'},
      h('span',{class:'chart-bar-value'},spent?money(spent):'—'),
      h('div',{class:'chart-bar',style:`height:${Math.max(3,spent/trendMax*100)}%`}),
      h('small',{},m.slice(5))
    );
  }));
  const exportButton=Button({label:'Export backup (JSON)',variant:'tonal',icon:'database',onClick:()=>{
    const blob=new Blob([JSON.stringify({version:1,exportedAt:new Date().toISOString(),...data},null,2)],{type:'application/json'});
    const url=URL.createObjectURL(blob);const a=h('a',{href:url,download:`spendly-backup-${today()}.json`});document.body.append(a);a.click();a.remove();URL.revokeObjectURL(url);
  }});
  return h('div',{class:'screen'},panel(heading('This month','bars'),exportButton,h('div',{class:'grid-2'},line('Income',money(income)),line('Spending',money(expense))),line('Net cash flow',money(income-expense)),line('Savings rate',income>0?`${Math.round((income-expense)/income*100)}%`:'—')),panel(heading('Spending by category','pie'),ranked.length?bars:empty('Add expenses to see category analytics.')),panel(heading('Six-month spending trend','trendUp'),trend),panel(heading('Monthly recommendations','sparkle'),...recommendations.map(t=>h('p',{class:'recommendation'},t))));
}

export function HomeScreen(){
  const screen=h('div',{class:'screen home-screen'});
  const intro=h('section',{class:'home-intro'},h('p',{class:'home-eyebrow'},'YOUR MONEY, IN ONE PLACE'),h('h2',{class:'home-title'},'A clearer view\nof your money.'),h('p',{class:'home-period'},new Intl.DateTimeFormat(undefined,{month:'long',year:'numeric'}).format(new Date())));
  const savingsValue=h('p',{class:'overview-card__savings'});
  const incomeValue=h('p',{class:'money-metric__value'});
  const expenseValue=h('p',{class:'money-metric__value'});
  const overview=h('section',{class:'overview-card','aria-label':'Monthly savings, income and expenses'},
    h('div',{class:'overview-card__top'},h('div',{},h('p',{class:'overview-card__eyebrow'},'SAVINGS THIS MONTH'),savingsValue),h('span',{class:'overview-card__badge'},'NET SAVINGS')),
    h('div',{class:'overview-card__divider'}),
    h('div',{class:'overview-card__metrics'},
      h('div',{class:'money-metric money-metric--income'},h('span',{class:'money-metric__icon','aria-hidden':'true'},'↙'),h('div',{class:'money-metric__copy'},h('p',{class:'money-metric__label'},'Income'),incomeValue)),
      h('div',{class:'money-metric money-metric--expense'},h('span',{class:'money-metric__icon','aria-hidden':'true'},'↗'),h('div',{class:'money-metric__copy'},h('p',{class:'money-metric__label'},'Expenses'),expenseValue))
    )
  );
  const footnote=h('p',{class:'home-footnote'},'Savings are calculated as income minus expenses for this month. Your financial data stays on this device.');
  function refreshTotals(){
    const rows=currentMonthRows();
    const income=rows.filter(t=>t.type==='income').reduce((sum,t)=>sum+baseValue(t),0);
    const expense=rows.filter(t=>t.type==='expense').reduce((sum,t)=>sum+baseValue(t),0);
    savingsValue.textContent=money(income-expense);
    incomeValue.textContent=money(income);
    expenseValue.textContent=money(expense);
  }
  refreshTotals();
  let layer=null;
  let escapeHandler=null;
  function closeSheet(){
    if(!layer)return;
    if(escapeHandler){document.removeEventListener('keydown',escapeHandler);escapeHandler=null;}
    layer.classList.remove('is-open');
    const old=layer;layer=null;
    window.setTimeout(()=>old.remove(),260);
  }
  function openSheet(){
    if(layer)return;
    layer=h('div',{class:'transaction-scrim','role':'presentation'});
    const sheet=h('section',{class:'transaction-sheet','role':'dialog','aria-modal':'true','aria-labelledby':'transaction-sheet-title'});
    const handle=h('div',{class:'transaction-sheet__handle','aria-hidden':'true'});
    const content=h('div',{class:'transaction-sheet__content'});
    sheet.append(handle,content);
    layer.append(sheet);
    layer.addEventListener('click',e=>{if(e.target===layer)closeSheet();});
    escapeHandler=(e)=>{if(e.key==='Escape')closeSheet();};
    document.addEventListener('keydown',escapeHandler);
    document.body.append(layer);
    requestAnimationFrame(()=>{layer?.classList.add('is-open');});
    function showTypePicker(){
      content.replaceChildren(
        h('div',{class:'transaction-sheet__heading'},h('p',{class:'home-eyebrow'},'NEW TRANSACTION'),h('h2',{id:'transaction-sheet-title'},'What would you like to add?'),h('p',{class:'t-muted'},'Choose the type of transaction.')),
        h('div',{class:'transaction-type-options'},
          h('button',{type:'button',class:'transaction-type transaction-type--income',onClick:()=>showTransactionForm('income')},h('span',{class:'transaction-type__icon','aria-hidden':'true'},'↙'),h('span',{},h('strong',{},'Income'),h('small',{},'Money coming in'))),
          h('button',{type:'button',class:'transaction-type transaction-type--expense',onClick:()=>showTransactionForm('expense')},h('span',{class:'transaction-type__icon','aria-hidden':'true'},'↗'),h('span',{},h('strong',{},'Expense'),h('small',{},'Money going out')))
        ),
        h('button',{type:'button',class:'transaction-sheet__cancel',onClick:closeSheet},'Cancel')
      );
    }
    function showTransactionForm(type){
      const isIncome=type==='income';
      const amount=input('number',{name:'amount',inputmode:'decimal',min:'0.01',step:'any',required:true,placeholder:'0.00',autocomplete:'off'});
      const date=input('date',{name:'date',value:today(),required:true});
      const reason=input('text',{name:'reason',required:true,maxlength:'80',placeholder:isIncome?'e.g. Monthly salary':'e.g. Lunch with friends'});
      const category=select((isIncome?['Salary','Freelance','Business','Gift','Interest','Other']:['Food','Transport','Housing','Bills','Shopping','Health','Education','Entertainment','Travel','Other']).map(c=>[c,c]),isIncome?'Salary':'Food','category');
      const note=input('text',{name:'note',maxlength:'240',placeholder:'Anything else to remember? (optional)'});
      const form=h('form',{class:'transaction-form'});
      const back=h('button',{type:'button',class:'transaction-back',onClick:showTypePicker},'← Back');
      const title=h('div',{class:'transaction-sheet__heading'},h('p',{class:'home-eyebrow'},isIncome?'ADD INCOME':'ADD EXPENSE'),h('h2',{id:'transaction-sheet-title'},isIncome?'Record income':'Record an expense'),h('p',{class:'t-muted'},isIncome?'Add money you received.':'Add money you spent.'));
      form.append(
        field(isIncome?'How much did you receive?':'How much did you spend?',amount),
        field(isIncome?'When did you receive it?':'When did you spend it?',date),
        field('For what reason?',reason),
        field('Category',category),
        field('Additional note',note),
        h('p',{class:'transaction-form__currency'},'Amount in '+data.baseCurrency+' · Your reporting currency'),
        Button({label:isIncome?'Save income':'Save expense',type:'submit',block:true})
      );
      form.addEventListener('submit',e=>{
        e.preventDefault();
        const value=Number(amount.value);
        if(!Number.isFinite(value)||value<=0){showToast('Enter an amount greater than zero.',{tone:'error'});amount.focus();return;}
        if(!date.value){showToast('Choose when this happened.',{tone:'error'});date.focus();return;}
        const description=String(reason.value||'').trim();
        if(!description){showToast('Add a reason for this transaction.',{tone:'error'});reason.focus();return;}
        if(!commitChange(()=>data.transactions.unshift({id:id(),type,amount:value,currency:data.baseCurrency,rate:1,baseAmount:value,category:category.value,date:date.value,note:description+(String(note.value||'').trim()?' · '+String(note.value).trim():''),createdAt:Date.now()})))return;
        refreshTotals();
        showToast(isIncome?'Income added':'Expense added');
        closeSheet();
      });
      content.replaceChildren(back,title,form);
      amount.focus({preventScroll:true});
    }
    showTypePicker();
    const cancel=h('button',{type:'button',class:'transaction-sheet__close','aria-label':'Close',onClick:closeSheet},'×');
    sheet.append(cancel);
  }
  const addHandler=()=>openSheet();
  window.addEventListener('spendly:add-transaction',addHandler);
  screen.append(intro,overview,footnote);
  screen.destroy=()=>{window.removeEventListener('spendly:add-transaction',addHandler);closeSheet();};
  return screen;
}
