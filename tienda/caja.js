import {amount,money,states} from './menu.js'
const zone='America/Bogota'
const dateKey=new Intl.DateTimeFormat('sv-SE',{timeZone:zone})
const stamp=new Intl.DateTimeFormat('es-CO',{dateStyle:'short',timeStyle:'short',timeZone:zone})
const day=t=>t?dateKey.format(t.toDate()):''
const when=t=>t?stamp.format(t.toDate()):'—'
const escape=x=>String(x).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
const paid=d=>d.paidTotal!=null
const canceled=d=>d.status==='Cancelado'
const label=d=>paid(d)?'Entregado y pagado':d.status
const payment=d=>canceled(d)?'No aplica':paid(d)?(d.paidAt?'Pagado':'Guardando…'):'Pendiente'
function badge(d){
 const color=paid(d)?6:states.indexOf(d.status)
 return '<span class="badge s'+color+'">'+escape(label(d))+'</span>'
}
function value(d){try{return amount(d)}catch{return null}}
export function totals(rows,date){
 const ordered=rows.filter(d=>!date||day(d.created)===date)
 const receipts=rows.filter(d=>d.paidAt&&(!date||day(d.paidAt)===date))
 const sum=a=>a.reduce((n,d)=>n+(value(d)?.total||0),0)
 return [sum(ordered.filter(d=>!canceled(d))),sum(receipts),sum(ordered.filter(d=>d.status==='Entregado'&&!paid(d))),sum(ordered.filter(canceled))]
}
export function dashboard({manage,saveOrder,message,wa,modal}){
 const root=document.querySelector('#monitor')
 const find=s=>root.querySelector(s)
 let docs=[],ledger=false,stage='Todos',date='',filter='',inspected=null
 const dialog=document.querySelector('dialog')
 function payButton(r){
 const d=r.data(),v=value(d)
 if(!manage||d.status!=='Entregado'||paid(d)||!v)return ''
 return '<button class="pay" data-pay="'+escape(r.id)+'">Confirmar pago</button>'
 }
 function details(r){
 const d=r.data(),v=value(d)
 if(!v)return 'Datos del pedido inválidos'
 return badge(d)+'<p>'+when(d.created)+'</p><pre>'+escape(message(r.id,d))+'</pre><b>Pago · '+payment(d)+'</b>'+
 (d.paidAt?'<p>'+when(d.paidAt)+'</p>':'')+
 (v.computed!==v.total?'<p>Los precios actuales difieren del total registrado. Verifica el importe.</p>':'')+
 (manage?payButton(r):wa(r.id,d))
 }
 async function pay(id){
 const r=docs.find(x=>x.id===id)
 if(!r||!payButton(r))return
 const d=r.data(),v=amount(d)
 if(!confirm('¿Recibiste '+money(v.total)+' del pedido #'+r.id.slice(-7)+' de '+d.name+'? El pago quedará cerrado.'))return
 try{await saveOrder(r,{paidTotal:v.total})}catch{alert('No se pudo confirmar el pago. Revisa el estado del pedido.')}
 }
 function inspect(id){
 const r=docs.find(x=>x.id===id)
 if(!r)return
 inspected=id
 dialog.className=''
 modal('<h2>Detalle del pedido</h2>'+details(r))
 const b=dialog.querySelector('[data-pay]')
 if(b)b.onclick=()=>pay(id)
 dialog.onclose=()=>{inspected=null}
 }
 function matches(d){return stage==='Todos'||(stage==='Pagados'?paid(d):!paid(d)&&stage===d.status)}
 function draw(){
 root.innerHTML='<div class="panel"><aside><h3>'+(manage?'Sistema POS':'Mi cuenta')+'</h3></aside><section><h2>'+(ledger?'Pedidos y pagos':manage?'Pedidos en vivo':'Mis pedidos')+'</h2><div id="stats"></div><div class="cards"></div></section></div>'
 const side=find('aside')
 if(manage){
 const b=document.createElement('button')
 b.textContent='Pedidos y pagos';b.className=ledger?'active':''
 b.onclick=()=>{ledger=true;draw()}
 side.append(b)
 }
 for(const status of ['Todos',...states,'Pagados']){
 const b=document.createElement('button')
 b.className=!ledger&&stage===status?'active':''
 const count=docs.filter(r=>status==='Todos'||(paid(r.data())?status==='Pagados':r.data().status===status)).length
 b.textContent=(status==='Entregado'?'Entregados sin pagar':status)+' · '+count
 b.onclick=()=>{stage=status;ledger=false;draw()}
 side.append(b)
 }
 side.insertAdjacentHTML('beforeend','<a href="?tienda">← Volver al menú</a>')
 if(ledger)drawLedger()
 else{
 const cards=find('.cards')
 for(const r of docs.filter(r=>matches(r.data()))){
 const d=r.data(),card=document.createElement('article')
 card.innerHTML=details(r)
 if(manage&&!paid(d)){
 const sel=document.createElement('select')
 sel.setAttribute('aria-label','Estado del pedido '+r.id.slice(-7))
 states.forEach(x=>sel.add(new Option(x,x,false,x===d.status)))
 sel.onchange=()=>saveOrder(r,{status:sel.value}).catch(()=>{sel.value=d.status;alert('No se actualizó el estado')})
 card.append(sel)
 }
 cards.append(card)
 }
 if(!cards.children.length)cards.textContent='No hay pedidos en esta sección.'
 }
 if(inspected&&dialog.open)inspect(inspected)
 }
 function drawLedger(){
 find('#stats').innerHTML='<div class="dates"><label>Fecha en Colombia <input type="date" id="day"></label><button id="today">Hoy</button><button id="all">Todas las fechas</button><button id="csv">Descargar CSV</button><select aria-label="Filtrar por pago" id="paidFilter"><option value="">Todos los pagos</option><option>Pendiente</option><option>Pagado</option><option value="No aplica">Cancelados</option></select></div><div id="numbers"></div><p>Los pedidos se cuentan por fecha de registro y los cobros por fecha de pago. El filtro de pago solo cambia las filas.</p><div class="sheet"><table><thead><tr>'+['Pedido','Fecha','Cliente','Productos','Domicilio','Total','Estado','Pago','Fecha de pago','Detalle'].map(x=>'<th>'+x+'</th>').join('')+'</tr></thead><tbody></tbody></table></div>'
 find('#day').value=date;find('#paidFilter').value=filter
 find('#day').onchange=e=>{date=e.target.value;drawLedger()}
 find('#today').onclick=()=>{date=dateKey.format(new Date());drawLedger()}
 find('#all').onclick=()=>{date='';drawLedger()}
 find('#paidFilter').onchange=e=>{filter=e.target.value;drawLedger()}
 const labels=['Pedidos sin cancelados','Cobrado','Entregado por cobrar','Cancelado']
 find('#numbers').innerHTML=totals(docs.map(r=>r.data()),date).map((n,i)=>'<div>'+labels[i]+'<strong>'+money(n)+'</strong></div>').join('')
 const tbody=find('tbody')
 const csv=[['Pedido','Fecha Colombia','Productos','Domicilio','Total','Estado','Pago','Fecha de pago Colombia']]
 find('#csv').onclick=()=>{
 const content=csv.map(row=>row.map(x=>'"'+String(x).replaceAll('"','""')+'"').join(';')).join('\r\n')
 const url=URL.createObjectURL(new Blob(['\ufeff'+content],{type:'text/csv;charset=utf-8'}))
 const link=document.createElement('a')
 link.href=url;link.download='pedidos-'+(date||'todos')+'.csv';link.click()
 setTimeout(()=>URL.revokeObjectURL(url),1000)
 }
 for(const r of docs){
 const d=r.data(),v=value(d)
 if(date&&day(d.created)!==date&&day(d.paidAt)!==date)continue
 if(filter&&payment(d)!==filter)continue
 csv.push(['#'+r.id.slice(-7),when(d.created),v?.subtotal??'',d.home==null?'':v?.fee??'',v?.total??'',states.includes(d.status)?label(d):'Revisar',payment(d),when(d.paidAt)])
 const row=document.createElement('tr')
 row.innerHTML='<td>#'+escape(r.id.slice(-7))+'</td><td>'+when(d.created)+'</td><td>'+escape(d.name)+'</td><td>'+(v?money(v.subtotal):'—')+'</td><td>'+(d.home==null?'—':money(v?.fee||0))+'</td><td><b>'+(v?money(v.total):'Revisar')+'</b></td><td>'+badge(d)+'</td><td>'+payment(d)+payButton(r)+'</td><td>'+when(d.paidAt)+'</td><td><button data-view="'+escape(r.id)+'">Inspeccionar</button></td>'
 tbody.append(row)
 }
 if(!tbody.children.length)tbody.innerHTML='<tr><td colspan="10">Sin pedidos en esta selección.</td></tr>'
 }
 root.onclick=e=>{
 const {pay:id,view}=e.target.dataset
 if(id)pay(id)
 if(view)inspect(view)
 }
 return snap=>{
 docs=snap.docs.slice().sort((a,b)=>(b.data().created?.seconds||0)-(a.data().created?.seconds||0))
 draw()
 }
}
