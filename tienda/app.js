import {setup,description} from "./pedido.js"
import {applyCatalog,pizzas,groups,states,sizes,edge,money,summary,line} from './menu.js'
import {initializeApp} from 'https://www.gstatic.com/firebasejs/11.10.0/firebase-app.js'
import {getAuth,GoogleAuthProvider,signInWithPopup,onAuthStateChanged,signOut} from 'https://www.gstatic.com/firebasejs/11.10.0/firebase-auth.js'
import {doc,getDoc,setDoc,getDocs,getFirestore,collection,addDoc,onSnapshot,query,where,updateDoc,serverTimestamp} from 'https://www.gstatic.com/firebasejs/11.10.0/firebase-firestore.js'
const $=x=>document.querySelector(x),dlg=$('dialog'),body=$('#body'),main=$('main'),esc=x=>String(x).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;')
let photos={}
let cart=[],fav=[],key,filter=0,user,stop,stage=0
function modal(html){body.innerHTML=html;if(!dlg.open)dlg.showModal();dlg.scrollTop=0}
$('#close').onclick=()=>dlg.close()
function read(k){try{let v=JSON.parse(localStorage.getItem(key+k));return Array.isArray(v)?v:[]}catch{return []}}
function store(k,v){try{localStorage.setItem(key+k,JSON.stringify(v))}catch{document.querySelector('#warning').hidden=false}}
function save(){store('cart',cart);shop.refresh();$('#bag').textContent='Mi pedido · '+cart.reduce((a,b)=>a+b.q,0)}
function render(){
 $('#filters').innerHTML=['Todas',...groups,'♡ Favoritos'].map((x,j)=>'<button class="'+(j===filter?'active':'')+'">'+x+'</button>').join('')
 $('#filters').querySelectorAll('button').forEach((b,j)=>b.onclick=()=>{filter=j;render()})
 const clean=x=>x.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'')
 $('#list').innerHTML=pizzas.map(({name,desc,g},i)=>{
 if(!pizzas[i].active)return "";if((filter===5?!fav.includes(i):filter&&filter!==g+1)||!clean(name+' '+description(pizzas[i])).includes(clean($('#search').value)))return ''
 return '<article><img hidden class="food" data-photo="'+i+'" alt=""><div class="row"><small>'+groups[g].toUpperCase()+'</small><button aria-label="Favorito '+esc(name).replaceAll(String.fromCharCode(34),'&quot;')+'" class="heart" data-f="'+i+'">'+(fav.includes(i)?'♥':'♡')+'</button></div><h3>'+esc(name)+'</h3><p>'+esc(description(pizzas[i]))+'</p><div class="row">Desde '+money(line({i,s:0,e:false,q:1}).cost)+'<button class="red" data-i="'+i+'">Ver y elegir</button></div></article>'
 }).join('')||'<p>No hay productos en esta selección.</p>'
 document.querySelectorAll('[data-photo]').forEach(img=>{
 const product=pizzas[img.dataset.photo],path=(product.g===3?'bebidas':'pizzas')+'/'+product.photo
 if(photos[path]){img.onload=()=>img.hidden=false;img.src=photos[path]}
 })
}
$('#search').oninput=render
$('#list').onclick=({target:t})=>{
 if(t.dataset.f!=null){let j=+t.dataset.f;fav=fav.includes(j)?fav.filter(x=>x!==j):[...fav,j];store("fav",fav);return render()}
 const i=t.closest('article')?.querySelector('[data-i]')?.dataset.i
 if(i!=null)shop.configure(+i)
}
async function submit(fields){
 const sent=JSON.stringify(cart),uid=user.uid
 if(!navigator.onLine)throw Error('Sin conexión')
 const data={...fields,uid,items:sent,created:serverTimestamp(),status:states[0]}
 const ref=await addDoc(orders,data)
 if(user?.uid!==uid)return
 if(JSON.stringify(cart)===sent){cart=[];save()}
 history.replaceState(null,'','#menu')
 route()
 dlg.className=''
 modal('<h2>Pedido registrado</h2><p>Abre WhatsApp y pulsa enviar.</p><pre>'+esc(message(ref.id,data))+'</pre>'+wa(ref.id,data)+'<button id="copy">Copiar resumen</button>')
 $('#copy').onclick=async()=>{try{await navigator.clipboard.writeText(message(ref.id,data));$('#copy').textContent='Copiado'}catch{alert('Selecciona el resumen para copiarlo.')}}
}
const shop=setup({getCart:()=>cart,save,modal,submit,currentUser:()=>user,storageKey:()=>key,photo:p=>photos[(p.g===3?'bebidas':'pizzas')+'/'+p.photo]})
function message(id,d){return ['Pedido #'+id.slice(-7),d.name,d.phone,d.address,summary(JSON.parse(d.items)).text,d.note].join('\n')}
function wa(id,d){return '<a class="red" target="_blank" rel="noopener" href="https://wa.me/573053325716?text='+encodeURIComponent(message(id,d))+'">Enviar por WhatsApp ↗</a>'}
render()
const app=initializeApp(await (await fetch('./config.json')).json()),auth=getAuth(app),orders=collection(getFirestore(app),'orders')
let isAdmin=false
const admin=()=>isAdmin
async function login(){try{await signInWithPopup(auth,new GoogleAuthProvider());return true}catch(e){statusText.textContent=({
 'auth/popup-blocked':'Abre la página en Chrome o Safari y permite las ventanas emergentes para ingresar con Google.',
 'auth/popup-closed-by-user':'Se cerró la ventana de Google. Puedes volver a intentarlo.',
 'auth/network-request-failed':'Revisa tu conexión y vuelve a intentar.',
 'auth/web-storage-unsupported':'Activa el almacenamiento del navegador para iniciar sesión.'
 })[e.code]||'No se pudo ingresar. Abre el enlace en Chrome o Safari y reintenta. '+e.code;return false}}
$('#account').onclick=async()=>{
 dlg.className='';if(!user)return login()
 modal('<h2>Mi cuenta</h2><p>'+esc(user.email)+'</p><a href="#pedidos">Mis pedidos</a>'+(admin()?' · <a href="#admin">Administración</a>':'')+'<p><button id="out">Cerrar sesión</button></p>')
 body.querySelectorAll('a').forEach(a=>a.onclick=()=>dlg.close())
 $('#out').onclick=async()=>{try{for(const field of Object.keys(sessionStorage))if(field.startsWith(key))sessionStorage.removeItem(field)}catch{}await signOut(auth);location.replace('./')}
}
function route(){
 stop?.()
 dlg.close()
 shop.refresh()
 const buying=['#carrito','#checkout'].includes(location.hash)
 $('#flow').hidden=!buying
 main.hidden=buying||['#admin','#pedidos'].includes(location.hash)
 $('#monitor').hidden=buying||!main.hidden
 if(buying){$('#monitor').replaceChildren();return shop.page()}
 $('#flow').replaceChildren()
 let manage=location.hash==='#admin'
 if(!manage&&location.hash!=='#pedidos'){
 $('#monitor').replaceChildren()
 filter=location.hash==='#favoritos'?5:0;$('#search').value='';render()
 if(filter)$('#menu').scrollIntoView()
 return
 }
 $('#monitor').innerHTML='<div class="panel"><aside>El Niño Ángel<br>Sistema POS</aside><section><h2>'+(manage?'Pedidos en vivo':'Mis pedidos')+'</h2><div id="stats"></div><div class="cards"></div></section></div>'
 if(!user||manage&&!admin()){ $('#stats').textContent=user?'Acceso restringido.':'Ingresa con Google para continuar.';return }
 stop=onSnapshot(manage?orders:query(orders,where('uid','==',user.uid)),snap=>{
 const docs=snap.docs.sort((a,b)=>(b.data().created?.seconds||0)-(a.data().created?.seconds||0))
 function draw(){
 $('aside').innerHTML='<h3>'+(manage?'Sistema POS':'Mi cuenta')+'</h3>'+['Todos',...states].map((x,k)=>'<button class="'+(k===stage?'active':'')+'">'+x+' · '+docs.filter(r=>!k||r.data().status===x).length+'</button>').join('')+'<a href="?tienda">← Volver al menú</a>'
 document.querySelectorAll('aside button').forEach((b,k)=>b.onclick=()=>{stage=k;draw()})
 $('#monitor .cards').replaceChildren()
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
 stop?.();dlg.close();isAdmin=false;user=u
 if(!u){
 google.innerHTML='<b>G</b> Continuar con Google'
 main.hidden=false;$('#monitor').replaceChildren();$('#flow').replaceChildren();cart=[];fav=[];key=null
 
 locked('Inicia sesión para entrar a la pizzería.',async()=>{
 google.disabled=true
 try{await login()}finally{google.disabled=false}
 })
 return
 }
 locked('Preparando tu menú…')
 try{
 photos=await fetch('./fotos.json').then(r=>r.json()).catch(()=>({}))
 const [docs,role]=await Promise.all([getDocs(collection(getFirestore(app),'catalogo')),getDoc(doc(getFirestore(app),'administradores',u.uid))])
 if(user!==u)return
 applyCatalog(docs.docs.map(r=>r.data()))
 key='angel:'+u.uid+':'
 isAdmin=role.data()?.enabled===true
 if(user!==u)return
 cart=read('cart').filter(v=>{try{line(v);return pizzas[v.i]?.active}catch{return false}})
 fav=read('fav')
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
