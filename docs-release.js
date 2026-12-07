/* Orion AI — 更新说明（多语言 + 版本阶段 + Release 链接） */

function curLang(){ return (typeof LANG === 'string' && LANG) ? LANG : 'zh'; }

var STAGE_INFO = {
  alpha: { label: 'Alpha', color: '#d14343', bg: 'rgba(209,67,67,.12)', desc: {
    zh: '内部测试版，全是 Bug，千万别用。', 'zh-TW': '內部測試版，全是 Bug，千萬別用。',
    en: 'Internal build. Full of bugs. Do not use.', ja: '社内テスト版。バグだらけ。使用しないでください。',
    ko: '내부 테스트판. 버그투성이. 쓰지 마세요.', ru: 'Внутренняя сборка. Полно багов. Не используйте.',
    ar: 'إصدار داخلي مليء بالأخطاء. لا تستخدمه.' } },
  beta: { label: 'Beta', color: '#c07f28', bg: 'rgba(192,127,40,.12)', desc: {
    zh: '公测版，功能差不多齐了，但可能还有坑。', 'zh-TW': '公測版，功能差不多齊了，但可能還有坑。',
    en: 'Public beta. Mostly complete, still some rough edges.', ja: '公開ベータ。機能はほぼ揃ったが粗さが残る。',
    ko: '공개 베타. 기능은 거의 갖췄지만 거친 부분이 남음.', ru: 'Открытая бета. Функции почти готовы, но шероховатости есть.',
    ar: 'نسخة تجريبية عامة، الميزات شبه مكتملة مع بعض المشكلات.' } },
  rd: { label: 'RD', color: '#2563eb', bg: 'rgba(37,99,235,.12)', desc: {
    zh: '发布候选版 / 开发者版，马上要发正式版了，先找一批大佬来试用。', 'zh-TW': '發布候選版／開發者版，馬上要發正式版了，先找一批大佬來試用。',
    en: 'Release candidate / developer build. Final release is near; early testers wanted.',
    ja: 'リリース候補／開発者版。正式版が近いので先行テスター向け。',
    ko: '릴리스 후보/개발자판. 정식판 직전 단계로 사전 테스터용.', ru: 'Кандидат в релиз / сборка для разработчиков. Финальная версия близко.',
    ar: 'مرشح للإصدار / نسخة مطورين، الإصدار النهائي قريب.' } },
  stable: { label: 'Stable', color: '#1f7a4d', bg: 'rgba(31,122,77,.12)', desc: {
    zh: '正式稳定版，所有人都可以放心下载。', 'zh-TW': '正式穩定版，所有人都可以放心下載。',
    en: 'Stable release. Safe for everyone.', ja: '正式安定版。誰でも安心して使えます。',
    ko: '정식 안정판. 누구나 안심하고 사용.', ru: 'Стабильный релиз. Безопасен для всех.',
    ar: 'إصدار مستقر، آمن للجميع.' } }
};

var RELEASES = [
  { v: '2.5.0', stage: 'rd', date: '2026-12-07', cur: true, items: {
    zh: ['内置本地模型：模型跑在你自己电脑上，不联网、不要 Key、断网可用；模型菜单里单独一栏「本地模型」，本地跑不了的能力（联网搜索、余额、费用）直接禁用并给出提示。',
         '公式终于能看了：KaTeX 随客户端离线打包，`\\[ \\]`、`$$ $$`、矩阵与长公式不再显示成源码，行内 `\\( \\)` 保持行内。',
         '接口地址可换成任意 OpenAI 兼容服务（比如 ChatGPT），模型列表能从接口读取，也能手填模型名；填了 API 就默认走 API，不会默认落到本地。',
         '更新说明与用户协议补齐 7 种语言，每个版本都带 Release 链接；点左上角 logo 直接进官网。'],
    'zh-TW': ['內建本地模型：模型跑在你自己的電腦上，不聯網、不要 Key、斷網可用；模型選單裡獨立一欄「本地模型」，本地跑不了的能力直接禁用並提示。',
              '公式終於正常：KaTeX 隨用戶端離線打包，`\\[ \\]`、`$$ $$`、矩陣與長公式不再顯示成原始碼。',
              '介面位址可換成任何相容 OpenAI 的服務，模型清單可從介面讀取或手動填寫；填了 API 就預設走 API。',
              '更新說明與使用者協議補齊 7 種語言，每個版本都附 Release 連結；點左上角 logo 直接進官網。'],
    en: ['Built-in local models: they run on your own machine, need no key and work offline. A separate "Local models" group in the model menu, with unsupported abilities disabled and explained.',
         'Math finally renders: KaTeX ships offline with the client, so `\\[ \\]`, `$$ $$`, matrices and long formulas no longer show as source.',
         'The endpoint can point at any OpenAI-compatible service; the model list can be read from it or typed in. When an API key exists, the API is selected by default.',
         'Release notes and Terms are now in 7 languages, each version links to its GitHub Release, and the top-left logo opens the website.'],
    ja: ['ローカルモデル内蔵：自分の PC 上で動作し、ネットもキーも不要。モデルメニューに「ローカルモデル」欄を追加し、使えない機能は無効化して表示。',
         '数式がようやく表示：KaTeX を同梱し、ブロック数式・行列・長い式がソースのまま出なくなりました。',
         'エンドポイントは OpenAI 互換ならどこでも可。モデル一覧は取得または手入力。API キーがあれば既定で API を使用。',
         'リリースノートと利用規約を 7 言語化し、各バージョンに Release リンクを追加。左上ロゴで公式サイトへ。'],
    ko: ['로컬 모델 내장: 내 컴퓨터에서 실행되며 네트워크와 키가 필요 없습니다. 모델 메뉴에 "로컬 모델" 항목을 따로 두고 지원되지 않는 기능은 비활성화합니다.',
         '수식이 드디어 표시됩니다. KaTeX를 오프라인으로 포함해 블록 수식과 행렬이 소스로 보이지 않습니다.',
         '엔드포인트는 OpenAI 호환 서비스면 어디든 가능하고, 모델 목록은 불러오거나 직접 입력할 수 있습니다. 키가 있으면 기본으로 API를 사용합니다.',
         '업데이트 내역과 약관을 7개 언어로 제공하고 버전마다 Release 링크를 넣었습니다. 좌측 상단 로고로 공식 사이트 이동.'],
    ru: ['Встроенные локальные модели: работают на вашем компьютере, без сети и без ключа. В меню моделей отдельная группа «Локальные модели», недоступные функции отключены с пояснением.',
         'Формулы наконец отображаются: KaTeX поставляется офлайн, блочные формулы, матрицы и длинные выражения больше не показываются как код.',
         'Адрес API можно заменить на любой совместимый с OpenAI; список моделей читается из API или вводится вручную. При наличии ключа по умолчанию используется API.',
         'Список обновлений и соглашение переведены на 7 языков, у каждой версии есть ссылка на Release, логотип в левом верхнем углу открывает сайт.'],
    ar: ['نماذج محلية مدمجة تعمل على جهازك بلا إنترنت وبلا مفتاح، مع قسم مستقل «النماذج المحلية» وتعطيل القدرات غير المدعومة.',
         'عرض المعادلات يعمل أخيرًا: KaTeX مضمّن دون اتصال، فلا تظهر صيغ الكتل والمصفوفات كنص برمجي.',
         'يمكن تغيير عنوان الواجهة إلى أي خدمة متوافقة مع OpenAI، وقائمة النماذج تُقرأ من الواجهة أو تُكتب يدويًا، ومع وجود مفتاح يُختار API افتراضيًا.',
         'ملاحظات الإصدار والشروط بسبع لغات، ولكل إصدار رابط Release، وشعار أعلى اليسار يفتح الموقع.'] } },

  { v: '2.4.3', stage: 'stable', date: '2026-11-24', items: {
    zh: ['只允许一个实例：重复双击图标会把已有窗口叫到前面，不再越开越多。', '启动兜底：页面迟迟没准备好也会把窗口显示出来。'],
    'zh-TW': ['只允許一個實例：重複雙擊圖示會把既有視窗叫到前面。', '啟動兜底：頁面遲遲未就緒也會顯示視窗。'],
    en: ['Single instance: double-clicking again brings the existing window forward.', 'Startup fallback: the window shows even if the page is slow to load.'],
    ja: ['単一インスタンス化：再起動しても既存ウィンドウを前面に出すだけ。', '起動の保険：ページ準備が遅くてもウィンドウを表示。'],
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
    zh: ['语音只花一次钱：每条回答朗读一遍就存成本地音频，再点直接播缓存。', '缓存跨重启有效，只保留最近 40 条。'],
    'zh-TW': ['語音只花一次錢：每條回答朗讀一次後存成本地音訊。', '快取跨重啟有效，只留最近 40 條。'],
    en: ['Speech costs once: each reply is synthesized once and cached locally.', 'Cache survives restarts and keeps the latest 40 entries.'],
    ja: ['音声は一度だけ課金：読み上げを保存して再利用。', 'キャッシュは再起動後も有効、直近 40 件を保持。'],
    ko: ['음성은 한 번만 과금: 합성 결과를 저장해 재사용.', '캐시는 재시작 후에도 유지되며 최근 40개만 보관.'],
    ru: ['Озвучка оплачивается один раз: результат кэшируется локально.', 'Кэш сохраняется между запусками, хранится 40 последних записей.'],
    ar: ['التسجيل الصوتي يُكلّف مرة واحدة فقط ويُخزَّن محليًا.', 'يبقى المخزون بعد إعادة التشغيل ويحفظ آخر 40 عنصرًا.'] } },

  { v: '2.4.0', stage: 'stable', items: {
    zh: ['改动闸门：写文件前先弹 diff 卡，点「应用」才落盘；每次写入前做快照，可撤销这一步。', '新增底部用量条（步骤、工具次数、token、耗时），输入框左侧直接显示当前权限等级。'],
    'zh-TW': ['改動閘門：寫檔前先彈 diff 卡，套用後才落盤，並可依快照撤銷。', '新增底部用量條與權限 pill。'],
    en: ['Write gate: a diff card appears before any file change, with snapshots and one-click undo.', 'New usage bar for steps, tool calls, tokens and time; the permission level is shown next to the input box.'],
    ja: ['書き込みゲート：変更前に diff カードを表示、スナップショットで取り消し可能。', '下部に使用量バー、入力欄左に権限レベルを表示。'],
    ko: ['쓰기 게이트: 파일 변경 전 diff 카드를 표시하고 스냅샷으로 되돌릴 수 있습니다.', '하단 사용량 바와 입력창 옆 권한 표시 추가.'],
    ru: ['Контроль записи: перед изменением файла показывается diff, есть снимки и отмена.', 'Нижняя панель расхода и индикатор уровня доступа у поля ввода.'],
    ar: ['بوابة التعديل: بطاقة فروقات قبل كتابة أي ملف مع لقطات وإمكانية التراجع.', 'شريط استهلاك سفلي ومستوى الصلاحية بجانب حقل الإدخال.'] } },

  { v: '2.3.7', stage: 'stable', items: {
    zh: ['工作模式改为工作台式会话：对话 / 轨迹双视图、待处理清单、工具调用卡片与结果块。'],
    'zh-TW': ['工作模式改為工作台式對話：對話／軌跡雙視圖。'],
    en: ['Work mode became a workbench-style session with chat/trace views, pending list and tool cards.'],
    ja: ['ワークモードをワークベンチ型セッションに変更、会話／トレースの二画面。'],
    ko: ['작업 모드를 워크벤치형 세션으로 변경, 대화/추적 이중 뷰.'],
    ru: ['Рабочий режим стал сессией-верстаком с видами «диалог» и «трейс».'],
    ar: ['أصبح وضع العمل جلسة على شكل منصة مع عرض المحادثة والتتبع.'] } },

  { v: '2.3.6', stage: 'stable', items: {
    zh: ['回到纯聊天界面，消息区顶部显示当前对话标题。', '首次加入多语言：简中、繁中、英、日、韩、俄、阿（阿拉伯语自动右到左）。'],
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
    zh: ['界面重做：左侧只留品牌、新会话与历史，顶部用两个页签切换，品牌统一为 Orion AI。'],
    'zh-TW': ['介面重做：左側只留品牌、新對話與歷史，品牌統一為 Orion AI。'],
    en: ['Interface rebuilt: brand, new chat and history on the left, two tabs on top, unified Orion AI branding.'],
    ja: ['UI を再構築：左にブランド・新規会話・履歴、上部に 2 タブ。'],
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
    zh: ['「工作任务」升级为本机代理：可执行 PowerShell、读写工作区、截屏与操作桌面，新增只读 / 工作区写入 / 完全访问三档权限，权限在主进程强制执行。'],
    'zh-TW': ['「工作任務」升級為本機代理，新增三檔權限並在主程序強制執行。'],
    en: ['Work Tasks became a local agent (PowerShell, file edits, screenshots, desktop control) with three enforced permission levels.'],
    ja: ['「ワークタスク」をローカルエージェント化し、3 段階の権限をメインプロセスで強制。'],
    ko: ['작업 기능을 로컬 에이전트로 확장하고 3단계 권한을 메인 프로세스에서 강제.'],
    ru: ['Рабочие задачи стали локальным агентом с тремя уровнями прав, проверяемыми в главном процессе.'],
    ar: ['أصبحت مهام العمل وكيلًا محليًا بثلاثة مستويات صلاحية تُفرض في العملية الرئيسية.'] } },

  { v: '1.0 – 1.9', stage: 'rd', series: true, items: {
    zh: ['1.x 系列：从单文件原型迭代到能日常使用的客户端，全部在内部流转，未公开发布。这一阶段包含 Alpha（内部跑通主流程）、Beta（补齐设置与历史）与 RD（准备对外）三段。'],
    'zh-TW': ['1.x 系列：從單檔原型迭代到可日常使用的用戶端，全在內部流轉，未公開發布。'],
    en: ['The 1.x series went from a single-file prototype to a usable client, all internal and never published: Alpha (core flow), Beta (settings and history), RD (preparation for release).'],
    ja: ['1.x 系列：単一ファイルの試作から日常利用可能なクライアントへ。すべて社内のみで、公開はしていません。'],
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

  h += '<div class="vwrap"><div><div class="vbig">Orion AI ' + cur.v + '</div>' +
       '<div class="vinfo">' + (cur.date || '') + ' · ' + (lang === 'zh' ? '桌面版（Electron 35 / Windows x64）' : 'Desktop · Electron 35 / Windows x64') + '</div></div>' +
       '<span class="vtag cur">' + (lang === 'zh' ? '当前版本' : lang === 'zh-TW' ? '目前版本' : 'Current') + ' · ' + si.label + '</span></div>';

  h += '<div class="stagelegend">';
  ['alpha','beta','rd','stable'].forEach(function(k){
    var s = STAGE_INFO[k];
    h += '<div class="stg"><span class="stgbadge" style="color:' + s.color + ';background:' + s.bg + '">' + s.label + '</span>' +
         '<span>' + esc(s.desc[lang] || s.desc.zh) + '</span></div>';
  });
  h += '</div>';

  RELEASES.forEach(function(r){
    var s = STAGE_INFO[r.stage];
    var items = (r.items[lang] || r.items.zh);
    h += '<h4 class="relh"><span>' + r.v + '</span>' +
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