import {pizzas,groups,states,sizes,edge,money,summary,line} from './menu.js'
import {initializeApp} from 'https://www.gstatic.com/firebasejs/11.10.0/firebase-app.js'
import {getAuth,GoogleAuthProvider,signInWithPopup,onAuthStateChanged,signOut} from 'https://www.gstatic.com/firebasejs/11.10.0/firebase-auth.js'
import {getFirestore,collection,addDoc,onSnapshot,query,where,updateDoc,serverTimestamp} from 'https://www.gstatic.com/firebasejs/11.10.0/firebase-firestore.js'
const $=x=>document.querySelector(x),dlg=$('dialog'),body=$('#body'),main=$('main'),esc=x=>String(x).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;')
let cart=JSON.parse(localStorage.pizzaCart||'[]'),fav=JSON.parse(localStorage.pizzaFav||'[]'),filter=0,user,stop,stage=0
function modal(html){body.innerHTML=html;dlg.showModal()}
$('#close').onclick=()=>dlg.close()
function save(){localStorage.pizzaCart=JSON.stringify(cart);$('#bag').textContent='Mi pedido · '+cart.reduce((a,b)=>a+b.q,0)}
save()
function render(){
 $('#filters').innerHTML=['Todas',...groups,'♡ Favoritos'].map((x,j)=>'<button class="'+(j===filter?'active':'')+'">'+x+'</button>').join('')
 $('#filters').querySelectorAll('button').forEach((b,j)=>b.onclick=()=>{filter=j;render()})
 const clean=x=>x.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'')
 $('#list').innerHTML=pizzas.map(({name,desc,g},i)=>{
 if((filter===4?!fav.includes(i):filter&&filter!==g+1)||!clean(name+' '+desc).includes(clean($('#search').value)))return ''
 return '<article><div class="row"><small>'+groups[g].toUpperCase()+'</small><button aria-label="Favorito '+name+'" class="heart" data-f="'+i+'">'+(fav.includes(i)?'♥':'♡')+'</button></div><h3>'+name+'</h3><p>'+desc+'</p><div class="row">Desde '+money(line({i,s:0,e:false,q:1}).cost)+'<button class="red" data-i="'+i+'">Elegir +</button></div></article>'
 }).join('')||'<p>No hay pizzas en esta selección.</p>'
}
$('#search').oninput=render
$('#list').onclick=({target:t})=>{
 if(t.dataset.f!=null){let j=+t.dataset.f;fav=fav.includes(j)?fav.filter(x=>x!==j):[...fav,j];localStorage.pizzaFav=JSON.stringify(fav);return render()}
 if(!t.dataset.i)return
 let i=+t.dataset.i
 modal('<h2>'+pizzas[i].name+'</h2>'+pizzas[i].desc+'<label>Tamaño<select>'+sizes.map((n,s)=>'<option>'+n+' · '+money(line({i,s,q:1,e:false}).cost)+'</option>').join('')+'</select></label><label><input type="checkbox"> Borde de queso <span></span></label><button class="red"></button>')
 const item=()=>({i,s:$("dialog select").selectedIndex,e:$("dialog input").checked,q:1}),btn=$('dialog .red')
 function price(){$('dialog span').textContent='+'+money(edge[item().s]);btn.textContent='Agregar · '+money(line(item()).cost)}
 body.querySelectorAll('select,input').forEach(x=>x.onchange=price);price()
 btn.onclick=()=>{if(cart.length>=100)return alert('Carrito lleno');cart.push(item());save();basket()}
}
function basket(){
 modal('<h2>Mi pedido</h2>'+(!cart.length?'Tu carrito está vacío.':cart.map((v,k)=>'<p>'+line(v).text+'</p><button data-k="'+k+'">−</button> '+v.q+' <button data-k="'+k+'">+</button>').join('')+'<h3>Total '+money(summary(cart).total)+'</h3><p>El domicilio se acuerda por WhatsApp.</p><button id="next" class="red">'+(user?'Completar pedido':'Continuar con Google')+'</button> ')+'<button id="more">Ver menú</button>')
 $('#more').onclick=()=>{dlg.close();location.hash='menu'}
 body.querySelectorAll('[data-k]').forEach(b=>b.onclick=()=>{let k=+b.dataset.k;cart[k].q=Math.min(50,cart[k].q+(b.textContent==='+'?1:-1));if(!cart[k].q)cart.splice(k,1);save();basket()})
 if(cart.length)$('#next').onclick=async()=>{if(user||await login())checkout()}
}
$('#bag').onclick=basket
function checkout(){
 modal('<h2>Entrega</h2><form><label>Nombre<input name="name" maxlength="80" required></label><label>Celular<input name="phone" type="tel" pattern="[0-9]{10}" placeholder="10 dígitos" required></label><select aria-label="Entrega"><option>Recoger en el local</option><option>Domicilio</option></select><input name="address" maxlength="180" placeholder="Dirección y barrio" disabled><label>Notas<input name="note" maxlength="240"></label><p>Total pizzas '+money(summary(cart).total)+'</p>El envío se acuerda aparte. Al registrar, el local recibe el pedido. Después podrás enviar el resumen por WhatsApp.<p><button class="red">Registrar pedido</button></p></form>')
 const f=$('form'),a=f.elements.address
 f.elements.namedItem('name').value=user.displayName||''
 f.querySelector('select').onchange=e=>{a.disabled=!e.target.selectedIndex;a.required=!a.disabled}
 f.onsubmit=async e=>{
 e.preventDefault()
 let data={...Object.fromEntries(new FormData(f)),uid:user.uid,items:JSON.stringify(cart),created:serverTimestamp(),status:states[0]}
 if(!data.name.trim()||(!a.disabled&&!a.value.trim()))return alert('Revisa tus datos')
 data.address=data.address||'Recoger en el local'
 f.querySelector('button').disabled=true
 try{let ref=await addDoc(orders,data);cart=[];save();modal('<h2>Pedido registrado</h2><pre>'+esc(message(ref.id,data))+'</pre>'+wa(ref.id,data))}
 catch{alert('No se pudo registrar el pedido. Revisa tu conexión.');f.querySelector('button').disabled=false}
 }
}
function message(id,d){return ['Pedido #'+id.slice(-7),d.name,d.phone,d.address,summary(JSON.parse(d.items)).text,d.note].join('\n')}
function wa(id,d){return '<a class="red" target="_blank" rel="noopener" href="https://wa.me/573053325716?text='+encodeURIComponent(message(id,d))+'">Enviar por WhatsApp ↗</a>'}
render()
const app=initializeApp(await (await fetch('./config.json')).json()),auth=getAuth(app),orders=collection(getFirestore(app),'orders')
const admin=()=>user?.emailVerified&&user.email==='almanzaliw14@gmail.com'
async function login(){try{user=(await signInWithPopup(auth,new GoogleAuthProvider())).user;return true}catch(e){alert('No se pudo ingresar con Google. '+e.code);return false}}
$('#account').onclick=async()=>{
 if(!user)return login()
 modal('<h2>Mi cuenta</h2><p>'+esc(user.email)+'</p><a href="#pedidos">Mis pedidos</a>'+(admin()?' · <a href="#admin">Administración</a>':'')+'<p><button id="out">Cerrar sesión</button></p>')
 body.querySelectorAll('a').forEach(a=>a.onclick=()=>dlg.close())
 $('#out').onclick=async()=>{await signOut(auth);location.replace('./');location.reload()}
}
function route(){
 stop?.()
 let manage=location.hash==='#admin'
 if(!manage&&location.hash!=='#pedidos'){
 if($('.panel'))return location.reload()
 filter=location.hash==='#favoritos'?4:0;$('#search').value='';render()
 if(filter)$('#menu').scrollIntoView()
 return
 }
 main.innerHTML='<div class="panel"><aside>El Niño Ángel<br>Sistema POS</aside><section><h2>'+(manage?'Pedidos en vivo':'Mis pedidos')+'</h2><div id="stats"></div><div class="cards"></div></section></div>'
 if(!user||manage&&!admin()){ $('#stats').textContent=user?'Acceso restringido.':'Ingresa con Google para continuar.';return }
 stop=onSnapshot(manage?orders:query(orders,where('uid','==',user.uid)),snap=>{
 const docs=snap.docs.sort((a,b)=>(b.data().created?.seconds||0)-(a.data().created?.seconds||0))
 function draw(){
 $('aside').innerHTML='<h3>'+(manage?'Sistema POS':'Mi cuenta')+'</h3>'+['Todos',...states].map((x,k)=>'<button class="'+(k===stage?'active':'')+'">'+x+' · '+docs.filter(r=>!k||r.data().status===x).length+'</button>').join('')+'<a href="#">← Volver al menú</a>'
 document.querySelectorAll('aside button').forEach((b,k)=>b.onclick=()=>{stage=k;draw()})
 $('.cards').replaceChildren()
 docs.forEach(r=>{
 let d=r.data()
 if(stage&&d.status!==states[stage-1])return
 let card=document.createElement('article');$('.cards').append(card)
 try{card.innerHTML='<b>'+d.status+' · '+(d.created?.toDate().toLocaleString('es-CO')||'Ahora')+'</b><pre>'+esc(message(r.id,d))+'</pre>'+(manage?'':wa(r.id,d))}catch{card.textContent='Pedido inválido'}
 if(manage){let sel=document.createElement('select');states.forEach(x=>sel.add(new Option(x,x,false,x===d.status)));card.append(sel);sel.onchange=()=>updateDoc(r.ref,{status:sel.value}).catch(()=>alert('No se actualizó el estado'))}
 })
 if(!$('.cards').children.length)$('.cards').textContent='No hay pedidos en esta sección.'
 }
 draw()
 },()=>$('#stats').textContent='No fue posible cargar los pedidos.')
}
onAuthStateChanged(auth,u=>{user=u;$('#account').textContent=user?'Mi cuenta':'Ingresar';route()})
window.onhashchange=route
