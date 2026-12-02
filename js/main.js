/* ==========================================================================
   TramiYa! · Sitio multipágina (MPA)
   JavaScript puro (ES6+), sin dependencias.

   Un solo archivo para todas las páginas: cada módulo comprueba que sus
   elementos existan antes de enlazar eventos, así no hay errores en consola.
   El estado se conserva entre páginas con sessionStorage y parámetros de URL.

   Contenido:
   1.  Utilidades
   2.  Datos (trámites, segmentos, ayuda, glosario, etapas)
   3.  Alertas (toasts)
   4.  Modal accesible (trámite / glosario / información)
   5.  Menú móvil y "Volver arriba"
   6.  Navegación entre páginas (goTo + mensajes pendientes)
   7.  index.html      · Hero, situaciones y orientación rápida
   8.  tramites.html   · Buscador y filtros en tiempo real
   9.  representar.html· Segmentos ("¿Para quién realizas el trámite?")
   10. guia.html       · Indicador de progreso y "Tu trámite"
   11. ayuda.html      · Soporte rápido y acordeón FAQ
   12. Inicialización
   ========================================================================== */

(() => {
  'use strict';

  /* ------------------------------------------------------------------
     1. UTILIDADES
     ------------------------------------------------------------------ */
  const $ = (sel, ctx = document) => ctx.querySelector(sel);
  const $$ = (sel, ctx = document) => [...ctx.querySelectorAll(sel)];

  /** Icono del sprite SVG definido en cada página */
  const icon = (id, cls = '') =>
    `<svg class="icon ${cls}" aria-hidden="true" focusable="false"><use href="#i-${id}"></use></svg>`;

  /** Normaliza texto: minúsculas y sin tildes (búsqueda tolerante) */
  const norm = (s) => String(s).toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');

  const STOPWORDS = new Set(['de', 'del', 'la', 'el', 'los', 'las', 'un', 'una', 'para', 'por', 'mi', 'que', 'como', 'quiero', 'necesito', 'en', 'y', 'o', 'a', 'con']);

  const mqMobile = window.matchMedia('(max-width: 768px)');
  const prefersReducedMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /** Desplaza suavemente hasta un elemento y, opcionalmente, le da foco */
  function scrollToEl(el, focusEl) {
    if (!el) return;
    el.scrollIntoView({ behavior: prefersReducedMotion() ? 'auto' : 'smooth', block: 'start' });
    if (focusEl) setTimeout(() => focusEl.focus({ preventScroll: true }), 450);
  }

  /** Estado compartido entre páginas (solo mientras la pestaña esté abierta) */
  const STORE_KEY = 'tramiya:v1';
  const FLASH_KEY = 'tramiya:flash';
  const store = {
    read() {
      try { return JSON.parse(sessionStorage.getItem(STORE_KEY)) || {}; } catch (_) { return {}; }
    },
    write(patch) {
      try { sessionStorage.setItem(STORE_KEY, JSON.stringify({ ...store.read(), ...patch })); } catch (_) { /* almacenamiento no disponible */ }
    }
  };

  /* ------------------------------------------------------------------
     2. DATOS
     (Contenido orientativo: no muestra costos ni plazos oficiales.)
     ------------------------------------------------------------------ */

  const ENTIDADES = {
    RENIEC: { nombre: 'Registro Nacional de Identificación y Estado Civil', url: 'https://www.gob.pe/reniec' },
    Migraciones: { nombre: 'Superintendencia Nacional de Migraciones', url: 'https://www.gob.pe/migraciones' },
    SUNARP: { nombre: 'Superintendencia Nacional de los Registros Públicos', url: 'https://www.gob.pe/sunarp' },
    PNP: { nombre: 'Policía Nacional del Perú', url: 'https://www.gob.pe/pnp' },
    UGEL: { nombre: 'Ministerio de Educación · UGEL', url: 'https://www.gob.pe/minedu' },
    SIS: { nombre: 'Seguro Integral de Salud', url: 'https://www.gob.pe/sis' }
  };

  const MODALIDAD = {
    virtual: { label: 'Virtual', icon: 'search' },
    presencial: { label: 'Presencial', icon: 'pin' },
    mixto: { label: 'Mixto', icon: 'list' }
  };

  const CATEGORIAS = {
    documentacion: 'Documentación personal',
    familia: 'Familia y cuidados',
    vivienda: 'Vivienda y servicios'
  };

  const TRAMITES = [
    {
      id: 'renovacion-dni', titulo: 'Renovación del Documento Nacional de Identidad',
      corto: 'Renovación del DNI', desc: 'Para actualizar tu DNI por vencimiento, deterioro o cambio de datos.',
      modalidad: 'presencial', etiquetas: ['Con cita'], org: 'RENIEC', cat: 'documentacion', para: ['mi', 'otra'],
      claves: 'renovar renovacion actualizar documento identidad dni vencido vencimiento deterioro cambio datos',
      requisitos: [
        ['DNI anterior', 'Consulta qué corresponde si no lo tienes o lo has perdido.'],
        ['Acta de nacimiento', 'Verifica si es necesaria para el cambio que deseas realizar.'],
        ['Recibo de servicios', 'Consulta si se requiere para acreditar tu domicilio.'],
        ['Datos personales actuales', 'Nombre completo, fecha de nacimiento y domicilio. No los ingreses aquí.']
      ]
    },
    {
      id: 'duplicado-dni', titulo: 'Duplicado de DNI',
      corto: 'Duplicado de DNI', desc: 'Si perdiste tu documento, te lo robaron o necesitas reemplazarlo.',
      modalidad: 'presencial', etiquetas: ['Con costo'], org: 'RENIEC', cat: 'documentacion', para: ['mi'],
      claves: 'duplicado perdi perdida robo robaron reemplazar documento dni copia',
      requisitos: [
        ['Datos de tu identificación', 'Ten a mano tu número de DNI o datos que la entidad pueda pedirte.'],
        ['Constancia o denuncia', 'Consulta si en caso de robo se solicita algún comprobante.'],
        ['Comprobante de pago', 'Consulta en RENIEC si aplica y cómo se realiza el pago oficial.']
      ]
    },
    {
      id: 'dni-extranjeros', titulo: 'DNI para personas extranjeras',
      corto: 'DNI para personas extranjeras', desc: 'Solicitud o renovación de documentación para residentes.',
      modalidad: 'mixto', etiquetas: ['Con cita'], org: 'RENIEC', cat: 'documentacion', para: ['mi'],
      claves: 'extranjero extranjera residente carnet extranjeria renovar renovacion documento dni',
      requisitos: [
        ['Documento de identidad del país de origen', 'Consulta cuál documento se acepta.'],
        ['Documento de residencia', 'Verifica qué calidad migratoria exige la entidad.'],
        ['Datos de contacto', 'La entidad puede solicitarlos para sus avisos oficiales.']
      ]
    },
    {
      id: 'acta-nacimiento', titulo: 'Acta de nacimiento',
      corto: 'Acta de nacimiento', desc: 'Para solicitar una copia de tu acta o la de un familiar.',
      modalidad: 'virtual', etiquetas: ['En línea'], org: 'RENIEC', cat: 'familia', para: ['mi', 'otra'],
      claves: 'acta nacimiento partida copia certificada solicitar certificado',
      requisitos: [
        ['Datos de la persona inscrita', 'Nombres, fecha y lugar de nacimiento tal como figuran en el registro.'],
        ['Tu identificación', 'Consulta cómo debes acreditar identidad en el canal oficial.'],
        ['Vínculo con la persona', 'Si es para un familiar, consulta si debes acreditar el vínculo.']
      ]
    },
    {
      id: 'dni-menor', titulo: 'DNI para un hijo o hija menor de edad',
      corto: 'DNI para menores de edad', desc: 'Orientación para madres, padres o tutores que gestionan el DNI de un menor.',
      modalidad: 'mixto', etiquetas: ['Con cita'], org: 'RENIEC', cat: 'familia', para: ['otra'],
      claves: 'menor hijo hija nino nina familiar tutor dni documento representar representante',
      requisitos: [
        ['Identificación de quien acompaña', 'Revisa el documento que solicita la entidad.'],
        ['Acta de nacimiento del menor', 'Consulta si corresponde para tu caso.'],
        ['Acreditación del vínculo', 'Consulta si corresponde y en qué formato.']
      ]
    },
    {
      id: 'pasaporte', titulo: 'Pasaporte electrónico',
      corto: 'Pasaporte electrónico', desc: 'Orientación para solicitar o renovar tu pasaporte.',
      modalidad: 'mixto', etiquetas: ['Con cita', 'Con costo'], org: 'Migraciones', cat: 'documentacion', para: ['mi'],
      claves: 'pasaporte viaje viajar renovar electronico migraciones documento',
      requisitos: [
        ['DNI vigente', 'Verifica que tu documento esté vigente.'],
        ['Pasaporte anterior', 'Si lo tienes, consulta si debes presentarlo.'],
        ['Comprobante de pago', 'Consulta en Migraciones cómo se realiza el pago oficial.']
      ]
    },
    {
      id: 'antecedentes', titulo: 'Certificado de antecedentes policiales',
      corto: 'Antecedentes policiales', desc: 'Para quienes necesitan este certificado para trabajo, estudios u otros fines.',
      modalidad: 'virtual', etiquetas: ['En línea'], org: 'PNP', cat: 'documentacion', para: ['mi'],
      claves: 'antecedentes policiales certificado trabajo empleo estudios policia constancia',
      requisitos: [
        ['DNI vigente', 'Ten a mano tu número de documento.'],
        ['Correo electrónico', 'La entidad puede solicitarlo para enviar avisos oficiales.'],
        ['Medio de pago', 'Consulta si el certificado tiene costo y cómo pagarlo en el canal oficial.']
      ]
    },
    {
      id: 'copia-literal', titulo: 'Copia literal de partida registral',
      corto: 'Copia literal de partida registral', desc: 'Para conocer la información registrada de un inmueble o de una persona jurídica.',
      modalidad: 'virtual', etiquetas: ['Con costo'], org: 'SUNARP', cat: 'vivienda', para: ['mi', 'otra'],
      claves: 'copia literal partida registral inmueble casa terreno propiedad vivienda sunarp registro domicilio',
      requisitos: [
        ['Datos del inmueble', 'Dirección o número de partida, si lo conoces.'],
        ['Datos del titular', 'Nombre o documento del propietario registrado.'],
        ['Medio de pago', 'Consulta el costo vigente en SUNARP.']
      ]
    },
    {
      id: 'cambio-domicilio', titulo: 'Cambio de domicilio en el DNI',
      corto: 'Cambio de domicilio en el DNI', desc: 'Para actualizar la dirección que figura en tu documento.',
      modalidad: 'presencial', etiquetas: ['Con cita'], org: 'RENIEC', cat: 'vivienda', para: ['mi'],
      claves: 'cambio domicilio direccion mudanza vivienda recibo servicios dni actualizar',
      requisitos: [
        ['Recibo de servicios', 'Consulta si se requiere para acreditar tu nuevo domicilio.'],
        ['DNI vigente', 'Verifica que tu documento esté vigente.'],
        ['Datos de tu nueva dirección', 'Tenlos a la mano para el canal oficial. No los ingreses aquí.']
      ]
    },
    {
      id: 'matricula-escolar', titulo: 'Matrícula escolar de un hijo o hija',
      corto: 'Matrícula escolar', desc: 'Orientación para madres, padres o tutores que matriculan a un menor.',
      modalidad: 'mixto', etiquetas: ['Con cita'], org: 'UGEL', cat: 'familia', para: ['otra'],
      claves: 'matricula escolar colegio hijo hija estudiante ugel educacion familiar inscripcion',
      requisitos: [
        ['DNI del estudiante', 'Consulta qué documento acepta la institución educativa.'],
        ['Constancias académicas', 'Consulta si corresponden según el grado o nivel.'],
        ['Identificación de quien matricula', 'Revisa si necesitas acreditar tu vínculo.']
      ]
    },
    {
      id: 'afiliacion-sis', titulo: 'Afiliación al Seguro Integral de Salud (SIS)',
      corto: 'Afiliación al SIS', desc: 'Para conocer cómo afiliarte tú o un familiar al seguro público de salud.',
      modalidad: 'mixto', etiquetas: [], org: 'SIS', cat: 'familia', para: ['mi', 'otra'],
      claves: 'sis seguro salud afiliacion afiliarse hospital posta familia cuidados',
      requisitos: [
        ['DNI de la persona a afiliar', 'Verifica que el documento esté vigente.'],
        ['Datos de contacto', 'La entidad puede solicitarlos para sus avisos oficiales.'],
        ['Establecimiento de salud', 'Consulta cuál te corresponde.']
      ]
    }
  ];

  /** Pasos genéricos (iguales para todos los trámites: guía orientativa) */
  const pasosDe = (t) => [
    ['Prepárate', 'Revisa los requisitos y reúne lo que la entidad indique.'],
    ['Ve a la entidad', `Ingresa al portal de ${t.org} o al canal que ellos indiquen.`],
    ['Consulta allí', 'Verifica modalidad, costos, plazos y citas vigentes en la entidad.'],
    ['Revisa el resultado', 'Sigue la confirmación oficial; TramiYa! no emite constancias.']
  ];

  const SEGMENTOS = {
    primera: {
      titulo: 'Empieza con calma, paso a paso',
      intro: 'Si nunca has hecho un trámite, lo importante es saber qué buscar, dónde hacerlo y qué preparar.',
      consejos: [
        'Busca el trámite por su nombre o cuéntanos con tus palabras qué necesitas.',
        'Revisa la lista de requisitos y marca lo que ya tienes.',
        'Si no entiendes una palabra, toca el término subrayado, por ejemplo <button class="term" type="button" data-term="expediente">expediente</button> o <button class="term" type="button" data-term="cita">cita</button>.',
        'Continúa en el canal oficial de la entidad: ahí se presenta el trámite.'
      ],
      sugeridos: ['renovacion-dni', 'acta-nacimiento', 'afiliacion-sis'],
      filtro: { para: 'todos' },
      cta: 'Ver todos los trámites'
    },
    mi: {
      titulo: 'Prepara tu trámite personal',
      intro: 'Para trámites que realizas tú mismo, ten claro qué documentos revisar y cómo <button class="term" type="button" data-term="acreditar">acreditar tu identidad</button>.',
      consejos: [
        'Confirma si el trámite es virtual, presencial o mixto antes de salir de casa.',
        'Revisa si necesitas una <button class="term" type="button" data-term="cita">cita</button> y cómo reservarla en la entidad.',
        'Ten a la mano tus datos, pero no los ingreses en TramiYa!.',
        'Guarda solo las constancias que emita la entidad.'
      ],
      sugeridos: ['renovacion-dni', 'duplicado-dni', 'pasaporte', 'antecedentes'],
      filtro: { para: 'mi' },
      cta: 'Ver trámites para mí'
    },
    familiar: {
      titulo: 'Orientación para ayudar a un familiar',
      intro: 'Cuando realizas un trámite por otra persona, la entidad puede pedirte acreditar tu vínculo o una <button class="term" type="button" data-term="autorizacion">autorización</button>.',
      consejos: [
        'Consulta con la entidad si puedes actuar como <button class="term" type="button" data-term="representante">representante</button>.',
        'Identifica si tu familiar es menor de edad o persona adulta: las condiciones cambian.',
        'Marca en el checklist los documentos que debes revisar de tu familiar.',
        'Presenta los documentos solo donde indique la entidad.'
      ],
      sugeridos: ['dni-menor', 'matricula-escolar', 'acta-nacimiento'],
      filtro: { para: 'otra' },
      cta: 'Ver trámites para un familiar',
      aviso: 'No ingreses datos de tu familiar en TramiYa!. Esta guía no registra un representante ni acredita un vínculo o autorización.'
    }
  };

  const AYUDA = [
    {
      id: 'faltante', titulo: 'Documento faltante', pill: 'Consulta alternativas con la entidad',
      pasos: [
        ['Prepara tu consulta', 'Identifica el documento que te falta y pregunta qué alternativas oficiales existen. No asumas que otro documento será aceptado.'],
        ['Confirma el siguiente paso con la entidad', 'Consulta las alternativas, los plazos y el canal de atención. TramiYa! no autoriza excepciones ni envía tu consulta.']
      ]
    },
    {
      id: 'dato', titulo: 'No encuentro un dato', pill: 'Revisa tus documentos oficiales',
      pasos: [
        ['Revisa tus documentos', 'Busca el dato en los documentos que ya tienes (por ejemplo, tu DNI o tus constancias). No inventes ni estimes datos.'],
        ['Pregunta a la entidad', 'Si no lo encuentras, consulta en el canal oficial cómo obtener o verificar ese dato.']
      ]
    },
    {
      id: 'contradice', titulo: 'La información se contradice', pill: 'Confía en la fuente oficial',
      pasos: [
        ['Compara con la fuente oficial', 'Si una página, una persona o esta guía dicen algo distinto a la entidad, prevalece lo que indica la entidad.'],
        ['Confirma en el canal oficial', 'Consulta requisitos, costos y vigencia directamente en el portal o la atención de la entidad.']
      ]
    },
    {
      id: 'derivaron', titulo: 'Me derivaron a otra área', pill: 'Toma nota de la indicación',
      pasos: [
        ['Anota qué te indicaron', 'Escribe el nombre del área, el canal y lo que te pidieron llevar.'],
        ['Verifica el canal', 'Confirma en el portal oficial dónde se atiende ese servicio y si necesitas una nueva cita.']
      ]
    }
  ];

  const GLOSARIO = {
    acreditar: { t: 'Acreditar identidad', d: 'Demostrar quién eres mediante un documento válido o la verificación de tus datos personales por la entidad oficial.', e: 'Mostrar tu DNI vigente al ser atendido.' },
    representante: { t: 'Representante', d: 'Persona que realiza un trámite en nombre de otra. La entidad decide qué debe presentar para ser aceptada como tal.', e: 'Una madre que gestiona el trámite de su hijo menor de edad.' },
    autorizacion: { t: 'Autorización', d: 'Permiso formal para que otra persona actúe por ti. No todos los trámites la exigen; depende de la entidad.', e: 'Un documento que permite a un familiar recoger tu DNI.' },
    cita: { t: 'Cita', d: 'Fecha y hora que reservas en la entidad para ser atendido. TramiYa! no reserva citas: se hacen en el canal oficial.', e: 'Reservar turno en el portal para acudir a una agencia.' },
    expediente: { t: 'Expediente', d: 'Conjunto de documentos y registros de un trámite. La entidad es la única que lo gestiona y puede informar su estado.', e: 'Número que te da la entidad al presentar tu solicitud.' },
    constancia: { t: 'Constancia', d: 'Documento que emite la entidad para dejar registro de que hiciste un trámite o de su resultado. TramiYa! no emite constancias.', e: 'Comprobante de que iniciaste una solicitud.' },
    partida: { t: 'Partida registral', d: 'Ficha donde el registro público anota la información de un bien (como una casa) o de una persona jurídica.', e: 'La partida de un departamento inscrito en SUNARP.' },
    modalidad: { t: 'Modalidad', d: 'Cómo se realiza el trámite: virtual (por internet), presencial (acudiendo a una oficina) o mixto (una parte en línea y otra en persona).', e: 'Pedir la cita en línea y recoger el documento en la agencia.' }
  };

  const ETAPAS = [
    {
      nombre: 'Prepararte', titulo: 'Entiende y reúne lo necesario',
      texto: 'Identifica el trámite, entiende los términos y revisa qué documentos y datos te pedirán.',
      puntos: ['Busca el trámite que necesitas.', 'Revisa los requisitos en lenguaje sencillo.', 'Marca tu checklist personal.']
    },
    {
      nombre: 'Ir a la entidad', titulo: 'Continúa en el canal oficial',
      texto: 'La solicitud se presenta únicamente en la entidad. Te mostramos a dónde ir, sin salir con datos de TramiYa!.',
      puntos: ['Usa el botón “Ir al portal” (abre otra pestaña).', 'Confirma modalidad y si necesitas cita.', 'Entrega documentos solo en la entidad.']
    },
    {
      nombre: 'Consultar allí', titulo: 'Consulta costos, plazos y estado',
      texto: 'Los plazos, costos y la validación dependen de la entidad. Consulta el estado en su canal oficial.',
      puntos: ['Guarda el comprobante que te dé la entidad.', 'Consulta el estado con ese comprobante.', 'Ante un problema, revisa el soporte rápido.']
    },
    {
      nombre: 'Revisar el resultado', titulo: 'Sigue la confirmación oficial',
      texto: 'Cuando la entidad confirme el resultado, revisa las indicaciones de entrega y conserva tu documentación.',
      puntos: ['Verifica lugar y requisitos de recojo.', 'Revisa que los datos sean correctos.', 'Conserva la documentación oficial.']
    }
  ];

  const INFO = {
    accesibilidad: {
      t: 'Accesibilidad', lead: 'TramiYa! está diseñado para que todas las personas puedan usarlo.',
      items: ['Navegación completa con teclado y foco visible.', 'Contraste de color adecuado (WCAG 2.1 AA) y estados con texto e icono, no solo color.', 'Compatible con lectores de pantalla mediante etiquetas ARIA.', 'Respeta la preferencia de “reducir movimiento” de tu dispositivo.']
    },
    privacidad: {
      t: 'Privacidad', lead: 'TramiYa! no recopila datos personales.',
      items: ['No pedimos documentos, números de identidad ni datos de tus familiares.', 'Las marcas de los checklists se conservan solo en esta pestaña del navegador mientras esté abierta; no se envían a ningún servidor.', 'Los enlaces oficiales se abren en una nueva pestaña; lo que ingreses allí lo gestiona la entidad.']
    }
  };

  /** Checklists por trámite: se conservan entre páginas con sessionStorage (solo en esta pestaña) */
  const checks = new Map(Object.entries(store.read().checks || {}).map(([id, arr]) => [id, new Set(arr)]));
  const saveChecks = () => store.write({ checks: Object.fromEntries([...checks].map(([id, set]) => [id, [...set]])) });

  /* ------------------------------------------------------------------
     3. ALERTAS (toasts)
     ------------------------------------------------------------------ */
  const toastBox = $('#toasts');
  const TOAST_ICON = { success: 'check-circle', warning: 'alert', info: 'info', error: 'alert' };
  const TOAST_LABEL = { success: 'Éxito', warning: 'Atención', info: 'Información', error: 'Error' };

  function toast(type, title, msg = '', ms = 5000) {
    const el = document.createElement('div');
    el.className = `toast toast--${type}`;
    el.innerHTML = `
      ${icon(TOAST_ICON[type], 'toast__icon')}
      <div class="toast__body"><strong><span class="sr-only">${TOAST_LABEL[type]}: </span></strong><span></span></div>
      <button class="toast__close" type="button" aria-label="Cerrar mensaje">${icon('close')}</button>`;
    el.querySelector('strong').append(title);
    el.querySelector('.toast__body > span').textContent = msg;
    const close = () => el.remove();
    el.querySelector('.toast__close').addEventListener('click', close);
    toastBox.append(el);
    while (toastBox.children.length > 3) toastBox.firstElementChild.remove();
    if (ms) setTimeout(close, ms);
  }

  /* ------------------------------------------------------------------
     4. MODAL ACCESIBLE
     ------------------------------------------------------------------ */
  const modal = $('#modal');
  const modalDialog = $('.modal__dialog', modal);
  const modalContent = $('#modal-content');
  let lastFocused = null;

  const FOCUSABLE = 'a[href], button:not([disabled]), input:not([disabled]), select, textarea, [tabindex]:not([tabindex="-1"])';

  function openModal(html) {
    lastFocused = document.activeElement;
    modalContent.innerHTML = html;
    modal.hidden = false;
    document.body.classList.add('modal-open');
    modalDialog.scrollTop = 0;
    modalDialog.focus();
  }

  function closeModal() {
    if (modal.hidden) return;
    modal.hidden = true;
    document.body.classList.remove('modal-open');
    modalContent.innerHTML = '';
    if (lastFocused && document.contains(lastFocused)) lastFocused.focus();
  }

  modal.addEventListener('click', (e) => { if (e.target.closest('[data-close]')) closeModal(); });

  document.addEventListener('keydown', (e) => {
    if (modal.hidden) return;
    if (e.key === 'Escape') { e.preventDefault(); closeModal(); return; }
    if (e.key === 'Tab') {                       // Trampa de foco dentro del diálogo
      const items = $$(FOCUSABLE, modalDialog).filter((el) => el.offsetParent !== null);
      if (!items.length) return;
      const first = items[0], last = items[items.length - 1];
      if (e.shiftKey && (document.activeElement === first || document.activeElement === modalDialog)) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
    }
  });

  const externalLink = (url, text, cls = 'btn btn-primary') =>
    `<a class="${cls}" href="${url}" target="_blank" rel="noopener noreferrer">${text} ${icon('external')}<span class="sr-only">(se abre en una nueva pestaña)</span></a>`;

  /** Barra superior del modal (visible solo en móvil, con botón Volver) */
  const modalBar = (title) => `
    <div class="modal__bar">
      <button class="modal__back" type="button" data-close aria-label="Volver">${icon('arrow-left')}</button>
      <span class="modal__bar-title">${title}</span>
      <span class="modal__bar-spacer" aria-hidden="true"></span>
    </div>`;

  /** Sección de acordeón dentro del modal */
  const macc = (id, title, open, body) => `
    <div class="macc__item">
      <h3><button class="macc__btn" type="button" id="${id}-btn" aria-expanded="${open}" aria-controls="${id}">
        <span>${title}</span><span class="macc__mark" aria-hidden="true">${icon('plus', 'i-off')}${icon('close', 'i-on')}</span>
      </button></h3>
      <div class="macc__panel" id="${id}" role="region" aria-labelledby="${id}-btn" ${open ? '' : 'hidden'}>${body}</div>
    </div>`;

  modalContent.addEventListener('click', (e) => {
    const b = e.target.closest('.macc__btn');
    if (!b) return;
    const open = b.getAttribute('aria-expanded') === 'true';
    b.setAttribute('aria-expanded', String(!open));
    document.getElementById(b.getAttribute('aria-controls')).hidden = open;
  });

  /** Modal de guía de trámite: requisitos con checkboxes + pasos + fuente */
  function openTramite(id) {
    const t = TRAMITES.find((x) => x.id === id);
    if (!t) return;
    store.write({ tramite: id });
    renderMyTramite();
    const ent = ENTIDADES[t.org];
    if (!checks.has(id)) checks.set(id, new Set());
    const done = checks.get(id);
    const wide = !mqMobile.matches;           // en escritorio todo abierto; en móvil solo Requisitos

    const quien = t.para.length === 2 ? 'Tú o un familiar' : t.para[0] === 'mi' ? 'Titular (tú mismo)' : 'Un familiar o representante';
    const modalidad = [MODALIDAD[t.modalidad].label, ...t.etiquetas].join(' · ');
    const badges = [`<span class="badge">${icon(MODALIDAD[t.modalidad].icon)}${MODALIDAD[t.modalidad].label}</span>`]
      .concat(t.etiquetas.map((e) => `<span class="badge">${e}</span>`)).join('');

    const reqBody = `
      <div class="progress" id="progress">
        <div class="progress__label"><span>Tu avance</span><span id="progress-text" aria-live="polite"></span></div>
        <div class="progress__track" role="progressbar" aria-label="Avance del checklist" aria-valuemin="0" aria-valuemax="${t.requisitos.length}" aria-valuenow="0"><div class="progress__bar" id="progress-bar"></div></div>
      </div>
      <div class="checklist">
        ${t.requisitos.map(([titulo, det], i) => `
          <label class="check">
            <input type="checkbox" data-i="${i}" ${done.has(i) ? 'checked' : ''}>
            <span><strong>${titulo}</strong><small>${det}</small></span>
          </label>`).join('')}
      </div>
      <p class="muted" style="font-size:var(--fs-aux);margin-top:10px">Las marcas se conservan solo en esta pestaña mientras esté abierta; no se envían a la entidad.</p>`;

    const pasosBody = `<ol class="steps-list">${pasosDe(t).map(([a, b]) => `<li><div><strong>${a}</strong><span>${b}</span></div></li>`).join('')}</ol>`;
    const fuenteBody = `<p class="modal__source" style="margin:0"><strong>${ent.nombre}</strong><br><a href="${ent.url}" target="_blank" rel="noopener noreferrer">${ent.url.replace('https://', '')}<span class="sr-only"> (se abre en una nueva pestaña)</span></a></p>`;

    openModal(`
      ${modalBar('Información del trámite')}
      <div class="modal__body">
        <p class="modal__status"><span class="pill pill--green">${icon('check')} Guía orientativa</span></p>
        <p class="modal__eyebrow">${ent.nombre}</p>
        <h2 class="modal__title" id="modal-title">${t.corto}</h2>
        <p class="modal__lead">${t.desc}</p>

        <ul class="card infocard">
          <li>${icon('user')}<span><strong>¿Quién puede hacerlo?</strong><span>${quien}</span></span></li>
          <li>${icon('doc')}<span><strong>Fuente oficial</strong><span>${t.org}</span></span></li>
          <li>${icon('pin')}<span><strong>Modalidad</strong><span>${modalidad}</span></span></li>
        </ul>

        <div class="macc">
          ${macc('m-req', 'Requisitos que debes revisar', true, reqBody)}
          ${macc('m-pasos', 'Pasos orientativos', wide, pasosBody)}
          ${macc('m-fuente', 'Fuente de esta información', wide, fuenteBody)}
        </div>

        <div class="alert alert--info" role="note">
          ${icon('help')}
          <span><strong>TramiYa! solo brinda orientación.</strong> La solicitud se realiza y valida exclusivamente ante la entidad oficial. Verifica requisitos, costos y vigencia en ${t.org}.</span>
        </div>

        <div class="modal__foot">
          ${externalLink(ent.url, `Ir al portal de ${t.org}`)}
          <button class="btn btn-outline" type="button" data-close>Cerrar</button>
        </div>
      </div>`);

    const total = t.requisitos.length;
    const progress = $('#progress', modal);
    const bar = $('#progress-bar', modal);
    const text = $('#progress-text', modal);
    const track = $('.progress__track', modal);

    const update = (announce) => {
      const n = done.size;
      bar.style.width = `${(n / total) * 100}%`;
      text.textContent = n === total ? `${n} de ${total} · ¡Listo!` : `${n} de ${total} revisados`;
      track.setAttribute('aria-valuenow', n);
      progress.classList.toggle('is-done', n === total);
      if (announce && n === total) toast('success', '¡Checklist completo!', `Revisaste todo lo de “${t.corto}”. Ahora continúa en ${t.org}.`);
    };
    update(false);

    $$('.check input', modal).forEach((cb) =>
      cb.addEventListener('change', () => {
        const i = Number(cb.dataset.i);
        cb.checked ? done.add(i) : done.delete(i);
        saveChecks();
        renderMyTramite();
        update(true);
      }));
  }

  /** Modal de glosario */
  function openTerm(key) {
    const g = GLOSARIO[key];
    if (!g) return;
    openModal(`
      ${modalBar('Glosario')}
      <div class="modal__body">
        <p class="modal__eyebrow">Glosario</p>
        <h2 class="modal__title" id="modal-title">${g.t}</h2>
        <p class="modal__lead" style="font-size:var(--fs-body);color:var(--text)">${g.d}</p>
        <p class="example"><strong>Ejemplo:</strong> ${g.e}</p>
        <div class="alert alert--info" role="note">${icon('info')}<span>Es una explicación orientativa. Para tu caso, confirma con la entidad.</span></div>
        <div class="modal__foot"><button class="btn btn-primary" type="button" data-close>Entendido</button></div>
      </div>`);
  }

  /** Modal informativo (Accesibilidad / Privacidad) */
  function openInfo(key) {
    const g = INFO[key];
    if (!g) return;
    openModal(`
      ${modalBar(g.t)}
      <div class="modal__body">
        <p class="modal__eyebrow">TramiYa!</p>
        <h2 class="modal__title" id="modal-title">${g.t}</h2>
        <p class="modal__lead">${g.lead}</p>
        <ul class="info-list">${g.items.map((i) => `<li>${icon('check-circle')}<span>${i}</span></li>`).join('')}</ul>
        <div class="modal__foot"><button class="btn btn-primary" type="button" data-close>Cerrar</button></div>
      </div>`);
  }

  /* Delegación de eventos para abrir modales desde cualquier parte */
  document.addEventListener('click', (e) => {
    const tr = e.target.closest('[data-tramite]');
    if (tr) { openTramite(tr.dataset.tramite, tr); return; }
    const term = e.target.closest('[data-term]');
    if (term) { openTerm(term.dataset.term); return; }
    const info = e.target.closest('[data-info]');
    if (info) openInfo(info.dataset.info);
  });

  /* ------------------------------------------------------------------
     5. MENÚ MÓVIL, SCROLLSPY, VOLVER ARRIBA
     ------------------------------------------------------------------ */
  const nav = $('#main-nav');
  const navToggles = $$('[data-nav-toggle]');      // hamburguesa (tablet) y pestaña "Más" (móvil)
  const headerToggle = $('.nav-toggle');

  function setNav(open) {
    if (!nav) return;
    nav.classList.toggle('is-open', open);
    navToggles.forEach((t) => t.setAttribute('aria-expanded', String(open)));
    if (headerToggle) headerToggle.setAttribute('aria-label', open ? 'Cerrar menú de navegación' : 'Abrir menú de navegación');
  }

  navToggles.forEach((t) => t.addEventListener('click', () => setNav(!nav.classList.contains('is-open'))));
  if (nav) nav.addEventListener('click', (e) => { if (e.target.closest('a')) setNav(false); });
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && nav && nav.classList.contains('is-open') && modal.hidden) {
      setNav(false);
      (navToggles.find((t) => t.offsetParent !== null) || headerToggle).focus();
    }
  });
  document.addEventListener('click', (e) => {
    if (nav && nav.classList.contains('is-open') && !e.target.closest('.site-header, .tabbar')) setNav(false);
  });
  window.matchMedia('(min-width: 901px)').addEventListener('change', (m) => { if (m.matches) setNav(false); });

  /* Volver arriba */
  const toTop = $('#to-top');
  const onScroll = () => { if (toTop) toTop.hidden = window.scrollY < 700; };
  window.addEventListener('scroll', onScroll, { passive: true });
  if (toTop) toTop.addEventListener('click', () => {
    window.scrollTo({ top: 0, behavior: prefersReducedMotion() ? 'auto' : 'smooth' });
    $('.brand').focus({ preventScroll: true });
  });

  /* ------------------------------------------------------------------
     6. NAVEGACIÓN ENTRE PÁGINAS
     goTo() abre otra página .html con parámetros de URL; opcionalmente deja
     un mensaje (toast) pendiente que la página de destino mostrará al cargar.
     ------------------------------------------------------------------ */
  function goTo(page, params = {}, flash = null) {
    const qs = new URLSearchParams(params).toString();
    if (flash) { try { sessionStorage.setItem(FLASH_KEY, JSON.stringify(flash)); } catch (_) { /* sin almacenamiento */ } }
    window.location.href = qs ? `${page}?${qs}` : page;
  }

  function showPendingFlash() {
    let flash = null;
    try { flash = JSON.parse(sessionStorage.getItem(FLASH_KEY)); sessionStorage.removeItem(FLASH_KEY); } catch (_) { /* nada pendiente */ }
    if (flash && flash.title) toast(flash.type || 'info', flash.title, flash.text || '');
  }

  /** "Tu trámite": resumen del último trámite elegido (se muestra en guia.html) */
  function renderMyTramite() {
    const box = $('#my-tramite');
    if (!box) return;
    const t = TRAMITES.find((x) => x.id === store.read().tramite);
    if (!t) { box.innerHTML = ''; delete box.dataset.id; return; }
    const total = t.requisitos.length;
    const n = checks.has(t.id) ? checks.get(t.id).size : 0;
    const resumen = `${n} de ${total} requisitos revisados · ${ENTIDADES[t.org].nombre}`;
    // Si ya está pintado el mismo trámite solo se actualiza el texto (así no se pierde el foco)
    if (box.dataset.id === t.id) { $('.callout__text span', box).textContent = resumen; return; }
    box.dataset.id = t.id;
    box.innerHTML = `
      <div class="callout callout--info" role="note">
        ${icon('doc', 'callout__icon')}
        <div class="callout__text"><strong>Tu trámite: ${t.corto}</strong><span>${resumen}</span></div>
        <button class="link link--btn" type="button" data-tramite="${t.id}">Ver guía</button>
      </div>`;
  }

  /* ------------------------------------------------------------------
     7. index.html · HERO, SITUACIONES Y ORIENTACIÓN RÁPIDA
     ------------------------------------------------------------------ */
  function initInicio() {
    const heroForm = $('#hero-search');
    const heroQ = $('#hero-q');
    if (heroForm && heroQ) {
      heroForm.addEventListener('submit', (e) => {
        e.preventDefault();
        const q = heroQ.value.trim();
        if (!q) {
          toast('warning', 'Escribe qué necesitas', 'Por ejemplo: “renovar DNI” o “acta de nacimiento”.');
          heroQ.focus();
          return;
        }
        goTo('tramites.html', { q });
      });

      // Placeholder distinto según el dispositivo (según mockups)
      const setPlaceholder = () => { heroQ.placeholder = mqMobile.matches ? 'Buscar un trámite' : 'Ej.: renovar DNI, solicitar un acta...'; };
      setPlaceholder();
      mqMobile.addEventListener('change', setPlaceholder);
    }

    $$('.situation[data-cat]').forEach((b) => b.addEventListener('click', () => {
      const cat = b.dataset.cat;
      goTo('tramites.html', { cat }, { title: CATEGORIAS[cat], text: 'Mostramos los trámites de esta situación.' });
    }));

    // Orientación rápida (solo móvil)
    $$('[data-quick]').forEach((b) => b.addEventListener('click', () => {
      const k = b.dataset.quick;
      if (k === 'orientacion') goTo('representar.html');
      else if (k === 'documento') goTo('tramites.html', { cat: 'documentacion' });
      else if (k === 'beneficio') goTo('tramites.html', { cat: 'familia' });
      else if (k === 'familiar') goTo('tramites.html', { para: 'otra' });
    }));
  }

  /* ------------------------------------------------------------------
     8. tramites.html · BUSCADOR Y FILTROS EN TIEMPO REAL
     Los filtros se leen de la URL (?q=…&cat=…&para=…&mod=…&org=…&sort=…)
     y se reflejan en ella, para poder compartir o volver atrás sin perderlos.
     ------------------------------------------------------------------ */
  function initBuscador() {
    const form = $('#tr-search');
    const list = $('#results-list');
    if (!form || !list) return;

    const state = { q: '', para: 'todos', modalidad: new Set(), org: 'todas', cat: 'todas', sort: 'relevancia' };

    const els = {
      q: $('#tr-q'),
      list,
      title: $('#results-title'),
      sub: $('#results-sub'),
      org: $('#f-org'),
      cat: $('#f-cat'),
      sort: $('#f-sort'),
      chips: $$('.chip[data-chip]'),
      para: $$('input[name="para"]'),
      mod: $$('input[name="modalidad"]'),
      clear: $('.searchbar__clear'),
      fcount: $('#filters-count')
    };

    // Rellena el selector de organismos con las siglas
    Object.keys(ENTIDADES).forEach((sigla) => {
      const o = document.createElement('option');
      o.value = sigla; o.textContent = `${sigla}`;
      els.org.append(o);
    });

    const tokens = (q) => norm(q).split(/[^a-z0-9ñ]+/).filter((w) => w && !STOPWORDS.has(w));

    /** Devuelve los trámites filtrados y ordenados, con aviso si la búsqueda fue aproximada */
    function compute() {
      const base = TRAMITES.filter((t) =>
        (state.para === 'todos' || t.para.includes(state.para)) &&
        (state.modalidad.size === 0 || state.modalidad.has(t.modalidad)) &&
        (state.org === 'todas' || t.org === state.org) &&
        (state.cat === 'todas' || t.cat === state.cat));

      const toks = tokens(state.q);
      let approx = false;
      let out = base.map((t) => ({ t, score: 0 }));

      if (toks.length) {
        const hay = (t) => norm(`${t.titulo} ${t.desc} ${t.claves} ${t.org} ${ENTIDADES[t.org].nombre}`);
        const scored = base.map((t) => {
          const h = hay(t), title = norm(t.titulo);
          const hits = toks.filter((k) => h.includes(k));
          return { t, hits: hits.length, score: hits.length * 2 + hits.filter((k) => title.includes(k)).length };
        });
        let strict = scored.filter((s) => s.hits === toks.length);
        if (!strict.length) { strict = scored.filter((s) => s.hits > 0); approx = strict.length > 0; }
        out = strict;
      }

      if (state.sort === 'nombre') out.sort((a, b) => a.t.corto.localeCompare(b.t.corto, 'es'));
      else if (toks.length) out.sort((a, b) => b.score - a.score);

      return { items: out.map((o) => o.t), approx, hasQuery: toks.length > 0 };
    }

    function cardHTML(t) {
      const badges = [`<span class="badge">${icon(MODALIDAD[t.modalidad].icon)}${MODALIDAD[t.modalidad].label}</span>`]
        .concat(t.etiquetas.map((e) => `<span class="badge">${e}</span>`)).join('');
      const meta = [MODALIDAD[t.modalidad].label, ...t.etiquetas].join(' · ');
      return `
        <article class="card tcard" aria-labelledby="t-${t.id}">
          <span class="tcard__ico" aria-hidden="true">${icon(t.id === 'duplicado-dni' ? 'alert' : 'doc')}</span>
          <div class="tcard__main">
            <span class="tcard__eyebrow">${CATEGORIAS[t.cat]}</span>
            <div class="tcard__badges">${badges}</div>
            <h4 class="tcard__title" id="t-${t.id}">${t.titulo}</h4>
            <p class="tcard__desc">${t.desc}</p>
            <p class="tcard__meta">${meta}</p>
            <p class="tcard__src"><span class="sr-only">Fuente oficial: </span>${ENTIDADES[t.org].nombre}</p>
          </div>
          <button class="btn btn-outline" type="button" data-tramite="${t.id}" aria-label="Ver guía de ${t.corto}">
            <span class="btn__label">Ver guía</span> ${icon('chevron-right')}
          </button>
        </article>`;
    }

    let showAll = false;       // en móvil se muestran 3 resultados y un botón "Ver más resultados"
    let lastSig = '';

    /** Refleja los filtros activos en la URL (sin recargar ni añadir entradas al historial) */
    function syncURL() {
      const p = new URLSearchParams();
      if (state.q.trim()) p.set('q', state.q.trim());
      if (state.cat !== 'todas') p.set('cat', state.cat);
      if (state.para !== 'todos') p.set('para', state.para);
      if (state.modalidad.size) p.set('mod', [...state.modalidad].join(','));
      if (state.org !== 'todas') p.set('org', state.org);
      if (state.sort !== 'relevancia') p.set('sort', state.sort);
      const qs = p.toString();
      try {
        const keep = new URLSearchParams(window.location.search).get('tramite');
        if (keep) p.set('tramite', keep);
        history.replaceState(null, '', qs || keep ? `${window.location.pathname}?${p.toString()}` : window.location.pathname);
      } catch (_) { /* file:// u otros contextos sin History API */ }
    }

    function render() {
      const sig = JSON.stringify([state.q, state.para, [...state.modalidad], state.org, state.cat, state.sort]);
      if (sig !== lastSig) { showAll = false; lastSig = sig; }

      const { items, approx, hasQuery } = compute();
      const n = items.length;

      els.title.innerHTML =
        `<span class="only-desktop">${n} ${n === 1 ? 'trámite encontrado' : 'trámites encontrados'}</span>` +
        `<span class="only-mobile">${n} ${n === 1 ? 'resultado' : 'resultados'}</span>`;

      const parts = [];
      if (hasQuery) parts.push(`Resultados para “${state.q.trim()}”`);
      if (approx) parts.push('resultados aproximados');
      if (!hasQuery) parts.push('Mostrando los trámites disponibles');
      els.sub.textContent = parts.join(' · ');

      if (!n) {
        els.list.innerHTML = `
          <div class="card empty">
            ${icon('search')}
            <h4>No encontramos ese trámite</h4>
            <p>Prueba con otras palabras (por ejemplo “DNI”, “acta” o “pasaporte”) o limpia los filtros.</p>
            <button class="btn btn-outline" type="button" data-action="clear">Limpiar filtros</button>
          </div>`;
      } else {
        const limited = mqMobile.matches && !showAll && n > 3;
        const shown = limited ? items.slice(0, 3) : items;
        els.list.innerHTML = shown.map(cardHTML).join('') +
          (limited ? '<button class="btn btn-outline btn-block more-btn" type="button" data-action="more">Ver más resultados</button>' : '');
      }
      syncControls();
      syncURL();
    }

    /** Refleja el estado en los controles (chips, radios, checkboxes, selects) */
    function syncControls() {
      const m = state.modalidad;
      els.chips.forEach((c) => {
        const k = c.dataset.chip;
        let on = false;
        if (k === 'todos') on = m.size === 0 && state.para === 'todos';
        else if (k === 'otra') on = state.para === 'otra';
        else on = m.size === 1 && m.has(k);
        c.setAttribute('aria-pressed', String(on));
      });
      els.para.forEach((r) => { r.checked = r.value === state.para; });
      els.mod.forEach((c) => { c.checked = m.has(c.value); });
      els.org.value = state.org;
      els.cat.value = state.cat;
      els.sort.value = state.sort;
      if (els.q.value !== state.q) els.q.value = state.q;
      els.clear.hidden = !state.q;
      const active = (state.para !== 'todos') + m.size + (state.org !== 'todas') + (state.cat !== 'todas');
      els.fcount.textContent = active;
      els.fcount.hidden = active === 0;
    }

    function resetFilters(keepQuery = false) {
      if (!keepQuery) state.q = '';
      state.para = 'todos'; state.modalidad = new Set(); state.org = 'todas'; state.cat = 'todas'; state.sort = 'relevancia';
      render();
    }

    // Eventos del buscador
    els.q.addEventListener('input', () => { state.q = els.q.value; render(); });
    form.addEventListener('submit', (e) => { e.preventDefault(); state.q = els.q.value; render(); scrollToEl(els.title.closest('.results'), els.title); });

    els.chips.forEach((c) => c.addEventListener('click', () => {
      const k = c.dataset.chip;
      if (k === 'todos') { state.modalidad = new Set(); state.para = 'todos'; }
      else if (k === 'otra') { state.para = state.para === 'otra' ? 'todos' : 'otra'; }
      else { state.modalidad = state.modalidad.size === 1 && state.modalidad.has(k) ? new Set() : new Set([k]); }
      render();
    }));

    els.para.forEach((r) => r.addEventListener('change', () => { state.para = r.value; render(); }));
    els.mod.forEach((c) => c.addEventListener('change', () => {
      c.checked ? state.modalidad.add(c.value) : state.modalidad.delete(c.value);
      render();
    }));
    els.org.addEventListener('change', () => { state.org = els.org.value; render(); });
    els.cat.addEventListener('change', () => { state.cat = els.cat.value; render(); });
    els.sort.addEventListener('change', () => { state.sort = els.sort.value; render(); });

    const clearBtn = $('#filters-clear');
    if (clearBtn) clearBtn.addEventListener('click', () => { resetFilters(); toast('info', 'Filtros restablecidos', 'Se muestran todos los trámites.'); });
    els.list.addEventListener('click', (e) => {
      if (e.target.closest('[data-action="clear"]')) resetFilters();
      if (e.target.closest('[data-action="more"]')) { showAll = true; render(); }
    });
    els.clear.addEventListener('click', () => { state.q = ''; render(); els.q.focus(); });
    mqMobile.addEventListener('change', render);

    // Filtros plegables en móvil
    const filtersToggle = $('.filters__toggle');
    const filtersPanel = $('#filters-panel');
    if (filtersToggle && filtersPanel) {
      filtersToggle.addEventListener('click', () => {
        const open = filtersToggle.getAttribute('aria-expanded') !== 'true';
        filtersToggle.setAttribute('aria-expanded', String(open));
        filtersPanel.classList.toggle('is-open', open);
      });
    }

    // Estado inicial desde la URL (llegada desde otra página)
    const p = new URLSearchParams(window.location.search);
    const hasParams = ['q', 'cat', 'para', 'mod', 'org', 'sort'].some((k) => p.has(k));
    state.q = (p.get('q') || '').trim();
    if (CATEGORIAS[p.get('cat')]) state.cat = p.get('cat');
    if (['mi', 'otra'].includes(p.get('para'))) state.para = p.get('para');
    (p.get('mod') || '').split(',').forEach((m) => { if (MODALIDAD[m]) state.modalidad.add(m); });
    if (ENTIDADES[p.get('org')]) state.org = p.get('org');
    if (p.get('sort') === 'nombre') state.sort = 'nombre';

    render();
    if (hasParams) els.title.focus({ preventScroll: true });   // anuncia los resultados a lectores de pantalla
  }

  /* ------------------------------------------------------------------
     9. representar.html · SEGMENTOS
     ------------------------------------------------------------------ */
  function initSegmentos() {
    const segPreview = $('#seg-preview');
    if (!segPreview) return;

    function renderSegmento(key) {
      const s = SEGMENTOS[key];
      const sugeridos = s.sugeridos.map((id) => TRAMITES.find((t) => t.id === id));
      segPreview.innerHTML = `
        <div>
          <h3>${s.titulo}</h3>
          <p class="seg-preview__intro">${s.intro}</p>
          <ul class="tips">${s.consejos.map((c) => `<li>${icon('check-circle')}<span>${c}</span></li>`).join('')}</ul>
          ${s.aviso ? `<div class="alert alert--warning" role="note">${icon('alert')}<span>${s.aviso}</span></div>` : ''}
          <button class="btn btn-primary" type="button" data-seg-cta="${key}">${s.cta} ${icon('arrow-right')}</button>
        </div>
        <div>
          <h4>Trámites frecuentes para ti</h4>
          <ul class="quick-list">
            ${sugeridos.map((t) => `
              <li><button type="button" data-tramite="${t.id}" aria-label="Ver guía de ${t.corto}">
                <span>${t.corto}<small>${ENTIDADES[t.org].nombre}</small></span>${icon('chevron-right')}
              </button></li>`).join('')}
          </ul>
        </div>`;
    }

    $$('input[name="segmento"]').forEach((r) => r.addEventListener('change', () => renderSegmento(r.value)));
    segPreview.addEventListener('click', (e) => {
      const b = e.target.closest('[data-seg-cta]');
      if (!b) return;
      const s = SEGMENTOS[b.dataset.segCta];
      const params = s.filtro.para !== 'todos' ? { para: s.filtro.para } : {};
      goTo('tramites.html', params, { title: 'Filtros aplicados', text: 'Mostramos los trámites que mejor se adaptan a tu caso.' });
    });

    const checked = $('input[name="segmento"]:checked');
    renderSegmento(checked ? checked.value : 'primera');
  }

  /* ------------------------------------------------------------------
     10. guia.html · INDICADOR DE PROGRESO ("Cómo funciona")
     Etapa completada → Etapa actual → Etapas pendientes
     La etapa actual se conserva al cambiar de página.
     ------------------------------------------------------------------ */
  function initGuia() {
    const stepper = $('#stepper');
    const stageDetail = $('#stage-detail');
    if (!stepper || !stageDetail) return;

    let stage = Math.max(0, Math.min(ETAPAS.length - 1, Number(store.read().stage) || 0));
    const STATE_TEXT = { complete: 'Completada', current: 'Etapa actual', pending: 'Pendiente' };

    function renderStepper() {
      stepper.innerHTML = ETAPAS.map((e, i) => {
        const st = i < stage ? 'complete' : i === stage ? 'current' : 'pending';
        return `
          <li>
            <button class="step-btn" type="button" data-stage="${i}" data-state="${st}" ${st === 'current' ? 'aria-current="step"' : ''}>
              <span class="step-btn__mark" aria-hidden="true"><span>${i + 1}</span>${icon('check')}</span>
              <span class="step-btn__text">
                <span class="step-btn__name">${i + 1} · ${e.nombre}</span>
                <span class="step-btn__state">${STATE_TEXT[st]}</span>
              </span>
            </button>
          </li>`;
      }).join('');

      const e = ETAPAS[stage];
      stageDetail.innerHTML = `
        <div class="stage-bar only-mobile"><p class="eyebrow">Paso ${stage + 1} de ${ETAPAS.length}</p><div class="progress__track" aria-hidden="true"><div class="progress__bar" style="width:${((stage + 1) / ETAPAS.length) * 100}%"></div></div></div>
        <span class="pill">Etapa ${stage + 1} de ${ETAPAS.length} · ${e.nombre}</span>
        <h3>${e.titulo}</h3>
        <p>${e.texto}</p>
        <ul class="tips">${e.puntos.map((p) => `<li>${icon('check-circle')}<span>${p}</span></li>`).join('')}</ul>
        <div class="how__nav">
          <button class="btn btn-outline" type="button" data-stage-move="-1" ${stage === 0 ? 'disabled' : ''}>${icon('arrow-left')} Anterior</button>
          ${stage < ETAPAS.length - 1
            ? `<button class="btn btn-primary" type="button" data-stage-move="1">Siguiente etapa ${icon('arrow-right')}</button>`
            : `<a class="btn btn-primary" href="tramites.html">Buscar mi trámite ${icon('arrow-right')}</a>`}
        </div>`;
    }

    function setStage(n, announce) {
      stage = Math.max(0, Math.min(ETAPAS.length - 1, n));
      store.write({ stage });
      renderStepper();
      if (announce && stage === ETAPAS.length - 1) toast('success', '¡Llegaste a la última etapa!', 'Recuerda: el resultado oficial lo confirma siempre la entidad.');
    }

    stepper.addEventListener('click', (e) => {
      const b = e.target.closest('[data-stage]');
      if (b) { setStage(Number(b.dataset.stage), true); $(`[data-stage="${stage}"]`, stepper).focus(); }
    });
    stageDetail.addEventListener('click', (e) => {
      const b = e.target.closest('[data-stage-move]');
      if (b) {
        const dir = b.dataset.stageMove;
        setStage(stage + Number(dir), true);
        // Devuelve el foco al botón equivalente tras volver a renderizar
        (stageDetail.querySelector(`[data-stage-move="${dir}"]`) || stageDetail.querySelector('[data-stage-move], a.btn'))?.focus();
      }
    });

    renderStepper();
    renderMyTramite();
  }

  /* ------------------------------------------------------------------
     11. ayuda.html · SOPORTE RÁPIDO Y ACORDEÓN FAQ
     ------------------------------------------------------------------ */
  function initAyuda() {
    const supportOptions = $('#support-options');
    const supportPanel = $('#support-panel');

    if (supportOptions && supportPanel) {
      supportOptions.innerHTML = AYUDA.map((a, i) => `
        <label class="support__opt">
          <input type="radio" name="problema" value="${a.id}" ${i === 0 ? 'checked' : ''}>
          <span>${a.titulo} ${icon('chevron-right')}</span>
        </label>`).join('');

      const renderAyuda = (id) => {
        const a = AYUDA.find((x) => x.id === id);
        if (!a) return;
        supportPanel.innerHTML = `
          <span class="pill">${a.pill}</span>
          <h3>${a.titulo}</h3>
          <p>Esta orientación no registra una incidencia ni modifica tu solicitud. Solo la entidad puede decidir cómo resolverla.</p>
          <ol class="num-steps">
            ${a.pasos.map(([t, d], i) => `<li><span class="num-steps__n" aria-hidden="true">${i + 1}</span><div><h4>${t}</h4><p>${d}</p></div></li>`).join('')}
          </ol>
          <div class="official">
            <h4>Consulta los canales oficiales</h4>
            <p>Saldrás de TramiYa! al portal de RENIEC en gob.pe, en una nueva pestaña. Allí encontrarás los servicios y canales oficiales. No se envían datos ni documentos desde esta guía.</p>
            ${externalLink(ENTIDADES.RENIEC.url, 'Ir al portal de RENIEC')}
          </div>`;
      };

      supportOptions.addEventListener('change', (e) => { if (e.target.name === 'problema') renderAyuda(e.target.value); });
      renderAyuda(AYUDA[0].id);
    }

    /* Acordeón FAQ (botones con aria-expanded) */
    $$('.accordion__btn').forEach((btn) => btn.addEventListener('click', () => {
      const open = btn.getAttribute('aria-expanded') === 'true';
      btn.setAttribute('aria-expanded', String(!open));
      const panel = document.getElementById(btn.getAttribute('aria-controls'));
      if (panel) panel.hidden = open;
    }));
  }

  /* ------------------------------------------------------------------
     12. INICIALIZACIÓN
     Cada módulo se activa solo si su contenido existe en la página actual.
     ------------------------------------------------------------------ */
  initInicio();
  initBuscador();
  initSegmentos();
  initGuia();
  initAyuda();
  onScroll();
  showPendingFlash();

  // Enlace directo a la guía de un trámite: cualquier página?tramite=id
  const deepTramite = new URLSearchParams(window.location.search).get('tramite');
  if (deepTramite && TRAMITES.some((t) => t.id === deepTramite)) openTramite(deepTramite);
})();
