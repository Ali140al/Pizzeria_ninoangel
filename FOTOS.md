# Fotos del menú

Guarda cada foto en tienda/assets/pizzas o tienda/assets/bebidas. Consulta NOMBRES.txt en cada carpeta. Netlify genera el índice de fotos en cada publicación. Para desarrollo local ejecuta node fotos.cjs antes de servir tienda por HTTP.

## Bebidas

En Firestore crea un documento en catalogo por presentación. Ejemplo de estructura para agua-600-ml (usa el precio real antes de activar).

- i (número) 27 para la primera bebida, 28 para la siguiente. Nunca reutilices índices.
- g (número) 3
- name (texto) Agua 600 ml
- desc (texto) Botella
- active (booleano) false hasta que esté lista
- photo (texto) agua-600-ml
- prices (array) un solo número en pesos

Guarda la foto como tienda/assets/bebidas/agua-600-ml.jpg. Publica los archivos por Git y cambia active a true. Para ocultar un producto usa active false en vez de borrarlo. Los pedidos actuales usan los precios vigentes del catálogo al consultarlos.
