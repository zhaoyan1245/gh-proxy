export const ja = {
  nav: { home: 'ホーム', guide: '使い方', faq: 'よくある質問', api: 'API 呼び出し', docker: 'Docker', services: '高速化サービス', lang: '言語', themeDark: 'ライトテーマに切り替え', themeLight: 'ダークテーマに切り替え', openMenu: 'メニューを開く', closeMenu: 'メニューを閉じる', backTop: 'ページ上部へ' },
  speed: {
    title: 'ノード速度テスト',
    run: 'テスト開始',
    rerun: '再テスト',
    running: 'テスト中…',
    current: '現在のノード',
    ping: 'レイテンシ',
    download: 'ダウンロード速度',
    testing: 'テスト中',
    waiting: '待機中',
    fail: '利用不可',
    note: 'レイテンシは3回のヘルスチェックの最良値、ダウンロード速度は5MBのメモリ内データで推定します。各ノードへの接続状況のみを反映し、手動実行・IPは記録しません。',
  },
  services: [
    { to: '/', icon: 'github', title: 'GitHub 高速化', desc: 'Release・Raw・Archive・Gist・Clone のプロキシ' },
    { to: '/docker', icon: 'docker', title: 'Docker イメージ', desc: 'Docker Hub・GHCR・GCR・Quay の取得高速化' },
    { to: '/npm', icon: 'npm', title: 'npm ミラー', desc: 'npm パッケージのメタデータと tarball をプロキシ' },
    { to: '/sourceforge', icon: 'sourceforge', title: 'SourceForge ダウンロード', desc: 'ミラーリダイレクトを解決し大容量ファイルを高速化' },
    { to: '/opensheet', icon: 'sheets', title: 'Sheets から JSON', desc: '公開 Google Sheets を認証なしで JSON に変換' },
    { to: '/analytics', icon: 'analytics', title: 'トラフィック統計', desc: 'リアルタイムリクエスト、カテゴリ比率、直近60分の推移' }
  ],
  hero: {
    title: 'GH-Proxy',
    subtitle: 'GitHub グローバル高速化ゲートウェイ',
    tagline: 'リポジトリ URL を貼るだけで Release・ブランチソース・README を解析し、アセットをワンクリックで高速ダウンロード。',
    guide: '使い始める',
    faq: 'よくある質問',
    docker: 'Docker 高速化'
  },
  eco: {
    title: 'ワンストップ高速化エコシステム',
    cards: [
      { to: '/', icon: 'github', title: 'GitHub 高速化', desc: 'Release・Raw・Archive・Gist・Clone をプロキシ経由でダウンロード。' },
      { to: '/docker', icon: 'docker', title: 'Docker イメージ高速化', desc: 'Docker Hub・GHCR・GCR・Quay のイメージ取得を高速化。' },
      { to: '/npm', icon: 'npm', title: 'npm 依存関係高速化', desc: 'npm メタデータと tarball をプロキシ、整合性チェックは変更なし。' },
      { to: '/sourceforge', icon: 'sourceforge', title: 'SourceForge ダウンロード', desc: 'ミラーリダイレクトを解決し、大容量ファイルを直接高速化。' },
      { to: '/opensheet', icon: 'sheets', title: 'Google Sheets から JSON', desc: '公開 Google Sheets を認証なしで JSON API に変換。' }
    ]
  },
  features: [
    { title: 'ストリーミング転送', details: '純粋なストリーミング透過プロキシ。Range による再開と並列分割ダウンロードに対応。' },
    { title: 'データゼロ保持', details: 'キャッシュ・改変なし。アクセスパラメータを記録せず、プライベートリポジトリの認証情報も保存しません。' },
    { title: '全リソース対応', details: 'Release・Raw・Archive・Gist・Git Clone・GitHub REST API。' }
  ],
  guide: {
    title: '使い方',
    toc: '目次',
    menu: '目次メニュー',
    sections: [
      {
        title: '基本の使い方',
        desc: '任意の GitHub URL の先頭に当サイトのドメインを付けるだけです：',
        code: 'https://gh.gpt6666.org/https://github.com/user/repo/archive/refs/heads/main.zip'
      },
      {
        title: '対応 URL タイプ',
        table: [
          ['タイプ', '例'],
          ['Release アセット', 'https://gh.gpt6666.org/https://github.com/user/repo/releases/download/v1.0/x.zip'],
          ['Raw ファイル', 'https://gh.gpt6666.org/https://raw.githubusercontent.com/user/repo/main/README.md'],
          ['ブランチアーカイブ', 'https://gh.gpt6666.org/https://github.com/user/repo/archive/refs/heads/main.zip'],
          ['Gist', 'https://gh.gpt6666.org/https://gist.githubusercontent.com/user/xxxx/raw/...'],
          ['Git Clone', 'git clone https://gh.gpt6666.org/https://github.com/user/repo.git']
        ]
      },
      {
        title: 'Git のグローバル書き換え',
        desc: 'すべての github.com クローンを自動的にプロキシ経由にします：',
        code: 'git config --global url."https://gh.gpt6666.org/https://github.com/".insteadOf "https://github.com/"'
      },
      {
        title: 'プライベートリポジトリ',
        desc: 'プライベートリポジトリは URL に認証情報を含める必要があります。Authorization ヘッダは今回の接続のみ転送され、ログやエッジキャッシュには保存されません。',
        code: 'git clone https://user:TOKEN@gh.gpt6666.org/https://github.com/user/repo.git'
      },
      {
        title: 'コマンド早見表',
        list: [
          'アーカイブ取得：curl -L -O "https://gh.gpt6666.org/https://github.com/…"',
          '再開ダウンロード：wget -c "https://gh.gpt6666.org/…"',
          'クローン：git clone "https://gh.gpt6666.org/https://github.com/…"'
        ]
      },
      {
        title: 'その他の GitHub リソース',
        desc: 'Release・Raw・Archive・Gist・Clone 以外にも以下のリソースを高速化できます：',
        table: [
          ['タイプ', 'テンプレート / 例', '説明'],
          ['blob リンク', '…/owner/repo/blob/ブランチ/ファイル', 'raw ダウンロードに自動変換し HTML の骨組みを回避'],
          ['パッチ / 差分', '…/commit/<hash>.patch · …/pull/<番号>.diff', 'テキストパッチ。git apply にパイプ可能'],
          ['Atom フィード', '…/commits/ブランチ.atom · …/releases.atom', 'XML のコミット・リリースフィード'],
          ['gh.io 短縮リンク', 'gh.io/<slug>', 'サーバー側でリダイレクトを追跡して取得'],
          ['アバター / 画像', 'avatars.githubusercontent.com · opengraph.githubassets.com', 'ユーザーアバターとリポジトリ OG カバー画像']
        ]
      },
      {
        title: 'サブモジュールとトラブルシューティング',
        desc: 'insteadOf を設定すると、.gitmodules 内のサブモジュール URL も自動的に書き換えられます：',
        code: 'git config --global url."https://gh.gpt6666.org/https://github.com/".insteadOf "https://github.com/"',
        list: [
          '高速化を解除：git config --global --unset url."https://gh.gpt6666.org/https://github.com/".insteadOf',
          '浅いクローン：git clone --depth 1 <プロキシ URL>',
          'サブモジュール同期：git submodule update --init --recursive'
        ]
      },
      {
        title: '複数 Registry のプレフィックス',
        desc: 'Docker Hub 以外に GHCR・GCR・Quay はプレフィックスで対応する上流へルーティングされます：',
        table: [
          ['Registry', 'プレフィックス', '参照例'],
          ['Docker Hub', '/v2/docker/', 'gh.gpt6666.org/v2/docker/nginx:latest'],
          ['GHCR', '/v2/ghcr/', 'gh.gpt6666.org/v2/ghcr/owner/app:tag'],
          ['GCR', '/v2/gcr/', 'gh.gpt6666.org/v2/gcr/project/app:tag'],
          ['Quay', '/v2/quay/', 'gh.gpt6666.org/v2/quay/user/app:tag']
        ]
      },
      {
        title: 'その他のデプロイ環境',
        desc: 'Dockerfile・Compose・K8s・Podman のイメージ参照を直接置き換えます：',
        code: '# Dockerfile\nFROM gh.gpt6666.org/v2/docker/node:20-alpine\n\n# docker-compose.yml\nimage: gh.gpt6666.org/v2/docker/redis:alpine\n\n# Podman\npodman pull gh.gpt6666.org/v2/docker/nginx:alpine'
      },
      {
        title: 'npm 依存関係ミラー',
        nodeTable: true,
        desc: '当サイトは読み取り専用の npm registry プロキシを提供します。registry を /npm/ に向けると、メタデータと tarball は香港メインノードを経由し、dist.integrity はそのまま保持されます。コピー可能な例は npm ページ（/npm）を参照してください。このエンドポイントはメインノード gh.gpt6666.org のみが提供し、Cloudflare エッジノードは未対応です。',
        table: [
          ['用途', 'コマンド / 設定'],
          ['グローバル設定', 'npm config set registry https://gh.gpt6666.org/npm/'],
          ['単回インストール', 'npm install --registry=https://gh.gpt6666.org/npm/'],
          ['プロジェクト .npmrc', 'registry=https://gh.gpt6666.org/npm/'],
          ['単一スコープのみ', '@your-scope:registry=https://gh.gpt6666.org/npm/'],
          ['バージョン確認', 'npm view nanoid version --registry=https://gh.gpt6666.org/npm/'],
          ['公式に戻す', 'npm config set registry https://registry.npmjs.org/']
        ],
        list: [
          'プロジェクトの .npmrc には audit=false と fund=false も設定してください。読み取り専用ミラーのため login・publish・audit の書き込みは 405 を返しますが、依存関係のインストールには影響しません。',
          'esbuild・puppeteer・electron・node-sass などが postinstall で取得するバイナリは registry を経由しません。各プロジェクトのドキュメントに従い、専用のバイナリミラーを設定してください。',
          'スコープ付きパッケージ（@babel/core など）、npm ci、lockfile は通常どおり動作し、tarball はストリーム転送されディスクに保存されません。'
        ]
      },
      {
        title: '高速化ノード',
        nodeTable: true,
        desc: 'サービスは相互バックアップの2ノードで提供し、利用方法と URL 形式は同一です：',
        table: [
          ['ノード', 'アドレス', '役割'],
          ['メインノード（香港 VPS）', 'gh.gpt6666.org', '上流へ直接接続、既定の入口、Cloudflare 経由なし'],
          ['エッジノード（Cloudflare Worker）', 'cf-proxy.gpt6666.org', 'CF エッジ中継、メインノード障害時のフォールバック']
        ]
      }
    ]
  },
  docker: {
    title: 'Docker Hub ミラー',
    subtitle: '当サイトを Docker registry ミラーとして登録し、docker pull をプロキシ経由にします',
    mirrorLabel: 'ミラーエンドポイント',
    backupLabel: '予備エッジノード（Cloudflare Worker）',
    daemonTitle: 'daemon.json を設定',
    daemonDesc: '/etc/docker/daemon.json（なければ作成）を編集し、registry-mirrors を追加します：',
    restartTitle: 'Docker を再起動',
    restartDesc: '保存後にデーモンを再起動します：',
    restartCmd: 'sudo systemctl restart docker',
    verifyTitle: '動作確認',
    verifyDesc: '次のコマンドを実行し、Registry Mirrors に表示されれば有効です：',
    verifyCmd: 'docker info | grep -A5 "Registry Mirrors"',
    usageTitle: '取得方法',
    usageTable: [
      ['タイプ', 'コマンド'],
      ['公式イメージ', 'docker pull nginx'],
      ['ユーザーイメージ', 'docker pull user/repo:tag'],
      ['タグ固定', 'docker pull nginx:1.27']
    ],
    notes: [
      'Docker Hub のみ対応し、他の registry は対象外です。',
      'プライベートイメージは先に端末で docker login してください。認証情報は Docker クライアントに保持され、当サイトには保存されません。',
      'レイヤーはディスクキャッシュなしでストリーム転送され、マニフェストのメタデータはメモリに短時間のみ保持されます。'
    ],
    copy: 'コピー',
    copied: 'コピーしました'
  },
  npm: {
    title: 'npm ミラー',
    subtitle: 'npm registry を当サイトに向けると、パッケージのメタデータと tarball が香港メインノードを経由し、整合性チェックはそのまま維持されます。',
    endpointLabel: 'Registry エンドポイント（メインノード）',
    endpointNote: 'npm インストールは大量の tarball 通信を発生させるため、このエンドポイントは香港 VPS のみが提供します。Cloudflare エッジノードは /npm 未対応です。',
    steps: [
      {
        id: 'set',
        title: 'グローバルの既定 registry に設定',
        desc: 'npm のグローバル設定に一度書き込めば、以降の npm install は当サイトを利用します：',
        code: 'npm config set registry https://gh.gpt6666.org/npm/'
      },
      {
        id: 'once',
        title: '単回のインストールに使用',
        desc: 'グローバル設定は変更せず、このコマンドのみに適用します：',
        code: 'npm install --registry=https://gh.gpt6666.org/npm/'
      },
      {
        id: 'rc',
        title: 'プロジェクトの .npmrc をコミット',
        desc: 'プロジェクトルートに .npmrc を追加すると、チームや CI が自動で利用します。読み取り専用ミラーのため audit/fund の書き込みを無効にします：',
        code: 'registry=https://gh.gpt6666.org/npm/\naudit=false\nfund=false'
      },
      {
        id: 'scope',
        title: '単一スコープのみルーティング',
        desc: '既定 registry を維持し、一つのスコープだけ当サイトに向けます（混在構成向け）：',
        code: '; .npmrc\n@your-scope:registry=https://gh.gpt6666.org/npm/'
      },
      {
        id: 'verify',
        title: '接続とメタデータを確認',
        desc: 'バージョンが返ればメタデータ経路は正常です：',
        code: 'npm ping --registry=https://gh.gpt6666.org/npm/\nnpm view nanoid version --registry=https://gh.gpt6666.org/npm/'
      },
      {
        id: 'restore',
        title: '公式 registry に戻す',
        desc: 'npm 公式 registry に切り戻します：',
        code: 'npm config set registry https://registry.npmjs.org/'
      }
    ],
    binaryTitle: 'ネイティブバイナリの制限',
    binaryDesc: 'esbuild・puppeteer・electron・node-sass などのビルド済みバイナリは postinstall で独自の CDN や GitHub Releases から取得され、registry のメタデータや tarball ではないため当サイトではプロキシしません。ミラーは npmmirror のバイナリを参照し、正確な環境変数は各プロジェクトのドキュメントを確認してください：',
    binaryUrl: 'https://registry.npmmirror.com/-/binary/',
    binaryLink: 'npmmirror バイナリミラーを見る ↗',
    notes: [
      '公開パッケージのメタデータと tarball の取得のみ対応し、login・publish・プライベートパッケージ・audit の書き込みは対象外です。',
      'dist.integrity と shasum は変更せず転送するため、npm はローカルで整合性を検証します。',
      'メタデータは registry.npmjs.org からリアルタイム取得し60秒の短期キャッシュを使用、tarball はストリーム転送されディスクに保存されません。',
      '大規模な依存ツリーはメインノードの帯域を消費します。CI ではグローバル設定よりプロジェクトの .npmrc と npm ci を推奨します。'
    ],
    copy: 'コピー',
    copied: 'コピーしました'
  },
  converter: {
    title: 'リンクコマンド変換',
    placeholder: 'GitHub URL を貼り付け（例：github.com/owner/repo/archive/refs/heads/main.zip）',
    empty: 'リンクを貼ると高速化コマンドを生成します',
    copy: 'コピー', copied: 'コピーしました',
    examplesLabel: '例：',
    tabs: { direct: '直接', clone: 'Git Clone', wget: 'Wget', curl: 'cURL' },
    examples: [
      { label: 'Release アセット', url: 'https://github.com/AdguardTeam/AdGuardHome/releases/download/v0.107.43/AdGuardHome_linux_amd64.tar.gz' },
      { label: 'ソースアーカイブ', url: 'https://github.com/facebook/react/archive/refs/heads/main.zip' },
      { label: 'Raw ファイル', url: 'https://raw.githubusercontent.com/Homebrew/install/HEAD/install.sh' },
      { label: 'Git clone', url: 'https://github.com/torvalds/linux.git' }
    ]
  },
  dconv: {
    placeholder: 'イメージ名（例：nginx:latest または ghcr.io/owner/app:tag）',
    empty: 'イメージを入力すると高速化参照を生成します',
    copy: 'コピー', copied: 'コピーしました',
    examplesLabel: '例：',
    tabs: { pull: 'docker pull', podman: 'Podman', raw: '参照' },
    examples: [
      { label: 'nginx:latest', url: 'nginx:latest' },
      { label: 'redis:alpine', url: 'redis:alpine' },
      { label: 'node:20-alpine', url: 'node:20-alpine' },
      { label: 'GHCR サンプル', url: 'ghcr.io/owner/app:tag' }
    ]
  },
  sf: {
    title: 'SourceForge ミラー',
    subtitle: 'SourceForge のミラーリダイレクトを解決し、繰り返しの遷移やスロットリングなしで最寄りのエッジノードから直接取得します。',
    placeholder: 'SourceForge ファイルリンクを貼り付け（例：downloads.sourceforge.net/project/sevenzip/...）',
    empty: 'リンクを貼ると高速な直接リンクを生成します',
    copy: 'コピー', copied: 'コピーしました',
    examplesLabel: '人気：',
    tabs: { direct: '直接', wget: 'Wget', curl: 'cURL' },
    examples: [
      { label: '7-Zip', url: 'https://sourceforge.net/projects/sevenzip/files/latest/download' },
      { label: 'Rufus', url: 'https://sourceforge.net/projects/rufus-usb/files/latest/download' },
      { label: 'KeePass', url: 'https://sourceforge.net/projects/keepass/files/latest/download' },
      { label: 'MinGW-w64', url: 'https://sourceforge.net/projects/mingw-w64/files/latest/download' }
    ],
    notesTitle: '注意事項',
    notes: [
      'プロジェクトのファイルダウンロードページ（/projects/…/files/…/download）と downloads.sourceforge.net の直接リンクに対応します。',
      'プロキシはミラーリダイレクトを追跡して最寄りのノードへ接続し、大容量ファイルは再開と並列分割に対応します。',
      '公開ダウンロード可能なファイルのみ対応し、プロジェクト説明ページ（HTML）は対象外です。'
    ],
    parseTitle: 'プロジェクトファイルを閲覧',
    parseSubtitle: 'SourceForge のプロジェクトページまたはファイルリンクを貼ると、フォルダ、ダウンロード可能なファイル、高速リンクを一覧表示します。',
    parsePlaceholder: 'プロジェクトリンクを貼り付け（例：sourceforge.net/projects/sevenzip/files/）',
    parseBtn: 'プロジェクトを解析',
    parsing: '解析中…',
    colName: '名前', colSize: 'サイズ', colDate: '更新日時', colDownloads: 'ダウンロード数',
    dir: 'フォルダ', file: 'ファイル',
    download: 'ダウンロード',
    openDir: 'フォルダを開く',
    parent: '親フォルダ',
    emptyItems: 'このフォルダにダウンロード可能なファイルはありません',
    errBlocked: 'SourceForge がサーバーのリクエストを一時的にブロックしました。後でもう一度お試しください',
    errFail: '解析に失敗しました。リンクを確認して再試行してください',
    rssNote: '公式 RSS フィードの最新リリースです。旧バージョンと完全なフォルダツリーは特定のフォルダリンクから閲覧できます。',
    crumbHome: 'ルート',
    parseNote: '注意：SourceForge 解析は Files フォルダ配下のファイルとダウンロードリンクを表示します。ソースコードはプロジェクトの Git/SVN リポジトリにあるため別途クローンが必要です。README とドキュメントは一覧の対応ファイルに従います。'
  },
  sheet: {
    title: 'OpenSheet Sheets から JSON',
    subtitle: '公開 Google Sheets を Google Cloud 認証や API キーなしで軽量な JSON API に変換します。',
    idLabel: 'シートリンクまたは Spreadsheet ID',
    idPlaceholder: 'リンク、または /d/ と /edit の間の ID を貼り付け',
    sheetLabel: 'シート名またはインデックス（任意）',
    sheetPlaceholder: '例：list または 1',
    rawLabel: '生の値',
    go: '生成してプレビュー', loading: '読み込み中…',
    copy: 'コピー', copied: 'コピーしました',
    error: '取得に失敗しました', errorEmpty: '先にシートリンクまたは ID を貼り付けてください', empty: 'シートにデータがありません',
    stepsTitle: '3つのステップ',
    steps: [
      'Google Sheets で「共有」をクリックし、「リンクを知っている全員が閲覧できます」に設定します。',
      'アドレスバーの /d/ と /edit の間にある ID を抽出し、上に貼り付けます。',
      '生成された API リンクを使い、フロントエンドやアプリで整形済み JSON の行オブジェクトを取得します。'
    ]
  },
  faq: {
    title: 'よくある質問',
    toc: '目次',
    menu: '目次メニュー',
    items: [
      {
        q: 'Releases ページを開くと真っ白に見えるのはなぜですか？',
        a: '/releases/tag/... は GitHub の Web ページ（HTML）です。本サービスはダウンロード可能なファイルのみをプロキシし、Web ページは対象外です。ページのスタイル・スクリプト・API 呼び出しはプロキシを通らないため、空の骨組みだけが表示されます。リリースノートは GitHub で直接確認し、ファイルは /releases/download/バージョン/ファイル 形式のアセットリンクの先頭に当サイトのドメインを付けて利用してください。'
      },
      {
        q: '再開ダウンロードやマルチスレッドダウンロードは使えますか？',
        a: 'はい。Range ヘッダをそのまま転送するため wget -c や aria2 の分割ダウンロードが動作し、レスポンスは Content-Range 付きの 206 Partial Content を返します。'
      },
      {
        q: '遅い、または 429 が返るのはなぜですか？',
        a: 'GitHub は送信元 IP 単位でレート制限します。匿名リクエストはピーク時に制限されます（403 / 429）。ピーク時間を避ける、api.github.com 用の個人 Token を付けて上限を上げる、大容量ファイルは並列分割を使うなどの対策があります。'
      },
      {
        q: 'プライベートリポジトリでも安全ですか？',
        a: 'プロキシはリクエストボディを保存せずにストリーム転送します。Token を含むリクエストはエッジキャッシュに書き込まれません。認証情報を含む URL を公開ページに載せないでください。'
      },
      {
        q: '何がキャッシュされますか？',
        a: 'Range なし・Authorization なし・サイズ制限内の公開 GET で 200 を返すもののみです。プライベートリポジトリと Range リクエストはキャッシュされません。'
      },
      {
        q: 'どのリソースに対応していますか？',
        a: 'GitHub：Release アセット、Raw、Archive、Gist、REST API、アバター、リポジトリ画像。Docker：Docker Hub・GHCR・GCR・Quay イメージ。npm：公開パッケージのメタデータと tarball の読み取り専用高速化（/npm/）。ほかに SourceForge ダウンロードプロキシと公開 Google Sheets から JSON 変換があります。GitHub の Web 閲覧、Actions アーティファクト、プライベートリポジトリのページは対象外です。'
      },
      {
        q: 'pull が 401 / 403 を返す場合は？',
        a: '公開イメージは匿名で取得できます。401 は library/ プレフィックスの欠落や未公開イメージが原因のことが多く、403 はプライベートイメージまたはログインが必要です。プライベートイメージは先に上流へ docker login してからミラーを使ってください。当サイトは認証情報を保存しません。GHCR / GCR / Quay の参照にはレジストリプレフィックスが必要です（使い方の「複数 Registry のプレフィックス」を参照）。'
      },
      {
        q: 'npm install をこのミラー経由にするには？',
        a: 'npm registry を https://gh.gpt6666.org/npm/ に向けます。グローバルに npm config set registry https://gh.gpt6666.org/npm/ を実行する、単回インストールで --registry=https://gh.gpt6666.org/npm/ を付ける、プロジェクトの .npmrc に registry=https://gh.gpt6666.org/npm/ を記載する方法があります。詳細は npm ページ（/npm）と使い方の「npm 依存関係ミラー」を参照してください。このエンドポイントは香港メインノードのみが提供し、Cloudflare エッジノードは未対応です。'
      },
      {
        q: 'esbuild / puppeteer / electron のバイナリが高速化されないのはなぜですか？',
        a: 'ビルド済みバイナリは postinstall で独自の CDN や GitHub Releases から取得され、npm のメタデータや tarball ではないため registry プロキシの対象外です。各プロジェクトのドキュメントに従いバイナリミラーを設定してください。通常の JavaScript 依存関係は当サイトを経由します。'
      },
      {
        q: 'npm で audit エラーや 405 が出る場合、公開やプライベートパッケージは使えますか？',
        a: '公開パッケージの読み取り専用ミラーのため、login・publish・プライベートパッケージ・audit の書き込みは非対応で 405 を返します。インストール後の audit 失敗は警告のみでインストールには影響しません。.npmrc に audit=false と fund=false を設定すると警告を抑えられます。npm publish・login・プライベートパッケージは公式 registry に切り戻してください。'
      },
      {
        q: '大容量ファイルが途切れる / タイムアウトする',
        a: '再開と分割には wget -c または aria2 を推奨します。Range はそのまま転送されます。上流が接続をリセットした場合は再試行してください。Token を含むプライベートダウンロードリンクは公開しないでください。'
      }
    ]
  },
  about: {
    title: 'サービスについて',
    sections: [
      {
        title: '概要',
        paras: ['当サイトは開発者・研究者・メンテナーのための中立なオープンソースリソースミラー兼プロキシです。国境を越えたルーティングの変動による GitHub Release のダウンロード失敗、ソースクローンの遅延、コンテナイメージ取得のタイムアウト、SourceForge の遅いダウンロード、公開シートへのアクセス不便といった課題を解決します。追加ソフトは不要で、元のリソースリンクの先頭に当サイトのドメインを付けるだけで高速ネットワークを利用できます。']
      },
      {
        title: '提供内容',
        list: [
          'GitHub：Release アセット、Raw ファイル、Archive tarball、Gist、REST API、アバター、リポジトリ画像のプロキシダウンロード',
          'コンテナイメージ：Docker Hub・GHCR・GCR・Quay の取得高速化',
          'npm 依存関係：公開パッケージのメタデータと tarball の読み取り専用プロキシ高速化',
          'SourceForge：ミラーリダイレクトを解決し、高速な直接リンクとコマンドを生成',
          'OpenSheet：公開 Google Sheets を認証なしで JSON API に変換'
        ]
      },
      {
        title: '方針とセキュリティ',
        list: [
          '純粋なストリーミング透過リバースプロキシ：データはメモリ上でリアルタイム転送され、第三者のコードやバイナリをディスクに保存しません',
          'クライアントと当サイト間、当サイトと上流間のエンドツーエンド HTTPS/TLS 暗号化',
          '無改変・監査ログなし：リソース内容を変更せず、広告スクリプトも挿入せず、プライベートなリクエストパラメータも記録しません'
        ]
      },
      {
        title: '連絡とフィードバック',
        paras: ['ノードの不具合、証明書の問題、改善提案がある場合は、当サイトの使い方に記載されたチャネルからご連絡ください。']
      }
    ]
  },
  terms: {
    title: '利用規約',
    updated: '最終更新：2026年12月',
    sections: [
      {
        title: '同意と適用範囲',
        paras: ['当サイトのページ、変換ツール、またはプロキシ経由のリソースにアクセス・利用することで、本利用規約を読み理解し同意したものとみなします。条項のいずれかに同意できない場合は、サービスの利用を停止してください。']
      },
      {
        title: '許可される利用と禁止行為',
        list: [
          '本サービスは合法的なソフトウェア開発、学術研究、ミラー配布、自動ビルドのためにのみ提供されます',
          'マルウェア、トロイの木馬、ランサムウェア、無許可の侵入ツールを取得・中継・配布してはなりません',
          '第三者の知的財産権、営業秘密、著作権を侵害する目的で使用してはなりません',
          '当サイトや上流の GitHub・Docker Hub・SourceForge などの基盤に対して、濫用スキャン、CC 攻撃、リソース枯渇攻撃を行ってはなりません'
        ]
      },
      {
        title: '免責と中立性',
        paras: ['技術的に中立なストリーミングリバースプロキシとして、当サイトは GitHub・Docker Hub・SourceForge などにホストされるファイルの真正性、合法性、完全性を所有・管理・保証しません。ダウンロード・実行するスクリプトやバイナリの確認は利用者の責任であり、それに伴うリスクを負うものとします。']
      },
      {
        title: '解釈とフィードバック',
        paras: ['本規約に関する質問、コンプライアンス報告、著作権侵害の申告は、当サイトの使い方に記載されたチャネルからご連絡ください。']
      }
    ]
  },
  privacy: {
    title: 'プライバシーポリシー',
    updated: '最終更新：2026年12月',
    sections: [
      {
        title: '収集する情報',
        paras: ['当サイトはアカウントを必要とせず、ID 番号、電話番号、パスワード、連絡先などの機微情報を収集しません。サーバーは標準的なネットワーク技術ログの最小限（匿名化 IP、リクエストパス、User-Agent、レスポンスステータス、タイムスタンプ）のみを保持し、濫用防止と帯域品質の測定にのみ使用して短いローリング期間で消去します。']
      },
      {
        title: 'データ処理とキャッシュ',
        paras: ['当サイトを経由するリポジトリ内容、Release ファイル、シートデータはローカルディスクに保存されません。リクエストはメモリ内パイプラインで転送され完了後に解放されます。プライベートおよび認証情報を含むリクエストは公開キャッシュに置かれません。']
      },
      {
        title: '第三者サービス',
        paras: ['当サイトは決済、登録、アカウントシステムを提供しません。GitHub・Docker Hub・SourceForge・Google Sheets などの第三者プラットフォームへリダイレクトされた場合、データの収集と処理には各社のプライバシーポリシーが適用されます。']
      },
      {
        title: '質問とフィードバック',
        paras: ['本ポリシーに関する質問やコンプライアンス上の要請は、当サイトの使い方に記載されたチャネルからご連絡ください。']
      }
    ]
  },
  analytics: {
    title: 'トラフィック統計',
    online: 'ノード稼働中',
    uptime: '稼働時間',
    total: '総リクエスト数',
    bytes: '転送量',
    success: '成功',
    failed: '失敗',
    categoryTitle: 'サービス別',
    statusTitle: 'ステータスコード内訳',
    trendTitle: 'リクエスト · 直近60分',
    nodeTitle: 'ノードと上流',
    nodes: [
      '2ノード構成：香港 VPS のメインノード gh.gpt6666.org と Cloudflare Worker エッジノード cf-proxy.gpt6666.org が GitHub・Docker Hub・GHCR・GCR・Quay・SourceForge・Google Sheets の上流へ透過転送します',
      'メモリ内カウンタは日別に集計されメインノードに90日間保存されるため、再起動後も履歴が残り、現在プロセスのカウンタはゼロから開始します'
    ],
    note: '記録するのはリクエスト総数、カテゴリ、ステータスコード、転送バイト数のみです。訪問者 IP、User-Agent、具体的なリポジトリ名は保存しません。日別履歴はメインノードから取得します。',
    dailyTitle: 'リクエスト · 直近7 / 30日（メインノード）',
    dailyNote: 'Asia/Shanghai の暦日で集計し、件数とバイト数のみ保持します。現在プロセスのカウンタはメモリ内、日別履歴は90日間保存します。',
    range7: '7日',
    range30: '30日',
    dailyTotal: 'リクエスト',
    dailyBytes: '転送量',
    dailyError: 'エラー',
    edgeNote: 'エッジノードの統計は Worker アイソレート間で KV により集計されるため概算です。アイソレートのコールドスタート後はカウンタがリセットされ、アイソレート間の同期により転送バイト数がやや少なく表示されることがあるため、メインノードと多少異なる場合があります。',
    mainNode: 'メイン VPS',
    edgeNode: 'CF エッジ',
    mergedTitle: '全ノード合算',
    offline: 'オフライン / 利用不可',
    refresh: '更新',
    empty: 'まだリクエストはありません',
    cats: { github: 'GitHub', registry: 'Docker イメージ', npm: 'npm パッケージ', speed: '速度テスト', sourceforge: 'SourceForge', sheet: 'Sheets から JSON' },
    status: { '2xx': '2xx 成功', '3xx': '3xx リダイレクト', '4xx': '4xx クライアント', '5xx': '5xx サーバー' },
    securityTitle: 'セキュリティブロック',
    securityNote: '理由別に集計したブロック数です。カウンタのみを保持し、IP・User-Agent・ターゲット URL は保存しません。CF エッジノードとプラットフォームルールのブロックは Cloudflare ダッシュボードで確認できます。',
    security: { hotlink: '直リンク防止', rate: 'レート制限', busy: '同時接続', quota: '転送量クォータ', blocked: 'IP ブロックリスト' }
  },
  notice: { maintenance: 'メンテナンス', notice: 'お知らせ', more: '詳細を見る', close: 'お知らせを閉じる' },
  apiDocs: {
    title: '公開 API ドキュメント',
    subtitle: 'GH-Proxy はスクリプト、ボット、ダッシュボード向けに読み取り専用の公開エンドポイントを提供します。認証は不要で、すべてのエンドポイントはサイト全体のレート制限を共有します。',
    baseLabel: 'ベース URL',
    copy: 'コピー',
    copied: 'コピーしました',
    notesTitle: '共通事項',
    notes: [
      'すべてのエンドポイントは UTF-8 JSON またはバイナリストリームを返し、クロスオリジン GET/HEAD に対応します。訪問者 IP、User-Agent、リポジトリ名は保存しません。',
      'リクエストは階層型レート制限と IP ごとの1日送信クォータの対象で、超過時は 429 を返します。',
      'リポジトリ解析の repo パラメータは owner/repo 形式です。Google Sheets は「リンクを知っている全員が閲覧できます」の共有設定が必要です。'
    ],
    paramsLabel: 'パラメータ',
    exampleLabel: '呼び出し例',
    sections: [
      {
        id: 'github', icon: 'github', title: 'GitHub 高速化と解析',
        desc: '任意の GitHub リンクの先頭にベース URL を付けてストリーミングプロキシするか、構造化解析エンドポイントを呼び出します。',
        items: [
          { method: 'GET', path: '/https://github.com/{owner}/{repo}/releases/download/{tag}/{file}', title: 'Release / Raw / Archive プロキシ', desc: '完全な GitHub URL をそのまま先頭に付け、Range 再開に対応した透過ストリーミング転送を行います。', code: 'curl -L -O "https://gh.gpt6666.org/https://github.com/clash-verge-rev/clash-verge-rev/releases/download/v2.6.0/Clash.Verge_2.6.0_x64-setup.exe"' },
          { method: 'GET', path: '/api/releases?repo={owner}/{repo}', title: 'リポジトリの Release を解析', desc: '最新リリース、アセット、サイズ、ダウンロード URL を短時間のメモリキャッシュ付きで返します。', params: [['repo', '必須、owner/repo 形式']], code: 'curl "https://gh.gpt6666.org/api/releases?repo=clash-verge-rev/clash-verge-rev"' },
          { method: 'GET', path: '/api/branches?repo={owner}/{repo}', title: 'ブランチ一覧を解析', desc: '既定ブランチとブランチ一覧を返し、ソースパッケージ選択に利用します。', params: [['repo', '必須、owner/repo']], code: 'curl "https://gh.gpt6666.org/api/branches?repo=clash-verge-rev/clash-verge-rev"' },
          { method: 'GET', path: '/api/readme?repo={owner}/{repo}', title: 'README を解析', desc: 'リポジトリのメタ情報、既定ブランチ、README の原文を返します。', params: [['repo', '必須、owner/repo']], code: 'curl "https://gh.gpt6666.org/api/readme?repo=clash-verge-rev/clash-verge-rev"' }
        ]
      },
      {
        id: 'mirror', icon: 'cube', title: 'ミラーと変換インターフェース',
        desc: 'Docker・npm・SourceForge・Google Sheets の高速化エンドポイント。',
        items: [
          { method: 'GET', path: '/v2/{registry}/{repo}/manifests/{ref}', title: 'Docker Registry ミラープロキシ', desc: 'Docker クライアントで gh.gpt6666.org/{image} を直接取得するか、registry-mirrors として設定します。', code: 'docker pull gh.gpt6666.org/library/nginx:latest' },
          { method: 'GET', path: '/npm/{package}', title: 'npm Registry ミラー', desc: 'パッケージのメタデータをプロキシし tarball URL を書き換えます。整合性チェックは維持され、読み取り専用のインストール経路です。', code: 'npm config set registry https://gh.gpt6666.org/npm/\nnpm install lodash' },
          { method: 'GET', path: '/api/sf?url={sourceforgeUrl}', title: 'SourceForge ディレクトリ解析', desc: 'プロジェクトのディレクトリまたは RSS を解析し、名前・パス・サイズ・ダウンロードリンクを返します。', params: [['url', 'SourceForge のプロジェクトまたはファイルページ URL'], ['project / path', '任意、url の代わりにプロジェクトとサブディレクトリを指定']], code: 'curl "https://gh.gpt6666.org/api/sf?url=https://sourceforge.net/projects/sevenzip/"' },
          { method: 'GET', path: '/api/sheets?id={sheetId}&sheet={name}&raw=1', title: 'Google Sheets から JSON', desc: '公開シートを先頭行をキーとするオブジェクト配列に変換します。raw=1 は表示値そのままを返します。', params: [['id', '必須、Google Sheets ドキュメント ID'], ['sheet', '任意、シート名'], ['raw', '任意、1 で生の値']], code: 'curl "https://gh.gpt6666.org/api/sheets?id=1BxiMVs0XRA5nFMdKvBdBZjgmUUqptlbs74OgvE2upms&raw=1"' }
        ]
      }
    ]
  },
  ad: { label: '広告', cta: '詳細を見る' },
  status: {"title": "サービス状況", "subtitle": "メイン VPS とエッジノードの可用性、上流サービスの状態、最近のイベントを表示します。", "refresh": "更新", "loading": "読み込み中…", "updated": "更新", "autoNote": "30 秒ごとに自動更新", "maintenance": "メンテナンス情報", "loadFail": "状態の読み込みに失敗しました。後でもう一度お試しください。", "nodeTitle": "高速化ノード", "latency": "レイテンシ", "availability": "可用率", "samples": "最近のレイテンシ", "noData": "計測データなし", "lastCheck": "最終確認", "services": "上流サービス", "servicesNote": "5 分ごとに確認", "events": "最近のイベント", "eventsEmpty": "ノード異常の記録はありません", "eventUp": "ノード復旧", "eventDown": "ノード停止", "backHome": "ホームへ戻る", "viewAnalytics": "トラフィック統計", "viewDocs": "API ドキュメント", "overall": {"operational": "すべて正常", "degraded": "一部サービスに遅延・障害", "down": "サービス停止中", "unknown": "状態を確認中"}, "overallDesc": {"operational": "メインノードと上流サービスは正常に応答しています。", "degraded": "一部のノードまたは上流サービスに障害がありますが、他の機能は利用できます。", "down": "メインとエッジの両ノードが利用できません。", "unknown": "初回チェックの結果を待っています。"}, "nodeNames": {"main": "メイン VPS", "edge": "CF エッジ"}, "svcNames": {"github": "GitHub", "docker": "Docker Hub", "npm": "NPM", "sourceforge": "SourceForge", "sheets": "Google Sheets"}, "nodeState": {"up": "正常", "down": "利用不可", "unknown": "不明"}, "svcState": {"up": "正常", "down": "異常", "unknown": "確認中"}},
  notFound: {"title": "ページが見つかりません", "desc": "アクセスしたページは存在しません。リンクが無効か、URL が間違っている可能性があります。", "home": "ホームへ戻る", "status": "サービス状況"},
  footer: '© GH-Proxy · GitHub 高速化ゲートウェイ',
  footerSource: 'オープンソースリポジトリ',
  seo: {
    status: {"title": "サービス状況 · GH-Proxy", "description": "GH-Proxy のメイン・CF エッジノードの可用性、上流サービス状況、最近のイベントを 30 秒ごとに更新。"}, notfound: {"title": "ページが見つかりません · GH-Proxy", "description": "リクエストされたページは存在しないか、リンクが無効です。"},
    home: { title: 'GH-Proxy · GitHub 高速化ゲートウェイ', description: 'リポジトリを貼るだけで Release・ブランチ・README を解析。Release アセット、Raw、Archive、Gist、Git Clone、REST API をストリーミング転送し、Docker Hub ミラーも提供。' },
    guide: { title: '使い方 · GH-Proxy', description: '任意の GitHub URL の先頭に当サイトを付けてダウンロードを高速化。Release アセット、Raw、Archive、Gist、Git Clone、Git グローバル書き換えを解説。' },
    faq: { title: 'よくある質問 · GH-Proxy', description: 'Releases ページが真っ白になる理由、再開・分割ダウンロード、429 制限、プライベートリポジトリの安全性、キャッシュ方針、対応リソースの解答。' },
    docker: { title: 'Docker Hub ミラー · GH-Proxy', description: '当サイトを Docker registry ミラーとして登録。daemon.json を編集し Docker を再起動すると docker pull が自動的にプロキシ経由になります。' },
    npm: { title: 'npm ミラー · GH-Proxy', description: 'npm の registry を当サイトに向けてメタデータと tarball をプロキシ。整合性チェックは変更なく、公開パッケージの読み取り専用インストールに対応。' },
    sourceforge: { title: 'SourceForge ダウンロード高速化 · GH-Proxy', description: 'SourceForge のミラーリダイレクトを解析し、直接リンク・Wget・cURL の高速コマンドを生成。大容量ファイルの再開に対応。' },
    opensheet: { title: 'OpenSheet Sheets から JSON · GH-Proxy', description: '公開 Google Sheets を認証なしで JSON API に変換。ID を入力するとプレビューし API リンクをコピーできます。' },
    about: { title: 'サービスについて · GH-Proxy', description: '当サイトの位置づけ、GitHub・Docker・SourceForge・Sheets から JSON への高速化サービス、方針とセキュリティ対策の説明。' },
    terms: { title: '利用規約 · GH-Proxy', description: '高速化サービス利用前の規約同意、合法的な利用規範、禁止行為、技術中立の免責事項。' },
    privacy: { title: 'プライバシーポリシー · GH-Proxy', description: '収集情報の範囲、データ転送とメモリキャッシュ方針、第三者サービス、プライバシーに関するフィードバック窓口。' },
    analytics: { title: 'トラフィック統計 · GH-Proxy', description: 'リアルタイムの総リクエスト、サービス分類比率、ステータスコード分布、直近60分の推移と30日間の日別履歴。' },
    docs: { title: '公開 API ドキュメント · GH-Proxy', description: 'GH-Proxy 公開 API リファレンス：GitHub プロキシとリポジトリ解析、Docker / npm ミラー、SourceForge、Google Sheets から JSON。' }
  }
}
