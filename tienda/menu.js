export const sizes=['Junior','Small','Mediana','Jumbo'], groups=['Tradicionales','Combinadas','Especiales'], states=['Recibido','En preparación','Listo','En camino','Entregado','Cancelado']
export const pizzas=[
'Piña|Bocadillo|Jamón|Salami|Peperoni|Champiñón|Pollo|Hawaiana|Vegetariana|Tocineta|Chorizo',
'Hawaiana con pollo|Salami, peperoni y chorizo|Jamón con pollo|Pollo con champiñón|Jamón, salami y peperoni|Vegetariana con pollo|Chorizo, pollo y piña|Chorizo, pollo y pimentón|Pollo, tocineta y champiñón|Pizza perro:Jamón, pollo, cebolla, salsa de piña, salsa tártara y papa ripio',
'Especial Niño Ángel:Jamón, salami, peperoni, cebolla, champiñón, pollo, tocineta, pimentón y chorizo|Campesina:Jamón, pollo, cebolla salteada, pimentón, champiñones y ajo|Primavera:Peperoni, pollo, cebolla, pimentón, maíz, orégano, tomate y ajo|Caprichosa:Jamón, peperoni, cebolla, champiñón, pollo, tocineta, pimentón, chorizo y piña|Paisa:Chorizo, cebolla, tocineta y maíz|5 carnes:Jamón, salami, peperoni, pollo y chorizo'
].flatMap((s,g)=>s.split('|').map(x=>{let [name,desc='']=x.split(':');return {name,desc,g}}))
export const money=n=>'$'+n.toLocaleString('es-CO'), edge=[8000,10000,13000,18000]
export function line({i,s,e,q}){
 if(![i,s,q].every(Number.isInteger)||!pizzas[i]||!sizes[s]||typeof e!=='boolean'||q<1||q>50)throw Error('Cantidad o producto inválido')
 let {name,g}=pizzas[i], cost=q*([[20,26,35,58],[24,30,41,63],[28,35,48,68]][g][s]*1000+(e?edge[s]:0))
 return {cost,text:q+' × '+name+' · '+sizes[s]+(e?' + borde de queso':'')+' · '+money(cost)}
}
export function summary(items){
 if(!Array.isArray(items)||!items.length||items.length>100)throw Error('Revisa el carrito')
 let lines=items.map(line),total=lines.reduce((a,b)=>a+b.cost,0)
 return {total,text:lines.map(l=>l.text).join('\n')+'\nTotal pizzas '+money(total)}
}
