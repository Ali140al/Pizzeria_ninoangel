import {deliveryFee,pizzas,money,edge,sizes,summary,line,slug} from './menu.js'
const $=s=>document.querySelector(s)
const esc=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
// El primer grupo contiene los ingredientes principales y el segundo los opcionales.
const recipes={
 'pina':[['piña'],[]],
 'bocadillo':[['bocadillo'],[]],
 'jamon':[['jamón'],[]],
 'salami':[['salami'],[]],
 'peperoni':[['peperoni'],[]],
 'champinon':[['champiñón'],[]],
 'pollo':[['pollo'],[]],
 'tocineta':[['tocineta'],[]],
 'chorizo':[['chorizo'],[]],
 'salami-peperoni-y-chorizo':[['salami','peperoni','chorizo'],[]],
 'jamon-con-pollo':[['jamón','pollo'],[]],
 'pollo-con-champinon':[['pollo','champiñón'],[]],
 'jamon-salami-y-peperoni':[['jamón','salami','peperoni'],[]],
 'chorizo-pollo-y-pina':[['chorizo','pollo'],['piña']],
 'chorizo-pollo-y-pimenton':[['chorizo','pollo'],['pimentón']],
 'pollo-tocineta-y-champinon':[['pollo','tocineta','champiñón'],[]],
 'pizza-perro':[['jamón','pollo'],['cebolla','salsa de piña','salsa tártara','papa ripio']],
 'especial-nino-angel':[['jamón','salami','peperoni','pollo','tocineta','chorizo'],['cebolla','champiñón','pimentón']],
 'campesina':[['jamón','pollo'],['cebolla salteada','pimentón','champiñones','ajo']],
 'primavera':[['peperoni','pollo'],['cebolla','pimentón','maíz','orégano','tomate','ajo']],
 'caprichosa':[['jamón','peperoni','pollo','tocineta','chorizo'],['cebolla','champiñón','pimentón','piña']],
 'paisa':[['chorizo','tocineta'],['cebolla','maíz']],
 '5-carnes':[['jamón','salami','peperoni','pollo','chorizo'],[]]
}
const base=[]
const pendingRecipes={
 'hawaiana':'Hawaiana de la casa. Consulta los ingredientes con la pizzería.',
 'vegetariana':'Selección de vegetales. Consulta la mezcla con la pizzería.',
 'hawaiana-con-pollo':'Hawaiana de la casa con pollo. Consulta los demás ingredientes con la pizzería.',
 'vegetariana-con-pollo':'Selección de vegetales con pollo. Consulta la mezcla con la pizzería.'
}
const spanishList=new Intl.ListFormat('es',{type:'conjunction'})
export function description(p){
 if(p.g===3)return p.desc||p.name
 const recipe=recipes[slug(p.name)]
 if(!recipe)return p.desc||pendingRecipes[slug(p.name)]||p.name
 const text=spanishList.format([...base,...recipe.flat()])
 return (recipe.flat().length===1&&!base.length?'Ingrediente principal: '+text:text.charAt(0).toUpperCase()+text.slice(1))+'.'
}
export function removable(p){
 return p.g===3?[]:recipes[slug(p.name)]?.[1]||[]
}
export function setup({getCart,save,modal,submit,currentUser,storageKey,photo}){
 const dlg=$('dialog'),flow=$('#flow'),float=$('#floating')
 let sending=false,undo=null
 const go=hash=>{dlg.close();if(location.hash===hash)page();else location.hash=hash}
 function homeDelivery(){
 try{return JSON.parse(sessionStorage.getItem(draftKey()))?.method!=='Recoger en el local'}catch{return true}
 }
 function bill(home){
 const subtotal=summary(getCart()).total,fee=home?deliveryFee:0
 return '<p class="row">Productos <strong>'+money(subtotal)+'</strong></p><p class="row">'+(home?'Domicilio':'Recogida en el local')+' <strong>'+money(fee)+'</strong></p><h3 class="row">Total <span>'+money(subtotal+fee)+'</span></h3>'
 }
 const draftKey=()=>storageKey()+'delivery'
 function picture(i){
 const src=photo(pizzas[i])
 return src?'<img class="thumb" src="'+esc(src)+'" alt="">':'<img class="thumb logo" src="assets/logo.png" alt="">'
 }
 function configure(i,k=-1){
 const pending=storageKey()+'custom:'+i
 let draft
 try{draft=JSON.parse(sessionStorage.getItem(pending))}catch{}
 const p=pizzas[i],v=getCart()[k]||draft||{i,s:0,e:false,q:1,n:''},drink=p.g===3
 dlg.className='detail'
 modal(picture(i)+'<h2>'+esc(p.name)+'</h2><p>'+esc(description(p))+'</p>'+
 '<form id="custom">'+(drink?'':'<label>Tamaño<select id="size">'+sizes.map((s,j)=>'<option value="'+j+'">'+s+' · '+money(p.prices[j])+'</option>').join('')+'</select></label><label class="check"><input type="checkbox" id="edge"> Borde de queso <b id="extra"></b></label>')+
 '<label>Observaciones<input maxlength="140" id="changes" placeholder="'+(drink?'Ej. Sin hielo':'Ej. Cortar en porciones pequeñas')+'"></label>'+
 '<div id="omit"></div><label>Cantidad<input id="units" type="number" min="1" max="50" required></label><button class="red wide"></button></form>')
 const form=$('#custom'),notes=$('#changes')
 notes.value=v.n||'';$('#units').value=v.q
 if(!drink){
 $('#size').value=v.s;$('#edge').checked=v.e
 for(const name of removable(p)){
 const b=document.createElement('button');b.type='button';b.textContent='Sin '+name
 b.onclick=()=>{
 let a=notes.value.split(',').map(x=>x.trim()).filter(Boolean)
 let match=a.findIndex(x=>x.toLowerCase()===b.textContent.toLowerCase())
 if(match<0)a.push(b.textContent);else a.splice(match,1)
 if(a.join(', ').length<=140)notes.value=a.join(', ')
 price()
 }
 $('#omit').append(b)
 }
 }
 function item(){return {i,s:drink?0:+$('#size').value,e:!drink&&$('#edge').checked,q:+$('#units').value,n:notes.value.trim()}}
 function price(){
 let x=item()
 if(k<0&&form.checkValidity())try{sessionStorage.setItem(pending,JSON.stringify(x))}catch{}
 if(!drink)$('#extra').textContent='+'+money(edge[x.s])
 for(const b of $('#omit').children)b.setAttribute('aria-pressed',notes.value.toLowerCase().split(',').some(n=>n.trim()===b.textContent.toLowerCase()))
 form.querySelector('.red').textContent=(k<0?'Agregar al carrito':'Guardar cambios')+(form.checkValidity()?' · '+money(line(x).cost):'')
 }
 form.oninput=price;form.onchange=price;price()
 form.onsubmit=event=>{
 event.preventDefault()
 const a=getCart(),x=item(),copy=a.slice()
 const j=a.findIndex(y=>y.i===i&&y.s===x.s&&y.e===x.e&&(y.n||'')===x.n&&y.q+x.q<=50)
 if(k>=0)copy[k]=x
 else if(j>=0)copy[j]={...x,q:a[j].q+x.q}
 else copy.push(x)
 if(copy.length>100||JSON.stringify(copy).length>6000)return alert('Este pedido es muy grande. Divídelo en dos.')
 if(k<0)try{sessionStorage.removeItem(pending)}catch{}
 a.splice(0,a.length,...copy);undo=null;save();dlg.close()
 if(k<0)drawer();else if(location.hash==='#carrito')page();else drawer()
 }
 }
 function list(edit=true){
 return getCart().map((x,k)=>'<div class="item">'+picture(x.i)+'<div><strong>'+esc(pizzas[x.i].name)+'</strong><p>'+esc(line(x).text)+'</p>'+(edit?'<div class="tools" data-k="'+k+'"><button aria-label="Restar" data-action="minus">−</button> '+x.q+' <button aria-label="Sumar" data-action="plus">+</button><button data-action="edit">Editar</button><button data-action="remove">Quitar</button></div>':'')+'</div></div>').join('')
 }
 function basket(mini){
 const a=getCart()
 return '<small>01 &nbsp; / &nbsp; TU SELECCIÓN</small><h2>Tu pedido</h2>'+
 (undo?'<button id="undo">Deshacer eliminación</button>':'')+
 (a.length?'<div class="split"><div>'+list()+'<button id="empty">Vaciar carrito</button></div><aside class="bill"><h3>Resumen</h3>'+bill(homeDelivery())+'<a href="#checkout" class="red wide">Finalizar pedido →</a>'+(mini?'<a href="#carrito" class="wide">Ver carrito</a>':'')+'</aside></div>':'<p>Tu carrito está vacío.</p>')+'<a class="wide" href="#menu">← Seguir comprando</a>'
 }
 function bind(root,refresh){
 root.querySelectorAll('a').forEach(b=>b.onclick=()=>dlg.close())
 const a=getCart()
 root.querySelectorAll('[data-action]').forEach(b=>b.onclick=()=>{
 const k=+b.parentNode.dataset.k,x=a[k],act=b.dataset.action
 if(act==='edit'){dlg.close();return configure(x.i,k)}
 undo=null
 if(act==='remove'||(act==='minus'&&x.q===1)){undo=a.slice();a.splice(k,1)}
 else x.q=Math.min(50,x.q+(act==='plus'?1:-1))
 save();refresh()
 })
 const empty=root.querySelector('#empty'),back=root.querySelector('#undo')
 if(empty)empty.onclick=()=>{undo=a.splice(0);save();refresh()}
 if(back)back.onclick=()=>{a.splice(0,a.length,...undo);undo=null;save();refresh()}
 }
 function drawer(){if(location.hash==="#carrito")return page();dlg.className='drawer';modal(basket(true));bind(dlg,drawer)}
 function checkout(){
 flow.innerHTML='<small>02 &nbsp; / &nbsp; FINALIZAR PEDIDO</small><h2>Datos de entrega</h2><div class="split"><form id="delivery"><label>Nombre completo<input name="name" autocomplete="name" required maxlength="80"></label><label>WhatsApp<input name="phone" type="tel" autocomplete="tel" required placeholder="300 123 4567"></label><label>Entrega<select name="method"><option>Domicilio</option><option>Recoger en el local</option></select></label><div id="destination"><label>Ciudad<input name="city" autocomplete="address-level2" maxlength="48"></label><label>Dirección y barrio<input name="address" autocomplete="street-address" maxlength="130"></label></div><label>Observaciones (opcional)<textarea name="note" maxlength="240" rows="3" placeholder="Punto de referencia o instrucciones"></textarea></label><a href="#carrito">← Editar carrito</a></form><aside class="bill"><h3>Tu pedido</h3>'+list(false)+'<div id="breakdown" aria-live="polite"></div><p>Primero se registra el pedido y luego podrás enviar el resumen.</p><button form="delivery" id="send" class="red wide">Registrar y continuar a WhatsApp</button><p role="alert" id="error"></p></aside></div>'
 const f=$('#delivery'),fields=f.elements
 let data={name:currentUser().displayName||''}
 try{Object.assign(data,JSON.parse(sessionStorage.getItem(draftKey())||'{}'))}catch{}
 if(!data.city)data.city='Sabanalarga'
 for(const el of f.querySelectorAll('[name]'))if(el.name in data)el.value=data[el.name]
 function remember(){
 const home=fields.method.selectedIndex===0
 $('#breakdown').innerHTML=bill(home)
 $('#destination').hidden=!home
 fields.address.required=fields.city.required=home
 try{sessionStorage.setItem(draftKey(),JSON.stringify(Object.fromEntries(new FormData(f))))}catch{$('#error').textContent='El navegador bloqueó el guardado del borrador.'}
 }
 f.oninput=remember;f.onchange=remember;remember()
 $('#send').disabled=sending
 f.onsubmit=async event=>{
 event.preventDefault()
 if(sending)return
 remember()
 const d=Object.fromEntries(new FormData(f)),home=fields.method.selectedIndex===0
 const phone=d.phone.replace(/[\s()-]/g,'').replace(/^\+?57(?=\d{10}$)/,'')
 if(!/^\d{10}$/.test(phone))return $('#error').textContent='Escribe un celular de 10 dígitos.'
 if(!d.name.trim()||(home&&(!d.city.trim()||!d.address.trim())))return $('#error').textContent='Completa los datos de entrega.'
 sending=true;$('#send').disabled=true
 try{
 await submit({home,name:d.name.trim(),phone,address:home?d.address.trim()+', '+d.city.trim():d.method,note:d.note})
 undo=null;sessionStorage.removeItem(draftKey())
 }catch(e){if($('#error'))$('#error').textContent='No se pudo registrar. Conservamos tu pedido. '+(e.code||'')}
 finally{sending=false;if($('#send'))$('#send').disabled=false}
 }
 }
 function page(){
 const hash=location.hash
 if(hash==='#checkout'&&getCart().length)checkout()
 else{flow.innerHTML=basket(false);bind(flow,page)}
 window.scrollTo(0,0)
 }
 $('#bag').onclick=()=>go('#carrito')
 float.onclick=drawer
 return {configure,page,refresh(){
 float.hidden=!getCart().length||['#admin','#pedidos','#checkout','#carrito'].includes(location.hash)
 if(!float.hidden)float.textContent='Ver pedido · '+getCart().reduce((a,b)=>a+b.q,0)+'   |   '+money(summary(getCart()).total+(homeDelivery()?deliveryFee:0))
 }}
}
