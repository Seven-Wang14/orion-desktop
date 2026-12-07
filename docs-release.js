/* Orion AI — 更新说明（多语言 + 版本阶段 + Release 链接） */

function curLang(){ return (typeof LANG === 'string' && LANG) ? LANG : 'zh'; }

var STAGE_INFO = {
  alpha: { label: 'Alpha', color: '#8b8f99', bg: 'rgba(139,143,153,.12)', desc: {
    zh: '内部测试', 'zh-TW': '內部測試', en: 'Internal', ja: '社内テスト', ko: '내부 테스트',
    ru: 'Внутренняя', ar: 'داخلي' } },
  beta: { label: 'Beta', color: '#c07f28', bg: 'rgba(192,127,40,.12)', desc: {
    zh: '公开测试', 'zh-TW': '公開測試', en: 'Public beta', ja: '公開ベータ', ko: '공개 베타',
    ru: 'Открытая бета', ar: 'تجريبي' } },
  rd: { label: 'RD', color: '#2563eb', bg: 'rgba(37,99,235,.12)', desc: {
    zh: '发布候选', 'zh-TW': '發布候選', en: 'Release candidate', ja: 'リリース候補', ko: '릴리스 후보',
    ru: 'Кандидат', ar: 'مرشح' } },
  stable: { label: 'Stable', color: '#1f7a4d', bg: 'rgba(31,122,77,.12)', desc: {
    zh: '正式版', 'zh-TW': '正式版', en: 'Stable', ja: '正式版', ko: '정식판',
    ru: 'Стабильная', ar: 'مستقر' } }
};

var RELEASES = [
  { v: '2.5.0', stage: 'stable', date: '2026-12-07', cur: true, items: {
    zh: ['内置本地模型，可下载 Qwen2.5 1.5B 在本机离线运行，不需要 Key。',
         '接口地址可改为任意 OpenAI 兼容服务，模型列表能从接口读取，也能手动填写模型名。',
         '有 API Key 时默认走 API，只有在本地装好模型后才默认本地。',
         '公式改用离线 KaTeX 渲染，块级公式、矩阵与长公式不再显示为源码。',
         '更新说明与用户协议支持 7 种语言，每个版本附 GitHub Release 链接。',
         '点击左上角 logo 打开官网。'],
    'zh-TW': ['內建本地模型。可下載 Qwen2.5 1.5B 在本機離線執行，不需要 Key。',
              '介面位址可改為任何相容 OpenAI 的服務。模型清單能從介面讀取，也能手動填寫模型名。',
              '有 API Key 時預設走 API，只有在本地裝好模型後才預設本地。',
              '公式改用離線 KaTeX 渲染。區塊公式、矩陣與長公式不再顯示為原始碼。',
              '更新說明與使用者協議支援 7 種語言，每個版本附 GitHub Release 連結。',
              '點擊左上角 logo 開啟官網。'],
    en: ['Built-in local models. Download Qwen2.5 1.5B and run it offline, no key needed.',
         'The endpoint can be changed to any OpenAI-compatible service. The model list can be pulled from the endpoint or typed in.',
         'With an API key present, the API is used by default; local is the default only once a local model is installed.',
         'Math now renders with a bundled offline KaTeX. Block formulas, matrices and long expressions no longer appear as source.',
         'Release notes and Terms are available in 7 languages, each version linking to its GitHub Release.',
         'Clicking the logo in the top-left opens the website.'],
    ja: ['ローカルモデルを内蔵。Qwen2.5 1.5B をダウンロードすればキーなしでオフライン実行できます。',
         'エンドポイントは OpenAI 互換なら任意のサービスに変更可能。モデル一覧は取得または手入力できます。',
         'API キーがある場合は既定で API を使用し、ローカルモデル導入後のみローカルが既定になります。',
         '数式は同梱のオフライン KaTeX で描画。ブロック数式や行列がソース表示にならなくなりました。',
         'リリースノートと利用規約を 7 言語で提供し、各バージョンに GitHub Release リンクを追加。',
         '左上のロゴをクリックすると公式サイトが開きます。'],
    ko: ['로컬 모델 내장. Qwen2.5 1.5B를 내려받으면 키 없이 오프라인에서 실행됩니다.',
         '엔드포인트를 OpenAI 호환 서비스라면 어디든 변경할 수 있습니다. 모델 목록은 불러오거나 직접 입력할 수 있습니다.',
         'API 키가 있으면 기본으로 API를 사용하고, 로컬 모델을 설치한 뒤에만 로컬이 기본이 됩니다.',
         '수식은 내장된 오프라인 KaTeX로 렌더링합니다. 블록 수식과 행렬이 소스로 표시되지 않습니다.',
         '업데이트 내역과 약관을 7개 언어로 제공하며 버전마다 GitHub Release 링크가 있습니다.',
         '좌측 상단 로고를 클릭하면 공식 사이트가 열립니다.'],
    ru: ['Встроенные локальные модели. Загрузите Qwen2.5 1.5B и запускайте офлайн, ключ не нужен.',
         'Адрес API можно заменить на любой сервис, совместимый с OpenAI. Список моделей читается из API или вводится вручную.',
         'При наличии ключа по умолчанию используется API; локальный вариант становится основным только после установки модели.',
         'Формулы отображаются встроенным офлайн-KaTeX. Блочные формулы и матрицы больше не показываются как код.',
         'Список обновлений и соглашение доступны на 7 языках, у каждой версии есть ссылка на GitHub Release.',
         'Нажатие на логотип в левом верхнем углу открывает сайт.'],
    ar: ['نماذج محلية مدمجة. نزّل Qwen2.5 1.5B وشغّله دون اتصال ودون مفتاح.',
         'يمكن تغيير عنوان الواجهة إلى أي خدمة متوافقة مع OpenAI، وقائمة النماذج تُقرأ من الواجهة أو تُكتب يدويًا.',
         'عند وجود مفتاح API يُستخدم افتراضيًا، ولا يصبح المحلي افتراضيًا إلا بعد تثبيت نموذج محلي.',
         'تُعرض المعادلات بـ KaTeX مضمّن دون اتصال، فلا تظهر صيغ الكتل والمصفوفات كنص برمجي.',
         'ملاحظات الإصدار والشروط بسبع لغات، ولكل إصدار رابط GitHub Release.',
         'النقر على الشعار أعلى اليسار يفتح الموقع.'] } },

  { v: '2.4.3', stage: 'stable', date: '2026-11-24', items: {
    zh: ['只允许一个实例，重复双击图标会把已有窗口叫到前面，不再越开越多。', '启动兜底，页面迟迟没准备好也会把窗口显示出来。'],
    'zh-TW': ['只允許一個實例，重複雙擊圖示會把既有視窗叫到前面。', '啟動兜底，頁面遲遲未就緒也會顯示視窗。'],
    en: ['Single instance: double-clicking again brings the existing window forward.', 'Startup fallback: the window shows even if the page is slow to load.'],
    ja: ['単一インスタンス化，再起動しても既存ウィンドウを前面に出すだけ。', '起動の保険，ページ準備が遅くてもウィンドウを表示。'],
    ko: ['단일 인스턴스: 다시 실행하면 기존 창을 앞으로 가져옵니다.', '시작 보완: 페이지가 늦어도 창을 표시합니다.'],
    ru: ['Один экземпляр: повторный запуск выводит существующее окно вперёд.', 'Резерв при запуске: окно показывается даже при медленной загрузке.'],
    ar: ['نسخة واحدة فقط: إعادة التشغيل تُظهر النافذة القائمة.', 'احتياط عند البدء: تظهر النافذة حتى لو تأخر تحميل الصفحة.'] } },

  { v: '2.4.2', stage: 'stable', items: {
    zh: ['系统文案补齐 7 语种，切语言立即生效，不再夹生中文。', '回复操作按钮、余额状态、工作模式步骤卡、轨迹与空态一并本地化；数字单位跟随语言。'],
    'zh-TW': ['系統文案補齊 7 語種，切換語言立即生效。', '回覆操作按鈕、餘額狀態、工作模式卡片一併本地化。'],
    en: ['Interface strings completed in 7 languages, applied instantly.', 'Reply actions, balance states, work-mode cards, traces and empty states localized; number units follow the language.'],
    ja: ['UI 文言を 7 言語に拡充、切替は即時反映。', '返信操作、残高表示、ワークモードのカードも多言語化。'],
    ko: ['UI 문구를 7개 언어로 완성, 즉시 반영.', '답변 버튼, 잔액 상태, 작업 모드 카드까지 현지화.'],
    ru: ['Строки интерфейса переведены на 7 языков с мгновенным применением.', 'Кнопки ответа, баланс и карточки рабочих задач локализованы.'],
    ar: ['نصوص الواجهة بسبع لغات وتُطبَّق فورًا.', 'أزرار الرد وحالة الرصيد وبطاقات مهام العمل صارت مترجمة.'] } },

  { v: '2.4.1', stage: 'stable', items: {
    zh: ['语音只花一次钱，每条回答朗读一遍就存成本地音频，再点直接播缓存。', '缓存跨重启有效，只保留最近 40 条。'],
    'zh-TW': ['語音只花一次錢，每條回答朗讀一次後存成本地音訊。', '快取跨重啟有效，只留最近 40 條。'],
    en: ['Speech costs once: each reply is synthesized once and cached locally.', 'Cache survives restarts and keeps the latest 40 entries.'],
    ja: ['音声は一度だけ課金，読み上げを保存して再利用。', 'キャッシュは再起動後も有効、直近 40 件を保持。'],
    ko: ['음성은 한 번만 과금: 합성 결과를 저장해 재사용.', '캐시는 재시작 후에도 유지되며 최근 40개만 보관.'],
    ru: ['Озвучка оплачивается один раз: результат кэшируется локально.', 'Кэш сохраняется между запусками, хранится 40 последних записей.'],
    ar: ['التسجيل الصوتي يُكلّف مرة واحدة فقط ويُخزَّن محليًا.', 'يبقى المخزون بعد إعادة التشغيل ويحفظ آخر 40 عنصرًا.'] } },

  { v: '2.4.0', stage: 'stable', items: {
    zh: ['改动闸门，写文件前先弹 diff 卡，点「应用」才落盘；每次写入前做快照，可撤销这一步。', '新增底部用量条（步骤、工具次数、token、耗时），输入框左侧直接显示当前权限等级。'],
    'zh-TW': ['改動閘門，寫檔前先彈 diff 卡，套用後才落盤，並可依快照撤銷。', '新增底部用量條與權限 pill。'],
    en: ['Write gate: a diff card appears before any file change, with snapshots and one-click undo.', 'New usage bar for steps, tool calls, tokens and time; the permission level is shown next to the input box.'],
    ja: ['書き込みゲート，変更前に diff カードを表示、スナップショットで取り消し可能。', '下部に使用量バー、入力欄左に権限レベルを表示。'],
    ko: ['쓰기 게이트: 파일 변경 전 diff 카드를 표시하고 스냅샷으로 되돌릴 수 있습니다.', '하단 사용량 바와 입력창 옆 권한 표시 추가.'],
    ru: ['Контроль записи: перед изменением файла показывается diff, есть снимки и отмена.', 'Нижняя панель расхода и индикатор уровня доступа у поля ввода.'],
    ar: ['بوابة التعديل: بطاقة فروقات قبل كتابة أي ملف مع لقطات وإمكانية التراجع.', 'شريط استهلاك سفلي ومستوى الصلاحية بجانب حقل الإدخال.'] } },

  { v: '2.3.7', stage: 'stable', items: {
    zh: ['工作模式改为工作台式会话，对话 / 轨迹双视图、待处理清单、工具调用卡片与结果块。'],
    'zh-TW': ['工作模式改為工作台式對話，對話／軌跡雙視圖。'],
    en: ['Work mode became a workbench-style session with chat/trace views, pending list and tool cards.'],
    ja: ['ワークモードをワークベンチ型セッションに変更、会話／トレースの二画面。'],
    ko: ['작업 모드를 워크벤치형 세션으로 변경, 대화/추적 이중 뷰.'],
    ru: ['Рабочий режим стал сессией-верстаком с видами «диалог» и «трейс».'],
    ar: ['أصبح وضع العمل جلسة على شكل منصة مع عرض المحادثة والتتبع.'] } },

  { v: '2.3.6', stage: 'stable', items: {
    zh: ['回到纯聊天界面，消息区顶部显示当前对话标题。', '首次加入多语言，简中、繁中、英、日、韩、俄、阿（阿拉伯语自动右到左）。'],
    'zh-TW': ['回到純聊天介面，訊息區頂部顯示對話標題。', '首次加入多語言，含阿拉伯語右到左。'],
    en: ['Back to a pure chat layout with the conversation title on top.', 'First multilingual release: zh-CN, zh-TW, en, ja, ko, ru, ar (RTL for Arabic).'],
    ja: ['純粋なチャット画面に戻し、上部に会話タイトルを表示。', '初の多言語対応（7 言語、アラビア語は右から左）。'],
    ko: ['순수 채팅 화면으로 복귀, 상단에 대화 제목 표시.', '첫 다국어 지원(7개 언어, 아랍어는 오른쪽에서 왼쪽).'],
    ru: ['Возврат к чистому чату с заголовком беседы сверху.', 'Первая многоязычная версия: 7 языков, арабский справа налево.'],
    ar: ['العودة إلى واجهة محادثة خالصة مع عنوان المحادثة أعلاها.', 'أول إصدار متعدد اللغات بسبع لغات مع دعم العربية من اليمين لليسار.'] } },

  { v: '2.3.5', stage: 'stable', items: {
    zh: ['去掉系统标题栏，换成极窄自绘顶栏，窗口按钮悬浮右上角。', '联网搜索的回答上方显示「搜索到 N 个网页」，点开从右侧滑出来源列表。'],
    'zh-TW': ['改用極窄自繪頂欄，視窗按鈕懸浮右上。', '聯網搜索顯示「搜索到 N 個網頁」，右側滑出來源列表。'],
    en: ['Replaced the native title bar with a slim custom one and floating window buttons.', 'Web answers show "found N pages" and a sources drawer sliding in from the right.'],
    ja: ['ネイティブタイトルバーを廃止し、細い自前バーに変更。', ['Web 検索の回答に「N 件のページ」と右側のソース一覧を追加。'][0]],
    ko: ['기본 타이틀 바를 없애고 얇은 자체 상단 바 적용.', '웹 검색 답변에 "N개 페이지" 표시와 출처 서랍 추가.'],
    ru: ['Системный заголовок заменён узкой собственной панелью.', 'Ответы с поиском показывают «найдено N страниц» и панель источников справа.'],
    ar: ['استُبدل شريط العنوان الأصلي بشريط رفيع مخصص.', 'تعرض إجابات البحث «عدد الصفحات» وقائمة مصادر منسدلة من اليمين.'] } },

  { v: '2.3.2', stage: 'stable', items: {
    zh: ['界面重做，左侧只留品牌、新会话与历史，顶部用两个页签切换，品牌统一为 Orion AI。'],
    'zh-TW': ['介面重做，左側只留品牌、新對話與歷史，品牌統一為 Orion AI。'],
    en: ['Interface rebuilt: brand, new chat and history on the left, two tabs on top, unified Orion AI branding.'],
    ja: ['UI を再構築，左にブランド・新規会話・履歴、上部に 2 タブ。'],
    ko: ['인터페이스 재구성: 왼쪽에 브랜드·새 대화·기록, 상단 두 탭.'],
    ru: ['Интерфейс переработан: бренд, новый чат и история слева, две вкладки сверху.'],
    ar: ['أُعيد بناء الواجهة: العلامة والمحادثة الجديدة والسجل يسارًا وتبويبان أعلى.'] } },

  { v: '2.2.0', stage: 'stable', items: {
    zh: ['源码改为模块化结构，安装包内附 README、LICENSE、安全说明与完整免责声明。'],
    'zh-TW': ['原始碼改為模組化結構，安裝包內附 README、LICENSE 與免責聲明。'],
    en: ['Modularized source layout; the installer bundles README, LICENSE, security notes and the full disclaimer.'],
    ja: ['ソースをモジュール化し、README・LICENSE・免責事項を同梱。'],
    ko: ['소스를 모듈화하고 README, LICENSE, 면책 고지를 동봉.'],
    ru: ['Исходники разбиты на модули, в установщик входят README, LICENSE и отказ от ответственности.'],
    ar: ['تقسيم الشيفرة إلى وحدات وإرفاق README وLICENSE وإخلاء المسؤولية.'] } },

  { v: '2.1.0', stage: 'stable', items: {
    zh: ['「工作任务」升级为本机代理，可执行 PowerShell、读写工作区、截屏与操作桌面，新增只读 / 工作区写入 / 完全访问三档权限，权限在主进程强制执行。'],
    'zh-TW': ['「工作任務」升級為本機代理，新增三檔權限並在主程序強制執行。'],
    en: ['Work Tasks became a local agent (PowerShell, file edits, screenshots, desktop control) with three enforced permission levels.'],
    ja: ['「ワークタスク」をローカルエージェント化し、3 段階の権限をメインプロセスで強制。'],
    ko: ['작업 기능을 로컬 에이전트로 확장하고 3단계 권한을 메인 프로세스에서 강제.'],
    ru: ['Рабочие задачи стали локальным агентом с тремя уровнями прав, проверяемыми в главном процессе.'],
    ar: ['أصبحت مهام العمل وكيلًا محليًا بثلاثة مستويات صلاحية تُفرض في العملية الرئيسية.'] } },

  { v: '1.0 – 1.9', stage: 'rd', series: true, items: {
    zh: ['1.x 系列，从单文件原型迭代到能日常使用的客户端，全部在内部流转，未公开发布。这一阶段包含 Alpha（内部跑通主流程）、Beta（补齐设置与历史）与 RD（准备对外）三段。'],
    'zh-TW': ['1.x 系列，從單檔原型迭代到可日常使用的用戶端，全在內部流轉，未公開發布。'],
    en: ['The 1.x series went from a single-file prototype to a usable client, all internal and never published: Alpha (core flow), Beta (settings and history), RD (preparation for release).'],
    ja: ['1.x 系列，単一ファイルの試作から日常利用可能なクライアントへ。すべて社内のみで、公開はしていません。'],
    ko: ['1.x 시리즈: 단일 파일 프로토타입에서 일상 사용 가능한 클라이언트로 발전, 모두 내부용이며 공개되지 않았습니다.'],
    ru: ['Серия 1.x: от прототипа в одном файле до пригодного клиента, всё внутри компании, без публичных релизов.'],
    ar: ['سلسلة 1.x: من نموذج أولي بملف واحد إلى عميل قابل للاستخدام، وكلها داخلية ولم تُنشر.'] } }
];

function relLink(r){ return r.series ? ORION_GH + '/releases' : ORION_GH + '/releases/tag/v' + r.v; }

function renderReleaseDoc(){
  var lang = (typeof curLang === 'function' ? curLang() : 'zh');
  var host = document.getElementById('relDoc');
  if(!host) return;
  var cur = RELEASES[0];
  var si = STAGE_INFO[cur.stage];
  var h = '';

  h += '<div class="vhead">' +
       '<span class="vnum">' + (lang === 'zh' ? '版本记录' : lang === 'zh-TW' ? '版本記錄' : 'Releases') + '</span>' +
       '<span class="vinfo">' + (lang === 'zh' ? '当前 ' : 'Current ') + cur.v + ' · ' + esc(si.desc[lang] || si.desc.zh) + '</span>' +
       '<a class="rellink" href="' + relLink(cur) + '" target="_blank" rel="noopener">Release \u2197</a></div>';

  h += '<div class="stagelegend">';
  ['alpha','beta','rd','stable'].forEach(function(k, idx){
    var s2 = STAGE_INFO[k];
    if(idx) h += '<span class="stgsep">/</span>';
    h += '<span class="stg"><i style="background:' + s2.color + '"></i>' + s2.label +
         '<em>' + esc(s2.desc[lang] || s2.desc.zh) + '</em></span>';
  });
  h += '</div>';

  RELEASES.forEach(function(r){
    var s = STAGE_INFO[r.stage];
    var items = (r.items[lang] || r.items.zh);
    h += '<h4 class="relh"><span>' + r.v + '</span>' + (r.cur ? '<span class="vcur">' + (lang === 'zh' ? '当前' : lang === 'zh-TW' ? '目前' : 'Current') + '</span>' : '') +
         '<span class="stgbadge sm" style="color:' + s.color + ';background:' + s.bg + '">' + s.label + '</span>' +
         (r.date ? '<span class="reldate">' + r.date + '</span>' : '') +
         '<a class="rellink" href="' + relLink(r) + '" target="_blank" rel="noopener">Release ↗</a></h4>';
    h += '<ul>' + items.map(function(t){
      return '<li>' + esc(t).replace(/`([^`]+)`/g, '<code>$1</code>') + '</li>';
    }).join('') + '</ul>';
  });

  h += '<h4>' + (lang === 'zh' ? '如何更新' : lang === 'zh-TW' ? '如何更新' : 'How to update') + '</h4>' +
       '<p>' + (lang === 'zh'
         ? '运行新版安装包覆盖安装即可，聊天记录、Key 与设置保存在 %APPDATA%\\Orion，不会随升级丢失。'
         : lang === 'zh-TW'
         ? '執行新版安裝包覆蓋安裝即可，聊天記錄、Key 與設定保存在 %APPDATA%\\Orion，不會隨升級遺失。'
         : 'Run the new installer over the old one. Chats, keys and settings live in %APPDATA%\\Orion and survive the upgrade.') + '</p>';

  host.innerHTML = h;
}