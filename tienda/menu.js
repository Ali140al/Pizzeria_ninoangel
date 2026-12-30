export const sizes=['Junior','Small','Mediana','Jumbo'], groups=['Tradicionales','Combinadas','Especiales','Bebidas'], states=['Recibido','En preparación','Listo','En camino','Entregado','Cancelado']
export const pizzas=[
'Piña|Bocadillo|Jamón|Salami|Peperoni|Champiñón|Pollo|Hawaiana|Vegetariana|Tocineta|Chorizo',
'Hawaiana con pollo|Salami, peperoni y chorizo|Jamón con pollo|Pollo con champiñón|Jamón, salami y peperoni|Vegetariana con pollo|Chorizo, pollo y piña|Chorizo, pollo y pimentón|Pollo, tocineta y champiñón|Pizza perro:Jamón, pollo, cebolla, salsa de piña, salsa tártara y papa ripio',
'Especial Niño Ángel:Jamón, salami, peperoni, cebolla, champiñón, pollo, tocineta, pimentón y chorizo|Campesina:Jamón, pollo, cebolla salteada, pimentón, champiñones y ajo|Primavera:Peperoni, pollo, cebolla, pimentón, maíz, orégano, tomate y ajo|Caprichosa:Jamón, peperoni, cebolla, champiñón, pollo, tocineta, pimentón, chorizo y piña|Paisa:Chorizo, cebolla, tocineta y maíz|5 carnes:Jamón, salami, peperoni, pollo y chorizo'
].flatMap((s,g)=>s.split('|').map(x=>{let [name,desc='']=x.split(':');return {name,desc,g}}))
export const money=n=>'$'+n.toLocaleString('es-CO'), edge=[8000,10000,13000,18000]

export const slug=n=>n.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/-$/,'')
pizzas.forEach((x,i)=>Object.assign(x,{i,active:true,photo:slug(x.name),prices:[[20,26,35,58],[24,30,41,63],[28,35,48,68]][x.g].map(v=>v*1000)}))
export function applyCatalog(docs){
 for(const x of docs){
 if(!Number.isInteger(x.i)||x.i<0||x.i>9999||!Number.isInteger(x.g)||x.g<0||x.g>3||typeof x.name!=='string'||typeof x.desc!=='string'||!Array.isArray(x.prices)||x.prices.length!==(x.g===3?1:4)||!x.prices.every(v=>Number.isSafeInteger(v)&&v>0)||!/^[a-z0-9-]+$/.test(x.photo))throw Error('Ficha incorrecta')
 pizzas[x.i]=x
 }
}
export function line({i,s,e,q,n=""}){
 if(typeof n!=='string'||n.length>140||/[\r\n]/.test(n))throw Error('Personalización inválida');if(![i,s,q].every(Number.isInteger)||!pizzas[i]||!sizes[s]||typeof e!=='boolean'||q<1||q>50)throw Error('Cantidad o producto inválido')
 let {name,g,prices}=pizzas[i]; if(g===3&&(s||e))throw Error("Bebida inválida"); let cost=q*(prices[s]+(e?edge[s]:0))
 return {cost,text:q+' × '+name+(g===3?'':' · '+sizes[s])+(e?' + borde de queso':'')+(n?' ('+n+')':'')+' · '+money(cost)}
}
export function summary(items){
 if(!Array.isArray(items)||!items.length||items.length>100)throw Error('Revisa el carrito')
 let lines=items.map(line),total=lines.reduce((a,b)=>a+b.cost,0)
 return {total,text:lines.map(l=>l.text).join('\n')+'\nTotal productos '+money(total)}
}

export const deliveryFee=3000
export function amount(d){
 const products=summary(JSON.parse(d.items))
 const fee=d.home===true?deliveryFee:0
 const total=d.paidTotal??d.orderTotal??(products.total+fee)
 if(!Number.isSafeInteger(total)||total<=fee)throw Error('Total inválido')
 return {fee,total,subtotal:total-fee,computed:products.total+fee}
}
