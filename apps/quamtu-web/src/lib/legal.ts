/*
 * Textos legales del sitio (Perú): política de privacidad (Ley N.° 29733), términos y condiciones y política de cookies.
 * «## » = subtítulo; párrafos separados por una línea en blanco. {{titular}} y {{contacto}} se completan al mostrar.
 */
export const LEGAL_SLUGS = ['privacidad', 'terminos', 'cookies'] as const;
export type LegalSlug = (typeof LEGAL_SLUGS)[number];

const MARCA = 'Quamtu';

export const LEGAL: Record<LegalSlug, { titulo: string; texto: string }> = {
  privacidad: {
    titulo: 'Política de privacidad',
    texto: `Esta política informa cómo {{titular}} (en adelante, “${MARCA}”) trata los datos personales que recibe a través de este sitio web, formularios, correo electrónico, teléfono, WhatsApp, redes sociales y cualquier otro canal digital o presencial equivalente. Al enviarnos tus datos aceptas esta política.

## A quién va dirigida

A toda persona que visite el sitio, solicite una cotización o información, se comunique con nosotros o adquiera nuestros productos o servicios (los “Usuarios”). No se aplica a sitios web, productos o servicios de terceros a los que se pueda acceder desde este sitio.

## Qué información recopilamos

Datos personales: nombres y apellidos, documento de identidad (DNI) o RUC, correo electrónico, número de celular o teléfono, domicilio o dirección fiscal y, si corresponde, el nombre de tu empresa o entidad, además del detalle de lo que consultas.

Datos de navegación: dirección IP, navegador, páginas visitadas, página de origen y estadísticas anónimas de uso y tráfico del sitio.

Formularios (contacto, cotización, tickets de soporte y Libro de Reclamaciones): los datos que escribes se usan solo para atender tu solicitud, responderte y, en el caso del Libro de Reclamaciones, cumplir la normativa de protección al consumidor.

## Veracidad de los datos

La información que proporcionas debe ser verdadera, completa y exacta. Cada Usuario es responsable de su veracidad y vigencia. ${MARCA} puede verificarla con fuentes de acceso público cuando sea necesario para atender tu solicitud.

## Para qué la usamos

Usamos tus datos para responder tu solicitud: preparar y enviarte la cotización o la información que pediste, coordinar la venta, la entrega, la facturación, la garantía y el soporte, y contactarte sobre ese pedido. No vendemos tus datos ni los cedemos a terceros con fines comerciales; solo los compartimos cuando es indispensable para cumplir la entrega o una obligación legal.

## Banco de datos y consentimiento

De acuerdo con la Ley N.° 29733, Ley de Protección de Datos Personales, y su Reglamento (Decreto Supremo N.° 016-2024-JUS), tus datos se incorporarán a un banco de datos de titularidad de ${MARCA} una vez que nos des tu consentimiento al enviarlos.

## Por cuánto tiempo los conservamos

Conservamos tus datos mientras sean necesarios para la finalidad para la que fueron recabados, incluso después de terminada la relación comercial, salvo que solicites su cancelación o supresión, y respetando los plazos que exijan las normas tributarias y de protección al consumidor.

## Tus derechos

Puedes ejercer tus derechos de acceso, rectificación, cancelación y oposición (ARCO) comunicándote {{contacto}}, con tu nombre completo, documento de identidad y el derecho que deseas ejercer. También puedes acudir a la Autoridad Nacional de Protección de Datos Personales si consideras que tus derechos no fueron atendidos.`,
  },
  terminos: {
    titulo: 'Términos y condiciones',
    texto: `Estos términos regulan el uso del sitio web www.quamtu.com (el “Sitio”), operado por {{titular}} (“${MARCA}”), y la relación comercial con quienes solicitan cotizaciones o compran a través del Sitio y de nuestros canales de atención.

## Aceptación

Al acceder, navegar o utilizar el Sitio, el Usuario declara haber leído y aceptado estos términos. Si no está de acuerdo, debe dejar de usarlo. ${MARCA} puede actualizar estos términos en cualquier momento publicando la nueva versión en esta página; el uso posterior del Sitio implica su aceptación.

## Cotizaciones y compras

Ofrecemos equipos de cómputo armados a medida (estaciones de trabajo, servidores y configuraciones especiales) para empresas, instituciones y profesionales, con venta directa y en procesos de contratación pública. Una cotización es una propuesta informativa y no obliga a ninguna de las partes hasta que el cliente la acepte por escrito o emita su orden de compra y ${MARCA} la confirme.

Cada cotización indica su vigencia, la disponibilidad y si los precios incluyen o no el IGV. Pasada la vigencia, los precios y el stock pueden variar. Los precios y la información publicados en el Sitio son referenciales; la información válida es la de la cotización.

## Facturación

Emitimos comprobantes de pago electrónicos. Para facturas, el cliente debe indicar su razón social, RUC y dirección fiscal.

## Entregas

Los plazos, el lugar y el costo de entrega son los indicados en cada cotización u orden de compra. Los plazos son referenciales y pueden verse afectados por la disponibilidad de los productos o del transporte.

## Garantía, cambios y devoluciones

Los productos cuentan con la garantía indicada en la cotización o la ficha del producto. La garantía no cubre daños por mal uso, manipulación, instalación o almacenamiento indebido, ni el desgaste normal. Si un producto llega dañado, con falla o distinto a lo solicitado, repórtalo lo antes posible {{contacto}}: se repone, se repara o se devuelve el monto pagado, según corresponda conforme al Código de Protección y Defensa del Consumidor (Ley N.° 29571).

## Disponibilidad del Sitio

${MARCA} no garantiza la disponibilidad ni el funcionamiento ininterrumpido del Sitio, que puede verse afectado por fallas técnicas, de internet o de proveedores, ni que la información publicada esté libre de errores tipográficos o desactualizaciones.

## Obligaciones del Usuario

El Usuario se compromete a usar el Sitio conforme a la ley y a estos términos. Está prohibido usar datos falsos, vulnerar la seguridad del Sitio, intentar acceder a información no destinada al Usuario, introducir programas dañinos o interrumpir el servicio.

## Propiedad intelectual

El diseño, textos, imágenes, logotipos, marcas y demás contenidos del Sitio pertenecen a ${MARCA} o a sus titulares y están protegidos por las leyes del Perú. No pueden reproducirse sin autorización. Las marcas de terceros pertenecen a sus respectivos titulares.

## Libro de Reclamaciones

Conforme a la Ley N.° 29571, ponemos a tu disposición un Libro de Reclamaciones virtual en este Sitio. Respondemos en un plazo máximo de 15 días hábiles.

## Ley aplicable

Estos términos se rigen por las leyes de la República del Perú.`,
  },
  cookies: {
    titulo: 'Política de cookies',
    texto: `Esta política explica qué datos guarda este sitio en tu navegador y para qué, conforme a la Ley N.° 29733, Ley de Protección de Datos Personales, y su Reglamento.

## Qué son las cookies

Las cookies y el almacenamiento local son pequeños archivos o datos que un sitio web guarda en tu navegador para recordar información entre una visita y otra.

## Qué usamos

Usamos únicamente almacenamiento necesario para que el sitio funcione, como recordar el tema de color (claro u oscuro) que elegiste. No usamos cookies de publicidad ni herramientas que te sigan en otros sitios. Contamos las visitas de forma anónima, sin cookies.

## Contenido de terceros

Algunas secciones enlazan o incrustan servicios externos, como WhatsApp, mapas de Google o videos de YouTube. Al usarlos, esos proveedores pueden guardar sus propias cookies según sus políticas de privacidad.

## Cómo controlarlas

Puedes borrar o bloquear las cookies y el almacenamiento local desde la configuración de tu navegador. Si lo haces, algunas funciones del sitio pueden dejar de recordar tus preferencias.

## Contacto

Si tienes dudas sobre esta política, comunícate {{contacto}}.`,
  },
};

/** Párrafos del texto ("## " = subtítulo). */
export const parrafosDe = (texto: string) => texto.split(/\n\s*\n/).map((p) => p.trim()).filter(Boolean);

/** Completa {{titular}} y {{contacto}}. */
export const rellenar = (texto: string, titular: string, contacto: string) => texto.replaceAll('{{titular}}', titular).replaceAll('{{contacto}}', contacto);
