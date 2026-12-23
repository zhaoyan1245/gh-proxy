export const de = {
  nav: { home: 'Startseite', guide: 'Anleitung', faq: 'FAQ', api: 'API-Aufrufe', docker: 'Docker', services: 'Beschleunigungsdienste', lang: 'Sprache', themeDark: 'Zum hellen Design wechseln', themeLight: 'Zum dunklen Design wechseln', openMenu: 'Menü öffnen', closeMenu: 'Menü schließen', backTop: 'Nach oben' },
  speed: {
    title: 'Knoten-Geschwindigkeitstest', run: 'Test starten', rerun: 'Erneut testen', running: 'Test läuft…',
    current: 'Aktueller Knoten', ping: 'Latenz', download: 'Download-Geschwindigkeit', testing: 'Test läuft', waiting: 'Wartet', fail: 'Nicht verfügbar',
    note: 'Die Latenz ist der beste Wert aus 3 Gesundheitsprüfungen; die Downloadrate wird mit 5 MB im Speicher geschätzt. Sie spiegelt nur Ihre Verbindung zu jedem Knoten wider, läuft manuell und speichert keine IP.'
  },
  services: [
    { title: 'GitHub-Beschleunigung', desc: 'Proxy für Release-, Raw-, Archive-, Gist- und Clone-Downloads' },
    { title: 'Docker-Images', desc: 'Beschleunigt Abrufe von Docker Hub, GHCR, GCR und Quay' },
    { title: 'npm-Mirror', desc: 'Proxy für npm-Metadaten und Tarball-Downloads' },
    { title: 'SourceForge-Downloads', desc: 'Löst Mirror-Weiterleitungen auf und beschleunigt Direktlinks' },
    { title: 'Sheets zu JSON', desc: 'Öffentliche Google Sheets ohne Authentifizierung in JSON umwandeln' },
    { title: 'Traffic-Statistiken', desc: 'Live-Anfragen, Kategorienanteile und 60-Minuten-Verlauf' }
  ],
  hero: {
    subtitle: 'Globale GitHub-Beschleunigungs-Gateway',
    tagline: 'Repo-Link einfügen, Releases, Branches und README analysieren und Dateien mit einem Klick beschleunigt herunterladen.',
    guide: 'Loslegen', faq: 'FAQ', docker: 'Docker-Beschleunigung'
  },
  eco: {
    title: 'Ganzheitliches Beschleunigungs-Ökosystem',
    cards: [
      { title: 'GitHub-Beschleunigung', desc: 'Release-, Raw-, Archive-, Gist- und Clone-Downloads über den Proxy.' },
      { title: 'Docker-Image-Beschleunigung', desc: 'Beschleunigt das Ziehen von Docker Hub-, GHCR-, GCR- und Quay-Images.' },
      { title: 'npm-Abhängigkeitsbeschleunigung', desc: 'Proxy für npm-Metadaten und Tarballs bei unveränderter Integritätsprüfung.' },
      { title: 'SourceForge-Downloads', desc: 'Löst Mirror-Weiterleitungen auf und beschleunigt große Dateien.' },
      { title: 'Google Sheets zu JSON', desc: 'Öffentliche Google Sheets ohne Authentifizierung in eine JSON-API umwandeln.' }
    ]
  },
  features: [
    { title: 'Streaming-Weiterleitung', details: 'Reiner transparenter Streaming-Reverse-Proxy mit Range-Wiederaufnahme und parallelen Teilen.' },
    { title: 'Keine Datenspeicherung', details: 'Kein Cache, keine Änderung, keine Protokollierung von Parametern; Zugangsdaten privater Repos werden nicht gespeichert.' },
    { title: 'Volle Abdeckung', details: 'Release, Raw, Archive, Gist, Git Clone und GitHub REST API.' }
  ],
  guide: {
    title: 'Anleitung', toc: 'Inhalt', menu: 'Inhaltsmenü',
    sections: [
      { title: 'Grundlegende Verwendung', desc: 'Stellen Sie die Domain dieser Website jeder GitHub-URL voran:' },
      { title: 'Unterstützte URL-Typen', table: [['Typ', 'Beispiel'], ['Release-Datei', null], ['Raw-Datei', null], ['Branch-Archiv', null], ['Gist', null], ['Git Clone', null]] },
      { title: 'Globale Git-Umschreibung', desc: 'Alle Klone von github.com über den Proxy leiten:' },
      { title: 'Private Repositories', desc: 'Private Repositories benötigen Zugangsdaten in der URL. Der Authorization-Header wird nur für diese Verbindung weitergegeben und weder protokolliert noch am Edge gespeichert.' },
      { title: 'Befehlsübersicht', list: ['Archiv laden: curl -L -O "https://gh.gpt6666.org/https://github.com/…"', 'Download fortsetzen: wget -c "https://gh.gpt6666.org/…"', 'Klonen: git clone "https://gh.gpt6666.org/https://github.com/…"'] },
      { title: 'Weitere GitHub-Ressourcen', desc: 'Neben Release, Raw, Archive, Gist und Clone werden auch diese Typen beschleunigt:', table: [
        ['Typ', 'Vorlage / Beispiel', 'Beschreibung'],
        ['blob-Link', null, 'Wird automatisch in Raw-Download umgewandelt, um eine leere HTML-Seite zu vermeiden'],
        ['Patch / Diff', null, 'Text-Patches, die an git apply weitergegeben werden können'],
        ['Atom-Feed', null, 'XML-Feeds für Commits und Releases'],
        ['gh.io-Kurzlink', null, 'Der Server folgt der Weiterleitung zur Ressource'],
        ['Avatar / Bild', null, 'Benutzer-Avatare und Repo-OG-Coverbilder']
      ] },
      { title: 'Submodule und Fehlerbehebung', desc: 'Nach Einrichtung von insteadOf werden Submodul-URLs in .gitmodules automatisch umgeschrieben:', list: [
        'Deaktivieren: git config --global --unset url."https://gh.gpt6666.org/https://github.com/".insteadOf',
        'Shallow Clone: git clone --depth 1 <Proxy-URL>',
        'Submodule synchronisieren: git submodule update --init --recursive'
      ] },
      { title: 'Präfixe für mehrere Registries', desc: 'Neben Docker Hub werden GHCR, GCR und Quay per Präfix an ihre Quelle geroutet:', table: [
        ['Registry', 'Präfix', 'Beispielreferenz'], ['Docker Hub', null, null], ['GHCR', null, null], ['GCR', null, null], ['Quay', null, null]
      ] },
      { title: 'Weitere Deployment-Umgebungen', desc: 'Image-Referenzen direkt in Dockerfile, Compose, K8s und Podman ersetzen:' },
      { title: 'npm-Abhängigkeits-Mirror', desc: 'Diese Website bietet einen schreibgeschützten npm-Registry-Proxy. Richten Sie die Registry auf /npm/, dann werden Metadaten und Tarballs über den Hauptknoten in Hongkong weitergeleitet, wobei dist.integrity erhalten bleibt; fertige Beispiele finden Sie auf der npm-Seite (/npm). Dieser Endpunkt wird nur vom Hauptknoten gh.gpt6666.org bereitgestellt; der Cloudflare-Edge-Knoten unterstützt /npm noch nicht.', table: [
        ['Szenario', 'Befehl / Konfiguration'],
        ['Global setzen', null], ['Einmalige Installation', null], ['Projekt-.npmrc', null], ['Nur ein Scope', null], ['Version prüfen', null], ['Offizielle Registry wiederherstellen', null]
      ], list: [
        'Setzen Sie im Projekt-.npmrc außerdem audit=false und fund=false. Dies ist ein schreibgeschützter Mirror: login, publish und audit-Schreibvorgänge liefern 405, die Installation von Abhängigkeiten bleibt jedoch unberührt.',
        'Vorkompilierte Binärdateien, die esbuild, puppeteer, electron oder node-sass während postinstall laden, laufen nicht über die Registry; konfigurieren Sie deren eigene Binär-Mirrors gemäß der Projektdokumentation.',
        'Scoped-Pakete (z. B. @babel/core), npm ci und Lockfiles funktionieren normal; Tarballs werden gestreamt und nie auf der Festplatte gespeichert.'
      ] },
      { title: 'Beschleunigungsknoten', desc: 'Der Dienst läuft auf zwei Knoten, die sich gegenseitig absichern; Nutzung und URL-Format sind identisch:', table: [
        ['Knoten', 'Adresse', 'Rolle'], ['Hauptknoten (Hongkong-VPS)', null, 'Direkte Verbindung zur Quelle, Standardeingang, kein Cloudflare-Proxy'], ['Edge-Knoten (Cloudflare Worker)', null, 'CF-Edge-Relay, Rückfall wenn der Hauptknoten nicht erreichbar ist']
      ] }
    ]
  },
  docker: {
    title: 'Docker Hub Mirror', subtitle: 'Registrieren Sie diese Website als Docker-Registry-Mirror, damit docker pull über den Proxy läuft',
    mirrorLabel: 'Mirror-Endpunkt', backupLabel: 'Reserve-Edge-Knoten (Cloudflare Worker)',
    daemonTitle: 'daemon.json konfigurieren', daemonDesc: 'Bearbeiten Sie /etc/docker/daemon.json (falls nicht vorhanden, anlegen) und fügen Sie registry-mirrors hinzu:',
    restartTitle: 'Docker neu starten', restartDesc: 'Starten Sie den Dienst nach dem Speichern neu:',
    verifyTitle: 'Funktion prüfen', verifyDesc: 'Führen Sie den folgenden Befehl aus; die Liste Registry Mirrors zeigt an, dass er aktiv ist:',
    usageTitle: 'Abrufverwendung', usageTable: [['Typ', 'Befehl'], ['Offizielles Image', null], ['Benutzer-Image', null], ['Tag festlegen', null]],
    notes: [
      'Nur Docker Hub; andere Registries sind nicht abgedeckt.',
      'Für private Images zuerst docker login auf Ihrem Rechner ausführen; die Zugangsdaten bleiben beim Docker-Client und werden hier nie gespeichert.',
      'Layer werden ohne Festplatten-Cache gestreamt; Manifest-Metadaten bleiben nur kurz im Speicher.'
    ],
    copy: 'Kopieren', copied: 'Kopiert'
  },
  npm: {
    title: 'npm-Mirror', subtitle: 'Richten Sie die npm-Registry auf diese Website, damit Metadaten und Tarballs über den Hauptknoten in Hongkong laufen und die Integritätsprüfung unverändert bleibt.',
    endpointLabel: 'Registry-Endpunkt (Hauptknoten)',
    endpointNote: 'npm install erzeugt viel Tarball-Verkehr; dieser Endpunkt wird nur vom Hongkong-VPS bereitgestellt. Der Cloudflare-Edge-Knoten unterstützt /npm noch nicht.',
    steps: [
      { title: 'Als globale Standard-Registry setzen', desc: 'Einmal in der globalen npm-Konfiguration eintragen; jedes spätere npm install nutzt diese Website:' },
      { title: 'Für eine einzelne Installation verwenden', desc: 'Keine globale Änderung; gilt nur für diesen Befehl:' },
      { title: 'Projekt-.npmrc einchecken', desc: 'Fügen Sie .npmrc im Projektstamm hinzu, damit Team und CI sie automatisch nutzen. Da es ein schreibgeschützter Mirror ist, deaktivieren Sie audit/fund-Schreibaufrufe:' },
      { title: 'Nur einen Scope routen', desc: 'Standard-Registry behalten und nur einen Scope hierher zeigen (Mischbetrieb):' },
      { title: 'Konnektivität und Metadaten prüfen', desc: 'Eine zurückgegebene Version bedeutet, dass der Metadatenpfad funktioniert:' },
      { title: 'Offizielle Registry wiederherstellen', desc: 'Zur offiziellen npm-Registry zurückwechseln:' }
    ],
    binaryTitle: 'Einschränkung bei nativen Binärdateien', binaryDesc: 'Vorkompilierte Binärdateien von Paketen wie esbuild, puppeteer, electron und node-sass werden während postinstall von eigenen CDNs oder GitHub Releases geladen; sie sind keine Registry-Metadaten oder Tarballs und werden hier nicht weitergeleitet. Für Mirrors siehe die Binärdateien von npmmirror und die Projektdokumentation für die genauen Umgebungsvariablen:',
    binaryLink: 'npmmirror-Binär-Mirror ansehen ↗',
    notes: [
      'Nur Metadaten öffentlicher Pakete und Tarball-Downloads werden unterstützt; login, publish, private Pakete und audit-Schreibvorgänge nicht.',
      'dist.integrity und shasum werden unverändert weitergegeben, npm prüft die Integrität also weiterhin lokal.',
      'Metadaten werden live von registry.npmjs.org mit 60 s kurzem Cache bezogen; Tarballs werden gestreamt und nie auf der Festplatte gespeichert.',
      'Große Abhängigkeitsbäume verbrauchen ausgehenden Traffic des Hauptknotens; in CI besser eine Projekt-.npmrc mit npm ci als globale Konfiguration verwenden.'
    ],
    copy: 'Kopieren', copied: 'Kopiert'
  },
  converter: {
    title: 'Link-Befehlskonverter', placeholder: 'GitHub-URL einfügen, z. B. github.com/owner/repo/archive/refs/heads/main.zip',
    empty: 'Link einfügen, um den beschleunigten Befehl zu erzeugen', copy: 'Kopieren', copied: 'Kopiert', examplesLabel: 'Beispiele: ',
    tabs: { direct: 'Direkt', clone: 'Git Clone', wget: 'Wget', curl: 'cURL' },
    examples: [{ label: 'Release-Datei' }, { label: 'Quellarchiv' }, { label: 'Raw-Datei' }, { label: 'Git clone' }]
  },
  dconv: {
    placeholder: 'Image-Name, z. B. nginx:latest oder ghcr.io/owner/app:tag', empty: 'Image eingeben, um die beschleunigte Referenz zu erzeugen',
    copy: 'Kopieren', copied: 'Kopiert', examplesLabel: 'Beispiele: ', tabs: { pull: 'docker pull', podman: 'Podman', raw: 'Referenz' },
    examples: [{ label: 'nginx:latest' }, { label: 'redis:alpine' }, { label: 'node:20-alpine' }, { label: 'GHCR-Beispiel' }]
  },
  sf: {
    title: 'SourceForge-Mirror', subtitle: 'Löst SourceForge-Mirror-Weiterleitungen ohne wiederholte Sprünge oder Drosselung auf, direkt bis zu einem Edge-Knoten.',
    placeholder: 'SourceForge-Dateilink einfügen, z. B. downloads.sourceforge.net/project/sevenzip/...', empty: 'Link einfügen, um den beschleunigten Direktlink zu erzeugen',
    copy: 'Kopieren', copied: 'Kopiert', examplesLabel: 'Beliebt: ', tabs: { direct: 'Direkt', wget: 'Wget', curl: 'cURL' },
    examples: [{ label: '7-Zip' }, { label: 'Rufus' }, { label: 'KeePass' }, { label: 'MinGW-w64' }],
    notesTitle: 'Hinweise', notes: [
      'Unterstützt Projekt-Downloadseiten (/projects/…/files/…/download) und Direktlinks von downloads.sourceforge.net.',
      'Der Proxy folgt Mirror-Weiterleitungen zum nächstgelegenen Knoten; große Dateien unterstützen Wiederaufnahme und parallele Teile.',
      'Nur öffentlich herunterladbare Dateien werden weitergeleitet; Projektbeschreibungsseiten (HTML) nicht.'
    ],
    parseTitle: 'Projektdateien durchsuchen', parseSubtitle: 'SourceForge-Projektseite oder Dateilink einfügen, um Ordner, herunterladbare Dateien und beschleunigte Links aufzulisten.',
    parsePlaceholder: 'Projektlink einfügen, z. B. sourceforge.net/projects/sevenzip/files/', parseBtn: 'Projekt analysieren', parsing: 'Analyse…',
    colName: 'Name', colSize: 'Größe', colDate: 'Geändert', colDownloads: 'Downloads', dir: 'Ordner', file: 'Datei',
    download: 'Herunterladen', openDir: 'Ordner öffnen', parent: 'Übergeordneter Ordner', emptyItems: 'Keine herunterladbaren Dateien in diesem Ordner',
    errBlocked: 'SourceForge hat die Serveranfrage vorübergehend blockiert, bitte später erneut versuchen', errFail: 'Analyse fehlgeschlagen, Link prüfen und erneut versuchen',
    rssNote: 'Neueste Versionen aus dem offiziellen RSS-Feed. Ältere Versionen und den vollständigen Ordnerbaum erreichen Sie über einen bestimmten Ordnerlink.',
    crumbHome: 'Stammverzeichnis',
    parseNote: 'Hinweis: Die SourceForge-Analyse listet Dateien und Downloadlinks im Ordner Files; der Quellcode liegt im Git/SVN-Repository des Projekts und muss separat geklont werden; README und Dokumentation folgen den entsprechenden Dateien in der Liste.'
  },
  sheet: {
    title: 'OpenSheet: Sheets zu JSON', subtitle: 'Wandeln Sie ein öffentliches Google Sheet ohne Google-Cloud-Authentifizierung oder API-Schlüssel in eine leichte JSON-API um.',
    idLabel: 'Tabellenlink oder Spreadsheet-ID', idPlaceholder: 'Link oder die ID zwischen /d/ und /edit einfügen',
    sheetLabel: 'Blattname oder Index (optional)', sheetPlaceholder: 'z. B. list oder 1', rawLabel: 'Rohwerte', go: 'Erzeugen & Vorschau', loading: 'Laden…',
    copy: 'Kopieren', copied: 'Kopiert', error: 'Abruf fehlgeschlagen', errorEmpty: 'Zuerst Tabellenlink oder ID einfügen', empty: 'Keine Daten im Sheet',
    stepsTitle: 'Drei Schritte', steps: [
      'Klicken Sie in Google Sheets auf Teilen und setzen Sie den Zugriff auf „Jeder, der über den Link verfügt, kann ansehen“.',
      'Extrahieren Sie die ID zwischen /d/ und /edit aus der Adressleiste und fügen Sie sie oben ein.',
      'Nutzen Sie den erzeugten API-Link, um saubere JSON-Zeilenobjekte für Frontend oder App zu erhalten.'
    ]
  },
  faq: {
    title: 'FAQ', toc: 'Inhalt', menu: 'Inhaltsmenü',
    items: [
      { q: 'Warum wird die Releases-Seite leer angezeigt?', a: '/releases/tag/... ist eine GitHub-Webseite (HTML). Dieser Dienst leitet nur herunterladbare Dateien weiter, keine Webseiten – Stile, Skripte und API-Aufrufe der Seite laufen nicht über den Proxy, daher erscheint nur eine leere Hülle. Lesen Sie Versionshinweise direkt auf GitHub; für Dateien verwenden Sie einen Link /releases/download/version/datei und stellen Sie die Domain dieser Website voran.' },
      { q: 'Funktionieren Wiederaufnahme und mehrteiliger Download?', a: 'Ja. Range-Header werden unverändert weitergegeben, daher funktionieren wget -c und aria2-Teile; Antworten liefern 206 Partial Content mit Content-Range.' },
      { q: 'Warum ist es langsam oder gibt 429 zurück?', a: 'GitHub begrenzt nach ausgehender IP. Anonyme Anfragen werden zu Spitzenzeiten gedrosselt (403 / 429). Vermeiden Sie Stoßzeiten, fügen Sie ein persönliches Token für api.github.com hinzu, um das Kontingent zu erhöhen, oder nutzen Sie parallele Teile für große Dateien.' },
      { q: 'Ist es für private Repositories sicher?', a: 'Der Proxy streamt, ohne den Request-Body zu speichern. Anfragen mit Token werden nie in den Edge-Cache geschrieben. Veröffentlichen Sie keine URLs mit Zugangsdaten auf öffentlichen Seiten.' },
      { q: 'Was wird gecacht?', a: 'Nur öffentliche GETs mit Status 200, ohne Range und ohne Authorization und innerhalb der Größenlimits. Private Repositories und Range-Anfragen werden nie gecacht.' },
      { q: 'Welche Ressourcen werden unterstützt?', a: 'GitHub: Release-Dateien, Raw, Archive, Gist, REST API, Avatare und Repo-Bilder; Docker: Docker Hub-, GHCR-, GCR- und Quay-Images; npm: schreibgeschützte Beschleunigung für öffentliche Metadaten und Tarballs (/npm/); außerdem ein SourceForge-Download-Proxy und öffentliche Google Sheets zu JSON. GitHub-Webnavigation, Actions-Artefakte und private Repo-Seiten sind nicht abgedeckt.' },
      { q: 'docker pull liefert 401 / 403 – was nun?', a: 'Öffentliche Images werden anonym gezogen. 401 bedeutet meist ein fehlendes library/-Präfix oder ein nicht veröffentlichtes Image; 403 bedeutet ein privates Image oder Login erforderlich. Für private Images zuerst docker login an der Quelle ausführen, dann den Mirror nutzen; dieser Dienst speichert Ihre Zugangsdaten nie. GHCR / GCR / Quay-Referenzen benötigen ihr Registry-Präfix (siehe „Präfixe für mehrere Registries“ in der Anleitung).' },
      { q: 'Wie leite ich npm install über diesen Mirror?', a: 'Richten Sie die npm-Registry auf https://gh.gpt6666.org/npm/: global npm config set registry https://gh.gpt6666.org/npm/ ausführen, für eine Installation --registry=https://gh.gpt6666.org/npm/ anhängen oder registry=https://gh.gpt6666.org/npm/ in die Projekt-.npmrc schreiben. Vollständige Beispiele finden Sie auf der npm-Seite (/npm) und im Abschnitt „npm-Abhängigkeits-Mirror“ der Anleitung. Dieser Endpunkt wird nur vom Hauptknoten in Hongkong bereitgestellt; der Cloudflare-Edge-Knoten unterstützt ihn noch nicht.' },
      { q: 'Warum werden esbuild-/puppeteer-/electron-Binärdateien nicht beschleunigt?', a: 'Ihre vorkompilierten Binärdateien werden während postinstall von eigenen CDNs oder GitHub Releases geladen, nicht als npm-Metadaten oder Tarballs; der Registry-Proxy deckt sie daher nicht ab. Konfigurieren Sie den Binär-Mirror jedes Projekts laut dessen Dokumentation; normale JavaScript-Abhängigkeiten laufen weiterhin über diese Website.' },
      { q: 'npm meldet audit-Fehler oder 405; kann ich veröffentlichen oder private Pakete nutzen?', a: 'Dies ist ein schreibgeschützter Mirror für öffentliche Pakete; login, publish, private Pakete und audit-Schreibvorgänge werden nicht unterstützt und liefern 405. Ein fehlgeschlagenes audit nach der Installation ist nur eine Warnung und beeinträchtigt die Installation nicht; setzen Sie audit=false und fund=false in .npmrc, um sie zu unterdrücken. Für npm publish, login oder private Pakete zur offiziellen Registry zurückwechseln.' },
      { q: 'Große Dateien brechen ab oder laufen ab', a: 'Bevorzugen Sie wget -c oder aria2 für Wiederaufnahme und parallele Teile; Range wird unverändert weitergegeben. Erneut versuchen, wenn die Quelle die Verbindung zurücksetzt. Teilen Sie private Downloadlinks mit Tokens nie öffentlich.' }
    ]
  },
  about: {
    title: 'Über den Dienst',
    sections: [
      { title: 'Überblick', paras: ['Diese Website ist ein neutraler Open-Source-Ressourcen-Mirror und -Proxy für Entwickler, Forschende und Maintainer. Sie begegnet typischen Problemen wie fehlgeschlagenen GitHub-Release-Downloads, langsamen Quellcode-Klonen, Zeitüberschreitungen beim Ziehen von Container-Images, langsamen SourceForge-Downloads und umständlichem Zugriff auf öffentliche Tabellen durch schwankendes grenzüberschreitendes Routing. Es ist keine lokale Software nötig: Stellen Sie die Domain dieser Website dem Original-Link voran, um das beschleunigte Netzwerk zu nutzen.'] },
      { title: 'Unser Angebot', list: [
        'GitHub: Proxy-Downloads für Release-Dateien, Raw, Archive, Gist, REST API, Avatare und Repo-Bilder',
        'Container-Images: beschleunigte Abrufe von Docker Hub, GHCR, GCR und Quay',
        'npm-Abhängigkeiten: schreibgeschützter Proxy für öffentliche Paketmetadaten und Tarballs',
        'SourceForge: Mirror-Weiterleitungen auflösen und schnelle Direktlinks und Befehle erzeugen',
        'OpenSheet: öffentliche Google Sheets ohne Authentifizierung in eine JSON-API umwandeln'
      ] },
      { title: 'Prinzipien und Sicherheit', list: [
        'Reiner transparenter Streaming-Reverse-Proxy: Daten werden in Echtzeit im Speicher weitergeleitet; fremder Code und Binärdateien werden nie auf der Festplatte gespeichert',
        'Ende-zu-Ende-HTTPS/TLS-Verschlüsselung zwischen Client und dieser Website sowie zwischen Website und Quellen',
        'Keine Änderung und keine Audit-Aufbewahrung: Inhalte werden nicht verändert, keine Werbeskripte injiziert und private Anfrageparameter nicht protokolliert'
      ] },
      { title: 'Kontakt und Feedback', paras: ['Bei Knotenproblemen, Zertifikatsproblemen oder Verbesserungsvorschlägen erreichen Sie uns über die in der Anleitung dieser Website genannten Kanäle.'] }
    ]
  },
  terms: {
    title: 'Nutzungsbedingungen', updated: 'Zuletzt aktualisiert: Dezember 2026',
    sections: [
      { title: 'Annahme und Geltungsbereich', paras: ['Durch den Zugriff auf oder die Nutzung der Seiten, Konverter oder über diese Website weitergeleiteten Ressourcen bestätigen Sie, diese Nutzungsbedingungen gelesen, verstanden und akzeptiert zu haben. Wenn Sie mit einem Teil nicht einverstanden sind, beenden Sie bitte die Nutzung des Dienstes.'] },
      { title: 'Zulässige Nutzung und verbotenes Verhalten', list: [
        'Der Dienst wird ausschließlich für rechtmäßige Softwareentwicklung, akademische Forschung, Mirror-Verteilung und automatisierte Builds bereitgestellt',
        'Keine Malware, Trojaner, Ransomware oder unbefugten Penetrationstools abrufen, weiterleiten oder verbreiten',
        'Nicht zur Verletzung von geistigem Eigentum, Geschäftsgeheimnissen oder Urheberrechten Dritter verwenden',
        'Keine Missbrauchsscans, CC-Angriffe oder Ressourcen-Erschöpfungsangriffe gegen diese Website oder Infrastruktur von GitHub, Docker Hub, SourceForge usw. ausführen'
      ] },
      { title: 'Haftungsausschluss und Neutralität', paras: ['Als technisch neutraler Streaming-Reverse-Proxy besitzt, kontrolliert oder garantiert diese Website nicht die Echtheit, Rechtmäßigkeit oder Integrität von Dateien auf GitHub, Docker Hub, SourceForge und anderen Plattformen. Sie sind für die Prüfung heruntergeladener oder ausgeführter Skripte und Binärdateien verantwortlich und tragen die entsprechenden Risiken.'] },
      { title: 'Auslegung und Feedback', paras: ['Bei Fragen zu diesen Bedingungen, Compliance-Meldungen oder Urheberrechtsbeschwerden nutzen Sie bitte die in der Anleitung dieser Website genannten Kanäle.'] }
    ]
  },
  privacy: {
    title: 'Datenschutzerklärung', updated: 'Zuletzt aktualisiert: Dezember 2026',
    sections: [
      { title: 'Erhobene Informationen', paras: ['Diese Website erfordert kein Konto und erhebt keine sensiblen Daten wie Ausweisnummern, Telefonnummern, Passwörter oder Kontakte. Server behalten nur ein Minimum an standardmäßigen technischen Netzwerkprotokollen (anonymisierte IP, Anfragepfad, User-Agent, Antwortstatus und Zeitstempel), die ausschließlich zur Missbrauchsprävention und Bandbreitenqualitätsmessung verwendet und in einem kurzen rollierenden Zeitfenster gelöscht werden.'] },
      { title: 'Datenverarbeitung und Caching', paras: ['Über diese Website weitergeleitete Repository-Inhalte, Release-Dateien oder Tabellendaten werden nicht lokal auf der Festplatte gespeichert. Anfragen durchlaufen eine Speicher-Pipeline und werden nach Abschluss freigegeben; private und zugangsdatenhaltige Anfragen landen nie im öffentlichen Cache.'] },
      { title: 'Dienste Dritter', paras: ['Diese Website bietet keine Zahlungen, Registrierung oder Kontosysteme. Bei Weiterleitung zu GitHub, Docker Hub, SourceForge, Google Sheets oder anderen Drittplattformen gelten deren Datenschutzerklärungen für Erhebung und Verarbeitung Ihrer Daten.'] },
      { title: 'Fragen und Feedback', paras: ['Bei Fragen zu dieser Erklärung oder Compliance-Anfragen nutzen Sie bitte die in der Anleitung dieser Website genannten Kanäle.'] }
    ]
  },
  analytics: {
    title: 'Traffic-Statistiken', online: 'Knoten online', uptime: 'Betriebszeit', total: 'Anfragen gesamt', bytes: 'Weitergeleiteter Traffic',
    success: 'Erfolgreich', failed: 'Fehlgeschlagen', categoryTitle: 'Nach Dienst', statusTitle: 'Aufschlüsselung nach Statuscode', trendTitle: 'Anfragen · letzte 60 Minuten', nodeTitle: 'Knoten und Quellen',
    nodes: [
      'Zwei-Knoten-Aufbau: Hauptknoten auf einem Hongkong-VPS, gh.gpt6666.org, und Cloudflare-Worker-Edge-Knoten, cf-proxy.gpt6666.org, die transparent an GitHub, Docker Hub, GHCR, GCR, Quay, SourceForge und Google Sheets weiterleiten',
      'Speicherzähler werden zusätzlich täglich aggregiert und 90 Tage auf dem Hauptknoten gespeichert, sodass der Verlauf Neustarts übersteht, während Zähler des aktuellen Prozesses bei null beginnen'
    ],
    note: 'Gespeichert werden nur Anfragezahlen, Kategorien, Statuscodes und weitergeleitete Bytes. Besucher-IPs, User-Agents und konkrete Repo-Namen werden nicht gespeichert; der Tagesverlauf stammt vom Hauptknoten.',
    dailyTitle: 'Anfragen · letzte 7 / 30 Tage (Hauptknoten)', dailyNote: 'Aggregiert nach Kalendertag in Asia/Shanghai, nur Zahlen und Bytes. Zähler des aktuellen Prozesses liegen im Speicher; Tagesverlauf wird 90 Tage gespeichert.',
    range7: '7 Tage', range30: '30 Tage', dailyTotal: 'Anfragen', dailyBytes: 'Traffic', dailyError: 'Fehler',
    edgeNote: 'Edge-Knoten-Statistiken werden über Worker-Isolates per KV aggregiert und sind Näherungswerte; Zähler werden nach einem Kaltstart des Isolates zurückgesetzt, und weitergeleitete Bytes können durch Synchronisierung zwischen Isolates etwas niedriger erscheinen, daher können Werte leicht vom Hauptknoten abweichen.',
    mainNode: 'Haupt-VPS', edgeNode: 'CF-Edge', mergedTitle: 'Kombinierte Knoten', offline: 'Offline / nicht verfügbar', refresh: 'Aktualisieren', empty: 'Noch keine Anfragen',
    cats: { github: 'GitHub', registry: 'Docker-Images', npm: 'npm-Pakete', speed: 'Geschwindigkeitstests', sourceforge: 'SourceForge', sheet: 'Sheets zu JSON' },
    status: { '2xx': '2xx Erfolg', '3xx': '3xx Umleitung', '4xx': '4xx Client', '5xx': '5xx Server' },
    securityTitle: 'Sicherheitsblockierungen', securityNote: 'Blockierungen nach Grund aggregiert. Es werden nur Zähler gespeichert – keine IPs, User-Agents oder Ziel-URLs. Blockierungen des CF-Edge-Knotens und Plattformregeln erscheinen im Cloudflare-Dashboard.',
    security: { hotlink: 'Hotlink', rate: 'Rate-Limit', busy: 'Parallelität', quota: 'Traffic-Kontingent', blocked: 'IP-Blockliste' }
  },
  notice: { maintenance: 'Wartung', notice: 'Hinweis', more: 'Mehr erfahren', close: 'Hinweis schließen' },
  apiDocs: {
    title: 'Öffentliche API-Dokumentation', subtitle: 'GH-Proxy bietet öffentliche schreibgeschützte Endpunkte für Skripte, Bots und Dashboards. Keine Authentifizierung erforderlich; alle teilen sich die siteweiten Rate-Limits.',
    baseLabel: 'Basis-URL', copy: 'Kopieren', copied: 'Kopiert', notesTitle: 'Allgemeine Hinweise',
    notes: [
      'Alle Endpunkte liefern UTF-8-JSON oder binäre Streams und erlauben Cross-Origin GET/HEAD; Besucher-IP, User-Agent oder Repo-Name werden nicht gespeichert.',
      'Anfragen unterliegen gestaffelten Rate-Limits und einem täglichen Ausgangskontingent pro IP; bei Überschreitung wird 429 zurückgegeben.',
      'Der Parameter repo verwendet das Format owner/repo; Google Sheets muss mit „Jeder, der über den Link verfügt, kann ansehen“ freigegeben sein.'
    ],
    paramsLabel: 'Parameter', exampleLabel: 'Aufrufbeispiel',
    sections: [
      { title: 'GitHub-Proxy und Analyse', desc: 'Stellen Sie die Basis-URL jeder GitHub-URL für Streaming-Proxy voran oder rufen Sie die strukturierten Analyse-Endpunkte auf.', items: [
        { title: 'Release / Raw / Archive Proxy', desc: 'Vollständige GitHub-URL unverändert voranstellen; transparentes Streaming mit Range-Wiederaufnahme.' },
        { title: 'Repository-Releases analysieren', desc: 'Gibt neueste Version, Dateien, Größen und Download-URLs mit kurzem Speicher-Cache zurück.', params: [['repo', 'Erforderlich, Format owner/repo']] },
        { title: 'Repository-Branches analysieren', desc: 'Gibt Standard-Branch und Branch-Liste zur Auswahl des Quellarchivs zurück.', params: [['repo', 'Erforderlich, owner/repo']] },
        { title: 'README analysieren', desc: 'Gibt Repo-Metadaten, Standard-Branch und unveränderten README-Inhalt zurück.', params: [['repo', 'Erforderlich, owner/repo']] }
      ] },
      { title: 'Mirrors und Konverter', desc: 'Beschleunigungsendpunkte für Docker, npm, SourceForge und Google Sheets.', items: [
        { title: 'Docker-Registry-Proxy', desc: 'gh.gpt6666.org/{image} direkt mit dem Docker-Client ziehen oder als registry-mirrors konfigurieren.' },
        { title: 'npm-Registry-Mirror', desc: 'Leitet Paketmetadaten weiter und schreibt Tarball-URLs um, wobei Integritätsprüfungen unverändert bleiben; schreibgeschützter Installationspfad.' },
        { title: 'SourceForge-Verzeichnisparser', desc: 'Analysiert Projektverzeichnis oder RSS-Feed in Einträge mit Namen, Pfaden, Größen und Downloadlinks.', params: [['url', 'URL einer SourceForge-Projekt- oder Dateiseite'], ['project / path', 'Optional, Alternative zu url für Projekt und Unterordner']] },
        { title: 'Google Sheets zu JSON', desc: 'Wandelt ein öffentliches Sheet in ein Objekt-Array mit der ersten Zeile als Schlüssel um; raw=1 liefert angezeigte Werte.', params: [['id', 'Erforderlich, Google-Sheets-Dokument-ID'], ['sheet', 'Optional, Blattname'], ['raw', 'Optional, 1 für Rohwerte']] }
      ] }
    ]
  },
  ad: { label: 'Anzeige', cta: 'Mehr erfahren' },
  status: {"title": "Dienststatus", "subtitle": "Live-Verfügbarkeit des Haupt- und Edge-Knotens, der Upstream-Dienste und aktueller Ereignisse.", "refresh": "Aktualisieren", "loading": "Lädt…", "updated": "Aktualisiert", "autoNote": "Aktualisierung alle 30 Sekunden", "maintenance": "Wartungshinweis", "loadFail": "Status konnte nicht geladen werden. Bitte später erneut versuchen.", "nodeTitle": "Beschleunigungsknoten", "latency": "Latenz", "availability": "Verfügbarkeit", "samples": "Letzte Latenzwerte", "noData": "Noch keine Messdaten", "lastCheck": "Letzte Prüfung", "services": "Upstream-Dienste", "servicesNote": "Prüfung alle 5 Minuten", "events": "Letzte Ereignisse", "eventsEmpty": "Keine Knotenstörungen aufgezeichnet", "eventUp": "Knoten wieder verfügbar", "eventDown": "Knoten nicht verfügbar", "backHome": "Zur Startseite", "viewAnalytics": "Traffic-Statistik", "viewDocs": "API-Dokumentation", "overall": {"operational": "Alle Dienste betriebsbereit", "degraded": "Teilweise beeinträchtigt", "down": "Dienst nicht verfügbar", "unknown": "Status wird geprüft"}, "overallDesc": {"operational": "Hauptknoten und Upstream-Dienste antworten normal.", "degraded": "Einige Knoten oder Upstream-Dienste sind beeinträchtigt; andere Funktionen bleiben verfügbar.", "down": "Haupt- und Edge-Knoten sind nicht verfügbar.", "unknown": "Warte auf die erste Prüfung."}, "nodeNames": {"main": "Haupt-VPS", "edge": "CF Edge"}, "svcNames": {"github": "GitHub", "docker": "Docker Hub", "npm": "NPM", "sourceforge": "SourceForge", "sheets": "Google Sheets"}, "nodeState": {"up": "Betriebsbereit", "down": "Nicht verfügbar", "unknown": "Unbekannt"}, "svcState": {"up": "Betriebsbereit", "down": "Gestört", "unknown": "Prüfung"}},
  notFound: {"title": "Seite nicht gefunden", "desc": "Die angeforderte Seite existiert nicht. Der Link ist möglicherweise veraltet oder falsch.", "home": "Zur Startseite", "status": "Dienststatus"},
  footer: '© GH-Proxy · Globale GitHub-Beschleunigungs-Gateway',
  footerSource: 'Open-Source-Repository',
  seo: {
    status: {"title": "Dienststatus · GH-Proxy", "description": "Live-Verfügbarkeit der GH-Proxy-Haupt- und CF-Edge-Knoten, Upstream-Dienste und aktuelle Ereignisse."}, notfound: {"title": "Seite nicht gefunden · GH-Proxy", "description": "Die angeforderte Seite existiert nicht oder der Link ist abgelaufen."},
    home: { title: 'GH-Proxy · Globale GitHub-Beschleunigungs-Gateway', description: 'Repo einfügen, Releases, Branches und README analysieren; Streaming von Release, Raw, Archive, Gist, Git Clone und REST API mit Docker-Hub-Mirror.' },
    guide: { title: 'Anleitung · GH-Proxy', description: 'Diese Website jeder GitHub-URL voranstellen, um Downloads zu beschleunigen; behandelt Release, Raw, Archive, Gist, Git Clone und globale Git-Umschreibung.' },
    faq: { title: 'FAQ · GH-Proxy', description: 'Warum Releases leer erscheint, Wiederaufnahme und Multi-Thread-Download, 429-Drosselung, Sicherheit privater Repos, Cache-Richtlinie und unterstützte Ressourcen.' },
    docker: { title: 'Docker Hub Mirror · GH-Proxy', description: 'Diese Website als Docker-Registry-Mirror registrieren: daemon.json bearbeiten, Docker neu starten und docker pull läuft automatisch über den Proxy.' },
    npm: { title: 'npm-Mirror · GH-Proxy', description: 'npm auf diese Website zeigen, um Metadaten und Tarballs bei unveränderter Integritätsprüfung weiterzuleiten; nur öffentlicher schreibgeschützter Installationspfad.' },
    sourceforge: { title: 'SourceForge-Downloadbeschleunigung · GH-Proxy', description: 'SourceForge-Mirror-Weiterleitungen auflösen und direkte / Wget / cURL-Beschleunigungsbefehle mit Wiederaufnahme erzeugen.' },
    opensheet: { title: 'OpenSheet Sheets zu JSON · GH-Proxy', description: 'Öffentliches Google Sheet ohne Authentifizierung in eine JSON-API umwandeln; ID einfügen zum Vorschauen und Kopieren des API-Links.' },
    about: { title: 'Über den Dienst · GH-Proxy', description: 'Was diese Website bietet, ihre GitHub-, Docker-, SourceForge- und Sheets-zu-JSON-Beschleuniger sowie Prinzipien und Sicherheit.' },
    terms: { title: 'Nutzungsbedingungen · GH-Proxy', description: 'Annahme der Bedingungen, zulässige Nutzung, verbotenes Verhalten und technisch neutraler Haftungsausschluss des Beschleunigungsdienstes.' },
    privacy: { title: 'Datenschutzerklärung · GH-Proxy', description: 'Welche Informationen erhoben werden, Datenverarbeitung und Speicher-Cache, DrittDienste und Feedbackkanal zum Datenschutz.' },
    analytics: { title: 'Traffic-Statistiken · GH-Proxy', description: 'Live-Anfragezahlen, Dienstanteile, Statuscodes, 60-Minuten-Verlauf und 30-Tage-Tagesverlauf.' },
    docs: { title: 'Öffentliche API-Dokumentation · GH-Proxy', description: 'Öffentliche GH-Proxy-API-Referenz: GitHub-Proxy und Repo-Analyse, Docker-/npm-Mirrors, SourceForge und Sheets zu JSON.' }
  }
}
