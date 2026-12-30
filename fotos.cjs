const fs=require('node:fs')
const photos={}
for(const folder of ['pizzas','bebidas']){
 for(const file of fs.readdirSync('tienda/assets/'+folder)){
  if(!/^[a-z0-9-]+\.(jpg|jpeg|webp|png)$/i.test(file))continue
  photos[folder+'/'+file.split('.')[0].toLowerCase()]='assets/'+folder+'/'+file
 }
}
fs.writeFileSync('tienda/fotos.json',JSON.stringify(photos))
