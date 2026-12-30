const fs=require('node:fs')
const photos={}
function copy(file){
 const src='tienda/'+file
 if(!fs.lstatSync(src).isFile())throw Error('Archivo no permitido: '+file)
 fs.copyFileSync(src,'dist/'+file)
}
for(const folder of ['pizzas','bebidas']){
 fs.mkdirSync('dist/assets/'+folder,{recursive:true})
 for(const file of fs.readdirSync('tienda/assets/'+folder)){
  if(!/^[a-z0-9-]+\.(jpg|jpeg|webp|png)$/i.test(file))continue
  const path='assets/'+folder+'/'+file
  photos[folder+'/'+file.split('.')[0].toLowerCase()]=path
  copy(path)
 }
}
const config=require('./tienda/config.json')
const allowed=['apiKey','authDomain','projectId','appId']
if(config.projectId!=='pizzeria-457f3'||Object.keys(config).some(k=>!allowed.includes(k)))throw Error('Revisar configuración de Firebase')
for(const file of ['index.html','app.js','caja.js','pedido.js','menu.js','style.css','assets/logo.png','pizza.jpg','config.json'])copy(file)
fs.writeFileSync('tienda/fotos.json',JSON.stringify(photos))
copy('fotos.json')
