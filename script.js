const KEY='insbill1',$=s=>document.querySelector(s);
let db={co:{name:'My Insurance Agency'},providers:['DOHA INSURANCE','QIC INSURANCE','Other'],inv:[],pay:[],audit:[],ni:1,nr:1},tab='Dashboard',edit=null,q={};
try{db=JSON.parse(localStorage.getItem(KEY))||db}catch(e){}
const save=()=>{try{localStorage.setItem(KEY,JSON.stringify(db))}catch(e){alert('Could not save. Download a backup now.')}};
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
const c=v=>Math.round((+v||0)*100),qar=n=>'QAR '+(n/100).toLocaleString('en',{minimumFractionDigits:2});
const today=()=>new Date().toLocaleDateString('en-CA');
const paid=i=>db.pay.filter(p=>p.inv===i.no).reduce((s,p)=>s+p.amt,0),due=i=>i.final-paid(i);
const status=i=>due(i)<=0?'PAID':paid(i)?'PARTIALLY PAID':'UNPAID';
const find=no=>db.inv.find(i=>i.no===no),sum=(a,f)=>a.reduce((s,x)=>s+f(x),0);
const log=(a,d)=>db.audit.push({time:new Date().toLocaleString(),a,d:JSON.parse(JSON.stringify(d))});
const table=(h,r)=>`<div class="table-responsive"><table class="table table-sm align-middle"><tr>${h.map(x=>`<th>${x}</th>`).join('')}</tr>${r.map(x=>`<tr>${x.map(y=>`<td>${y}</td>`).join('')}</tr>`).join('')||`<tr><td colspan="${h.length}">No records yet</td></tr>`}</table></div>`;
const box=(t,b)=>`<div class="box"><h5>${t}</h5>${b}</div>`;
const inp=(n,l,v='',t='text',x='')=>`<label class="col-md-4">${l}<input class="form-control" name="${n}" type="${t}" value="${esc(v)}" ${x}></label>`;
const sel=(n,l,o,v)=>`<label class="col-md-4">${l}<select class="form-select" name="${n}">${o.map(x=>`<option ${x===v?'selected':''}>${esc(x)}</option>`).join('')}</select></label>`;
const btn=(t,f,k='primary')=>`<button type="button" class="btn btn-sm btn-outline-${k} me-1 mb-1" onclick="${f}">${t}</button>`;
function go(t){tab=t;edit=null;q={};render()}

function group(key){const g={};db.inv.forEach(i=>{const k=key(i),o=g[k]??={n:0,cost:0,sale:0};o.n++;o.cost+=i.cost;o.sale+=i.final});
return table(['Group','Policies','Cost','Sales','Profit'],Object.entries(g).sort().map(([k,o])=>[esc(k),o.n,qar(o.cost),qar(o.sale),qar(o.sale-o.cost)]))}

const views={
Dashboard(){const s=[['Bills',db.inv.length],['Sales',qar(sum(db.inv,i=>i.final))],['Insurance cost',qar(sum(db.inv,i=>i.cost))],['Profit',qar(sum(db.inv,i=>i.final-i.cost))],['Received',qar(sum(db.pay,p=>p.amt))],['Outstanding',qar(sum(db.inv,i=>Math.max(0,due(i))))],...['PAID','PARTIALLY PAID','UNPAID'].map(x=>[x,db.inv.filter(i=>status(i)===x).length])];
const m={};db.inv.forEach(i=>m[i.date.slice(0,7)]=(m[i.date.slice(0,7)]||0)+i.final);const max=Math.max(1,...Object.values(m));
return `<div class="row">${s.map(([l,v])=>`<div class="col-6 col-lg-4"><div class="box">${l}<h4>${v}</h4></div></div>`).join('')}</div>`+box('Monthly sales',Object.entries(m).sort().map(([k,v])=>`${k}: ${qar(v)}<div class="mb-2" style="height:12px;background:#8a1538;width:${v/max*100}%"></div>`).join('')||'Save your first bill to see sales here.')},
Customers(){return box('Add new customer',`<form class="row g-2" onsubmit="newCust(event)">${inp('name','Customer name','','text','required')}${inp('mob','Mobile','','tel')}${inp('date','Date',today(),'date','required')}<div><button class="btn btn-primary">Add customer</button></div></form>`)+box('Customers',table(['Name','Mobile','Date added','Actions'],db.customers.map((x,n)=>[esc(x.name),esc(x.mob),esc(x.date),btn('Ledger',`openLedger(${n})`)+btn('Delete',`delCust(${n})`,'danger')])))},
'New bill'(){const i=find(edit)||{date:today()};
return box(edit?'Edit '+esc(edit):'New insurance bill',`<form class="row g-2" onsubmit="saveBill(event)">
${inp('date','Invoice date',i.date,'date','required')}${inp('branch','Shop / branch',i.branch??db.co.branch)}${inp('cust','Customer name (pick or type new)',i.cust,'text','required list="cl" onchange="pickCust(this)"')}<datalist id="cl">${db.customers.map(x=>`<option value="${esc(x.name)}">`).join('')}</datalist>${inp('pax','Passenger / insured',i.pax,'text','required')}${inp('mob','Mobile',i.mob,'tel')}${inp('passport','Passport (optional)',i.passport)}${inp('qid','QID (optional)',i.qid)}${inp('policy','Policy number',i.policy,'text','required')}${sel('prov','Provider',db.providers,i.prov)}${inp('type','Insurance type',i.type,'text','required')}${inp('cost','Insurance cost (private)',edit?i.cost/100:'','number','min="0" step="0.01" required')}${inp('sell','Selling amount',edit?i.sell/100:'','number','min="0" step="0.01" required')}${inp('disc','Discount',edit?i.disc/100:0,'number','min="0" step="0.01"')}
<div><button class="btn btn-primary">Save bill</button></div></form>`)},
Invoices(){return box('Invoices',`<div class="row g-2 mb-2">${inp('s','Search number, name, policy',q.s,'search','onchange="q.s=this.value;render()"')}${sel('p','Provider',['All',...db.providers],q.p).replace('<select','<select onchange="q.p=this.value;render()"')}${sel('t','Status',['All','PAID','PARTIALLY PAID','UNPAID'],q.t).replace('<select','<select onchange="q.t=this.value;render()"')}${inp('b','Branch',q.b,'text','onchange="q.b=this.value;render()"')}${inp('f','From',q.f,'date','onchange="q.f=this.value;render()"')}${inp('u','To',q.u,'date','onchange="q.u=this.value;render()"')}</div>`+
table(['Invoice','Date','Customer','Total','Balance','Status','Actions'],filtered().map(i=>[i.no,i.date,esc(i.cust),qar(i.final),qar(due(i)),status(i),btn('Print',`printInv('${i.no}')`)+btn('Pay',`payForm('${i.no}')`,'success')+btn('Edit',`editBill('${i.no}')`,'secondary')+btn('Delete',`delInv('${i.no}')`,'danger')]))+'<div id="payform"></div>')},
Payments(){return box('Payments and receipts',table(['Receipt','Date','Invoice','Method','Amount',''],db.pay.map(p=>[p.no,p.date,p.inv,esc(p.method),qar(p.amt),btn('Print',`printRec('${p.no}')`)+btn('Delete',`delPay('${p.no}')`,'danger')])))},
Ledger(){const names=db.customers.map(x=>x.name),k=names.includes(q.c)?q.c:names[0]||'';
return box('Customer ledger',`<div class="row g-2 mb-2">${sel('c','Customer',names,k).replace('<select','<select onchange="q.c=this.value;render()"')}${inp('lf','From date',q.lf,'date','onchange="q.lf=this.value;render()"')}${inp('lt','To date',q.lt,'date','onchange="q.lt=this.value;render()"')}</div>`+ledger(k,true)+btn('Print ledger / save PDF','printLedger()'))},
'Provider balance'(){const n=provNames(),k=n.includes(q.pv)?q.pv:n[0]||'';
return box('Balance due to providers',table(['Provider','Total cost','Paid','Balance due'],n.map(x=>[esc(x),qar(sum(db.inv.filter(i=>i.prov===x),i=>i.cost)),qar(sum(db.ppay.filter(y=>y.prov===x),y=>y.amt)),qar(owed(x))])))+
box('Pay a provider',`<form class="row g-2" onsubmit="provPay(event)">${sel('prov','Provider',n,k)}${inp('date','Payment date',today(),'date','required')}${inp('amt','Amount','','number','min="0.01" step="0.01" required')}${sel('method','Method',['Cash','Bank Transfer','Card','Other'])}${inp('ref','Reference / remarks')}<div><button class="btn btn-success">Record provider payment</button></div></form>`)+
box('Provider statement',sel('pv','Provider',n,k).replace('<select','<select onchange="q.pv=this.value;render()"')+provLedger(k,true)+btn('Print statement / save PDF','printProv()'))},
Reports(){return box('Daily sales',group(i=>i.date))+box('Monthly sales',group(i=>i.date.slice(0,7)))+box('Annual sales',group(i=>i.date.slice(0,4)))+box('By provider',group(i=>i.prov))+box('By branch',group(i=>i.branch||'Main'))+btn('Export to Excel (CSV)','csv()')},
Settings(){const f=[['name','Company name'],['branch','Branch'],['address','Address'],['phone','Contact number'],['email','Email'],['cr','CR number'],['footer','Invoice footer / terms']];
return box('Company',`<form class="row g-2" onsubmit="saveCo(event)">${f.map(([n,l])=>inp(n,l,db.co[n])).join('')}<label class="col-md-4">Logo<input class="form-control" type="file" accept="image/*" onchange="logo(this)"></label><div><button class="btn btn-primary">Save details</button></div></form>`)+
box('Providers',db.providers.map((p,n)=>`<div>${esc(p)} ${btn('Rename',`prov(${n})`)}${btn('Delete',`prov(${n},1)`,'danger')}</div>`).join('')+btn('Add provider','prov(-1)'))+
box('Backup',btn('Download backup','backup()')+'<label class="d-block">Restore backup<input type="file" class="form-control" accept=".json" onchange="restore(this)"></label>')+
box('Edit and delete history',table(['Time','Action','Record'],db.audit.map(a=>[a.time,a.a,esc(a.d.no)])))}
};
function filtered(){const s=(q.s||'').toLowerCase(),a=v=>!v||v==='All';return db.inv.filter(i=>[i.no,i.cust,i.pax,i.policy].join(' ').toLowerCase().includes(s)&&(a(q.p)||i.prov===q.p)&&(a(q.t)||status(i)===q.t)&&(!q.b||(i.branch||'').toLowerCase().includes(q.b.toLowerCase()))&&(!q.f||i.date>=q.f)&&(!q.u||i.date<=q.u))}
const provNames=()=>[...new Set([...db.providers,...db.inv.map(i=>i.prov),...db.ppay.map(x=>x.prov)])];
const owed=n=>sum(db.inv.filter(i=>i.prov===n),i=>i.cost)-sum(db.ppay.filter(x=>x.prov===n),x=>x.amt);
function provPay(e){e.preventDefault();const d=Object.fromEntries(new FormData(e.target));d.amt=c(d.amt);if(d.amt<=0)return;if(d.amt>owed(d.prov)&&!confirm('This is more than the balance due. Save it as an advance?'))return;
db.np??=1;db.ppay.push({no:'PPY-'+String(db.np++).padStart(5,'0'),...d});q.pv=d.prov;save();render()}
function delProvPay(n){if(!confirm('Delete provider payment '+n+'?'))return;log('Provider payment deleted',db.ppay.find(x=>x.no===n));db.ppay=db.ppay.filter(x=>x.no!==n);save();render()}
function provLedger(n,act){const e=[...db.inv.filter(i=>i.prov===n).map(i=>({d:i.date,ref:i.no+' '+i.policy,due:i.cost,pd:0})),...db.ppay.filter(x=>x.prov===n).map(x=>({d:x.date,ref:[x.no,x.method,x.ref].filter(Boolean).join(' '),due:0,pd:x.amt,id:x.no}))].sort((a,b)=>a.d.localeCompare(b.d)||b.due-a.due);let bal=0;
return `<p><b>${esc(n)}</b>, balance due ${qar(owed(n))}</p>`+table(['Date','Reference','Cost','Paid','Balance',...(act?['']:[])],e.map(x=>[esc(x.d),esc(x.ref),qar(x.due),qar(x.pd),qar(bal+=x.due-x.pd),...(act?[x.id?btn('Delete',`delProvPay('${x.id}')`,'danger'):'']:[])]))}
function printProv(){out(head('Provider statement')+provLedger($('[name=pv]').value))}
function fixCust(){db.ppay??=[];db.customers??=['BRO DOC','36 TYPING','AL GAZL SERVICE'].map(name=>({name,mob:'',date:today()}));db.inv.forEach(i=>addCust(i.cust,i.mob,i.date))}
function addCust(n,mob='',date=today()){n=n.trim();let x=db.customers.find(y=>y.name.toLowerCase()===n.toLowerCase());if(!x)db.customers.push(x={name:n,mob,date});return x}
function newCust(e){e.preventDefault();const d=Object.fromEntries(new FormData(e.target));if(!d.name.trim())return;addCust(d.name,d.mob,d.date);save();render()}
function delCust(n){const x=db.customers[n];if(db.inv.some(i=>i.cust===x.name))return alert('Delete this customer’s invoices first.');if(!confirm('Delete '+x.name+'?'))return;db.customers.splice(n,1);save();render()}
function openLedger(n){go('Ledger');q.c=db.customers[n].name;render()}
function pickCust(el){const x=db.customers.find(y=>y.name.toLowerCase()===el.value.trim().toLowerCase());if(x?.mob)el.form.mob.value=x.mob}
function render(){fixCust();$('nav').innerHTML=Object.keys(views).map(t=>`<button class="${t===tab?'on':''}" onclick="go('${t}')">${t}</button>`).join('');$('main').innerHTML=views[tab]()}
function saveBill(e){e.preventDefault();const d=Object.fromEntries(new FormData(e.target));['cost','sell','disc'].forEach(k=>d[k]=c(d[k]));d.final=d.sell-d.disc;
d.cust=addCust(d.cust,d.mob,d.date).name;const old=find(edit);if(d.final<0)return alert('Discount is more than the selling amount.');
if(old&&d.final<paid(old))return alert('Total is below the amount already paid.');
if(old){log('Invoice edited',old);Object.assign(old,d)}else db.inv.push({no:'INV-'+String(db.ni++).padStart(5,'0'),...d});
const no=old?old.no:db.inv.at(-1).no;save();go('Invoices');printInv(no)}
function editBill(n){tab='New bill';edit=n;render()}
function delInv(n){if(!confirm('Delete '+n+' and its payments?'))return;log('Invoice deleted',{...find(n),payments:db.pay.filter(p=>p.inv===n)});db.inv=db.inv.filter(i=>i.no!==n);db.pay=db.pay.filter(p=>p.inv!==n);save();render()}
function delPay(n){if(!confirm('Delete receipt '+n+'?'))return;log('Payment deleted',db.pay.find(p=>p.no===n));db.pay=db.pay.filter(p=>p.no!==n);save();render()}
function payForm(n){$('#payform').innerHTML=`<form class="row g-2 border-top pt-3" onsubmit="addPay(event,'${n}')"><h6>Payment for ${n}, balance ${qar(due(find(n)))}</h6>${inp('date','Date',today(),'date','required')}${inp('amt','Amount','','number','min="0.01" step="0.01" required')}${sel('method','Method',['Cash','Bank Transfer','Card','Other'])}${inp('ref','Transaction reference')}${inp('remarks','Remarks')}<div><button class="btn btn-success">Record payment</button></div></form>`;$('#payform').scrollIntoView()}
function addPay(e,n){e.preventDefault();const d=Object.fromEntries(new FormData(e.target));d.amt=c(d.amt);
if(d.amt<=0)return;if(d.amt>due(find(n))&&!confirm('This is more than the balance. Has an administrator approved it?'))return;
const no='RCT-'+String(db.nr++).padStart(5,'0');db.pay.push({no,inv:n,...d});save();render();printRec(no)}
const head=t=>`<div class="d-flex justify-content-between border-bottom pb-2 mb-3"><div>${db.co.logo?`<img src="${esc(db.co.logo)}" style="max-height:70px">`:''}<h4>${esc(db.co.name)}</h4>${['branch','address','phone','email'].map(k=>esc(db.co[k])).filter(Boolean).join('<br>')}<br>CR: ${esc(db.co.cr)}</div><h3>${t}</h3></div>`;
function out(h){$('#print').innerHTML=h+`<p class="mt-4">${esc(db.co.footer)}</p>`;setTimeout(()=>print(),200)}
const rows=a=>`<table class="table table-bordered">${a.map(([l,v])=>`<tr><th>${l}</th><td>${esc(v)}</td></tr>`).join('')}</table>`;
function printInv(n){const i=find(n);out(head('Invoice')+rows([['Invoice number',i.no],['Date',i.date],['Branch',i.branch],['Customer',i.cust],['Passenger',i.pax],['Mobile',i.mob],['Provider',i.prov],['Policy number',i.policy],['Insurance type',i.type],['Amount payable',qar(i.final)],['Amount paid',qar(paid(i))],['Outstanding',qar(due(i))],['Status',status(i)]]))}
function printRec(n){const x=db.pay.findIndex(p=>p.no===n),p=db.pay[x],i=find(p.inv);const upto=sum(db.pay.slice(0,x+1).filter(y=>y.inv===p.inv),y=>y.amt);
out(head('Receipt')+rows([['Receipt number',p.no],['Date',p.date],['Invoice number',i.no],['Customer',i.cust],['Amount received',qar(p.amt)],['Method',p.method],['Reference',p.ref],['Remarks',p.remarks],['Balance after this payment',qar(i.final-upto)]]))}
function ledger(k,act){const e=[];db.inv.filter(i=>i.cust===k).forEach(i=>{e.push({d:i.date,ref:i.no,pol:i.policy,dr:i.final,cr:0,no:i.no});db.pay.filter(p=>p.inv===i.no).forEach(p=>e.push({d:p.date,ref:p.no+' ('+i.no+')',pol:i.policy,dr:0,cr:p.amt,no:i.no,r:p.no}))});
e.sort((a,b)=>a.d.localeCompare(b.d)||b.dr-a.dr);
const open=sum(e.filter(x=>q.lf&&x.d<q.lf),x=>x.dr-x.cr),list=e.filter(x=>(!q.lf||x.d>=q.lf)&&(!q.lt||x.d<=q.lt));let bal=open;
const acts=x=>x.r?btn('Receipt',`printRec('${x.r}')`)+btn('Delete',`delPay('${x.r}')`,'danger'):btn('Invoice',`printInv('${x.no}')`)+btn('Delete',`delInv('${x.no}')`,'danger');
const rows=list.map(x=>[esc(x.d),esc(x.ref),esc(x.pol),qar(x.dr),qar(x.cr),qar(bal+=x.dr-x.cr),...(act?[acts(x)]:[])]);
return `<p><b>${esc(k)}</b><br>Opening balance ${qar(open)}, invoiced ${qar(sum(list,x=>x.dr))}, paid ${qar(sum(list,x=>x.cr))}, closing balance ${qar(bal)}</p>`+table(['Date','Reference','Policy','Debit','Credit','Balance',...(act?['Actions']:[])],rows)}
function printLedger(){const k=$('[name=c]')?.value;if(k)out(head('Statement')+`<p>Period: ${esc(q.lf||'start')} to ${esc(q.lt||today())}</p>`+ledger(k))}
function saveCo(e){e.preventDefault();Object.assign(db.co,Object.fromEntries(new FormData(e.target)));save();alert('Details saved')}
function logo(el){const r=new FileReader();r.onload=()=>{db.co.logo=r.result;save()};r.readAsDataURL(el.files[0])}
function prov(n,del){if(del){if(confirm('Delete this provider?'))db.providers.splice(n,1)}else{const v=prompt('Provider name',db.providers[n]||'');if(!v)return;if(n<0)db.providers.push(v);else{const o=db.providers[n];db.inv.concat(db.ppay).forEach(x=>{if(x.prov===o)x.prov=v});db.providers[n]=v}}save();render()}
function dl(name,text){const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([text]));a.download=name;a.click()}
const backup=()=>dl('backup-'+today()+'.json',JSON.stringify(db));
async function restore(el){try{const d=JSON.parse(await el.files[0].text());if(!d.co||![d.inv,d.pay,d.providers,d.audit].every(Array.isArray))throw 0;if(confirm('Replace all current data?')){db=d;save();render()}}catch(e){alert('This is not a valid backup file.')}}
function csv(){const cell=v=>'"'+String(v??'').replace(/^[=+\-@]/,"'$&").replace(/"/g,'""')+'"';dl('sales.csv','\ufeff'+[['Invoice','Date','Branch','Customer','Policy','Provider','Cost','Sales','Profit','Paid','Balance'],...db.inv.map(i=>[i.no,i.date,i.branch,i.cust,i.policy,i.prov,i.cost/100,i.final/100,(i.final-i.cost)/100,paid(i)/100,due(i)/100])].map(r=>r.map(cell).join()).join('\n'))}
render();
