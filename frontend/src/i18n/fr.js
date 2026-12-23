export const fr = {
  nav: { home: 'Accueil', guide: 'Guide', faq: 'FAQ', api: 'Appels API', docker: 'Docker', services: 'Services d’accélération', lang: 'Langue', themeDark: 'Passer au thème clair', themeLight: 'Passer au thème sombre', openMenu: 'Ouvrir le menu', closeMenu: 'Fermer le menu', backTop: 'Retour en haut' },
  speed: {
    title: 'Test de vitesse des nœuds', run: 'Lancer le test', rerun: 'Relancer', running: 'Test en cours…',
    current: 'Nœud actuel', ping: 'Latence', download: 'Vitesse de téléchargement', testing: 'Test en cours', waiting: 'En attente', fail: 'Indisponible',
    note: 'La latence est la meilleure de 3 vérifications de santé ; le débit est estimé avec 5 Mo en mémoire. Il reflète uniquement votre lien vers chaque nœud, se lance manuellement et ne stocke aucune IP.'
  },
  services: [
    { title: 'Accélération GitHub', desc: 'Proxy pour Release, Raw, Archive, Gist et Clone' },
    { title: 'Images Docker', desc: 'Accélère les téléchargements Docker Hub, GHCR, GCR et Quay' },
    { title: 'Miroir npm', desc: 'Proxy des métadonnées et des tarballs npm' },
    { title: 'Téléchargements SourceForge', desc: 'Résout les redirections de miroirs et accélère les liens directs' },
    { title: 'Sheets vers JSON', desc: 'Convertit des Google Sheets publics en JSON sans authentification' },
    { title: 'Statistiques de trafic', desc: 'Requêtes en direct, répartition par catégorie et tendance sur 60 min' }
  ],
  hero: {
    subtitle: 'Passerelle mondiale d’accélération GitHub',
    tagline: 'Collez un lien de dépôt pour analyser Releases, branches et README, puis télécharger les fichiers en un clic.',
    guide: 'Commencer', faq: 'FAQ', docker: 'Accélération Docker'
  },
  eco: {
    title: 'Écosystème d’accélération tout-en-un',
    cards: [
      { title: 'Accélération GitHub', desc: 'Téléchargez Release, Raw, Archive, Gist et Clone via le proxy.' },
      { title: 'Accélération des images Docker', desc: 'Accélère le téléchargement des images Docker Hub, GHCR, GCR et Quay.' },
      { title: 'Accélération des dépendances npm', desc: 'Proxy des métadonnées et tarballs npm sans modifier la vérification d’intégrité.' },
      { title: 'Téléchargements SourceForge', desc: 'Résout les redirections de miroirs et accélère les fichiers volumineux.' },
      { title: 'Google Sheets vers JSON', desc: 'Convertit un Google Sheet public en API JSON sans authentification.' }
    ]
  },
  features: [
    { title: 'Transfert en flux', details: 'Proxy inverse transparent en flux continu, avec reprise Range et téléchargement multi-segments.' },
    { title: 'Aucune rétention', details: 'Pas de cache, pas de modification, aucun paramètre journalisé ; les identifiants des dépôts privés ne sont pas stockés.' },
    { title: 'Couverture complète', details: 'Release, Raw, Archive, Gist, Git Clone et GitHub REST API.' }
  ],
  guide: {
    title: 'Guide d’utilisation', toc: 'Sommaire', menu: 'Menu du sommaire',
    sections: [
      { title: 'Utilisation de base', desc: 'Ajoutez le domaine de ce site devant n’importe quelle URL GitHub :' },
      { title: 'Types d’URL pris en charge', table: [['Type', 'Exemple'], ['Fichier Release', null], ['Fichier Raw', null], ['Archive de branche', null], ['Gist', null], ['Git Clone', null]] },
      { title: 'Réécriture globale de Git', desc: 'Faites passer tous les clones github.com par le proxy :' },
      { title: 'Dépôts privés', desc: 'Les dépôts privés nécessitent des identifiants dans l’URL. L’en-tête Authorization n’est relayé que pour cette connexion et n’est ni journalisé ni mis en cache au bord.' },
      { title: 'Aide-mémoire des commandes', list: ['Télécharger une archive : curl -L -O "https://gh.gpt6666.org/https://github.com/…"', 'Reprendre le téléchargement : wget -c "https://gh.gpt6666.org/…"', 'Cloner : git clone "https://gh.gpt6666.org/https://github.com/…"'] },
      { title: 'Autres ressources GitHub', desc: 'En plus de Release, Raw, Archive, Gist et Clone, ces types de ressources sont aussi accélérés :', table: [
        ['Type', 'Modèle / Exemple', 'Description'],
        ['lien blob', null, 'Converti automatiquement en téléchargement raw pour éviter une page HTML vide'],
        ['patch / diff', null, 'Patchs texte pouvant être transmis à git apply'],
        ['flux Atom', null, 'Flux XML de commits et de versions'],
        ['lien court gh.io', null, 'Le serveur suit la redirection jusqu’à la ressource'],
        ['avatar / image', null, 'Avatars utilisateurs et images OG des dépôts']
      ] },
      { title: 'Sous-modules et dépannage', desc: 'Une fois insteadOf configuré, les URL des sous-modules dans .gitmodules sont réécrites automatiquement :', list: [
        'Désactiver : git config --global --unset url."https://gh.gpt6666.org/https://github.com/".insteadOf',
        'Clone superficiel : git clone --depth 1 <URL du proxy>',
        'Synchroniser les sous-modules : git submodule update --init --recursive'
      ] },
      { title: 'Préfixes multi-registres', desc: 'Outre Docker Hub, GHCR, GCR et Quay sont routés par préfixe vers leur origine :', table: [
        ['Registre', 'Préfixe', 'Référence d’exemple'], ['Docker Hub', null, null], ['GHCR', null, null], ['GCR', null, null], ['Quay', null, null]
      ] },
      { title: 'Autres environnements de déploiement', desc: 'Remplacez directement les références d’image dans Dockerfile, Compose, K8s et Podman :' },
      { title: 'Miroir des dépendances npm', desc: 'Ce site fournit un proxy de registre npm en lecture seule. Pointez le registre vers /npm/ pour relayer métadonnées et tarballs via le nœud principal de Hong Kong tout en conservant dist.integrity ; voir la page npm (/npm) pour des exemples prêts à copier. Ce point d’accès n’est servi que par le nœud principal gh.gpt6666.org ; le nœud de bord Cloudflare ne prend pas encore en charge /npm.', table: [
        ['Cas d’usage', 'Commande / configuration'],
        ['Configuration globale', null], ['Installation ponctuelle', null], ['Fichier .npmrc du projet', null], ['Un seul scope', null], ['Vérifier une version', null], ['Rétablir le registre officiel', null]
      ], list: [
        'Définissez aussi audit=false et fund=false dans le .npmrc du projet. C’est un miroir en lecture seule : login, publish et les écritures audit renvoient 405, sans affecter l’installation des dépendances.',
        'Les binaires précompilés téléchargés par esbuild, puppeteer, electron ou node-sass pendant postinstall ne passent pas par le registre ; configurez leurs miroirs binaires selon la documentation de chaque projet.',
        'Les paquets à scope (ex. @babel/core), npm ci et les lockfiles fonctionnent normalement ; les tarballs sont transmis en flux et jamais enregistrés sur disque.'
      ] },
      { title: 'Nœuds d’accélération', desc: 'Le service fonctionne sur deux nœuds qui se sauvegardent mutuellement ; l’usage et le format des URL sont identiques :', table: [
        ['Nœud', 'Adresse', 'Rôle'], ['Nœud principal (VPS Hong Kong)', null, 'Connexion directe à l’origine, entrée par défaut, sans proxy Cloudflare'], ['Nœud de bord (Cloudflare Worker)', null, 'Relais de bord CF, secours si le nœud principal est indisponible']
      ] }
    ]
  },
  docker: {
    title: 'Miroir Docker Hub', subtitle: 'Enregistrez ce site comme miroir de registre Docker pour que docker pull passe par le proxy',
    mirrorLabel: 'Point d’accès du miroir', backupLabel: 'Nœud de bord de secours (Cloudflare Worker)',
    daemonTitle: 'Configurer daemon.json', daemonDesc: 'Modifiez /etc/docker/daemon.json (créez-le s’il n’existe pas) et ajoutez registry-mirrors :',
    restartTitle: 'Redémarrer Docker', restartDesc: 'Redémarrez le service après l’enregistrement :',
    verifyTitle: 'Vérifier le fonctionnement', verifyDesc: 'Exécutez la commande ci-dessous ; la liste Registry Mirrors indique que c’est actif :',
    usageTitle: 'Utilisation de docker pull', usageTable: [['Type', 'Commande'], ['Image officielle', null], ['Image utilisateur', null], ['Épingler un tag', null]],
    notes: [
      'Docker Hub uniquement ; les autres registres ne sont pas couverts.',
      'Pour les images privées, exécutez d’abord docker login sur votre machine ; les identifiants restent dans le client Docker et ne sont jamais stockés ici.',
      'Les couches sont transmises sans cache disque sur ce site ; les métadonnées du manifeste restent brièvement en mémoire.'
    ],
    copy: 'Copier', copied: 'Copié'
  },
  npm: {
    title: 'Miroir npm', subtitle: 'Pointez le registre npm vers ce site pour relayer métadonnées et tarballs via le nœud principal de Hong Kong, sans modifier la vérification d’intégrité.',
    endpointLabel: 'Point d’accès du registre (nœud principal)',
    endpointNote: 'npm install génère beaucoup de trafic de tarballs ; ce point d’accès n’est fourni que par le VPS de Hong Kong. Le nœud de bord Cloudflare ne prend pas encore en charge /npm.',
    steps: [
      { title: 'Définir comme registre global par défaut', desc: 'Écrivez-le une fois dans la configuration globale npm ; chaque npm install ultérieur utilisera ce site :' },
      { title: 'Utiliser pour une seule installation', desc: 'Sans modifier la configuration globale ; s’applique uniquement à cette commande :' },
      { title: 'Versionner un .npmrc de projet', desc: 'Ajoutez .npmrc à la racine du projet pour que l’équipe et la CI l’utilisent automatiquement. C’est un miroir en lecture seule, désactivez donc les écritures audit/fund :' },
      { title: 'Router un seul scope', desc: 'Conservez le registre par défaut et pointez un seul scope ici (configurations mixtes) :' },
      { title: 'Vérifier la connectivité et les métadonnées', desc: 'Une version retournée signifie que la route des métadonnées fonctionne :' },
      { title: 'Rétablir le registre officiel', desc: 'Revenir au registre officiel npm :' }
    ],
    binaryTitle: 'Limite des binaires natifs', binaryDesc: 'Les binaires précompilés de paquets comme esbuild, puppeteer, electron et node-sass sont téléchargés depuis leurs propres CDN ou GitHub Releases pendant postinstall ; ce ne sont pas des métadonnées ou tarballs du registre et ils ne sont donc pas relayés ici. Pour les miroirs, consultez les binaires fournis par npmmirror et la documentation de chaque projet pour les variables d’environnement exactes :',
    binaryLink: 'Voir le miroir binaire npmmirror ↗',
    notes: [
      'Seuls les métadonnées et tarballs de paquets publics sont pris en charge ; login, publish, paquets privés et écritures audit ne le sont pas.',
      'dist.integrity et shasum sont transmis sans modification, npm vérifie donc toujours l’intégrité localement.',
      'Les métadonnées sont récupérées en direct depuis registry.npmjs.org avec un court cache de 60 s ; les tarballs sont transmis en flux et jamais stockés sur disque.',
      'Les gros arbres de dépendances consomment la bande passante du nœud principal ; en CI, préférez un .npmrc de projet avec npm ci plutôt que de modifier la configuration globale.'
    ],
    copy: 'Copier', copied: 'Copié'
  },
  converter: {
    title: 'Convertisseur de commandes de lien', placeholder: 'Collez une URL GitHub, ex. github.com/owner/repo/archive/refs/heads/main.zip',
    empty: 'Collez un lien pour générer la commande accélérée', copy: 'Copier', copied: 'Copié', examplesLabel: 'Exemples : ',
    tabs: { direct: 'Direct', clone: 'Git Clone', wget: 'Wget', curl: 'cURL' },
    examples: [{ label: 'Fichier Release' }, { label: 'Archive source' }, { label: 'Fichier Raw' }, { label: 'Git clone' }]
  },
  dconv: {
    placeholder: 'Nom d’image, ex. nginx:latest ou ghcr.io/owner/app:tag', empty: 'Saisissez une image pour générer la référence accélérée',
    copy: 'Copier', copied: 'Copié', examplesLabel: 'Exemples : ', tabs: { pull: 'docker pull', podman: 'Podman', raw: 'Référence' },
    examples: [{ label: 'nginx:latest' }, { label: 'redis:alpine' }, { label: 'node:20-alpine' }, { label: 'Exemple GHCR' }]
  },
  sf: {
    title: 'Miroir SourceForge', subtitle: 'Résout les redirections de miroirs SourceForge sans sauts répétés ni limitation, directement jusqu’à un nœud de bord.',
    placeholder: 'Collez un lien de fichier SourceForge, ex. downloads.sourceforge.net/project/sevenzip/...', empty: 'Collez un lien pour générer le lien direct accéléré',
    copy: 'Copier', copied: 'Copié', examplesLabel: 'Populaires : ', tabs: { direct: 'Direct', wget: 'Wget', curl: 'cURL' },
    examples: [{ label: '7-Zip' }, { label: 'Rufus' }, { label: 'KeePass' }, { label: 'MinGW-w64' }],
    notesTitle: 'Remarques', notes: [
      'Prend en charge les pages de téléchargement de fichiers de projet (/projects/…/files/…/download) et les liens directs downloads.sourceforge.net.',
      'Le proxy suit les redirections de miroir jusqu’au nœud le plus proche ; les fichiers volumineux prennent en charge la reprise et les segments parallèles.',
      'Seuls les fichiers publics téléchargeables sont relayés ; les pages de description de projet (HTML) ne le sont pas.'
    ],
    parseTitle: 'Parcourir les fichiers du projet', parseSubtitle: 'Collez une page de projet ou un lien de fichier SourceForge pour lister dossiers, fichiers téléchargeables et liens accélérés.',
    parsePlaceholder: 'Collez un lien de projet, ex. sourceforge.net/projects/sevenzip/files/', parseBtn: 'Analyser le projet', parsing: 'Analyse…',
    colName: 'Nom', colSize: 'Taille', colDate: 'Modifié', colDownloads: 'Téléchargements', dir: 'Dossier', file: 'Fichier',
    download: 'Télécharger', openDir: 'Ouvrir le dossier', parent: 'Dossier parent', emptyItems: 'Aucun fichier téléchargeable dans ce dossier',
    errBlocked: 'SourceForge a temporairement bloqué la requête du serveur, réessayez plus tard', errFail: 'Échec de l’analyse, vérifiez le lien et réessayez',
    rssNote: 'Dernières versions du flux RSS officiel. Les versions plus anciennes et l’arborescence complète sont consultables via un lien de dossier spécifique.',
    crumbHome: 'Racine',
    parseNote: 'Remarque : l’analyse SourceForge liste les fichiers et liens de téléchargement du dossier Files ; le code source se trouve dans le dépôt Git/SVN du projet et doit être cloné séparément ; le README et la documentation suivent les fichiers correspondants de la liste.'
  },
  sheet: {
    title: 'OpenSheet : Sheets vers JSON', subtitle: 'Transformez un Google Sheet public en API JSON légère sans authentification Google Cloud ni clé API.',
    idLabel: 'Lien de la feuille ou ID de Spreadsheet', idPlaceholder: 'Collez un lien ou l’ID entre /d/ et /edit',
    sheetLabel: 'Nom ou index de la feuille (facultatif)', sheetPlaceholder: 'ex. list ou 1', rawLabel: 'Valeurs brutes', go: 'Générer et prévisualiser', loading: 'Chargement…',
    copy: 'Copier', copied: 'Copié', error: 'Échec de la récupération', errorEmpty: 'Collez d’abord un lien ou un ID de feuille', empty: 'Aucune donnée dans la feuille',
    stepsTitle: 'Trois étapes', steps: [
      'Dans Google Sheets, cliquez sur Partager et choisissez « Tout utilisateur disposant du lien peut consulter ».',
      'Extrayez l’ID situé entre /d/ et /edit dans la barre d’adresse et collez-le ci-dessus.',
      'Utilisez le lien API généré pour obtenir des objets JSON propres par ligne dans votre frontend ou application.'
    ]
  },
  faq: {
    title: 'FAQ', toc: 'Sommaire', menu: 'Menu du sommaire',
    items: [
      { q: 'Pourquoi la page Releases s’affiche-t-elle vide ?', a: '/releases/tag/... est une page web GitHub (HTML). Ce service ne relaie que les fichiers téléchargeables, pas les pages web ; les styles, scripts et appels API de la page ne passent pas par le proxy, seule une structure vide apparaît. Consultez les notes de version directement sur GitHub ; pour les fichiers, utilisez un lien /releases/download/version/fichier en ajoutant le domaine de ce site devant.' },
      { q: 'La reprise et le téléchargement multi-thread fonctionnent-ils ?', a: 'Oui. Les en-têtes Range sont transmis tels quels, donc wget -c et les segments aria2 fonctionnent ; les réponses renvoient 206 Partial Content avec Content-Range.' },
      { q: 'Pourquoi est-ce lent ou pourquoi une erreur 429 ?', a: 'GitHub limite par IP de sortie. Les requêtes anonymes sont limitées aux heures de pointe (403 / 429). Évitez les heures de pointe, ajoutez un Token personnel pour api.github.com afin d’augmenter le quota, ou utilisez des segments parallèles pour les gros fichiers.' },
      { q: 'Est-ce sûr pour les dépôts privés ?', a: 'Le proxy transmet en flux sans stocker le corps de la requête. Les requêtes portant un Token ne sont jamais écrites dans le cache de bord. Ne publiez pas d’URL avec identifiants sur des pages publiques.' },
      { q: 'Qu’est-ce qui est mis en cache ?', a: 'Uniquement les GET publics renvoyant 200, sans Range ni Authorization et dans la limite de taille. Les dépôts privés et les requêtes avec Range ne sont jamais mis en cache.' },
      { q: 'Quelles ressources sont prises en charge ?', a: 'GitHub : fichiers Release, Raw, Archive, Gist, REST API, avatars et images de dépôt ; Docker : images Docker Hub, GHCR, GCR et Quay ; npm : accélération en lecture seule des métadonnées et tarballs publics (/npm/) ; plus un proxy de téléchargement SourceForge et la conversion de Google Sheets publics en JSON. La navigation web GitHub, les artefacts Actions et les pages de dépôts privés ne sont pas couverts.' },
      { q: 'docker pull renvoie 401 / 403, que faire ?', a: 'Les images publiques se téléchargent anonymement. 401 signifie généralement un préfixe library/ manquant ou une image non publiée ; 403 indique une image privée ou nécessitant une connexion. Pour les images privées, faites d’abord docker login sur l’origine puis utilisez le miroir ; ce service ne stocke jamais vos identifiants. Les références GHCR / GCR / Quay nécessitent leur préfixe de registre (voir « Préfixes multi-registres » dans le guide).' },
      { q: 'Comment router npm install via ce miroir ?', a: 'Pointez le registre npm vers https://gh.gpt6666.org/npm/ : exécutez npm config set registry https://gh.gpt6666.org/npm/ globalement, ajoutez --registry=https://gh.gpt6666.org/npm/ pour une installation, ou écrivez registry=https://gh.gpt6666.org/npm/ dans le .npmrc du projet. Voir la page npm (/npm) et la section « Miroir des dépendances npm » du guide pour des exemples complets. Ce point d’accès n’est fourni que par le nœud principal de Hong Kong ; le nœud de bord Cloudflare ne le prend pas encore en charge.' },
      { q: 'Pourquoi les binaires esbuild / puppeteer / electron ne sont-ils pas accélérés ?', a: 'Leurs binaires précompilés sont téléchargés depuis leurs propres CDN ou GitHub Releases pendant postinstall, et non comme métadonnées ou tarballs npm ; le proxy de registre ne les couvre donc pas. Configurez le miroir binaire de chaque projet selon sa documentation ; les dépendances JavaScript ordinaires passent bien par ce site.' },
      { q: 'npm signale des échecs audit ou 405 ; puis-je publier ou utiliser des paquets privés ?', a: 'C’est un miroir en lecture seule de paquets publics ; login, publish, paquets privés et écritures audit ne sont pas pris en charge et renvoient 405. Un échec audit après installation n’est qu’un avertissement sans effet sur l’installation ; définissez audit=false et fund=false dans .npmrc pour le masquer. Revenez au registre officiel pour npm publish, login ou les paquets privés.' },
      { q: 'Les gros fichiers se coupent ou expirent', a: 'Privilégiez wget -c ou aria2 pour la reprise et les segments parallèles ; Range est transmis tel quel. Réessayez si l’origine coupe la connexion. Ne partagez jamais publiquement des liens de téléchargement privés contenant des Tokens.' }
    ]
  },
  about: {
    title: 'À propos du service',
    sections: [
      { title: 'Présentation', paras: ['Ce site est un miroir et proxy de ressources open source neutre pour les développeurs, chercheurs et mainteneurs. Il répond aux problèmes courants : échecs de téléchargement GitHub Release, clones lents, délais d’attente pour les images de conteneurs, téléchargements SourceForge lents et accès peu pratique aux feuilles publiques à cause des fluctuations de routage transfrontalier. Aucun logiciel local n’est nécessaire : ajoutez le domaine de ce site devant le lien d’origine pour passer par le réseau accéléré.'] },
      { title: 'Ce que nous proposons', list: [
        'GitHub : proxy de téléchargement pour Release, Raw, Archive, Gist, REST API, avatars et images de dépôt',
        'Images de conteneurs : téléchargements accélérés Docker Hub, GHCR, GCR et Quay',
        'Dépendances npm : proxy en lecture seule des métadonnées et tarballs publics',
        'SourceForge : résolution des redirections de miroirs et création de liens et commandes directs rapides',
        'OpenSheet : conversion de Google Sheets publics en API JSON sans authentification'
      ] },
      { title: 'Principes et sécurité', list: [
        'Proxy inverse transparent en flux pur : les données sont relayées en mémoire en temps réel ; les codes et binaires tiers ne sont jamais enregistrés sur disque',
        'Chiffrement HTTPS/TLS de bout en bout entre le client et ce site, et entre ce site et les origines',
        'Aucune modification ni journal d’audit : le contenu n’est pas altéré, aucun script publicitaire n’est injecté et les paramètres privés ne sont pas journalisés'
      ] },
      { title: 'Contact et retours', paras: ['En cas de problème de nœud, de certificat ou pour suggérer une amélioration, contactez-nous via les canaux indiqués dans le guide de ce site.'] }
    ]
  },
  terms: {
    title: 'Conditions d’utilisation', updated: 'Dernière mise à jour : décembre 2026',
    sections: [
      { title: 'Acceptation et champ d’application', paras: ['En accédant ou en utilisant les pages, convertisseurs ou toute ressource relayée par ce site, vous confirmez avoir lu, compris et accepté les présentes Conditions d’utilisation. Si vous n’acceptez pas une partie de ces conditions, cessez d’utiliser le service.'] },
      { title: 'Usage autorisé et comportements interdits', list: [
        'Le service est fourni uniquement pour le développement logiciel licite, la recherche académique, la distribution de miroirs et les builds automatisés',
        'Ne extrayez, ne relayez et ne distribuez pas de logiciels malveillants, chevaux de Troie, rançongiciels ou outils de pénétration non autorisés',
        'Ne l’utilisez pas pour violer la propriété intellectuelle, les secrets commerciaux ou les droits d’auteur de tiers',
        'N’exécutez pas de scans abusifs, d’attaques CC ou d’épuisement de ressources contre ce site ou l’infrastructure GitHub, Docker Hub, SourceForge, etc.'
      ] },
      { title: 'Avertissement et neutralité', paras: ['En tant que proxy inverse de flux techniquement neutre, ce site ne possède pas, ne contrôle pas et ne garantit ni l’authenticité, ni la légalité, ni l’intégrité des fichiers hébergés sur GitHub, Docker Hub, SourceForge et autres plateformes. Vous êtes responsable de l’audit des scripts ou binaires téléchargés ou exécutés et en assumez les risques.'] },
      { title: 'Interprétation et retours', paras: ['Pour toute question sur ces conditions, tout signalement de conformité ou toute réclamation de droits d’auteur, utilisez les canaux indiqués dans le guide de ce site.'] }
    ]
  },
  privacy: {
    title: 'Politique de confidentialité', updated: 'Dernière mise à jour : décembre 2026',
    sections: [
      { title: 'Informations collectées', paras: ['Ce site ne nécessite pas de compte et ne collecte pas de données sensibles telles que numéros d’identité, téléphones, mots de passe ou contacts. Les serveurs conservent uniquement un minimum de journaux techniques réseau standards (IP anonymisée, chemin de requête, User-Agent, statut de réponse et horodatage), utilisés uniquement pour prévenir les abus et mesurer la qualité de la bande passante, et purgés sur une courte fenêtre glissante.'] },
      { title: 'Traitement des données et cache', paras: ['Le contenu des dépôts, les fichiers Release ou les données de feuilles relayés par ce site ne sont pas enregistrés sur le disque local. Les requêtes sont relayées via un pipeline en mémoire puis libérées ; les requêtes privées ou porteuses d’identifiants ne sont jamais placées dans le cache public.'] },
      { title: 'Services tiers', paras: ['Ce site n’offre ni paiement, ni inscription, ni système de comptes. Lorsque vous êtes redirigé vers GitHub, Docker Hub, SourceForge, Google Sheets ou d’autres plateformes tierces, leurs propres politiques de confidentialité régissent la collecte et le traitement de vos données.'] },
      { title: 'Questions et retours', paras: ['Pour toute question sur cette politique ou demande de conformité, utilisez les canaux indiqués dans le guide de ce site.'] }
    ]
  },
  analytics: {
    title: 'Statistiques de trafic', online: 'Nœud en ligne', uptime: 'Temps de fonctionnement', total: 'Requêtes totales', bytes: 'Trafic relayé',
    success: 'Réussies', failed: 'Échouées', categoryTitle: 'Par service', statusTitle: 'Répartition par code de statut', trendTitle: 'Requêtes · 60 dernières minutes', nodeTitle: 'Nœud et origines',
    nodes: [
      'Configuration à deux nœuds : le nœud principal sur un VPS à Hong Kong, gh.gpt6666.org, et un nœud de bord Cloudflare Worker, cf-proxy.gpt6666.org, qui relaient de manière transparente vers GitHub, Docker Hub, GHCR, GCR, Quay, SourceForge et Google Sheets',
      'Les compteurs en mémoire sont aussi agrégés par jour et conservés sur le nœud principal pendant 90 jours, l’historique survit donc aux redémarrages tandis que les compteurs du processus courant repartent de zéro'
    ],
    note: 'Seuls les totaux de requêtes, catégories, codes de statut et octets relayés sont enregistrés. Les IP des visiteurs, User-Agents et noms de dépôts ne sont pas stockés ; l’historique quotidien provient du nœud principal.',
    dailyTitle: 'Requêtes · 7 / 30 derniers jours (nœud principal)', dailyNote: 'Agrégé par jour calendaire Asia/Shanghai avec uniquement comptages et octets. Les compteurs du processus courant sont en mémoire ; l’historique quotidien est conservé 90 jours.',
    range7: '7 jours', range30: '30 jours', dailyTotal: 'Requêtes', dailyBytes: 'Trafic', dailyError: 'Erreurs',
    edgeNote: 'Les statistiques du nœud de bord sont agrégées entre isolates Worker via KV et sont approximatives ; les compteurs se réinitialisent après un démarrage à froid de l’isolate, et les octets relayés peuvent être légèrement sous-estimés à cause de la synchronisation inter-isolates, d’où de petits écarts avec le nœud principal.',
    mainNode: 'VPS principal', edgeNode: 'Bord CF', mergedTitle: 'Nœuds combinés', offline: 'Hors ligne / indisponible', refresh: 'Actualiser', empty: 'Aucune requête pour l’instant',
    cats: { github: 'GitHub', registry: 'Images Docker', npm: 'Paquets npm', speed: 'Tests de vitesse', sourceforge: 'SourceForge', sheet: 'Sheets vers JSON' },
    status: { '2xx': '2xx succès', '3xx': '3xx redirection', '4xx': '4xx client', '5xx': '5xx serveur' },
    securityTitle: 'Blocages de sécurité', securityNote: 'Blocages agrégés par motif. Seuls des compteurs sont conservés — aucune IP, User-Agent ni URL cible. Les blocages du nœud de bord CF et des règles de plateforme figurent dans le tableau de bord Cloudflare.',
    security: { hotlink: 'Hotlink', rate: 'Limite de débit', busy: 'Concurrence', quota: 'Quota de trafic', blocked: 'Liste de blocage IP' }
  },
  notice: { maintenance: 'Maintenance', notice: 'Annonce', more: 'En savoir plus', close: 'Fermer l’annonce' },
  apiDocs: {
    title: 'Documentation API publique', subtitle: 'GH-Proxy expose des points d’accès publics en lecture seule pour scripts, bots et tableaux de bord. Aucune authentification n’est requise ; tous partagent les limites de débit du site.',
    baseLabel: 'URL de base', copy: 'Copier', copied: 'Copié', notesTitle: 'Remarques générales',
    notes: [
      'Tous les points renvoient du JSON UTF-8 ou des flux binaires et autorisent GET/HEAD cross-origin ; aucune IP de visiteur, User-Agent ou nom de dépôt n’est stocké.',
      'Les requêtes sont soumises à des limites de débit graduées et à un quota quotidien de sortie par IP ; en cas de dépassement, 429 est renvoyé.',
      'Le paramètre repo utilise le format owner/repo ; Google Sheets doit être partagé avec « toute personne disposant du lien peut consulter ».'
    ],
    paramsLabel: 'Paramètres', exampleLabel: 'Exemple d’appel',
    sections: [
      { title: 'Proxy et analyse GitHub', desc: 'Ajoutez l’URL de base devant n’importe quel lien GitHub pour un proxy en flux, ou appelez les points d’analyse structurée.', items: [
        { title: 'Proxy Release / Raw / Archive', desc: 'Ajoutez l’URL GitHub complète telle quelle ; transfert transparent avec prise en charge de la reprise Range.' },
        { title: 'Analyser les Releases du dépôt', desc: 'Renvoie la dernière version, les fichiers, tailles et URL de téléchargement avec un court cache en mémoire.', params: [['repo', 'Obligatoire, format owner/repo']] },
        { title: 'Analyser les branches du dépôt', desc: 'Renvoie la branche par défaut et la liste des branches pour choisir l’archive source.', params: [['repo', 'Obligatoire, owner/repo']] },
        { title: 'Analyser le README', desc: 'Renvoie les métadonnées du dépôt, la branche par défaut et le contenu brut du README.', params: [['repo', 'Obligatoire, owner/repo']] }
      ] },
      { title: 'Miroirs et convertisseurs', desc: 'Points d’accélération Docker, npm, SourceForge et Google Sheets.', items: [
        { title: 'Proxy Docker Registry', desc: 'Téléchargez gh.gpt6666.org/{image} directement ou configurez-le comme registry-mirrors.' },
        { title: 'Miroir de registre npm', desc: 'Relaye les métadonnées et réécrit les URL de tarball tout en conservant les contrôles d’intégrité ; installation en lecture seule.' },
        { title: 'Analyseur de dossier SourceForge', desc: 'Analyse un dossier de projet ou un flux RSS en éléments avec noms, chemins, tailles et liens de téléchargement.', params: [['url', 'URL de page de projet ou de fichier SourceForge'], ['project / path', 'Facultatif, alternative à url pour indiquer projet et sous-dossier']] },
        { title: 'Google Sheets vers JSON', desc: 'Convertit une feuille publique en tableau d’objets avec la première ligne comme clés ; raw=1 conserve les valeurs affichées.', params: [['id', 'Obligatoire, ID du document Google Sheets'], ['sheet', 'Facultatif, nom de la feuille'], ['raw', 'Facultatif, 1 pour les valeurs brutes']] }
      ] }
    ]
  },
  ad: { label: 'Annonce', cta: 'En savoir plus' },
  status: {"title": "État des services", "subtitle": "Disponibilité en direct du nœud principal et de la périphérie, des services amont et des événements récents.", "refresh": "Actualiser", "loading": "Chargement…", "updated": "Mis à jour", "autoNote": "Actualisation toutes les 30 s", "maintenance": "Avis de maintenance", "loadFail": "Impossible de charger l’état. Réessayez plus tard.", "nodeTitle": "Nœuds d’accélération", "latency": "Latence", "availability": "Disponibilité", "samples": "Latence récente", "noData": "Aucune donnée", "lastCheck": "Dernière vérification", "services": "Services amont", "servicesNote": "Sondage toutes les 5 minutes", "events": "Événements récents", "eventsEmpty": "Aucun incident enregistré", "eventUp": "Nœud rétabli", "eventDown": "Nœud indisponible", "backHome": "Retour à l’accueil", "viewAnalytics": "Voir les statistiques", "viewDocs": "Documentation API", "overall": {"operational": "Tous les services fonctionnent", "degraded": "Dégradation partielle", "down": "Service indisponible", "unknown": "Vérification en cours"}, "overallDesc": {"operational": "Le nœud principal et les services amont répondent normalement.", "degraded": "Certains nœuds ou services amont rencontrent un incident ; le reste fonctionne.", "down": "Les nœuds principal et de périphérie sont indisponibles.", "unknown": "En attente de la première vérification."}, "nodeNames": {"main": "VPS principal", "edge": "Périphérie CF"}, "svcNames": {"github": "GitHub", "docker": "Docker Hub", "npm": "NPM", "sourceforge": "SourceForge", "sheets": "Google Sheets"}, "nodeState": {"up": "Opérationnel", "down": "Indisponible", "unknown": "Inconnu"}, "svcState": {"up": "Opérationnel", "down": "Incident", "unknown": "Vérification"}},
  notFound: {"title": "Page introuvable", "desc": "La page demandée n’existe pas. Le lien est peut-être expiré ou incorrect.", "home": "Retour à l’accueil", "status": "État des services"},
  footer: '© GH-Proxy · Passerelle mondiale d’accélération GitHub',
  footerSource: 'Dépôt open source',
  seo: {
    status: {"title": "État des services · GH-Proxy", "description": "Disponibilité en direct des nœuds principal et CF de GH-Proxy, des services amont et des événements récents."}, notfound: {"title": "Page introuvable · GH-Proxy", "description": "La page demandée n’existe pas ou le lien a expiré."},
    home: { title: 'GH-Proxy · Passerelle mondiale d’accélération GitHub', description: 'Collez un dépôt pour analyser Releases, branches et README ; transfert en flux de Release, Raw, Archive, Gist, Git Clone et REST API, avec miroir Docker Hub.' },
    guide: { title: 'Guide · GH-Proxy', description: 'Ajoutez ce site devant toute URL GitHub pour accélérer les téléchargements ; couvre Release, Raw, Archive, Gist, Git Clone et réécriture globale de Git.' },
    faq: { title: 'FAQ · GH-Proxy', description: 'Pourquoi la page Releases est vide, reprise et téléchargement multi-thread, limitation 429, sécurité des dépôts privés, cache et ressources prises en charge.' },
    docker: { title: 'Miroir Docker Hub · GH-Proxy', description: 'Enregistrez ce site comme miroir Docker : modifiez daemon.json, redémarrez Docker et docker pull passe automatiquement par le proxy.' },
    npm: { title: 'Miroir npm · GH-Proxy', description: 'Pointez npm vers ce site pour relayer métadonnées et tarballs sans modifier les contrôles d’intégrité ; installation publique en lecture seule.' },
    sourceforge: { title: 'Accélération des téléchargements SourceForge · GH-Proxy', description: 'Résout les redirections de miroirs SourceForge et crée des commandes directes / Wget / cURL accélérées avec reprise.' },
    opensheet: { title: 'OpenSheet Sheets vers JSON · GH-Proxy', description: 'Convertit un Google Sheet public en API JSON sans authentification ; collez l’ID pour prévisualiser et copier le lien API.' },
    about: { title: 'À propos du service · GH-Proxy', description: 'Présentation du site, accélérateurs GitHub, Docker, SourceForge et Sheets vers JSON, principes et sécurité.' },
    terms: { title: 'Conditions d’utilisation · GH-Proxy', description: 'Acceptation des conditions, usage autorisé, comportements interdits et avertissement de neutralité technique du service.' },
    privacy: { title: 'Politique de confidentialité · GH-Proxy', description: 'Informations collectées, traitement et cache en mémoire, services tiers et canal de retour sur la confidentialité.' },
    analytics: { title: 'Statistiques de trafic · GH-Proxy', description: 'Requêtes totales en direct, part par service, codes de statut, tendance sur 60 minutes et historique quotidien sur 30 jours.' },
    docs: { title: 'Documentation API publique · GH-Proxy', description: 'Référence API publique GH-Proxy : proxy et analyse GitHub, miroirs Docker / npm, SourceForge et Sheets vers JSON.' }
  }
}
