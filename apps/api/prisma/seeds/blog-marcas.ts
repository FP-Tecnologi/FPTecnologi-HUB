/**
 * Artículos de blog iniciales para las webs de Fimav, Kelqa, Imaninki, Company IMC y Quamtu (6 por marca, publicados
 * y con portada). Después se editan o borran en el dashboard (Blogs → Lista de blogs) como cualquier otro artículo.
 * Es idempotente: si el slug ya existe en la marca, no lo duplica ni lo pisa (aunque lo hayan editado).
 * FPTecnologi no está aquí: ya tiene sus artículos (ver blog-ejemplo.sql).
 *
 * Portadas: rutas relativas a `public/` de cada web (la web las sirve tal cual).
 * Quamtu es estática: sus artículos aparecen en quamtu.com al volver a compilar y subir out/.
 *
 *   npx tsx prisma/seeds/blog-marcas.ts            # SIMULA: muestra lo que haría
 *   npx tsx prisma/seeds/blog-marcas.ts --aplicar  # guarda
 */
import { readFileSync } from 'node:fs';
import { PrismaClient } from '../../src/generated/prisma/client.js';

for (const line of readFileSync('./.env', 'utf8').split('\n')) {
  const m = line.match(/^\s*([A-Za-z_][A-Za-z0-9_]*)\s*=\s*(.*)\s*$/);
  if (m && process.env[m[1]] === undefined) process.env[m[1]] = m[2].replace(/^["']|["']$/g, '');
}

type Articulo = { titulo: string; slug: string; resumen: string; portadaUrl: string; categoria: string; etiquetas: string[]; contenido: string };
type Blog = { marca: string; autor: string; articulos: Articulo[] };

const BLOGS: Blog[] = [
  // ---------------------------------------------------------------------------------------------------------------
  {
    marca: 'Fimavperu',
    autor: 'Equipo Fimav Perú',
    articulos: [
      {
        titulo: 'Perú Compras y los catálogos electrónicos: cómo compra tecnología el Estado',
        slug: 'peru-compras-catalogos-electronicos-como-compra-tecnologia-el-estado',
        resumen: 'Qué son los Acuerdos Marco, cómo funcionan los catálogos electrónicos y qué debe revisar una entidad antes de emitir su orden de compra.',
        portadaUrl: '/peru-compras/contenedor.jpg',
        categoria: 'Perú Compras',
        etiquetas: ['Perú Compras', 'Sector público', 'Acuerdos Marco'],
        contenido: `Para muchas entidades públicas, comprar computadoras, impresoras o equipos de red ya no empieza con un proceso de selección largo. Gran parte de estas compras se hace a través de los **catálogos electrónicos de Acuerdos Marco** que administra Perú Compras.

## ¿Qué es un Acuerdo Marco?

Es un mecanismo en el que Perú Compras selecciona previamente a los proveedores y fija las condiciones de cada categoría de productos. Con eso, la entidad no tiene que convocar un proceso por cada compra: elige en el catálogo y emite su orden.

## Cómo es el recorrido de una compra

1. La entidad define su requerimiento con especificaciones claras.
2. Busca en el catálogo electrónico la ficha que cumple con lo que necesita.
3. Compara las ofertas de los proveedores habilitados.
4. Emite la orden de compra y coordina la entrega.

## Lo que conviene revisar antes de comprar

- **Que la ficha técnica coincida con el uso real.** Un equipo sobredimensionado inmoviliza presupuesto; uno corto obliga a reemplazarlo antes.
- **Plazos y lugar de entrega**, sobre todo fuera de Lima.
- **Garantía y postventa**: quién atiende, en qué plazo y dónde.

## Nuestro rol

En Fimav Perú trabajamos con el sector público en la venta de bienes, servicios y postventa B2G, con atención en Lima Metropolitana y en los demás departamentos del país. Si tu entidad está preparando un requerimiento, podemos ayudarte a aterrizar las especificaciones.

[Conoce nuestra atención al sector público](/peru-compras) o [solicita una cotización](/cotizar).`,
      },
      {
        titulo: 'Cómo armar el requerimiento técnico de computadoras para una entidad pública',
        slug: 'requerimiento-tecnico-de-computadoras-para-entidades-publicas',
        resumen: 'Una guía práctica para definir procesador, memoria, almacenamiento y garantía según el trabajo de cada área, sin quedarse corto ni gastar de más.',
        portadaUrl: '/fotos/all-in-one-1.jpg',
        categoria: 'Sector público',
        etiquetas: ['Computadoras', 'Especificaciones', 'Sector público'],
        contenido: `Un buen requerimiento técnico ahorra tiempo a todos: a la oficina usuaria, a logística y al proveedor. El error más común es copiar las especificaciones de una compra anterior sin revisar si siguen respondiendo al trabajo de hoy.

## Empieza por el uso, no por la ficha

Agrupa a los usuarios por tipo de trabajo:

- **Ofimática y sistemas administrativos**: correo, documentos, sistemas web. Una configuración estándar cumple de sobra.
- **Atención al público**: equipos confiables y compactos; un *all-in-one* ahorra espacio y cables.
- **Diseño, planos o análisis de datos**: más memoria, almacenamiento rápido y, a veces, tarjeta gráfica dedicada.

## Los componentes que más pesan

- **Memoria RAM**: es lo que más se nota en el día a día cuando se trabaja con varias aplicaciones abiertas.
- **Almacenamiento SSD**: acelera el arranque y la apertura de archivos frente a un disco mecánico.
- **Procesador**: elige la generación vigente y no solo la marca o el modelo.

## No olvides lo que no está en la ficha

- Garantía y cobertura de soporte en la sede donde se usará el equipo.
- Licencias de sistema operativo y software necesarias.
- Accesorios: teclado, mouse, cables y, si corresponde, estabilizador.

¿Tu entidad está definiendo un requerimiento? [Escríbenos](/contacto) y lo revisamos contigo.`,
      },
      {
        titulo: 'Impresoras y multifuncionales para oficina: cómo calcular el costo por página',
        slug: 'impresoras-multifuncionales-oficina-costo-por-pagina',
        resumen: 'El precio de la impresora es solo el comienzo. Te explicamos cómo estimar lo que realmente cuesta imprimir en tu organización.',
        portadaUrl: '/fotos/impresoras-1.jpg',
        categoria: 'Impresión',
        etiquetas: ['Impresoras', 'Consumibles', 'Oficina'],
        contenido: `Al comparar impresoras, es tentador quedarse con la de menor precio. Pero en una oficina que imprime todos los días, **lo que más pesa en el tiempo son los consumibles**, no el equipo.

## Qué es el costo por página

Es lo que cuesta, en promedio, cada hoja impresa. Se calcula dividiendo el precio del tóner o la tinta entre las páginas que rinde según el fabricante. A eso se suma el papel y, si aplica, piezas de mantenimiento como el tambor o el fusor.

## Cómo estimar tu volumen

- Revisa el contador de páginas de las impresoras que ya tienes.
- Separa lo que se imprime en blanco y negro de lo que se imprime a color.
- Considera los picos: cierres de mes, campañas o temporadas de trámites.

## Láser o tinta

- **Láser monocromática**: ideal para alto volumen de documentos de texto.
- **Láser a color**: para materiales internos con gráficos o sellos de color.
- **Tinta con sistema continuo**: buen costo por página en volúmenes medios.

## Multifuncional: un solo equipo, varias tareas

Imprimir, escanear y copiar en un equipo reduce espacio y mantenimiento. Para áreas que digitalizan expedientes, prioriza un alimentador automático de documentos y escaneo a doble cara.

En Fimav Perú también ofrecemos consumibles y papel. [Mira el catálogo](/catalogo) o [pide una cotización](/cotizar).`,
      },
      {
        titulo: 'Redes en la oficina: señales de que tu infraestructura necesita una renovación',
        slug: 'redes-en-la-oficina-senales-de-renovacion',
        resumen: 'Cortes, lentitud y equipos sin soporte suelen ser síntomas de una red que creció sin plan. Estas son las señales y por dónde empezar.',
        portadaUrl: '/fotos/networking-1.jpg',
        categoria: 'Networking',
        etiquetas: ['Networking', 'Switches', 'Wi-Fi'],
        contenido: `La red es como la instalación eléctrica: nadie la mira hasta que falla. Y cuando falla, se detiene todo, desde el correo hasta los sistemas de atención.

## Señales de alerta

- **La conexión se cae o se pone lenta en horas punta.**
- **Hay switches domésticos o "zapatillas" de red** agregados con el tiempo.
- **El Wi-Fi no llega** a algunas oficinas o se satura cuando hay reuniones.
- **Nadie sabe qué cable va a dónde** porque no hay etiquetado ni diagrama.
- **Los equipos ya no reciben actualizaciones** del fabricante.

## Por dónde empezar

1. **Inventario**: qué equipos hay, dónde están y su estado.
2. **Mapa de la red**: puntos de red, gabinetes y enlaces entre pisos o sedes.
3. **Prioridades**: lo que afecta a la atención y a los sistemas críticos va primero.

## Qué suele incluir una renovación

- Switches administrables con puertos suficientes para crecer.
- Puntos de acceso Wi-Fi gestionados de forma centralizada.
- Gabinetes ordenados y cableado etiquetado.
- Respaldo de energía para los equipos de red.

Te ayudamos a dimensionar el equipamiento. [Cuéntanos tu caso](/contacto).`,
      },
      {
        titulo: 'Aire acondicionado para cuartos de servidores: lo que nadie debe pasar por alto',
        slug: 'aire-acondicionado-para-cuartos-de-servidores',
        resumen: 'El calor es uno de los enemigos silenciosos de los equipos de red y servidores. Claves para mantener la temperatura bajo control.',
        portadaUrl: '/fotos/aire-1.jpg',
        categoria: 'Infraestructura',
        etiquetas: ['Aire acondicionado', 'Servidores', 'Infraestructura'],
        contenido: `Un cuarto de servidores sin climatización adecuada funciona… hasta que deja de hacerlo. El calor acorta la vida de discos, fuentes y procesadores, y provoca apagados inesperados en el peor momento.

## Por qué no basta con un aire de confort

Un equipo de aire pensado para oficinas está diseñado para personas y horarios laborales. Un cuarto técnico necesita **funcionar todo el día, todos los días**, con una carga de calor constante.

## Qué revisar

- **Carga térmica**: cuántos equipos hay y cuánto calor generan. Al crecer la cantidad de servidores, crece la necesidad de frío.
- **Redundancia**: si hay un solo equipo de aire y falla, la temperatura sube en minutos. Dos equipos que alternan dan margen.
- **Ubicación**: el aire frío debe llegar a la parte frontal de los racks, por donde aspiran los equipos.
- **Monitoreo**: un sensor de temperatura con alerta avisa antes de que el problema llegue a los servidores.

## Buenas prácticas sencillas

- Mantén cerradas las puertas del cuarto técnico.
- Ordena el cableado para no bloquear el flujo de aire.
- Programa mantenimientos preventivos de los equipos de aire.

En Fimav Perú atendemos aire acondicionado junto con servidores y networking. [Solicita una evaluación](/cotizar).`,
      },
      {
        titulo: 'Mobiliario de oficina: ergonomía que se nota en la productividad',
        slug: 'mobiliario-de-oficina-ergonomia-y-productividad',
        resumen: 'Sillas, escritorios y la posición del monitor influyen en la salud y el rendimiento del equipo. Una guía para equipar mejor cada puesto.',
        portadaUrl: '/fotos/escritorios-1.jpg',
        categoria: 'Mobiliario',
        etiquetas: ['Mobiliario', 'Ergonomía', 'Oficina'],
        contenido: `Una persona que trabaja en oficina pasa buena parte del día sentada frente a una pantalla. Por eso el mobiliario no es un detalle decorativo: **influye en la comodidad, la salud y el rendimiento**.

## La silla

- **Altura regulable**, para que los pies apoyen en el piso y las rodillas formen un ángulo cómodo.
- **Soporte lumbar** que acompañe la curva natural de la espalda.
- **Apoyabrazos** a la altura del escritorio, para relajar los hombros.

## El escritorio

- Superficie suficiente para el monitor, el teclado y los documentos de trabajo.
- Pasacables y espacio para ordenar el cableado.
- Profundidad que permita poner el monitor a una distancia cómoda.

## El monitor

El borde superior de la pantalla debe quedar más o menos a la altura de los ojos. Si se usan dos monitores, conviene colocarlos juntos y a la misma altura. Un soporte regulable resuelve casi todos los casos.

## Pensar en el conjunto

Al equipar una oficina completa, conviene planificar mobiliario y tecnología juntos: puntos de red, tomacorrientes y ubicación de impresoras compartidas.

Ofrecemos mobiliario y equipos para cada espacio de trabajo. [Visita la tienda](/tienda) o [cotiza tu proyecto](/cotizar).`,
      },
    ],
  },
  // ---------------------------------------------------------------------------------------------------------------
  {
    marca: 'Kelqa',
    autor: 'Equipo Kelqa',
    articulos: [
      {
        titulo: 'Pintura de tráfico: cómo lograr una señalización vial que dure',
        slug: 'pintura-de-trafico-senalizacion-vial-que-dure',
        resumen: 'Preparación de la superficie, condiciones de aplicación y mantenimiento: lo que define que una demarcación siga visible con el paso de los vehículos.',
        portadaUrl: '/fotos/trafico.webp',
        categoria: 'Pinturas',
        etiquetas: ['Pintura vial', 'Señalización', 'Seguridad'],
        contenido: `Una línea de carril o un paso peatonal bien pintado salva vidas: guía al conductor y protege al peatón. Pero esa demarcación está expuesta todo el día al tránsito, al sol y a la lluvia. **Que dure depende tanto de la pintura como de cómo se aplica.**

## Prepara la superficie

- Limpia el polvo, la tierra y los restos de aceite.
- Retira la pintura antigua suelta o descascarada.
- Asegúrate de que el pavimento esté seco antes de pintar.

## Aplica en buenas condiciones

- Evita pintar con lluvia o con el pavimento húmedo.
- Respeta el espesor recomendado en la ficha técnica: una capa demasiado delgada se desgasta rápido.
- Cierra el tránsito el tiempo necesario para el secado.

## Visibilidad de noche

En vías con circulación nocturna, la demarcación debe verse con las luces del vehículo. Por eso se suele complementar la pintura con microesferas de vidrio que reflejan la luz.

## Planifica el mantenimiento

Las zonas de frenado, curvas y cruces se desgastan antes. Revisarlas con periodicidad permite repintar a tiempo, antes de que la señal deje de cumplir su función.

Nuestra **Pintura Vial Tráfico** está formulada para máxima visibilidad, adherencia y resistencia. [Conoce la línea de pinturas](/lineas).`,
      },
      {
        titulo: 'Gloss, látex o arquitectónica: qué pintura elegir para cada superficie',
        slug: 'gloss-latex-o-arquitectonica-que-pintura-elegir',
        resumen: 'No todas las pinturas sirven para todo. Te contamos cuándo conviene un acabado brillante, uno mate o una pintura arquitectónica.',
        portadaUrl: '/fotos/gloss.webp',
        categoria: 'Pinturas',
        etiquetas: ['Pintura gloss', 'Látex', 'Acabados'],
        contenido: `Elegir la pintura correcta evita repintar antes de tiempo. La pregunta clave es simple: **¿qué superficie vas a pintar y a qué va a estar expuesta?**

## Pintura gloss: brillo y resistencia

El acabado brillante resalta el color y es fácil de limpiar. Es una buena elección para:

- Puertas, marcos, rejas y superficies que se tocan con frecuencia.
- Zonas donde se necesita limpiar a menudo.
- Detalles que se quieren destacar.

## Súper látex mate: cobertura uniforme

El acabado mate disimula las pequeñas imperfecciones de la pared y da un aspecto sobrio. Funciona muy bien en:

- Dormitorios, salas y oficinas.
- Grandes superficies interiores donde se busca un color parejo.

## Pintura arquitectónica: para interiores y exteriores

Pensada para muros y fachadas, ofrece buena cobertura y durabilidad frente al clima en proyectos de vivienda y edificaciones.

## Y antes de todo, la base

Sobre superficies nuevas o muy absorbentes, una **pintura base** sella el poro, mejora la adherencia y ayuda a que la capa final rinda más y se vea uniforme.

¿Dudas sobre qué usar en tu proyecto? [Escríbenos](/contacto) y te orientamos.`,
      },
      {
        titulo: 'Cómo pintar una fachada paso a paso',
        slug: 'como-pintar-una-fachada-paso-a-paso',
        resumen: 'Desde la inspección del muro hasta la segunda mano: un procedimiento ordenado para que el acabado exterior luzca bien y resista el clima.',
        portadaUrl: '/fotos/pintor.webp',
        categoria: 'Pinturas',
        etiquetas: ['Fachadas', 'Pintura arquitectónica', 'Guía'],
        contenido: `La fachada es la carta de presentación de una casa o un edificio, y también la superficie más expuesta al sol, la humedad y el polvo. Un buen resultado depende sobre todo de la preparación.

## 1. Inspecciona el muro

Busca fisuras, zonas con humedad, salitre o pintura que se desprende. Pintar encima de un problema solo lo esconde por un tiempo.

## 2. Repara y limpia

- Resana fisuras y huecos.
- Lava la superficie para retirar polvo y hongos, y deja secar bien.
- Lija las zonas con pintura antigua suelta.

## 3. Aplica la base

Una mano de **pintura base** sella la superficie y ayuda a que el color final se adhiera y rinda más.

## 4. Pinta de arriba hacia abajo

Así evitas que las gotas manchen lo que ya terminaste. Trabaja por paños completos para que no queden marcas de empalme.

## 5. Dos manos, con el tiempo de secado

Respeta el tiempo entre manos que indica el fabricante. La segunda mano da el color definitivo y la protección completa.

## Consejo de clima

Evita pintar con lluvia o con el sol directo de mediodía sobre el muro: el secado demasiado rápido puede dejar marcas.

Encuentra pintura arquitectónica y base en nuestra [línea de pinturas](/lineas).`,
      },
      {
        titulo: 'Sillas de oficina: presidencial, gerencial o de cuero, cuál elegir',
        slug: 'sillas-de-oficina-presidencial-gerencial-o-cuero',
        resumen: 'Cada puesto tiene necesidades distintas. Una guía para elegir la silla adecuada según el uso, el tiempo de trabajo y la imagen del espacio.',
        portadaUrl: '/fotos/silla-presidencial.webp',
        categoria: 'Mobiliario',
        etiquetas: ['Sillas', 'Mobiliario', 'Oficina'],
        contenido: `Una silla se usa ocho horas o más al día. Elegirla bien es pensar en la persona que la usará y en la imagen que quiere transmitir el espacio.

## Línea presidencial

Respaldo alto, mayor acolchado y presencia. Es la opción para despachos de dirección y salas donde se reciben visitas importantes.

## Línea gerencial

Equilibra comodidad y funcionalidad para jornadas largas: regulación de altura, soporte para la espalda y un diseño sobrio que se adapta a la mayoría de oficinas.

## Línea cuero

El cuero aporta un acabado elegante y es fácil de limpiar. Es ideal para espacios ejecutivos y áreas de atención que cuidan la imagen.

## Qué revisar en cualquier silla

- **Regulación de altura** para que los pies apoyen en el piso.
- **Soporte lumbar** que acompañe la espalda.
- **Base y ruedas** firmes, adecuadas al tipo de piso.
- **Mecanismo de reclinación** con bloqueo.

## Equipar varios puestos

Si vas a amoblar una oficina completa, conviene mantener una línea coherente por áreas: da orden visual y simplifica el mantenimiento.

Conoce nuestra [línea de mobiliario](/lineas) o [solicita una cotización](/contacto).`,
      },
      {
        titulo: 'Butacas para auditorios: qué tener en cuenta antes de equipar una sala',
        slug: 'butacas-para-auditorios-que-tener-en-cuenta',
        resumen: 'Comodidad, circulación, mantenimiento y acústica: los puntos que definen un auditorio funcional y duradero.',
        portadaUrl: '/fotos/butacas-sala.webp',
        categoria: 'Mobiliario',
        etiquetas: ['Butacas', 'Auditorios', 'Mobiliario'],
        contenido: `Un auditorio se usa para eventos, capacitaciones, clases o ceremonias. En todos los casos, el público pasa un buen rato sentado, y la experiencia depende mucho de las butacas.

## Comodidad para eventos largos

- Asiento y respaldo con buen acolchado.
- Apoyabrazos que no estorben al vecino.
- Altura y profundidad de asiento adecuadas para la mayoría de personas.

## Circulación y seguridad

Antes de elegir el modelo, planifica la distribución: pasillos, accesos y salidas de emergencia. Las butacas con asiento abatible liberan espacio para que el público circule mejor entre filas.

## Mantenimiento

- Tapices resistentes y fáciles de limpiar.
- Estructura firme, anclada al piso.
- Posibilidad de reponer piezas sin cambiar toda la butaca.

## La acústica también cuenta

Las superficies tapizadas ayudan a absorber el sonido y mejoran la inteligibilidad de la voz en la sala, algo importante en conferencias y clases.

En Kelqa contamos con la **línea de butacas** para auditorios, salas de capacitación y espacios institucionales. [Conócela aquí](/lineas).`,
      },
      {
        titulo: 'Calaminas y techos livianos: guía para elegir e instalar',
        slug: 'calaminas-y-techos-livianos-guia',
        resumen: 'Pendiente, traslapes, fijación y mantenimiento: lo básico para que una cubierta liviana proteja bien de la lluvia y el sol.',
        portadaUrl: '/fotos/calaminas.webp',
        categoria: 'Construcción',
        etiquetas: ['Calaminas', 'Techos', 'Construcción'],
        contenido: `Las calaminas son una solución práctica y económica para techar almacenes, viviendas, cocheras y ampliaciones. Instaladas correctamente, protegen durante años de la lluvia y el sol.

## Antes de comprar

- **Mide el área real** a cubrir, incluidos los aleros.
- **Define la pendiente**: el agua debe escurrir sin estancarse.
- **Revisa la estructura** que soportará la cubierta (vigas o correas).

## Claves de la instalación

- **Traslapes**: cada plancha debe montarse sobre la anterior lo suficiente para que el agua no se filtre, tanto a lo largo como a lo ancho.
- **Sentido de colocación**: se empieza en el lado contrario a los vientos predominantes.
- **Fijación**: usa los elementos de fijación adecuados, con sus arandelas de sellado, en la cresta de la onda.

## Mantenimiento

- Revisa los anclajes después de temporadas de viento fuerte.
- Limpia canaletas y retira hojas o residuos que retengan agua.
- Repara a tiempo cualquier perforación para evitar goteras.

Nuestra línea de **Construcción y Emergencia** incluye calaminas, techos y herramientas para obra. [Conócela](/lineas).`,
      },
    ],
  },
  // ---------------------------------------------------------------------------------------------------------------
  {
    marca: 'Imaninki',
    autor: 'Equipo Imaninki',
    articulos: [
      {
        titulo: 'Carpas humanitarias: qué debe tener un refugio para emergencias',
        slug: 'carpas-humanitarias-que-debe-tener-un-refugio',
        resumen: 'Cuando una emergencia obliga a dejar la vivienda, el refugio temporal tiene que ser rápido de armar, resistente y seguro. Estos son los puntos clave.',
        portadaUrl: '/fotos/carpa.webp',
        categoria: 'Emergencia',
        etiquetas: ['Carpas', 'Ayuda humanitaria', 'Emergencias'],
        contenido: `Lluvias intensas, huaicos, sismos o heladas pueden dejar a muchas familias sin un lugar seguro donde pasar la noche. En esos momentos, **un refugio temporal bien diseñado marca la diferencia**.

## Lo que debe tener una carpa humanitaria

- **Armado rápido** y sin herramientas complejas, para instalarla en pocas horas.
- **Material resistente al agua y al viento**, con costuras selladas.
- **Ventilación** para evitar la condensación y el calor excesivo.
- **Anclajes firmes** que se adapten a distintos tipos de suelo.
- **Fácil transporte y almacenamiento**, para tener stock listo antes de la emergencia.

## Pensar en la vida dentro del refugio

Además de la carpa, una familia necesita descansar y aislarse del suelo frío o húmedo. Por eso las **camas plegables** suelen formar parte del mismo despliegue.

## Prepararse antes

Las entidades que atienden emergencias ganan tiempo cuando tienen inventario previo, un plan de distribución y proveedores identificados. Así la ayuda llega cuando más se necesita.

En Imaninki ofrecemos carpas humanitarias, camas plegables y equipamiento para emergencias, con cobertura de distribución a nivel nacional. [Conoce la línea](/lineas) o [escríbenos](/contacto).`,
      },
      {
        titulo: 'Kit de herramientas para obra: lo esencial que no puede faltar',
        slug: 'kit-de-herramientas-para-obra-lo-esencial',
        resumen: 'Una lista práctica de herramientas y equipos para que una obra avance sin interrupciones, más algunos consejos para cuidarlos.',
        portadaUrl: '/fotos/herramientas.webp',
        categoria: 'Construcción',
        etiquetas: ['Herramientas', 'Obra', 'Construcción'],
        contenido: `En obra, una herramienta que falta o falla significa tiempo perdido. Tener el equipo básico completo y en buen estado ayuda a cumplir los plazos.

## Herramientas de mano

- Palas, picos y barretas para movimiento de tierra.
- Martillos, combas y cinceles.
- Niveles, plomadas y wincha para medir y alinear.
- Badilejos y fraguas para albañilería.

## Para transporte de material

La **carretilla** es indispensable: mueve arena, cemento, ladrillos y desmonte. Elige una con buena capacidad, llanta resistente y estructura reforzada para uso intensivo.

## Seguridad primero

Ninguna herramienta reemplaza al equipo de protección: casco, guantes, lentes, zapatos de seguridad y chaleco reflectivo.

## Cuidado y almacenamiento

- Limpia las herramientas al terminar la jornada.
- Guarda todo en un lugar seco y bajo llave.
- Lleva un inventario simple para saber qué hay y qué falta.
- Repara o reemplaza a tiempo lo que esté dañado: una herramienta en mal estado es un riesgo.

En Imaninki contamos con herramientas y carretillas pensadas para uso intensivo. [Mira la línea de construcción](/lineas).`,
      },
      {
        titulo: 'Señalización vial en obras: seguridad para trabajadores y conductores',
        slug: 'senalizacion-vial-en-obras-seguridad',
        resumen: 'Una obra en la vía pública cambia el recorrido habitual de vehículos y peatones. Cómo señalizar para que todos pasen sin riesgo.',
        portadaUrl: '/fotos/vial-obra.webp',
        categoria: 'Pinturas',
        etiquetas: ['Señalización', 'Pintura vial', 'Seguridad'],
        contenido: `Cuando una obra ocupa parte de la pista o la vereda, el conductor y el peatón encuentran algo que no esperaban. **La señalización es lo que convierte esa sorpresa en una maniobra segura.**

## Antes de empezar los trabajos

- Define el área de trabajo y el desvío para vehículos y peatones.
- Coloca la señalización preventiva con anticipación suficiente, para que el conductor reduzca la velocidad a tiempo.
- Delimita la zona con elementos visibles de día y de noche.

## Durante la obra

- Mantén las señales limpias y en su lugar.
- Asegura un paso peatonal protegido si se cierra la vereda.
- Usa chalecos reflectivos y equipo de protección en todo el personal.

## Al terminar: la demarcación definitiva

Una vez repuesto el pavimento, la vía debe volver a quedar señalizada: líneas de carril, pasos peatonales y flechas. Una **pintura de tráfico** de alto rendimiento asegura buena visibilidad y resistencia al paso continuo de vehículos.

## Responsabilidad compartida

La señalización protege a quienes trabajan en la obra y a quienes circulan por la vía. Es parte del proyecto, no un agregado de último momento.

Conoce nuestra **Pintura Vial Tráfico** en la [línea de pinturas](/lineas).`,
      },
      {
        titulo: 'Mobiliario para oficinas públicas y áreas de atención al ciudadano',
        slug: 'mobiliario-para-oficinas-publicas-y-atencion-al-ciudadano',
        resumen: 'Resistencia al uso intensivo, ergonomía y orden: lo que debe tener el mobiliario de una oficina que atiende público todos los días.',
        portadaUrl: '/fotos/sala-oficina.webp',
        categoria: 'Mobiliario',
        etiquetas: ['Mobiliario', 'Sector público', 'Atención al ciudadano'],
        contenido: `Una oficina que atiende al público recibe a cientos de personas cada semana. Su mobiliario se usa más que el de una oficina común y, además, forma parte de la experiencia del ciudadano.

## En los puestos de atención

- **Sillas ergonómicas** para quienes atienden durante toda la jornada.
- Módulos con espacio para el equipo de cómputo, documentos y sellos.
- Separación clara entre el área de trabajo y el lado del público.

## En las salas de espera

- **Butacas resistentes** y fáciles de limpiar.
- Distribución que permita circular y ver los turnos o ventanillas.
- Espacios accesibles para personas con movilidad reducida.

## En las oficinas de dirección

Mobiliario sobrio y duradero que transmita orden y seriedad, con líneas como la gerencial o la presidencial según el espacio.

## Durabilidad como criterio

En compras institucionales, el equipo dura muchos años. Conviene priorizar estructuras firmes, tapices resistentes y la posibilidad de reponer piezas.

En Imaninki somos un aliado para entidades y empresas, con atención cercana y distribución a nivel nacional. [Conoce la línea de mobiliario](/lineas).`,
      },
      {
        titulo: 'Pintura base: por qué es el paso que no te puedes saltar',
        slug: 'pintura-base-el-paso-que-no-te-puedes-saltar',
        resumen: 'Sellar la superficie antes del color final mejora la adherencia, el rendimiento y la duración del acabado. Te explicamos cuándo y cómo usarla.',
        portadaUrl: '/fotos/base-pared.webp',
        categoria: 'Pinturas',
        etiquetas: ['Pintura base', 'Preparación', 'Acabados'],
        contenido: `Muchas veces se quiere ir directo al color final para avanzar rápido. Pero saltarse la base suele salir más caro: se gasta más pintura y el acabado dura menos.

## Qué hace la pintura base

- **Sella el poro** de superficies absorbentes como el tarrajeo nuevo, el drywall o el yeso.
- **Mejora la adherencia** de la capa final.
- **Uniformiza** la superficie, para que el color se vea parejo.
- **Ayuda a que la pintura final rinda más**, porque la pared ya no "chupa" la pintura.

## Cuándo usarla

- En muros nuevos o recién resanados.
- Al cambiar de un color oscuro a uno claro.
- En superficies que se pintaron hace mucho y quedaron porosas.

## Cómo aplicarla

1. Limpia y deja secar la superficie.
2. Aplica una mano pareja, sin dejar zonas sin cubrir.
3. Respeta el tiempo de secado antes de la pintura final.

## El resultado

Una pared bien preparada se ve mejor, se limpia con más facilidad y mantiene su color por más tiempo.

Encuentra **pintura base**, **súper látex mate** y más en nuestra [línea de pinturas](/lineas).`,
      },
      {
        titulo: 'Compras por volumen: cómo planificar el abastecimiento de tu proyecto',
        slug: 'compras-por-volumen-como-planificar-el-abastecimiento',
        resumen: 'Para obras, programas sociales o equipamiento institucional, planificar las compras evita retrasos y sobrecostos. Una guía paso a paso.',
        portadaUrl: '/fotos/almacen.webp',
        categoria: 'Abastecimiento',
        etiquetas: ['Abastecimiento', 'Venta directa', 'Distribución'],
        contenido: `Cuando un proyecto necesita grandes cantidades de un producto —pintura para una vía, sillas para varias sedes o carpas para un plan de emergencia— la compra deja de ser un trámite y pasa a ser parte de la planificación.

## 1. Define cantidades con margen

Calcula lo que necesitas según el área, el número de puestos o de familias a atender, y agrega un margen razonable para mermas o reposiciones.

## 2. Revisa las fichas técnicas

Confirma que el producto cumple con lo que pide el proyecto: medidas, materiales, rendimiento o acabados. Pide las fichas antes de comprar.

## 3. Organiza las entregas

- ¿Todo de una vez o por etapas?
- ¿A una sola dirección o a varias sedes?
- ¿Hay restricciones de acceso o de horario en los puntos de entrega?

## 4. Considera el almacenamiento

Si vas a recibir todo junto, asegura un lugar seco y ordenado. Las pinturas, por ejemplo, deben guardarse bien cerradas y lejos del sol directo.

## 5. Un solo interlocutor

Trabajar con un proveedor que atiende varias líneas simplifica la coordinación, los documentos y el seguimiento.

En Imaninki trabajamos con venta directa y distribución a nivel nacional. [Cuéntanos tu proyecto](/contacto).`,
      },
    ],
  },
  // ---------------------------------------------------------------------------------------------------------------
  {
    marca: 'Company IMC',
    autor: 'Equipo Company IMC',
    articulos: [
      {
        titulo: 'Cableado estructurado: la base de una red confiable',
        slug: 'cableado-estructurado-la-base-de-una-red-confiable',
        resumen: 'Por qué un cableado ordenado, certificado y documentado ahorra problemas y facilita el crecimiento de tu red.',
        portadaUrl: '/img/cableado.webp',
        categoria: 'Proyectos',
        etiquetas: ['Cableado estructurado', 'Redes', 'Infraestructura'],
        contenido: `Muchas fallas de red que parecen "del internet" o "de la computadora" tienen su origen en el cableado: puntos mal ponchados, cables tendidos sin orden o extensiones improvisadas.

## Qué es el cableado estructurado

Es un sistema de cableado diseñado con normas y una lógica ordenada: cada punto de red llega a un gabinete central, está identificado y puede usarse para datos, telefonía o cámaras.

## Beneficios

- **Menos fallas**: conexiones bien hechas y probadas.
- **Mantenimiento simple**: cada punto está etiquetado y documentado.
- **Crecimiento ordenado**: agregar usuarios o equipos no obliga a rehacer todo.
- **Mejor imagen**: gabinetes limpios y oficinas sin cables a la vista.

## Las etapas de un proyecto

1. **Levantamiento**: cuántos puntos se necesitan y dónde.
2. **Diseño**: rutas de cable, ubicación del gabinete y capacidad de crecimiento.
3. **Instalación**: tendido, canaletas, ponchado y organización del gabinete.
4. **Certificación y pruebas**: se verifica cada punto.
5. **Documentación**: planos y etiquetado para el futuro.

En Company IMC diseñamos e instalamos cableado de red ordenado, certificado y listo para crecer. [Conoce nuestros servicios](/servicios/) o [contáctanos](/contacto/).`,
      },
      {
        titulo: 'Centrales telefónicas para empresas: cuándo y por qué implementarlas',
        slug: 'centrales-telefonicas-para-empresas',
        resumen: 'Anexos, transferencias, colas de atención y grabación: lo que una central telefónica aporta a la atención de tus clientes.',
        portadaUrl: '/img/telefonia.webp',
        categoria: 'Proyectos',
        etiquetas: ['Telefonía', 'Centrales telefónicas', 'Atención al cliente'],
        contenido: `Cuando una empresa crece, atender el teléfono deja de ser algo sencillo: las llamadas se pierden, nadie sabe a quién transferir y los clientes esperan sin respuesta.

## Señales de que necesitas una central

- Varias personas comparten pocas líneas.
- Las llamadas se transfieren "a gritos" entre oficinas.
- No hay forma de saber cuántas llamadas se perdieron.
- Tienes más de una sede y quieres comunicarlas.

## Qué aporta una central telefónica

- **Anexos internos** para comunicarse entre áreas sin costo.
- **Menú de bienvenida** que dirige al cliente al área correcta.
- **Transferencias y desvíos** cuando alguien no está en su puesto.
- **Colas de atención** para que nadie quede sin respuesta.
- **Reportes** de llamadas para medir la atención.

## Cómo es la implementación

Una central se planifica según el número de usuarios, las líneas externas y el cableado existente. Luego se instala, se configura cada anexo y se capacita al personal para su uso.

En Company IMC implementamos telefonía corporativa de principio a fin: instalación, configuración y puesta en marcha. [Hablemos de tu proyecto](/contacto/).`,
      },
      {
        titulo: 'Renovar las computadoras de tu empresa: cuándo hacerlo y qué considerar',
        slug: 'renovar-las-computadoras-de-tu-empresa',
        resumen: 'Equipos lentos, sin soporte o que fallan seguido le cuestan horas al equipo. Cómo decidir el momento y el tipo de equipo para cada puesto.',
        portadaUrl: '/img/computadora.webp',
        categoria: 'Cómputo',
        etiquetas: ['Computadoras', 'Laptops', 'Renovación'],
        contenido: `Una computadora lenta no solo incomoda: suma minutos perdidos cada día en cada puesto. Planificar la renovación evita que los equipos fallen en el peor momento.

## Señales de que es hora de renovar

- Los equipos tardan demasiado en encender o abrir programas.
- El sistema operativo o las aplicaciones ya no reciben actualizaciones.
- Las reparaciones son cada vez más frecuentes.
- El trabajo actual pide más de lo que el equipo puede dar.

## Escritorio, laptop o estación de trabajo

- **Escritorio**: puestos fijos, buena relación entre rendimiento y costo, fácil de mantener.
- **Laptop**: para quienes se mueven entre sedes, trabajan en campo o en modalidad remota.
- **Estación de trabajo**: diseño, ingeniería o análisis de datos que requieren más potencia.

## Qué considerar en la compra

- Memoria y almacenamiento SSD suficientes para el trabajo diario.
- Garantía y soporte técnico.
- Licencias de software necesarias.
- Monitores y accesorios para completar el puesto.

## Renovar por etapas

No es necesario cambiar todo de una vez. Priorizar los puestos críticos y planificar el resto distribuye la inversión en el tiempo.

[Mira nuestros productos](/productos/) o [solicita una asesoría](/contacto/).`,
      },
      {
        titulo: 'Servidores para pequeñas y medianas empresas: guía para empezar',
        slug: 'servidores-para-pequenas-y-medianas-empresas',
        resumen: 'Archivos compartidos, sistemas internos y respaldo: cuándo una empresa necesita su propio servidor y qué revisar antes de elegirlo.',
        portadaUrl: '/img/hombre.webp',
        categoria: 'Servidores',
        etiquetas: ['Servidores', 'Infraestructura', 'Pymes'],
        contenido: `Al comienzo, los archivos de una empresa viven en las computadoras de cada persona o en carpetas compartidas improvisadas. Con el crecimiento, aparecen los problemas: versiones duplicadas, información perdida y accesos sin control.

## Cuándo pensar en un servidor

- Varias personas trabajan sobre los mismos archivos.
- Usas un sistema contable, de ventas o de inventario que debe estar disponible para todos.
- Necesitas controlar quién accede a qué información.
- Quieres respaldos automáticos y centralizados.

## Qué revisar al elegirlo

- **Uso**: archivos, aplicaciones, base de datos o virtualización.
- **Capacidad de crecimiento**: espacio para ampliar memoria y discos.
- **Redundancia**: discos en RAID y, si es posible, fuente de poder redundante.
- **Ubicación**: un espacio ventilado, con respaldo de energía.

## No olvides el respaldo

Un servidor concentra la información importante. Por eso necesita su propia estrategia de copias de seguridad, idealmente con una copia fuera de la oficina.

## Servidor local o nube

Ambas opciones son válidas y pueden combinarse. Lo importante es elegir según tus sistemas, tu conexión a internet y tu presupuesto.

En Company IMC te ayudamos a dimensionar la infraestructura adecuada. [Consulta nuestros servicios](/servicios/).`,
      },
      {
        titulo: 'Proyectores para salas de reuniones y aulas: cómo elegir el adecuado',
        slug: 'proyectores-para-salas-de-reuniones-y-aulas',
        resumen: 'Luminosidad, resolución, distancia de proyección y conectividad: lo que define una buena imagen en cada espacio.',
        portadaUrl: '/img/proyector.webp',
        categoria: 'Equipos',
        etiquetas: ['Proyectores', 'Salas de reuniones', 'Educación'],
        contenido: `Un proyector que se ve "lavado" o que no conecta con la laptop arruina cualquier presentación. Elegirlo según el espacio evita esas sorpresas.

## Luminosidad

Se mide en lúmenes. Cuanta más luz ambiental tenga la sala, más luminosidad necesita el proyector. En salas con ventanas o luces encendidas, conviene ir por un modelo más luminoso.

## Resolución

Para presentaciones con texto y hojas de cálculo, una buena resolución hace que todo se lea con claridad, incluso desde el fondo de la sala.

## Distancia y tamaño de imagen

Mide la distancia entre el lugar donde irá el proyector y la pared o ecran. Los modelos de **tiro corto** proyectan una imagen grande desde muy cerca, ideales para aulas pequeñas y para evitar sombras.

## Conectividad

- Entradas HDMI para laptops actuales.
- Opciones de conexión inalámbrica para compartir pantalla sin cables.
- Parlante integrado para salas pequeñas.

## Mantenimiento

Revisa la vida útil de la fuente de luz y la limpieza de filtros. Un mantenimiento simple prolonga la vida del equipo.

[Conoce nuestros productos](/productos/) o [escríbenos](/contacto/).`,
      },
      {
        titulo: 'Monitores para productividad: tamaño, resolución y ergonomía',
        slug: 'monitores-para-productividad',
        resumen: 'Un buen monitor permite ver más, cansarse menos y trabajar mejor. Claves para elegir según cada puesto de trabajo.',
        portadaUrl: '/img/monitor.webp',
        categoria: 'Cómputo',
        etiquetas: ['Monitores', 'Productividad', 'Ergonomía'],
        contenido: `El monitor es la ventana por la que se hace casi todo el trabajo de oficina. Un modelo adecuado mejora la comodidad y la productividad sin grandes inversiones.

## Tamaño

- **Ofimática general**: un monitor mediano es suficiente para la mayoría de tareas.
- **Hojas de cálculo y varias ventanas**: una pantalla más grande o dos monitores ayudan a trabajar sin cambiar de ventana a cada rato.
- **Diseño o planos**: tamaño grande y buena resolución para ver el detalle.

## Resolución

A mayor resolución, más contenido cabe en la pantalla y más nítido se ve el texto. Es importante elegirla en proporción al tamaño del monitor.

## Ergonomía

- Ajuste de altura e inclinación para dejar el borde superior a la altura de los ojos.
- Tecnologías de reducción de parpadeo y luz azul para jornadas largas.
- Acabado mate que reduce los reflejos.

## Conectividad

Revisa que el monitor tenga las entradas que usan tus equipos (HDMI, DisplayPort o USB-C). Algunos modelos con USB-C cargan la laptop y conectan periféricos con un solo cable.

Encuentra monitores y equipos de cómputo en [nuestros productos](/productos/).`,
      },
    ],
  },
  // ---------------------------------------------------------------------------------------------------------------
  {
    marca: 'Quamtu',
    autor: 'Equipo Quamtu',
    articulos: [
      {
        titulo: 'PC completa o armada por piezas: por qué las empresas eligen equipos integrados',
        slug: 'pc-completa-o-armada-por-piezas-equipos-integrados',
        resumen: 'Comprar componentes sueltos parece flexible, pero en una organización suma riesgos de compatibilidad, garantía y soporte. Así funciona un equipo integrado.',
        portadaUrl: '/brand/config-pc.jpg',
        categoria: 'Equipos',
        etiquetas: ['PC completa', 'Empresas', 'Garantía'],
        contenido: `Para un usuario aficionado, armar una PC pieza por pieza puede ser un pasatiempo. Para una empresa, una universidad o una entidad pública, **cada equipo es una herramienta de trabajo** que tiene que funcionar desde el primer día.

## Los riesgos de comprar por piezas

- **Compatibilidad**: placa, memoria, fuente y refrigeración deben funcionar bien juntas, no solo "encajar".
- **Garantías dispersas**: si algo falla, hay que identificar qué componente es y gestionar cada garantía por separado.
- **Tiempo del área de TI**: armar, probar e instalar cada equipo consume horas que podrían dedicarse a otras tareas.

## Qué aporta un equipo integrado

- **Configuración validada**: los componentes se eligen para trabajar en conjunto.
- **Pruebas antes de la entrega**: el equipo llega probado y listo para usar.
- **Un solo responsable** de la garantía y el soporte.
- **Uniformidad**: todos los equipos de un lote tienen la misma configuración, lo que simplifica el mantenimiento.

## Cómo trabajamos en Quamtu

En Quamtu fabricamos **PCs completas y workstations** configuradas a la medida de cada proyecto, en nuestras líneas TURING y TURING WS. No vendemos piezas sueltas: cada equipo se cotiza según el uso que tendrá.

[Conoce nuestros equipos](/equipos) o [solicita tu cotización](/cotizar).`,
      },
      {
        titulo: 'Workstations para ingeniería y diseño: cómo dimensionar la configuración',
        slug: 'workstations-para-ingenieria-y-diseno',
        resumen: 'Modelado 3D, CAD, render y simulación exigen más que una PC de oficina. Cómo equilibrar procesador, memoria, gráfica y almacenamiento.',
        portadaUrl: '/brand/interior-rtx.jpg',
        categoria: 'Workstations',
        etiquetas: ['Workstation', 'Ingeniería', 'Diseño'],
        contenido: `Un ingeniero que espera varios minutos a que se abra un plano o termine una simulación está perdiendo horas productivas. Una **workstation bien dimensionada** convierte esas esperas en trabajo.

## Empieza por el software

Cada aplicación aprovecha el hardware de forma distinta. Algunas dependen de la velocidad de cada núcleo; otras, como el render, aprovechan todos los núcleos disponibles; y muchas usan intensivamente la tarjeta gráfica.

## Los cuatro pilares

- **Procesador**: alto número de núcleos para render y simulación; buena frecuencia para modelado interactivo. Trabajamos con procesadores Intel Core i7, i9 y Core Ultra, y AMD Ryzen 7 y 9.
- **Memoria**: proyectos grandes pueden necesitar 64 o 128 GB de DDR5.
- **Tarjeta gráfica**: GPU NVIDIA RTX con la memoria de video que pida el tamaño de los modelos.
- **Almacenamiento**: SSD rápidos para el sistema y los proyectos activos, con capacidad de 1 a 4 TB.

## Lo que no se ve, pero importa

- **Fuente de poder** con margen y certificación de eficiencia.
- **Refrigeración** líquida o por aire, según la carga sostenida.
- Un gabinete con buen flujo de aire para trabajar horas a plena carga.

Nuestra línea **TURING WS** está pensada para estas cargas. Cuéntanos qué software usa tu equipo y te proponemos la configuración. [Cotiza tu workstation](/cotizar).`,
      },
      {
        titulo: 'Equipos de cómputo para universidades y laboratorios',
        slug: 'equipos-de-computo-para-universidades-y-laboratorios',
        resumen: 'Laboratorios de cómputo, áreas administrativas e investigación tienen necesidades distintas. Cómo planificar el equipamiento de una institución educativa.',
        portadaUrl: '/brand/gabinete-turing.jpg',
        categoria: 'Educación',
        etiquetas: ['Universidades', 'Laboratorios', 'Educación'],
        contenido: `Una universidad no tiene un solo tipo de usuario. Estudiantes, docentes, investigadores y personal administrativo usan la tecnología de formas muy distintas, y el equipamiento debe responder a cada caso.

## Laboratorios de cómputo

- **Uniformidad**: todos los equipos con la misma configuración simplifican la instalación de software y el mantenimiento.
- **Durabilidad**: equipos que soporten el uso intensivo de varios grupos al día.
- **Capacidad según la carrera**: un laboratorio de ofimática no necesita lo mismo que uno de arquitectura o ingeniería.

## Investigación

Proyectos de simulación, análisis de datos o inteligencia artificial suelen requerir **workstations** con más núcleos, más memoria y tarjetas gráficas de gama profesional.

## Áreas administrativas

Equipos confiables para sistemas académicos, matrícula y gestión, con buen almacenamiento SSD y soporte oportuno.

## Planificar la compra

1. Agrupa los requerimientos por tipo de uso.
2. Define configuraciones estándar para cada grupo.
3. Considera el crecimiento de los próximos ciclos académicos.
4. Asegura la garantía y el soporte durante la vida útil de los equipos.

En Quamtu configuramos lotes de PCs y workstations a la medida de cada institución. [Solicita una cotización](/cotizar).`,
      },
      {
        titulo: 'Refrigeración líquida o por aire: cuál conviene para un equipo de trabajo',
        slug: 'refrigeracion-liquida-o-por-aire',
        resumen: 'La temperatura define cuánto rinde un procesador bajo carga sostenida. Diferencias entre refrigeración líquida y cooler de aire en equipos profesionales.',
        portadaUrl: '/brand/gabinete-fans.jpg',
        categoria: 'Tecnología',
        etiquetas: ['Refrigeración', 'Rendimiento', 'Hardware'],
        contenido: `Un procesador que se calienta demasiado reduce su velocidad para protegerse. En tareas cortas casi no se nota, pero en un render de horas o una simulación larga, **la refrigeración define el rendimiento real del equipo**.

## Refrigeración por aire

Un disipador con ventilador retira el calor del procesador y lo expulsa dentro del gabinete.

- Sencilla y confiable, con pocas piezas.
- Muy adecuada para equipos de oficina y cargas moderadas.
- Mantenimiento básico: limpieza periódica del polvo.

## Refrigeración líquida

Un circuito cerrado lleva el calor del procesador a un radiador con ventiladores.

- Mejor desempeño con procesadores de alto consumo bajo carga sostenida.
- Mantiene temperaturas más estables en jornadas largas.
- Suele trabajar con menos ruido a plena carga.

## Cómo decidimos

La elección depende del procesador y del tipo de trabajo:

- **Oficina y uso administrativo**: cooler de aire.
- **Workstations con procesadores de alto rendimiento** y cargas prolongadas: refrigeración líquida.

En cualquier caso, el **gabinete** importa: un buen flujo de aire de adelante hacia atrás mantiene frescos también la tarjeta gráfica, la memoria y los discos.

Cada configuración de Quamtu incluye la refrigeración adecuada a su uso. [Cotiza tu equipo](/cotizar).`,
      },
      {
        titulo: 'Fuente de poder: el componente que protege a todos los demás',
        slug: 'fuente-de-poder-el-componente-que-protege-a-los-demas',
        resumen: 'Potencia con margen, certificación de eficiencia y calidad de componentes: por qué la fuente es una de las decisiones más importantes de un equipo.',
        portadaUrl: '/brand/datacenter.webp',
        categoria: 'Tecnología',
        etiquetas: ['Fuente de poder', 'Hardware', 'Confiabilidad'],
        contenido: `Es fácil fijarse en el procesador o la tarjeta gráfica y dejar la fuente de poder para el final. Pero es la fuente la que alimenta a todos los componentes: **si falla, puede llevarse otros por delante**.

## Potencia con margen

La fuente debe cubrir el consumo del equipo a plena carga y dejar un margen. Trabajar siempre al límite la calienta y acorta su vida útil. Por eso una workstation con tarjeta gráfica potente necesita bastante más potencia que una PC de oficina: en nuestras configuraciones van de 650 a 1200 W según el equipo.

## Eficiencia

Las certificaciones de eficiencia, como **80 PLUS Bronze o Gold**, indican cuánta energía se pierde en forma de calor. Una fuente más eficiente:

- Genera menos calor dentro del gabinete.
- Consume menos energía en equipos que trabajan muchas horas.
- Suele estar construida con mejores componentes.

## Protección eléctrica

Una buena fuente incorpora protecciones ante sobrecargas, cortocircuitos y variaciones de tensión. Aun así, en lugares con energía inestable conviene complementarla con un estabilizador o UPS.

## Pensar en el crecimiento

Si se planea agregar otra tarjeta gráfica o más discos, conviene elegir desde el inicio una fuente que lo soporte.

En Quamtu dimensionamos la fuente de cada equipo según su configuración y uso. [Solicita tu cotización](/cotizar).`,
      },
      {
        titulo: 'Cómo pedir una cotización de equipos de cómputo para tu organización',
        slug: 'como-pedir-una-cotizacion-de-equipos-de-computo',
        resumen: 'La información que conviene tener lista para recibir una propuesta precisa, rápida y ajustada a lo que tu equipo realmente necesita.',
        portadaUrl: '/brand/respaldo.webp',
        categoria: 'Cotización',
        etiquetas: ['Cotización', 'Empresas', 'Sector público'],
        contenido: `En Quamtu cada equipo se configura y se cotiza a la medida. Mientras más claro sea el requerimiento, más precisa y rápida será la propuesta.

## 1. ¿Para qué se usará el equipo?

Es la pregunta más importante. Cuéntanos qué programas se usarán y qué tan pesados son los archivos o proyectos. No es lo mismo ofimática que modelado 3D, edición de video o análisis de datos.

## 2. ¿Cuántos equipos necesitas?

Indica la cantidad y si todos tendrán la misma configuración o habrá grupos distintos (por ejemplo, administrativos y técnicos).

## 3. ¿Tienes especificaciones mínimas?

Si tu organización ya cuenta con una ficha técnica o un requerimiento formal, compártelo. Nos ayuda a proponer una configuración que lo cumpla.

## 4. ¿Qué más debe incluir?

- Monitores, teclado y mouse.
- Sistema operativo y software.
- Condiciones de garantía y soporte que necesites.

## 5. Plazos y lugar de entrega

Indica cuándo necesitas los equipos y dónde deben entregarse.

## Lo que recibirás

Una propuesta con la configuración recomendada para cada uso, explicada en términos claros, para que tomes la decisión con toda la información.

[Arma tu requerimiento en el cotizador](/cotizar) y nuestro equipo te contactará.`,
      },
    ],
  },
];

const aplicar = process.argv.includes('--aplicar');
const prisma = new PrismaClient();
const DIA = 24 * 60 * 60 * 1000;

async function main() {
  let nuevos = 0;
  for (const blog of BLOGS) {
    const marca = await prisma.marca.findFirst({ where: { nombre: { equals: blog.marca, mode: 'insensitive' } }, select: { id: true, nombre: true } });
    if (!marca) { console.log(`✗ No existe la marca «${blog.marca}»: se omite.`); continue; }
    const existentes = new Set((await prisma.blogArticulo.findMany({ where: { marcaId: marca.id }, select: { slug: true } })).map((a) => a.slug));
    const faltan = blog.articulos.filter((a) => !existentes.has(a.slug));
    console.log(`${marca.nombre}: ${blog.articulos.length - faltan.length} ya están, ${faltan.length} por crear`);
    for (const a of faltan) console.log(`   + ${a.slug}`);
    if (!aplicar || !faltan.length) continue;
    await prisma.blogArticulo.createMany({
      // El primero es el más reciente y queda destacado; los demás se escalonan una semana hacia atrás.
      data: faltan.map((a) => {
        const i = blog.articulos.indexOf(a);
        return { ...a, marcaId: marca.id, autorNombre: blog.autor, estado: 'PUBLICADO' as const, destacado: i === 0, publicadoEn: new Date(Date.now() - (2 + i * 7) * DIA), creadoPor: 'seed' };
      }),
      skipDuplicates: true,
    });
    nuevos += faltan.length;
  }
  console.log(aplicar ? `\nListo: ${nuevos} artículos creados.` : '\nSimulación: no se cambió nada. Para guardar: npx tsx prisma/seeds/blog-marcas.ts --aplicar');
}

main().catch((e) => { console.error(e.message ?? e); process.exitCode = 1; }).finally(() => prisma.$disconnect());
