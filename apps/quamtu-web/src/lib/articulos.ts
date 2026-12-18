/*
 * Artículos del blog de Quamtu escritos en código. La web es estática: si al compilar la API no responde o aún no hay
 * artículos publicados en el dashboard, el blog usa estos (ver lib/blog.ts). Los mismos textos se cargan en el
 * dashboard con apps/api/prisma/seeds/blog-marcas.ts del HUB, y desde ahí se editan; lo publicado allí manda.
 */
export type ArticuloLocal = { titulo: string; slug: string; resumen: string; portadaUrl: string; categoria: string; etiquetas: string[]; contenido: string };

export const ARTICULOS_LOCALES: ArticuloLocal[] = [
  {
    titulo: 'PC completa o armada por piezas: por qué las empresas eligen equipos integrados',
    slug: 'pc-completa-o-armada-por-piezas-equipos-integrados',
    resumen: 'Comprar componentes sueltos parece flexible, pero en una organización suma riesgos de compatibilidad, garantía y soporte. Así funciona un equipo integrado.',
    portadaUrl: 'https://prod-pc-cdn.azureedge.net/contproveedor/Imagenes/Productos/1731737-20240818-024529.jpg',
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

[Conoce nuestros equipos](/catalogo) o [solicita tu cotización](/cotizar).`,
  },
  {
    titulo: 'Workstations para ingeniería y diseño: cómo dimensionar la configuración',
    slug: 'workstations-para-ingenieria-y-diseno',
    resumen: 'Modelado 3D, CAD, render y simulación exigen más que una PC de oficina. Cómo equilibrar procesador, memoria, gráfica y almacenamiento.',
    portadaUrl: 'https://prod-pc-cdn.azureedge.net/contproveedor/Imagenes/Productos/1731736-20240818-024134.jpg',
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
    portadaUrl: 'https://prod-pc-cdn.azureedge.net/contproveedor/Imagenes/Productos/1731740-20240818-025123.jpg',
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
    portadaUrl: 'https://prod-pc-cdn.azureedge.net/contproveedor/Imagenes/Productos/1624166-20240712-163723.jpg',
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
    portadaUrl: 'https://prod-pc-cdn.azureedge.net/contproveedor/Imagenes/Productos/1622365-20240711-110700.jpg',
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
    portadaUrl: 'https://prod-pc-cdn.azureedge.net/contproveedor/Imagenes/Productos/1622270-20240711-100217.jpg',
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
];
