export const es = {
  nav: { home: 'Inicio', guide: 'Guía', faq: 'Preguntas frecuentes', api: 'Llamadas API', docker: 'Docker', services: 'Servicios de aceleración', lang: 'Idioma', themeDark: 'Cambiar a tema claro', themeLight: 'Cambiar a tema oscuro', openMenu: 'Abrir menú', closeMenu: 'Cerrar menú', backTop: 'Volver arriba' },
  speed: {
    title: 'Prueba de velocidad de nodos', run: 'Iniciar prueba', rerun: 'Probar de nuevo', running: 'Probando…',
    current: 'Nodo actual', ping: 'Latencia', download: 'Velocidad de descarga', testing: 'Probando', waiting: 'Esperando', fail: 'No disponible',
    note: 'La latencia es el mejor resultado de 3 comprobaciones de salud; la descarga se estima con 5 MB en memoria. Solo refleja el enlace a cada nodo, se ejecuta manualmente y no registra IP.'
  },
  services: [
    { title: 'Aceleración de GitHub', desc: 'Proxy de descargas Release, Raw, Archive, Gist y Clone' },
    { title: 'Imágenes Docker', desc: 'Acelera descargas de Docker Hub, GHCR, GCR y Quay' },
    { title: 'Mirror de npm', desc: 'Proxy de metadatos y tarballs de npm' },
    { title: 'Descargas SourceForge', desc: 'Resuelve redirecciones de mirror y acelera enlaces directos' },
    { title: 'Sheets a JSON', desc: 'Convierte Google Sheets públicos a JSON sin autenticación' },
    { title: 'Estadísticas de tráfico', desc: 'Solicitudes en vivo, cuota por categoría y tendencia de 60 min' }
  ],
  hero: {
    subtitle: 'Puerta de enlace global de aceleración de GitHub',
    tagline: 'Pega un enlace de repositorio para analizar Releases, ramas y README y descargar archivos con un clic.',
    guide: 'Empezar', faq: 'Preguntas frecuentes', docker: 'Aceleración Docker'
  },
  eco: {
    title: 'Ecosistema integral de aceleración',
    cards: [
      { title: 'Aceleración de GitHub', desc: 'Descarga Release, Raw, Archive, Gist y Clone mediante proxy.' },
      { title: 'Aceleración de imágenes Docker', desc: 'Acelera la descarga de imágenes Docker Hub, GHCR, GCR y Quay.' },
      { title: 'Aceleración de dependencias npm', desc: 'Proxy de metadatos y tarballs de npm sin alterar la verificación de integridad.' },
      { title: 'Descargas SourceForge', desc: 'Resuelve redirecciones de mirror y acelera archivos grandes.' },
      { title: 'Google Sheets a JSON', desc: 'Convierte Google Sheets públicos en API JSON sin autenticación.' }
    ]
  },
  features: [
    { title: 'Reenvío en streaming', details: 'Proxy inverso transparente con reanudación mediante Range y descarga en varios fragmentos.' },
    { title: 'Sin retención de datos', details: 'Sin caché, sin modificación y sin registrar parámetros; las credenciales de repositorios privados no se guardan.' },
    { title: 'Cobertura completa', details: 'Release, Raw, Archive, Gist, Git Clone y GitHub REST API.' }
  ],
  guide: {
    title: 'Guía de uso', toc: 'Contenido', menu: 'Menú de contenido',
    sections: [
      { title: 'Uso básico', desc: 'Añade el dominio de este sitio delante de cualquier URL de GitHub:' },
      { title: 'Tipos de URL compatibles', table: [['Tipo', 'Ejemplo'], ['Archivo Release', null], ['Archivo Raw', null], ['Archivo de rama', null], ['Gist', null], ['Git Clone', null]] },
      { title: 'Reescritura global de Git', desc: 'Haz que todos los clones de github.com pasen por el proxy:' },
      { title: 'Repositorios privados', desc: 'Los repositorios privados requieren credenciales en la URL. La cabecera Authorization solo se reenvía en esa conexión y no se registra ni entra en la caché del borde.' },
      { title: 'Referencia rápida de comandos', list: ['Descargar archivo: curl -L -O "https://gh.gpt6666.org/https://github.com/…"', 'Reanudar descarga: wget -c "https://gh.gpt6666.org/…"', 'Clonar: git clone "https://gh.gpt6666.org/https://github.com/…"'] },
      { title: 'Otros recursos de GitHub', desc: 'Además de Release, Raw, Archive, Gist y Clone, también se aceleran estos recursos:', table: [
        ['Tipo', 'Plantilla / Ejemplo', 'Descripción'],
        ['enlace blob', null, 'Se convierte automáticamente en descarga raw para evitar una página HTML vacía'],
        ['parche / diff', null, 'Parches de texto que pueden pasarse a git apply'],
        ['feed Atom', null, 'Feeds XML de commits y versiones'],
        ['enlace corto gh.io', null, 'El servidor sigue la redirección hasta el recurso'],
        ['avatar / imagen', null, 'Avatares de usuarios e imágenes OG de repositorios']
      ] },
      { title: 'Submódulos y solución de problemas', desc: 'Tras configurar insteadOf, las URL de submódulos en .gitmodules se reescriben automáticamente:', list: [
        'Desactivar: git config --global --unset url."https://gh.gpt6666.org/https://github.com/".insteadOf',
        'Clonación superficial: git clone --depth 1 <URL del proxy>',
        'Sincronizar submódulos: git submodule update --init --recursive'
      ] },
      { title: 'Prefijos de múltiples registros', desc: 'Además de Docker Hub, GHCR, GCR y Quay se enrutan por prefijo a su origen:', table: [
        ['Registro', 'Prefijo', 'Referencia de ejemplo'], ['Docker Hub', null, null], ['GHCR', null, null], ['GCR', null, null], ['Quay', null, null]
      ] },
      { title: 'Otros entornos de despliegue', desc: 'Sustituye directamente las referencias de imagen en Dockerfile, Compose, K8s y Podman:' },
      { title: 'Mirror de dependencias npm', desc: 'Este sitio ofrece un proxy de registro npm de solo lectura. Apunta el registro a /npm/ para reenviar metadatos y tarballs por el nodo principal de Hong Kong manteniendo dist.integrity; consulta la página npm (/npm) para ejemplos listos para copiar. Este punto de acceso solo lo ofrece el nodo principal gh.gpt6666.org; el nodo de borde de Cloudflare aún no admite /npm.', table: [
        ['Escenario', 'Comando / configuración'],
        ['Configuración global', null], ['Instalación individual', null], ['Archivo .npmrc del proyecto', null], ['Solo un scope', null], ['Comprobar versión', null], ['Restaurar el oficial', null]
      ], list: [
        'Configura también audit=false y fund=false en el .npmrc del proyecto. Es un mirror de solo lectura: login, publish y las escrituras de audit devuelven 405, pero la instalación de dependencias no se ve afectada.',
        'Los binarios precompilados que descargan esbuild, puppeteer, electron o node-sass durante postinstall no pasan por el registro; configura sus mirrors binarios según la documentación de cada proyecto.',
        'Los paquetes con scope (como @babel/core), npm ci y los lockfiles funcionan con normalidad; los tarballs se transmiten en streaming y nunca se guardan en disco.'
      ] },
      { title: 'Nodos de aceleración', desc: 'El servicio funciona en dos nodos que se respaldan mutuamente; el uso y el formato de URL son idénticos:', table: [
        ['Nodo', 'Dirección', 'Rol'], ['Nodo principal (VPS en Hong Kong)', null, 'Conexión directa al origen, entrada predeterminada, sin proxy de Cloudflare'], ['Nodo de borde (Cloudflare Worker)', null, 'Retransmisión de borde CF, respaldo cuando el nodo principal no está disponible']
      ] }
    ]
  },
  docker: {
    title: 'Mirror de Docker Hub', subtitle: 'Registra este sitio como mirror de Docker para que docker pull pase por el proxy',
    mirrorLabel: 'Punto de acceso del mirror', backupLabel: 'Nodo de borde de respaldo (Cloudflare Worker)',
    daemonTitle: 'Configurar daemon.json', daemonDesc: 'Edita /etc/docker/daemon.json (créalo si no existe) y añade registry-mirrors:',
    restartTitle: 'Reiniciar Docker', restartDesc: 'Reinicia el servicio después de guardar:',
    verifyTitle: 'Comprobar el funcionamiento', verifyDesc: 'Ejecuta el siguiente comando; si aparece Registry Mirrors está activo:',
    usageTitle: 'Uso de docker pull', usageTable: [['Tipo', 'Comando'], ['Imagen oficial', null], ['Imagen de usuario', null], ['Fijar etiqueta', null]],
    notes: [
      'Solo Docker Hub; otros registros no están incluidos.',
      'Para imágenes privadas, ejecuta docker login primero en tu equipo; las credenciales permanecen en el cliente Docker y nunca se guardan aquí.',
      'Las capas se transmiten sin caché en disco en este sitio; los metadatos del manifiesto se conservan brevemente en memoria.'
    ],
    copy: 'Copiar', copied: 'Copiado'
  },
  npm: {
    title: 'Mirror de npm', subtitle: 'Apunta el registro de npm aquí para reenviar metadatos y tarballs por el nodo principal de Hong Kong sin alterar la verificación de integridad.',
    endpointLabel: 'Punto de acceso del registro (nodo principal)',
    endpointNote: 'npm install genera mucho tráfico de tarballs; este punto de acceso solo lo ofrece el VPS de Hong Kong. El nodo de borde de Cloudflare aún no admite /npm.',
    steps: [
      { title: 'Configurar como registro global predeterminado', desc: 'Escríbelo una vez en la configuración global de npm; las siguientes instalaciones usarán este sitio:' },
      { title: 'Usar en una sola instalación', desc: 'Sin cambios globales; se aplica solo a este comando:' },
      { title: 'Confirmar un .npmrc de proyecto', desc: 'Añade .npmrc en la raíz del proyecto para que el equipo y CI lo usen automáticamente. Es un mirror de solo lectura, así que desactiva las escrituras de audit/fund:' },
      { title: 'Enrutar solo un scope', desc: 'Mantén el registro predeterminado y apunta solo un scope aquí (configuraciones mixtas):' },
      { title: 'Verificar conexión y metadatos', desc: 'Si devuelve una versión, la ruta de metadatos funciona:' },
      { title: 'Restaurar el registro oficial', desc: 'Volver al registro oficial de npm:' }
    ],
    binaryTitle: 'Limitación de binarios nativos', binaryDesc: 'Los binarios precompilados de paquetes como esbuild, puppeteer, electron y node-sass se descargan de sus propias CDN o GitHub Releases durante postinstall; no son metadatos ni tarballs del registro y no se proxifican aquí. Para mirrors, consulta los binarios de npmmirror y la documentación de cada proyecto para las variables de entorno exactas:',
    binaryLink: 'Ver mirror de binarios de npmmirror ↗',
    notes: [
      'Solo se admiten metadatos de paquetes públicos y descargas de tarballs; login, publish, paquetes privados y escrituras de audit no están disponibles.',
      'dist.integrity y shasum se reenvían sin cambios, por lo que npm sigue verificando la integridad localmente.',
      'Los metadatos se obtienen en vivo de registry.npmjs.org con una caché breve de 60 s; los tarballs se transmiten y nunca se guardan en disco.',
      'Los árboles de dependencias grandes consumen tráfico del nodo principal; en CI es preferible usar .npmrc del proyecto con npm ci en lugar de cambiar la configuración global.'
    ],
    copy: 'Copiar', copied: 'Copiado'
  },
  converter: {
    title: 'Convertidor de comandos de enlace', placeholder: 'Pega una URL de GitHub, p. ej. github.com/owner/repo/archive/refs/heads/main.zip',
    empty: 'Pega un enlace para generar el comando acelerado', copy: 'Copiar', copied: 'Copiado', examplesLabel: 'Ejemplos: ',
    tabs: { direct: 'Directo', clone: 'Git Clone', wget: 'Wget', curl: 'cURL' },
    examples: [{ label: 'Archivo Release' }, { label: 'Archivo de código fuente' }, { label: 'Archivo Raw' }, { label: 'Git clone' }]
  },
  dconv: {
    placeholder: 'Nombre de imagen, p. ej. nginx:latest o ghcr.io/owner/app:tag', empty: 'Introduce una imagen para generar la referencia acelerada',
    copy: 'Copiar', copied: 'Copiado', examplesLabel: 'Ejemplos: ', tabs: { pull: 'docker pull', podman: 'Podman', raw: 'Referencia' },
    examples: [{ label: 'nginx:latest' }, { label: 'redis:alpine' }, { label: 'node:20-alpine' }, { label: 'Ejemplo GHCR' }]
  },
  sf: {
    title: 'Mirror de SourceForge', subtitle: 'Resuelve las redirecciones de mirror de SourceForge sin saltos repetidos ni limitaciones, directamente hasta un nodo de borde.',
    placeholder: 'Pega un enlace de archivo de SourceForge, p. ej. downloads.sourceforge.net/project/sevenzip/...', empty: 'Pega un enlace para generar el enlace directo acelerado',
    copy: 'Copiar', copied: 'Copiado', examplesLabel: 'Populares: ', tabs: { direct: 'Directo', wget: 'Wget', curl: 'cURL' },
    examples: [{ label: '7-Zip' }, { label: 'Rufus' }, { label: 'KeePass' }, { label: 'MinGW-w64' }],
    notesTitle: 'Notas', notes: [
      'Admite páginas de descarga de archivos del proyecto (/projects/…/files/…/download) y enlaces directos downloads.sourceforge.net.',
      'El proxy sigue las redirecciones de mirror hasta el nodo más cercano; los archivos grandes admiten reanudación y fragmentos paralelos.',
      'Solo se proxifican archivos públicos descargables; las páginas de descripción del proyecto (HTML) no.'
    ],
    parseTitle: 'Explorar archivos del proyecto', parseSubtitle: 'Pega una página de proyecto o enlace de archivo de SourceForge para listar carpetas, archivos descargables y enlaces acelerados.',
    parsePlaceholder: 'Pega un enlace de proyecto, p. ej. sourceforge.net/projects/sevenzip/files/', parseBtn: 'Analizar proyecto', parsing: 'Analizando…',
    colName: 'Nombre', colSize: 'Tamaño', colDate: 'Modificado', colDownloads: 'Descargas', dir: 'Carpeta', file: 'Archivo',
    download: 'Descargar', openDir: 'Abrir carpeta', parent: 'Carpeta superior', emptyItems: 'No hay archivos descargables en esta carpeta',
    errBlocked: 'SourceForge bloqueó temporalmente la solicitud del servidor, inténtalo más tarde', errFail: 'Error al analizar, comprueba el enlace e inténtalo de nuevo',
    rssNote: 'Últimas versiones del feed RSS oficial. Las versiones antiguas y el árbol completo de carpetas se pueden explorar mediante un enlace de carpeta específico.',
    crumbHome: 'Raíz',
    parseNote: 'Nota: el análisis de SourceForge muestra los archivos y enlaces de descarga bajo la carpeta Files; el código fuente está en el repositorio Git/SVN del proyecto y debe clonarse aparte; README y la documentación siguen los archivos correspondientes de la lista.'
  },
  sheet: {
    title: 'OpenSheet: Sheets a JSON', subtitle: 'Convierte un Google Sheet público en una API JSON ligera sin autenticación de Google Cloud ni clave API.',
    idLabel: 'Enlace de la hoja o ID de Spreadsheet', idPlaceholder: 'Pega un enlace o el ID entre /d/ y /edit',
    sheetLabel: 'Nombre o índice de la hoja (opcional)', sheetPlaceholder: 'p. ej. list o 1', rawLabel: 'Valores en bruto', go: 'Generar y previsualizar', loading: 'Cargando…',
    copy: 'Copiar', copied: 'Copiado', error: 'Error al obtener', errorEmpty: 'Pega primero un enlace o ID de hoja', empty: 'La hoja no tiene datos',
    stepsTitle: 'Tres pasos', steps: [
      'Haz clic en Compartir en Google Sheets y establece el acceso en «Cualquier persona con el enlace puede ver».',
      'Extrae el ID que aparece entre /d/ y /edit en la barra de direcciones y pégalo arriba.',
      'Usa el enlace API generado para obtener objetos JSON limpios por fila en tu frontend o aplicación.'
    ]
  },
  faq: {
    title: 'Preguntas frecuentes', toc: 'Contenido', menu: 'Menú de contenido',
    items: [
      { q: '¿Por qué la página de Releases aparece en blanco?', a: '/releases/tag/... es una página web de GitHub (HTML). Este servicio solo proxifica archivos descargables, no páginas web; los estilos, scripts y llamadas API de la página no pasan por el proxy, por lo que solo se ve una estructura vacía. Lee las notas de versión directamente en GitHub; para archivos usa un enlace /releases/download/versión/archivo añadiendo el dominio de este sitio delante.' },
      { q: '¿Funcionan la reanudación y la descarga multitramo?', a: 'Sí. Las cabeceras Range se reenvían tal cual, por lo que wget -c y los fragmentos de aria2 funcionan; las respuestas devuelven 206 Partial Content con Content-Range.' },
      { q: '¿Por qué va lento o devuelve 429?', a: 'GitHub limita por IP de salida. Las solicitudes anónimas se ven limitadas en horas punta (403 / 429). Evita horas punta, añade un Token personal para api.github.com para ampliar la cuota o usa fragmentos paralelos en archivos grandes.' },
      { q: '¿Es seguro para repositorios privados?', a: 'El proxy transmite sin almacenar el cuerpo de la solicitud. Las solicitudes con Token nunca se escriben en la caché del borde. No publiques URL con credenciales en páginas públicas.' },
      { q: '¿Qué se almacena en caché?', a: 'Solo GET públicos que devuelven 200, sin Range ni Authorization y dentro del límite de tamaño. Los repositorios privados y las solicitudes con Range nunca se cachéan.' },
      { q: '¿Qué recursos son compatibles?', a: 'GitHub: archivos Release, Raw, Archive, Gist, REST API, avatares e imágenes de repositorio; Docker: imágenes Docker Hub, GHCR, GCR y Quay; npm: aceleración de solo lectura para metadatos y tarballs públicos (/npm/); además de proxy de descarga de SourceForge y conversión de Google Sheets públicos a JSON. La navegación web de GitHub, los artefactos de Actions y las páginas de repositorios privados no están incluidos.' },
      { q: 'docker pull devuelve 401 / 403, ¿qué hago?', a: 'Las imágenes públicas se descargan de forma anónima. 401 suele significar falta del prefijo library/ o una imagen no publicada; 403 indica imagen privada o que requiere inicio de sesión. Para imágenes privadas, ejecuta docker login en el origen primero y luego usa el mirror; este servicio nunca guarda tus credenciales. Las referencias GHCR / GCR / Quay necesitan su prefijo de registro (consulta «Prefijos de múltiples registros» en la guía).' },
      { q: '¿Cómo enruto npm install por este mirror?', a: 'Apunta el registro npm a https://gh.gpt6666.org/npm/: ejecuta npm config set registry https://gh.gpt6666.org/npm/ globalmente, añade --registry=https://gh.gpt6666.org/npm/ para una instalación o guarda registry=https://gh.gpt6666.org/npm/ en el .npmrc del proyecto. Consulta la página npm (/npm) y la sección «Mirror de dependencias npm» de la guía para ejemplos completos. Este punto de acceso solo lo ofrece el nodo principal de Hong Kong; el nodo de borde de Cloudflare aún no lo admite.' },
      { q: '¿Por qué no se aceleran los binarios de esbuild / puppeteer / electron?', a: 'Sus binarios precompilados se descargan de sus propias CDN o GitHub Releases durante postinstall, no como metadatos o tarballs de npm, por lo que el proxy de registro no los cubre. Configura el mirror binario de cada proyecto según su documentación; las dependencias JavaScript normales sí pasan por este sitio.' },
      { q: 'npm muestra fallos de audit o 405; ¿puedo publicar o usar paquetes privados?', a: 'Es un mirror de solo lectura de paquetes públicos; login, publish, paquetes privados y escrituras de audit no están soportados y devuelven 405. Un fallo de audit tras la instalación es solo una advertencia y no afecta a la instalación; configura audit=false y fund=false en .npmrc para silenciarlo. Vuelve al registro oficial para npm publish, login o paquetes privados.' },
      { q: 'Los archivos grandes se cortan o caducan', a: 'Usa preferentemente wget -c o aria2 para reanudar y dividir; Range se reenvía tal cual. Reintenta si el origen corta la conexión. Nunca compartas públicamente enlaces de descarga privados con Tokens.' }
    ]
  },
  about: {
    title: 'Acerca del servicio',
    sections: [
      { title: 'Descripción general', paras: ['Este sitio es un mirror y proxy de recursos de código abierto y neutral para desarrolladores, investigadores y mantenedores. Resuelve problemas comunes como descargas fallidas de GitHub Release, clones lentos, tiempos de espera al descargar imágenes de contenedores, descargas lentas de SourceForge y acceso incómodo a hojas públicas por fluctuaciones de enrutamiento transfronterizo. No requiere software local: añade el dominio de este sitio delante del enlace original para pasar por la red acelerada.'] },
      { title: 'Qué ofrecemos', list: [
        'GitHub: proxy de descargas para archivos Release, Raw, Archive, Gist, REST API, avatares e imágenes de repositorio',
        'Imágenes de contenedor: descargas aceleradas de Docker Hub, GHCR, GCR y Quay',
        'Dependencias npm: proxy de solo lectura para metadatos y tarballs públicos',
        'SourceForge: resuelve redirecciones de mirror y crea enlaces y comandos directos rápidos',
        'OpenSheet: convierte Google Sheets públicos en una API JSON sin autenticación'
      ] },
      { title: 'Principios y seguridad', list: [
        'Proxy inverso transparente en streaming puro: los datos se reenvían en memoria en tiempo real; el código y binarios de terceros nunca se guardan en disco',
        'Cifrado HTTPS/TLS de extremo a extremo entre el cliente y este sitio, y entre este sitio y los orígenes',
        'Sin modificación ni retención de auditoría: no se altera el contenido, no se inyectan scripts publicitarios y no se registran parámetros privados'
      ] },
      { title: 'Contacto y comentarios', paras: ['Si encuentras problemas de nodo, certificados o tienes sugerencias de mejora, ponte en contacto mediante los canales indicados en la guía de este sitio.'] }
    ]
  },
  terms: {
    title: 'Términos del servicio', updated: 'Última actualización: diciembre de 2026',
    sections: [
      { title: 'Aceptación y alcance', paras: ['Al acceder o usar las páginas, convertidores o cualquier recurso proxificado a través de este sitio, confirmas que has leído, entendido y aceptado estos Términos del servicio. Si no estás de acuerdo con alguna parte, deja de usar el servicio.'] },
      { title: 'Uso permitido y conducta prohibida', list: [
        'El servicio se ofrece solo para desarrollo de software lícito, investigación académica, distribución de mirrors y compilaciones automatizadas',
        'No extraigas, retransmitas ni distribuyas malware, troyanos, ransomware ni herramientas de penetración no autorizadas',
        'No lo uses para infringir propiedad intelectual, secretos comerciales o derechos de autor de terceros',
        'No ejecutes escaneos abusivos, ataques CC ni ataques de agotamiento de recursos contra este sitio o la infraestructura de GitHub, Docker Hub, SourceForge y otros'
      ] },
      { title: 'Descargo de responsabilidad y neutralidad', paras: ['Como proxy inverso de streaming técnicamente neutral, este sitio no posee, controla ni garantiza la autenticidad, legalidad o integridad de los archivos alojados en GitHub, Docker Hub, SourceForge y otras plataformas. Eres responsable de auditar los scripts o binarios que descargues o ejecutes y asumes los riesgos correspondientes.'] },
      { title: 'Interpretación y comentarios', paras: ['Para preguntas sobre estos términos, informes de cumplimiento o reclamaciones de derechos de autor, utiliza los canales indicados en la guía de este sitio.'] }
    ]
  },
  privacy: {
    title: 'Política de privacidad', updated: 'Última actualización: diciembre de 2026',
    sections: [
      { title: 'Información que recopilamos', paras: ['Este sitio no requiere cuenta ni recopila datos sensibles como números de identificación, teléfono, contraseñas o contactos. Los servidores solo conservan un mínimo de registros técnicos de red estándar (IP anonimizada, ruta de solicitud, User-Agent, estado de respuesta y marca de tiempo), usados únicamente para prevenir abusos y medir la calidad del ancho de banda, y se eliminan en una ventana móvil corta.'] },
      { title: 'Tratamiento de datos y caché', paras: ['El contenido de repositorios, archivos Release o datos de hojas proxificados no se guardan en el disco local. Las solicitudes se reenvían mediante un canal en memoria y se liberan al terminar; las solicitudes privadas o con credenciales nunca se colocan en la caché pública.'] },
      { title: 'Servicios de terceros', paras: ['Este sitio no ofrece pagos, registro ni sistema de cuentas. Cuando se te redirige a GitHub, Docker Hub, SourceForge, Google Sheets u otras plataformas de terceros, sus propias políticas de privacidad rigen la recopilación y el tratamiento de tus datos.'] },
      { title: 'Preguntas y comentarios', paras: ['Si tienes preguntas sobre esta política o una solicitud de cumplimiento, utiliza los canales indicados en la guía de este sitio.'] }
    ]
  },
  analytics: {
    title: 'Estadísticas de tráfico', online: 'Nodo en línea', uptime: 'Tiempo activo', total: 'Solicitudes totales', bytes: 'Tráfico retransmitido',
    success: 'Correctas', failed: 'Fallidas', categoryTitle: 'Por servicio', statusTitle: 'Desglose por código de estado', trendTitle: 'Solicitudes · últimos 60 minutos', nodeTitle: 'Nodo y orígenes',
    nodes: [
      'Configuración de dos nodos: el nodo principal en un VPS de Hong Kong, gh.gpt6666.org, y un nodo de borde Cloudflare Worker, cf-proxy.gpt6666.org, que reenvían de forma transparente a GitHub, Docker Hub, GHCR, GCR, Quay, SourceForge y Google Sheets',
      'Los contadores en memoria también se agregan por día y se guardan en el nodo principal durante 90 días, por lo que el historial sobrevive a reinicios mientras los contadores del proceso actual empiezan desde cero'
    ],
    note: 'Solo se registran el total de solicitudes, las categorías, los códigos de estado y los bytes retransmitidos. No se guardan IPs de visitantes, User-Agents ni nombres concretos de repositorios; el historial diario procede del nodo principal.',
    dailyTitle: 'Solicitudes · últimos 7 / 30 días (nodo principal)', dailyNote: 'Agregado por día calendario de Asia/Shanghai solo con recuentos y bytes. Los contadores del proceso actual están en memoria; el historial diario se guarda 90 días.',
    range7: '7 días', range30: '30 días', dailyTotal: 'Solicitudes', dailyBytes: 'Tráfico', dailyError: 'Errores',
    edgeNote: 'Las estadísticas del nodo de borde se agregan entre isolates del Worker mediante KV y son aproximadas; los contadores se reinician tras un arranque en frío del isolate y los bytes pueden leerse algo por debajo por la sincronización entre isolates, por lo que las cifras pueden diferir un poco del nodo principal.',
    mainNode: 'VPS principal', edgeNode: 'Borde CF', mergedTitle: 'Nodos combinados', offline: 'Sin conexión / no disponible', refresh: 'Actualizar', empty: 'Aún no hay solicitudes',
    cats: { github: 'GitHub', registry: 'Imágenes Docker', npm: 'Paquetes npm', speed: 'Pruebas de velocidad', sourceforge: 'SourceForge', sheet: 'Sheets a JSON' },
    status: { '2xx': '2xx correcta', '3xx': '3xx redirección', '4xx': '4xx cliente', '5xx': '5xx servidor' },
    securityTitle: 'Bloqueos de seguridad', securityNote: 'Bloqueos agregados por motivo. Solo se guardan contadores: sin IPs, User-Agents ni URL de destino. Los bloqueos del nodo de borde CF y de las reglas de la plataforma se muestran en el panel de Cloudflare.',
    security: { hotlink: 'Enlace directo', rate: 'Límite de tasa', busy: 'Concurrencia', quota: 'Cuota de tráfico', blocked: 'Lista de bloqueo de IP' }
  },
  notice: { maintenance: 'Mantenimiento', notice: 'Aviso', more: 'Saber más', close: 'Cerrar aviso' },
  apiDocs: {
    title: 'Documentación de API pública', subtitle: 'GH-Proxy ofrece puntos de acceso públicos de solo lectura para scripts, bots y paneles. No se requiere autenticación; todos comparten los límites de tasa del sitio.',
    baseLabel: 'URL base', copy: 'Copiar', copied: 'Copiado', notesTitle: 'Notas generales',
    notes: [
      'Todos los puntos devuelven JSON UTF-8 o flujos binarios y permiten GET/HEAD entre orígenes; no se guardan IP de visitantes, User-Agent ni nombre de repositorio.',
      'Las solicitudes están sujetas a límites de tasa escalonados y una cuota diaria de salida por IP; al superarlas se devuelve 429.',
      'El parámetro repo usa el formato owner/repo; Google Sheets debe compartirse como «cualquier persona con el enlace puede ver».'
    ],
    paramsLabel: 'Parámetros', exampleLabel: 'Ejemplo de llamada',
    sections: [
      { title: 'Proxy y análisis de GitHub', desc: 'Añade la URL base delante de cualquier enlace de GitHub para proxificarlo en streaming, o llama a los puntos de análisis estructurado.', items: [
        { title: 'Proxy Release / Raw / Archive', desc: 'Añade la URL completa de GitHub tal cual; transmite de forma transparente con soporte de reanudación Range.' },
        { title: 'Analizar Releases del repositorio', desc: 'Devuelve la última versión, archivos, tamaños y URL de descarga con una breve caché en memoria.', params: [['repo', 'Obligatorio, formato owner/repo']] },
        { title: 'Analizar ramas del repositorio', desc: 'Devuelve la rama predeterminada y la lista de ramas para elegir el archivo de código fuente.', params: [['repo', 'Obligatorio, owner/repo']] },
        { title: 'Analizar README', desc: 'Devuelve metadatos del repositorio, rama predeterminada y contenido original del README.', params: [['repo', 'Obligatorio, owner/repo']] }
      ] },
      { title: 'Mirrors y convertidores', desc: 'Puntos de aceleración de Docker, npm, SourceForge y Google Sheets.', items: [
        { title: 'Proxy de Docker Registry', desc: 'Descarga gh.gpt6666.org/{image} directamente o configúralo como registry-mirrors.' },
        { title: 'Mirror de registro npm', desc: 'Proxifica los metadatos y reescribe las URL de tarball manteniendo la verificación de integridad; ruta de instalación de solo lectura.' },
        { title: 'Analizador de directorios SourceForge', desc: 'Analiza un directorio de proyecto o feed RSS en elementos con nombres, rutas, tamaños y enlaces de descarga.', params: [['url', 'URL de página de proyecto o archivo de SourceForge'], ['project / path', 'Opcional, alternativas a url para indicar proyecto y subdirectorio']] },
        { title: 'Google Sheets a JSON', desc: 'Convierte una hoja pública en una matriz de objetos usando la primera fila como claves; raw=1 devuelve los valores mostrados.', params: [['id', 'Obligatorio, ID del documento de Google Sheets'], ['sheet', 'Opcional, nombre de la hoja'], ['raw', 'Opcional, 1 para valores en bruto']] }
      ] }
    ]
  },
  ad: { label: 'Anuncio', cta: 'Saber más' },
  status: {"title": "Estado del servicio", "subtitle": "Disponibilidad en vivo del nodo principal y del borde, servicios upstream y eventos recientes.", "refresh": "Actualizar", "loading": "Cargando…", "updated": "Actualizado", "autoNote": "Se actualiza cada 30 s", "maintenance": "Aviso de mantenimiento", "loadFail": "No se pudo cargar el estado. Inténtalo más tarde.", "nodeTitle": "Nodos de aceleración", "latency": "Latencia", "availability": "Disponibilidad", "samples": "Latencia reciente", "noData": "Sin datos de sondeo", "lastCheck": "Última comprobación", "services": "Servicios upstream", "servicesNote": "Sondeo cada 5 minutos", "events": "Eventos recientes", "eventsEmpty": "No hay incidencias registradas", "eventUp": "Nodo recuperado", "eventDown": "Nodo no disponible", "backHome": "Volver al inicio", "viewAnalytics": "Ver estadísticas", "viewDocs": "Documentación API", "overall": {"operational": "Todos los servicios funcionan", "degraded": "Degradación parcial", "down": "Servicio no disponible", "unknown": "Comprobando estado"}, "overallDesc": {"operational": "El nodo principal y los servicios upstream responden con normalidad.", "degraded": "Algunos nodos o servicios upstream presentan problemas; el resto sigue disponible.", "down": "Los nodos principal y de borde no están disponibles.", "unknown": "Esperando la primera comprobación."}, "nodeNames": {"main": "VPS principal", "edge": "Borde CF"}, "svcNames": {"github": "GitHub", "docker": "Docker Hub", "npm": "NPM", "sourceforge": "SourceForge", "sheets": "Google Sheets"}, "nodeState": {"up": "Operativo", "down": "No disponible", "unknown": "Desconocido"}, "svcState": {"up": "Operativo", "down": "Con problemas", "unknown": "Comprobando"}},
  notFound: {"title": "Página no encontrada", "desc": "La página solicitada no existe. El enlace puede haber caducado o ser incorrecto.", "home": "Volver al inicio", "status": "Estado del servicio"},
  footer: '© GH-Proxy · Puerta de enlace global de aceleración de GitHub',
  footerSource: 'Repositorio de código abierto',
  seo: {
    status: {"title": "Estado del servicio · GH-Proxy", "description": "Disponibilidad en vivo de los nodos principal y CF de GH-Proxy, servicios upstream y eventos recientes."}, notfound: {"title": "Página no encontrada · GH-Proxy", "description": "La página solicitada no existe o el enlace ha caducado."},
    home: { title: 'GH-Proxy · Puerta de enlace global de aceleración de GitHub', description: 'Pega un repositorio para analizar Releases, ramas y README; streaming de Release, Raw, Archive, Gist, Git Clone y REST API con mirror de Docker Hub.' },
    guide: { title: 'Guía · GH-Proxy', description: 'Añade este sitio a cualquier URL de GitHub para acelerar descargas; cubre Release, Raw, Archive, Gist, Git Clone y reescritura global de Git.' },
    faq: { title: 'Preguntas frecuentes · GH-Proxy', description: 'Por qué Releases aparece en blanco, reanudación y descarga multitramo, limitación 429, seguridad de repositorios privados, caché y recursos compatibles.' },
    docker: { title: 'Mirror de Docker Hub · GH-Proxy', description: 'Registra este sitio como mirror de Docker: edita daemon.json, reinicia Docker y docker pull pasará automáticamente por el proxy.' },
    npm: { title: 'Mirror de npm · GH-Proxy', description: 'Apunta npm a este sitio para proxificar metadatos y tarballs sin cambiar la verificación de integridad; solo instalación pública de solo lectura.' },
    sourceforge: { title: 'Aceleración de descargas SourceForge · GH-Proxy', description: 'Resuelve redirecciones de mirror de SourceForge y crea comandos directos / Wget / cURL acelerados con reanudación.' },
    opensheet: { title: 'OpenSheet Sheets a JSON · GH-Proxy', description: 'Convierte un Google Sheet público en una API JSON sin autenticación; pega el ID para previsualizar y copiar el enlace API.' },
    about: { title: 'Acerca del servicio · GH-Proxy', description: 'Qué ofrece este sitio, sus aceleradores de GitHub, Docker, SourceForge y Sheets a JSON, y sus principios y seguridad.' },
    terms: { title: 'Términos del servicio · GH-Proxy', description: 'Aceptación de términos, uso permitido, conducta prohibida y descargo de neutralidad técnica de este servicio de aceleración.' },
    privacy: { title: 'Política de privacidad · GH-Proxy', description: 'Qué información se recopila, cómo se tratan los datos y se cachean en memoria, servicios de terceros y canal de comentarios.' },
    analytics: { title: 'Estadísticas de tráfico · GH-Proxy', description: 'Solicitudes totales en vivo, reparto por servicio, códigos de estado, tendencia de 60 minutos e historial diario de 30 días.' },
    docs: { title: 'Documentación de API pública · GH-Proxy', description: 'Referencia API pública de GH-Proxy: proxy y análisis de GitHub, mirrors Docker / npm, SourceForge y Sheets a JSON.' }
  }
}
