/*
 * Textos del tutorial guiado, por ruta. `sel` es un selector CSS de lo que se resalta; `boton`, el texto de un botón o
 * pestaña. Si no se encuentra (p. ej. la lista está vacía o el rol no lo ve), el paso se muestra sin resaltar nada.
 * Al cambiar una pantalla, revisar aquí sus pasos. Pantalla nueva: agregar su entrada.
 */
export interface Paso { titulo: string; texto: string; sel?: string; boton?: string }

const marca: Paso = { titulo: 'Elige la marca', texto: 'Esta pantalla trabaja con una marca a la vez. Cambia aquí antes de revisar o crear algo.', sel: '[aria-label="Marca de esta pantalla"]' };
const titulo = (texto: string): Paso => ({ titulo: '¿Para qué sirve?', texto, sel: '.ax-page-head, main h1' });

export const TUTORIALES: Record<string, Paso[]> = {
  '/inicio': [
    { titulo: '{nombre}, este es tu Inicio', texto: 'Cada vez que entres verás aquí tus accesos rápidos, lo pendiente del día, las metas del mes y tus marcas.', sel: '.ax-page-head, main h1' },
    { titulo: 'Lo urgente primero', texto: 'Tareas y reuniones de hoy o vencidas, y oportunidades que se quedaron sin seguimiento.', sel: '#seguimiento' },
    { titulo: 'El menú', texto: 'Arriba lo de ventas (embudo, oportunidades, agenda), luego campañas y material de venta. En el celular se abre con el botón de arriba a la izquierda.', sel: '.ax-sidebar__nav' },
    { titulo: 'Avisos', texto: 'La campana te avisa cuando te asignan una oportunidad o se acerca una reunión.', sel: '.ax-notif__trigger' },
    { titulo: 'Ayuda en cada módulo', texto: 'Cada pantalla tiene su propio recorrido. Este botón lo repite cuando lo necesites.', sel: '[data-tutorial="abrir"]' },
    { titulo: '¡Todo listo, {nombre}!', texto: 'Empieza por el Embudo para ver tus oportunidades. ¡Buenas ventas!' },
  ],
  '/embudo': [
    titulo('Muestra tus oportunidades por etapa. Las solicitudes de la web entran solas en «Nuevo».'),
    { titulo: 'Tablero o lista', texto: 'Elige cómo verlo. En el tablero puedes arrastrar la tarjeta a otra etapa; también tiene un selector de etapa.', sel: '[aria-label="Vista"]' },
    { titulo: 'Nueva oportunidad', texto: 'Crea a mano la que te llegó por teléfono, visita o WhatsApp.', boton: 'Nueva oportunidad' },
    { titulo: 'Da seguimiento', texto: 'Abre una oportunidad para registrar llamadas, tareas y la próxima acción. Para marcarla como perdida se pide el motivo.' },
  ],
  '/oportunidades': [
    titulo('La lista completa de oportunidades, para buscar y filtrar.'),
    { titulo: 'Busca y filtra', texto: 'Por texto, estado, etapa, origen o responsable.', sel: '[aria-label="Buscar"]' },
    { titulo: 'Nueva oportunidad', texto: 'Se crea indicando a qué marca pertenece.', boton: 'Nueva oportunidad' },
    { titulo: 'Exportar', texto: 'Descarga en CSV lo que muestran los filtros.', boton: 'Exportar CSV' },
  ],
  '/empresas': [
    titulo('Tu cartera de clientes y prospectos, con sus sedes y contactos.'),
    marca,
    { titulo: 'Busca antes de crear', texto: 'Así evitas duplicados. Las solicitudes de la web se agregan solas por RUC y correo.', sel: '[aria-label="Buscar"]' },
    { titulo: 'La ficha', texto: 'Abre una empresa para ver sus contactos, sedes y oportunidades.' },
  ],
  '/cotizaciones': [
    titulo('Solicitudes de cotización que llegan desde cada servicio de la web.'),
    marca,
    { titulo: 'Filtra por estado', texto: 'Empieza por las pendientes.', sel: '[aria-label="Filtros"]' },
    { titulo: 'Gestionar', texto: 'Abre una solicitud, escribe la propuesta, el monto y la vigencia, y envíala por correo o WhatsApp. Cada envío queda en el historial.', sel: '[aria-label="Lista de cotizaciones"]' },
  ],
  '/presupuestos': [
    titulo('Presupuestos que arman los clientes mayoristas desde el carrito.'),
    marca,
    { titulo: 'Filtra por estado', texto: 'Empieza por los pendientes.', sel: '[aria-label="Filtros"]' },
    { titulo: 'Gestionar', texto: 'Abre uno para revisar productos y totales, cambiar su estado o reenviarlo por correo.', sel: '[aria-label="Lista de presupuestos"]' },
  ],
  '/agenda': [
    titulo('Tus pendientes: tareas y próximas acciones de las oportunidades.'),
    { titulo: 'Calendario', texto: 'Toca un día para ver solo lo de esa fecha.', sel: '[aria-label="Calendario"]' },
    { titulo: 'Pendientes', texto: 'Vencidas, de hoy y próximas. Marca «Hecha» al terminar.', sel: '[aria-label="Pendientes"]' },
    { titulo: 'Agregar a mano', texto: 'Además de lo que se llena solo, puedes añadir tus propias tareas.', boton: 'Agregar a la agenda' },
  ],
  '/reportes': [
    titulo('Cómo van las ventas y el embudo.'),
    { titulo: 'Periodo', texto: 'Elige cuántos meses quieres analizar.', sel: '[aria-label="Periodo"]' },
    { titulo: 'Resumen', texto: 'Puedes ver todas tus marcas o entrar al detalle de una.', sel: '[aria-label="Resumen de todas las marcas"], [aria-label="Resumen"]' },
    { titulo: 'Metas del mes', texto: 'En el detalle de una marca ves el avance. El administrador y el jefe comercial fijan las metas.', sel: '[aria-label="Mes de las metas"]' },
  ],
  '/landings': [
    titulo('Páginas de un producto o campaña para compartir con tus clientes.'),
    marca,
    { titulo: 'Nueva landing', texto: 'Parte de una plantilla, completa el contenido y revisa la vista previa en escritorio y móvil.', boton: 'Nueva landing' },
    { titulo: 'Publicación', texto: 'Cuando esté lista, envíala a revisión. El jefe comercial la aprueba o la devuelve con comentarios.', sel: '[aria-label="Landings"]' },
  ],
  '/mailing': [
    titulo('Arma correos a partir de plantillas.'),
    marca,
    { titulo: 'Edita y previsualiza', texto: 'Agrega bloques y productos, y mira cómo queda antes de enviarlo.' },
    { titulo: 'Aprobación', texto: 'Manda el correo a aprobación. Una vez aprobado, se envía copiándolo a Outlook.', boton: 'Mandar a aprobación' },
  ],
  '/revision': [
    titulo('Las landing pages que tu equipo envió para publicar.'),
    marca,
    { titulo: 'Revisa', texto: 'Abre la vista previa y luego aprueba para publicar, o devuélvela explicando qué corregir.' },
  ],
  '/recursos': [
    titulo('La biblioteca del equipo: presentaciones, plantillas, fichas y logos.'),
    { titulo: 'Encuentra el archivo', texto: 'Busca por nombre o filtra por marca y tipo de recurso.', sel: '[aria-label="Buscar recursos"]' },
    { titulo: 'Descarga o comparte', texto: 'Abre un recurso para verlo, descargarlo o compartirlo con tu cliente mediante un enlace que no pide cuenta.', sel: '[aria-label="Archivos"]' },
    { titulo: 'Sube material', texto: 'Comparte con el equipo lo que sirva para vender.', boton: 'Subir archivos' },
  ],
  '/presentaciones': [
    titulo('PowerPoint con tus datos, a partir de las plantillas de la marca.'),
    { titulo: 'Elige la plantilla', texto: 'Pulsa «Personalizar», revisa tus datos, agrega los del cliente y genera.', sel: '[aria-label="Plantillas"]' },
    { titulo: 'Guarda y comparte', texto: 'Las guardadas puedes descargarlas, enviar un enlace a tu cliente o mostrarlas al equipo.', sel: '[aria-label="Mis presentaciones"]' },
  ],
  '/folletos': [
    titulo('PDF que compartes con un enlace propio.'),
    marca,
    { titulo: 'Nuevo folleto', texto: 'Sube el PDF y revisa cómo lo verá el cliente.', boton: 'Nuevo folleto' },
    { titulo: 'Comparte', texto: 'Copia el enlace y envíalo por WhatsApp o correo. Si el folleto está inactivo, el enlace no abre.' },
  ],
  '/tarjetas': [
    titulo('Tu tarjeta de presentación digital, una por marca.'),
    marca,
    { titulo: 'Edítala', texto: 'Completa tus datos y estilo; la vista previa muestra cómo queda.', boton: 'Editar tarjeta' },
    { titulo: 'Compártela', texto: 'Copia tu enlace o descarga el código QR.', sel: '[aria-label="Tu enlace único"]' },
  ],
  '/comerciales': [
    titulo('Las cuentas de tu equipo comercial.'),
    { titulo: 'Nuevo comercial', texto: 'Invita por correo a un comercial. El super administrador además puede crear la cuenta con contraseña y elegir marcas y rol.', boton: 'Nuevo comercial' },
    { titulo: 'Gestiona cada cuenta', texto: 'Edita sus datos, desactiva a quien ya no esté o envíale un código para cambiar su contraseña. Si tiene otros roles, esos cambios los hace el administrador.', sel: '[aria-label="Equipo comercial"]' },
  ],
  '/perfil': [
    titulo('Completa tus datos para que tu equipo te identifique.'),
    { titulo: 'Tu foto', texto: 'Súbela en JPG o PNG; se recorta en cuadrado.', sel: '[aria-label="Foto de perfil"]' },
    { titulo: 'Tus datos', texto: 'Nombre, cargo, celular y DNI. No olvides guardar.', sel: '[aria-label="Mis datos"]' },
  ],
};
