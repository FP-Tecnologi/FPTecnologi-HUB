/* Compliance de FP Tecnologi & System: texto de fptecnologi.com/compliance-microsoft (2026-10-09). */
export type SeccionCompliance = { id: string; titulo: string; parrafos?: string[]; subsecciones?: { titulo: string; texto: string }[] };

/** Documentos descargables por defecto; se reemplazan desde el dashboard (Web informativa → Compliance). */
export const COMPLIANCE_DOCS = [
  { titulo: 'Manual de procesos (propuestas comerciales al sector público)', archivo: '/compliance/manual-propuestas-sector-publico.pdf' },
  { titulo: 'Código de conducta de proveedores 2024', archivo: '/compliance/codigo-conducta-proveedores-2024.pdf' },
];

export const COMPLIANCE: SeccionCompliance[] = [
  {
    id: 'introduccion',
    titulo: 'Introducción',
    parrafos: [
      'FP TECNOLOGI & SYSTEM SAC desarrolla los procedimientos y buenas prácticas para identificar los riesgos de cumplimiento derivados de las obligaciones legales externas e internas que la afectan, y que permiten establecer las medidas o mecanismos internos de prevención, gestión, control y respuesta frente a dichos riesgos.',
      'En otras palabras, nuestro sistema de Compliance Empresarial adopta una organización para prevenir la comisión de delitos o infracciones dentro de la empresa, por sus empleados o directivos: en cierto sentido, una auditoría continua de los procesos y procedimientos.',
    ],
  },
  {
    id: 'normas-de-conducta',
    titulo: 'Normas de conducta empresarial',
    parrafos: [
      'Las Normas de Conducta Empresarial de FP Tecnologi & System resumen los principios éticos y las prácticas empresariales que guían nuestra toma de decisiones y actividades comerciales, con orientación sobre cómo actuar en situaciones que involucren prácticas empresariales o dilemas éticos.',
    ],
    subsecciones: [
      { titulo: 'Obsequios y entretenimiento', texto: 'Promovemos el buen juicio, la discreción y la moderación al dar o recibir obsequios o atenciones. Cualquier obsequio o atención, dado o recibido, debe cumplir la ley, no violar las políticas del donante ni del receptor, y ser coherente con las leyes de la Constitución del Perú. No solicitamos obsequios, entretenimiento ni favores de ningún valor a personas o empresas con las que tenemos o podríamos tener relaciones comerciales, ni actuamos de modo que un proveedor o cliente se sienta obligado a ofrecerlos.' },
      { titulo: 'Uso de activos de la empresa', texto: 'Los empleados deben usar los activos de la empresa, como computadoras, teléfonos y vehículos, de manera responsable y solo para fines comerciales.' },
      { titulo: 'No discriminación', texto: 'Ofrecemos igualdad de oportunidades y no discriminamos por motivos de raza, religión, origen nacional, sexo, edad o discapacidad.' },
      { titulo: 'Conflictos de interés', texto: 'Los empleados deben evitar situaciones que generen o puedan generar un conflicto entre sus intereses personales y los de la empresa, por ejemplo cuando un empleado o un familiar directo tiene un interés financiero o personal en una empresa con la que hacemos negocios. Ante un posible conflicto, deben informarlo a su supervisor o a Recursos Humanos.' },
      { titulo: 'Cumplimiento de la ley', texto: 'Cumplimos todas las leyes y regulaciones aplicables en los países donde operamos y esperamos lo mismo de nuestros empleados. El incumplimiento puede resultar en acciones disciplinarias, incluyendo el despido.' },
      { titulo: 'Confidencialidad', texto: 'Los empleados deben proteger la información confidencial de la empresa: datos financieros, planes de marketing, información sobre productos y tecnología, y datos de clientes.' },
    ],
  },
  {
    id: 'denuncia',
    titulo: 'Denuncia de irregularidades',
    parrafos: ['Los empleados que tengan conocimiento de alguna violación de las Normas de Conducta Empresarial deben informarlo a su supervisor, jefe inmediato o al departamento de Recursos Humanos.'],
  },
  {
    id: 'etica',
    titulo: 'Compromiso con la ética',
    parrafos: [
      'Estamos comprometidos con los más altos estándares éticos en todas nuestras operaciones. Esperamos que nuestros empleados actúen con integridad, honestidad y responsabilidad en todo momento.',
      'Fomentamos una cultura de ética y cumplimiento, donde la integridad, la honestidad y la transparencia son valores fundamentales. Actuar con ética no solo es lo correcto, también es esencial para el éxito a largo plazo de la empresa.',
    ],
  },
  {
    id: 'anticorrupcion',
    titulo: 'Política anticorrupción',
    parrafos: [
      'Mantenemos una política de cero tolerancia hacia la corrupción. Prohibimos terminantemente el soborno a funcionarios gubernamentales y el pago de comisiones ilegales de cualquier tipo, tanto con funcionarios públicos como con personas del sector privado.',
      'Nos comprometemos a observar las normas de conducta establecidas en la Ley de Contrataciones del Estado (Ley N° 30225) y su Reglamento, así como las leyes anticorrupción y de lavado de activos aplicables en el Perú.',
    ],
    subsecciones: [
      { titulo: 'Código de conducta', texto: 'Todos los empleados deben cumplir nuestro Código de Conducta, que incluye una sección específica sobre la lucha contra la corrupción.' },
      { titulo: 'Capacitación', texto: 'Brindamos capacitación periódica sobre la política anticorrupción y las leyes aplicables, con capacitación en línea y otros recursos.' },
      { titulo: 'Debida diligencia', texto: 'Realizamos la debida diligencia de nuestros socios comerciales para asegurar que comparten nuestro compromiso con la ética y la transparencia.' },
      { titulo: 'Canales de denuncia', texto: 'Contamos con canales de denuncia confidenciales para reportar cualquier sospecha de corrupción.' },
      { titulo: 'Investigación y medidas disciplinarias', texto: 'Investigamos cualquier denuncia de corrupción y tomamos las medidas disciplinarias correspondientes, que pueden incluir el despido.' },
      { titulo: 'Responsabilidad compartida y transparencia', texto: 'Todos somos responsables de mantener los más altos estándares éticos: empleados, socios comerciales y proveedores. Publicamos información sobre nuestras políticas anticorrupción y nuestros esfuerzos para combatirla.' },
    ],
  },
  {
    id: 'integracion',
    titulo: 'Integración del cumplimiento en nuestros procesos',
    subsecciones: [
      { titulo: '1. Compromiso de la gerencia', texto: 'La alta dirección demuestra su compromiso con comunicaciones internas sobre ética y cumplimiento, participación activa en las capacitaciones, decisiones que reflejan los valores éticos y supervisión constante del programa.' },
      { titulo: '2. Evaluación de riesgos', texto: 'Análisis periódicos de los riesgos de incumplimiento en cada área, medidas preventivas para mitigarlos, monitoreo constante de las actividades y registro de cualquier evento relacionado con soborno o corrupción.' },
      { titulo: '3. Capacitación y comunicación', texto: 'Capacitaciones presenciales y en línea, difusión de información por intranet, correo y otros canales, y comunicación constante con proveedores y socios sobre las expectativas de cumplimiento.' },
      { titulo: '4. Políticas y procedimientos', texto: 'Políticas claras y actualizadas que cubren todos los aspectos del programa, accesibles para todos los empleados, revisadas periódicamente e incluyen procedimientos para reportar incumplimientos.' },
      { titulo: '5. Supervisión y responsables', texto: 'Roles y responsabilidades específicos para cada empleado, mecanismos de supervisión y control, y comunicación a todo el personal de sus responsabilidades en materia de cumplimiento.' },
      { titulo: '6. Monitoreo, revisión y reporte', texto: 'Auditorías internas y externas, revisión de métricas de cumplimiento, reportes periódicos a la Junta Directiva y al Comité de Auditoría, y medidas correctivas ante cualquier incumplimiento.' },
    ],
  },
];

const BR = String.fromCharCode(10, 10);

/** Texto por defecto en markdown ("## Título" abre sección; "**Subtítulo.** texto" resalta el inicio del párrafo). */
export const COMPLIANCE_MD = COMPLIANCE.map((c) =>
  [`## ${c.titulo}`, ...(c.parrafos ?? []), ...(c.subsecciones ?? []).map((x) => `**${x.titulo}.** ${x.texto}`)].join(BR),
).join(BR);

/**
 * Cláusulas que Dell Technologies exige mostrar a sus partners (MCLA, Latinoamérica, español):
 * secciones 7.1, 7.2 y 7.3.C. Texto literal de su web; fijo en código para que el CMS no lo borre.
 */
export const DELL_TERMINOS = {
  url: 'https://www.delltechnologies.com/partner/es-pe/partner/terms-and-conditions.htm#LatesVersion',
  codigoConducta: 'https://www.delltechnologies.com/assetlink/doc/es-pe/dell-technologies-partner-code-of-conduct-es-mx-dl1kayc-original.pdf',
  clausulas: [
    {
      titulo: '7.1 Conducta comercial',
      parrafos: [
        'En todo momento, Usted realizará negocios en un sentido tal de reflejar de manera favorable los Productos, Servicios, buena fe y reputación de Dell Technologies. En sus compras, marketing y ventas de Productos y Servicios, aplicará sus mejores esfuerzos para llevar adelante el negocio de manera ética y evitar cualquier tipo de práctica comercial que pueda considerarse engañosa, confusa o, de algún otro modo, inadecuada. No realizará declaraciones falsas ni confusas en sus materiales de marketing o ventas. En conexión con las actividades relacionadas con estos Términos y condiciones, el Programa o la compra, el marketing, la venta o la distribución de Productos y Servicios, Usted deberá cumplir con sus obligaciones de conformidad con el Código de conducta de Partners de Dell Technologies y se regirá por los Términos y condiciones de cumplimiento.',
      ],
    },
    {
      titulo: '7.2 Leyes anticorrupción',
      parrafos: [
        '“Leyes anticorrupción” hace referencia a las leyes anticorrupción o antisoborno que se encuentran vigentes en aquellas jurisdicciones en las que Usted actúa o compra, comercializa, vende, distribuye u ofrece Productos o Servicios. De manera específica, las Leyes anticorrupción incluyen la Ley sobre Prácticas Corruptas en el Extranjero de los Estados Unidos de 1999. Las Leyes anticorrupción regulan sus compras, marketing, ventas y distribución de Productos y Servicios. Usted acepta cumplir con las Leyes anticorrupción. En conexión con estos Términos y condiciones o Términos de pedidos (según se definen en los Términos y condiciones específicos para Partners), Usted no iniciará ni participará en prácticas que violen las Leyes anticorrupción, ni permitirá que terceros lo hagan. Usted declara y garantiza que tanto Usted como sus directores, funcionarios o empleados −que posean autoridad para tomar decisiones en relación con estos Términos y condiciones, o Términos de pedidos− no son funcionarios del gobierno ni se los ha condenado por delitos relacionados con actos de soborno, corrupción, fraude o deshonestidad, o que, a su leal saber y entender, no han sido ni son sujetos de investigación, averiguaciones o procedimientos de cumplimiento por parte de un organismo gubernamental, administrativo o normativo en relación con cualquier tipo de ofensa o supuesta ofensa de conformidad con las Leyes anticorrupción.',
        'Usted (a) conservará, mientras rijan los acuerdos entre Usted y Dell Technologies, sus propios procedimientos y políticas anticorrupción, incluidos los procesos adecuados diseñados para garantizar que tanto Usted como los terceros con los que Usted interactúe en conexión con los Productos, Servicios, estos Términos y condiciones, el Contrato de reventa de productos o el Programa cumplan con las Leyes anticorrupción; (b) proporcionará una copia de dichas políticas y procedimientos a Dell Technologies conforme lo solicite; y (c) monitoreará y velará por el cumplimiento con dichas políticas y procedimientos según corresponda.',
        'Dell Technologies podrá, sin ningún tipo de responsabilidad frente a Usted, finalizar de inmediato estos Términos y condiciones, el Contrato de reventa de productos o los Términos de pedidos, o bien, suspender su ejecución en virtud del presente (incluida la retención del pago de incentivos) en caso que (1) Dell Technologies tenga motivos para creer que Usted ha incumplido con este párrafo o con el Código de conducta para Partners de Dell Technologies, o bien, que podría producirse un incumplimiento; o (2) Usted se niegue a proporcionar la información solicitada por Dell Technologies para corroborar su cumplimiento con este párrafo. Todo tipo de incentivo que Dell Technologies le haya pagado finalizará y se cancelará de manera automática, y Usted deberá reembolsar de inmediato dicho incentivo a Dell Technologies, en caso de haber incumplido con las Leyes anticorrupción en lo que respecta a una transacción para la cual se pagó el incentivo.',
      ],
    },
    {
      titulo: '7.3.C Aduanas, controles de exportación y cumplimiento con las sanciones',
      parrafos: [
        'Usted acepta que, en conexión con los Productos y Servicios que Dell Technologies le provee, y los productos o servicios que Usted le provee a Dell Technologies, no celebrará contratos ni, de algún otro modo, hará negocios con individuos, empresas, organizaciones u otras entidades que se encuentren o estén relacionadas con ciertos países o territorios (incluidos Corea del Norte, Cuba, Irán, Siria, Crimea y las llamadas República Popular de Donetsk y República Popular de Lohansk, aunque sin limitarse a ellos), que estén sujetos a sanciones por parte de los EE. UU. u otras sanciones gubernamentales o que, de algún otro modo, se encuentren identificados en una lista de partes denegadas, prohibidas, sancionadas o rechazadas, incluidas aquellas, aunque sin limitarse a ellas, que el gobierno de los EE. UU. imponga, administre o vele por su cumplimiento de manera ocasional a través de la Oficina de Control de Activos Extranjeros (en adelante, "OFAC" por sus siglas en inglés), el Buró de Industria y Seguridad (en adelante, "BIS" por sus siglas en inglés), el Departamento de Comercio de los EE. UU., el Departamento de Estado de los EE. UU., la Unión Europea, el Tesoro de Su Majestad del Reino Unido (denominados, en forma conjunta, las "Sanciones") sin haber obtenido en primer lugar la licencia u otro tipo de autorización gubernamental necesarias, o que, de alguna otra manera, podría ocasionar un incumplimiento con las Sanciones de su parte o de Dell Technologies.',
      ],
    },
  ],
};
