import {applyCatalog,pizzas,groups,states,sizes,edge,money,summary,line} from './menu.js'
import {initializeApp} from 'https://www.gstatic.com/firebasejs/11.10.0/firebase-app.js'
import {getAuth,GoogleAuthProvider,signInWithPopup,onAuthStateChanged,signOut} from 'https://www.gstatic.com/firebasejs/11.10.0/firebase-auth.js'
import {doc,setDoc,getDocs,getFirestore,collection,addDoc,onSnapshot,query,where,updateDoc,serverTimestamp} from 'https://www.gstatic.com/firebasejs/11.10.0/firebase-firestore.js'
const $=x=>document.querySelector(x),dlg=$('dialog'),body=$('#body'),main=$('main'),esc=x=>String(x).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;')
let photos={}
let cart=[],fav=[],key,filter=0,user,stop,stage=0
function modal(html){body.innerHTML=html;dlg.showModal()}
$('#close').onclick=()=>dlg.close()
function save(){localStorage[key+"cart"]=JSON.stringify(cart);$('#bag').textContent='Mi pedido · '+cart.reduce((a,b)=>a+b.q,0)}
save()
function render(){
 $('#filters').innerHTML=['Todas',...groups,'♡ Favoritos'].map((x,j)=>'<button class="'+(j===filter?'active':'')+'">'+x+'</button>').join('')
 $('#filters').querySelectorAll('button').forEach((b,j)=>b.onclick=()=>{filter=j;render()})
 const clean=x=>x.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'')
 $('#list').innerHTML=pizzas.map(({name,desc,g},i)=>{
 if(!pizzas[i].active)return "";if((filter===5?!fav.includes(i):filter&&filter!==g+1)||!clean(name+' '+desc).includes(clean($('#search').value)))return ''
 return '<article><img hidden class="food" data-photo="'+i+'" alt=""><div class="row"><small>'+groups[g].toUpperCase()+'</small><button aria-label="Favorito '+esc(name).replaceAll(String.fromCharCode(34),'&quot;')+'" class="heart" data-f="'+i+'">'+(fav.includes(i)?'♥':'♡')+'</button></div><h3>'+esc(name)+'</h3><p>'+esc(desc)+'</p><div class="row">Desde '+money(line({i,s:0,e:false,q:1}).cost)+'<button class="red" data-i="'+i+'">Elegir +</button></div></article>'
 }).join('')||'<p>No hay productos en esta selección.</p>'
 document.querySelectorAll('[data-photo]').forEach(img=>{
 const product=pizzas[img.dataset.photo],path=(product.g===3?'bebidas':'pizzas')+'/'+product.photo
 if(photos[path]){img.onload=()=>img.hidden=false;img.src=photos[path]}
 })
}
$('#search').oninput=render
$('#list').onclick=({target:t})=>{
 if(t.dataset.f!=null){let j=+t.dataset.f;fav=fav.includes(j)?fav.filter(x=>x!==j):[...fav,j];localStorage[key+"fav"]=JSON.stringify(fav);return render()}
 if(!t.dataset.i)return
 let i=+t.dataset.i; if(pizzas[i].g===3){if(cart.length>=100)return alert('Carrito lleno');cart.push({i,s:0,e:false,q:1});save();return basket()}
 modal('<h2>'+esc(pizzas[i].name)+'</h2>'+esc(pizzas[i].desc)+'<label>Tamaño<select>'+sizes.map((n,s)=>'<option>'+n+' · '+money(line({i,s,q:1,e:false}).cost)+'</option>').join('')+'</select></label><label><input type="checkbox"> Borde de queso <span></span></label><button class="red"></button>')
 const item=()=>({i,s:$("dialog select").selectedIndex,e:$("dialog input").checked,q:1}),btn=$('dialog .red')
 function price(){$('dialog span').textContent='+'+money(edge[item().s]);btn.textContent='Agregar · '+money(line(item()).cost)}
 body.querySelectorAll('select,input').forEach(x=>x.onchange=price);price()
 btn.onclick=()=>{if(cart.length>=100)return alert('Carrito lleno');cart.push(item());save();basket()}
}
function basket(){
 modal('<h2>Mi pedido</h2>'+(!cart.length?'Tu carrito está vacío.':cart.map((v,k)=>'<p>'+esc(line(v).text)+'</p><button data-k="'+k+'">−</button> '+v.q+' <button data-k="'+k+'">+</button>').join('')+'<h3>Total '+money(summary(cart).total)+'</h3><p>El domicilio se acuerda por WhatsApp.</p><button id="next" class="red">'+(user?'Completar pedido':'Continuar con Google')+'</button> ')+'<button id="more">Ver menú</button>')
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
 $('#out').onclick=async()=>{await signOut(auth);location.replace('./')}
}
function route(){
 stop?.()
 let manage=location.hash==='#admin'
 if(!manage&&location.hash!=='#pedidos'){
 if($('.panel'))return location.reload()
 filter=location.hash==='#favoritos'?5:0;$('#search').value='';render()
 if(filter)$('#menu').scrollIntoView()
 return
 }
 main.innerHTML='<div class="panel"><aside>El Niño Ángel<br>Sistema POS</aside><section><h2>'+(manage?'Pedidos en vivo':'Mis pedidos')+'</h2><div id="stats"></div><div class="cards"></div></section></div>'
 if(!user||manage&&!admin()){ $('#stats').textContent=user?'Acceso restringido.':'Ingresa con Google para continuar.';return }
 stop=onSnapshot(manage?orders:query(orders,where('uid','==',user.uid)),snap=>{
 const docs=snap.docs.sort((a,b)=>(b.data().created?.seconds||0)-(a.data().created?.seconds||0))
 function draw(){
 $('aside').innerHTML='<h3>'+(manage?'Sistema POS':'Mi cuenta')+'</h3>'+['Todos',...states].map((x,k)=>'<button class="'+(k===stage?'active':'')+'">'+x+' · '+docs.filter(r=>!k||r.data().status===x).length+'</button>').join('')+'<a href="?tienda">← Volver al menú</a>'
 document.querySelectorAll('aside button').forEach((b,k)=>b.onclick=()=>{stage=k;draw()})
 $('.cards').replaceChildren()
 docs.forEach(r=>{
 let d=r.data()
 if(stage&&d.status!==states[stage-1])return
 let card=document.createElement('article');$('.cards').append(card)
 try{card.innerHTML='<b>'+esc(d.status)+' · '+(d.created?.toDate().toLocaleString('es-CO')||'Ahora')+'</b><pre>'+esc(message(r.id,d))+'</pre>'+(manage?'':wa(r.id,d))}catch{card.textContent='Pedido inválido'}
 if(manage){let sel=document.createElement('select');states.forEach(x=>sel.add(new Option(x,x,false,x===d.status)));card.append(sel);sel.onchange=()=>updateDoc(r.ref,{status:sel.value}).catch(()=>alert('No se actualizó el estado'))}
 })
 if(!$('.cards').children.length)$('.cards').textContent='No hay pedidos en esta sección.'
 }
 draw()
 },()=>$('#stats').textContent='No fue posible cargar los pedidos.')
}

const google=$('#google'),statusText=$('[role=status]')
function locked(text,action){
 document.documentElement.setAttribute('data-locked','')
 statusText.textContent=text
 google.hidden=!action
 google.onclick=action
}
onAuthStateChanged(auth,async u=>{
 stop?.();dlg.close();user=u
 if(!u){
 if($('.panel')){location.replace('./');return}
 locked('Inicia sesión para entrar a la pizzería.',async()=>{
 google.disabled=true
 try{await login()}finally{google.disabled=false}
 })
 return
 }
 locked('Preparando tu menú…')
 try{
 photos=await fetch('./fotos.json').then(r=>r.json()).catch(()=>({}))
 const docs=await getDocs(collection(getFirestore(app),'catalogo'))
 if(user!==u)return
 applyCatalog(docs.docs.map(r=>r.data()))
 key='angel:'+u.uid+':'
 cart=JSON.parse(localStorage[key+'cart']||'[]').filter(v=>pizzas[v.i]?.active)
 fav=JSON.parse(localStorage[key+'fav']||'[]')
 save();render()
 setDoc(doc(getFirestore(app),'usuarios',u.uid),{name:(u.displayName||'').slice(0,150),lastLogin:serverTimestamp()}).catch(console.error)
 $('#account').textContent='Mi cuenta'
 if(admin()&&!location.hash&&!new URLSearchParams(location.search).has('tienda'))history.replaceState(null,'','#admin')
 document.documentElement.removeAttribute('data-locked')
 route()
 }catch(error){
 console.error(error)
 locked('No se pudo cargar el menú. Revisa tu conexión.',()=>location.reload())
 google.textContent='Reintentar'
 }
})
window.onhashchange=()=>{if(!document.documentElement.hasAttribute('data-locked'))route()}
