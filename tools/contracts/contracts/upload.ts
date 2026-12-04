import { defineContract } from '../src/define.mjs';

/**
 * Upload —— L2，文件选择与上传。
 *
 * 存量：React `animal-island-ui/src/components/Upload`（1045 行）、
 * Vue `animal-island-vue/src/components/Upload`（1481 行）。
 *
 * 复杂度在「面广而不深」：三种列表形态、三种触发方式（点击 / 拖拽 / 目录）、
 * 两条上传通道（customRequest / action）、beforeUpload 的三种返回值语义、
 * maxCount 的三种准入规则。每条都是独立分支，四框架可以平行实现，
 * 但准入判断与 XHR 通道必须同源，否则「同一批文件在某个框架里少一个」。
 *
 * 本轮范围：准入、前两批钩子、customRequest、action(XHR)、拖拽、三种列表形态、
 * 删除与预览回调。**不实现**内置大图预览弹层（只回调 onPreview），见 decision。
 */
export const upload = defineContract({
  name: 'upload',
  level: 'L2',

  parts: {
    root: 'animal-upload',
    input: 'animal-upload__input',
    trigger: 'animal-upload__trigger',
    drag: 'animal-upload__drag',
    tip: 'animal-upload__tip',
    list: 'animal-upload__list',
    item: 'animal-upload__item',
    thumb: 'animal-upload__thumb',
    info: 'animal-upload__info',
    name: 'animal-upload__name',
    size: 'animal-upload__size',
    progress: 'animal-upload__progress',
    progressBar: 'animal-upload__progress-bar',
    percent: 'animal-upload__percent',
    status: 'animal-upload__status',
    actions: 'animal-upload__actions',
    preview: 'animal-upload__preview',
    remove: 'animal-upload__remove',
    empty: 'animal-upload__empty',
  },

  state: {
    uploading: ['data-status=uploading'],
    done: ['data-status=done'],
    error: ['data-status=error'],
    dragging: ['data-dragging'],
    disabled: ['data-disabled'],
  },

  props: {
    fileList: 'UploadFile[]?',
    defaultFileList: 'UploadFile[] = []',
    accept: 'string?',
    multiple: 'boolean = false',
    maxCount: 'number?',
    disabled: 'boolean = false',
    directory: 'boolean = false',
    listType: "'text' | 'picture' | 'picture-card' = 'text'",
    showUploadList: 'boolean | { showPreviewIcon?: boolean; showRemoveIcon?: boolean } = true',
    progress: "false | { type?: 'bar' | 'background' } = false",
    drag: 'boolean = false',
    tip: 'node',
    beforeUpload: 'callback?',
    customRequest: 'callback?',
    action: 'string | callback?',
    method: "'POST' | 'PUT' | 'PATCH' = 'POST'",
    headers: 'Record<string, string>?',
    data: 'Record<string, unknown> | callback?',
    name: "string = 'file'",
    withCredentials: 'boolean = false',
    onChange: 'callback?',
    onExceed: 'callback?',
    onRemove: 'callback?',
    onPreview: 'callback?',
    messages: 'DeepPartial<Messages.upload>?',
    ariaLabel: 'string?',
    className: 'string?',
    style: 'style?',
  },
  propDocs: {
    fileList: '文件列表（受控）；传入后列表完全由外部驱动',
    defaultFileList: '非受控的初始列表',
    accept: '接受的文件类型，如 `image/*` 或 `.pdf,.png`；拖拽进入的文件也按它过滤',
    multiple: '允许多选',
    maxCount: '数量上限：1 表示新文件替换旧的；大于 1 保留最早的 N 个，超出的丢弃；0 或不传不限',
    disabled: '禁用选择、拖拽与删除',
    directory: '按目录选择（透传 webkitdirectory）',
    listType: '列表形态：text 文件行 / picture 带行内缩略图 / picture-card 图片卡片',
    showUploadList: '是否显示列表，或用对象分别关掉预览 / 删除图标',
    progress: '进度展示：false 只显示百分比文字，对象可切条形或背景填充',
    drag: '开启拖拽上传区域',
    tip: '触发区下方的提示文字',
    beforeUpload: '上传前钩子：返回 false 跳过，返回 File 则改为上传它，可返回 Promise',
    customRequest: '自定义上传实现，优先级高于 action',
    action: '上传地址，或 (file) => 地址；提供时用 XHR 真实上传',
    method: '请求方法',
    headers: '请求头',
    data: '随文件提交的附加字段，或 (file) => 字段',
    name: '文件字段名',
    withCredentials: 'XHR 是否携带跨域凭证',
    onChange: '列表变化回调：新增 / 进度 / 完成 / 删除都会触发',
    onExceed: '选中的文件超出 maxCount 被丢弃时触发（maxCount=1 的替换不触发）',
    onRemove: '删除前钩子；返回 false 阻止删除',
    onPreview: '点击预览图标时触发',
    messages: '文案覆盖（§6.6 三层合并的第一层）',
    ariaLabel: '无可见说明时的无障碍名',
    className: '使用方类名，追加在 root 类名之后',
    style: '内联样式，作用在 root',
  },

  messages: {
    uploadAria: '上传文件',
    removeAria: '删除文件',
    previewAria: '预览文件',
    dragTitle: '拖拽文件到这里',
    dragHint: '或点击选择',
    uploading: '上传中',
    done: '已完成',
    failed: '上传失败',
  },

  keyboard: [
    '触发区是原生 button（或 label 包住的 input）：Enter 与 Space 打开文件选择',
    '列表项的删除与预览图标都是原生 button：Enter 与 Space 激活',
    '拖拽区域不额外拦截键盘：与触发区共用同一个按钮',
  ],

  structure: {
    root: ['input', 'trigger', 'tip', 'list'],
    trigger: ['drag'],
    list: ['item', 'empty'],
    item: ['thumb', 'info', 'progress', 'status', 'actions'],
    info: ['name', 'size'],
    actions: ['preview', 'remove'],
    order:
      'root > input（type=file，视觉隐藏）+ trigger（button，含 drag 区）+ tip? + ' +
      'list（ul）> item（li > thumb? + info（name）+ progress（progressBar + percent）+ ' +
      'size + status? + actions（preview? + remove?））或 empty',
    wrapper:
      'root 是 div，带 data-dragging；item 带 data-status=uploading|done|error；' +
      'listType 是 root 上的静态修饰符 `--text|--picture|--picture-card`。' +
      '进度条的宽度由内联 `--upload-percent` 决定，四框架写入同一个值。',
  },

  decision: [
    {
      topic: '准入判断与 XHR 的归属',
      verdict: '`resolveUploadAdmission` / `matchUploadAccept` / `startXhrUpload` 全部放 `@animal-island/core` 的 `upload.ts`',
      reason:
        'maxCount 有三种语义、accept 有三条匹配规则、XHR 有进度与错误收敛 —— ' +
        '这些都是「同一批文件在四个框架里必须得到同一个结果」的判断。' +
        'XHR 通过 `globalThis` 取，取不到就返回 null（SSR 或测试环境），' +
        'core 本身仍然不假设有 DOM。',
      breaking: false,
    },
    {
      topic: 'beforeUpload 的返回语义',
      verdict: 'false 跳过、File 替换上传对象、Promise 版本同样支持',
      reason:
        '§4.4 规则 1：两版都支持同步与异步，行为取并集。返回值是 File 时用它上传，' +
        '但列表里的 `originFileObj` 仍记录用户选中的原始文件 —— 压缩后再传是常见用法，' +
        '两者都要能拿到。',
      breaking: false,
    },
    {
      topic: '内置大图预览',
      verdict: '**本轮不实现**内置预览弹层，`onPreview` 照常回调（**breaking**）',
      reason:
        '母版在未传 onPreview 时自带一个带焦点陷阱的预览弹层。它与 Modal 的职责重叠，' +
        '而 Modal 已经可用。本轮只回调，由使用方决定怎么展示；' +
        '这样 Upload 不必再复制一份 portal + 焦点管理。',
      breaking: true,
    },
    {
      topic: '模拟进度',
      verdict: '没有 customRequest 与 action 时用定时器模拟进度，走到 100% 置 done',
      reason:
        '与母版一致：示例与本地开发需要「点一下就能看到完成」的路径。' +
        '定时器在组件包内部，不进 core —— 它是展示行为，不参与跨框架一致性。',
      breaking: false,
    },
    {
      topic: '状态表达',
      verdict: 'item 的 `data-status=uploading|done|error`；root 的 `data-dragging` / `data-disabled`（**breaking**）',
      reason:
        '§5.3：状态一律 data-*。存量的 `itemUploading` / `dragOver` 是第二套类名。' +
        '`listType` 是 props 直接派生的静态变体，仍用修饰符（§5.2）。',
      breaking: true,
    },
    {
      topic: 'aria 属性命名',
      verdict: "存量 `'aria-label'` 改为 ariaLabel（**breaking**）",
      reason: '与 Tabs / Avatar / Select / TimePicker / DatePicker / Calendar 同一处理。',
      breaking: true,
    },
    {
      topic: '文案的来源',
      verdict: '无障碍名、拖拽标题、状态文字全部进 messages（**breaking**）',
      reason: '§6.6：组件内不出现硬编码 UI 文案。存量把「上传文件」「删除」「上传中」写在实现里。',
      breaking: true,
    },
    {
      topic: 'ObjectURL 的生命周期',
      verdict: '组件在删除与卸载时释放自己创建的 ObjectURL；受控模式下 diff 列表补做清理',
      reason:
        '不释放会让被删图片的 blob 一直留在内存里。受控模式下外部直接移除列表项时，' +
        '组件感知不到「这次移除」，只能靠 diff 上一轮的 uid 集合补做清理。',
      breaking: false,
    },
    {
      topic: '文件大小的位置',
      verdict: '独立放在行尾，不塞进 info 与文件名竖排',
      reason:
        '母版如此。大小是「扫一眼做判断」的次要信息，与文件名竖排会让每行变高、' +
        '也让长文件名的截断宽度变窄。放在行尾与状态图标、操作按钮一起构成右对齐的一列。',
      breaking: false,
    },
    {
      topic: '图标来源',
      verdict: '完成 / 预览 / 删除用图标包的 CheckIcon / EyeIcon / CloseIcon',
      reason:
        '四个包都已声明 `*-icons` 为 peer，Button / Avatar / NoData 等 6 个组件已在用，' +
        '不新增依赖。CheckIcon 本身就是绿底白勾的圆形徽章，正好是「上传完成」该有的视觉；' +
        '内联重画一个只会有细节差异。',
      breaking: false,
    },
    {
      topic: '预览图标的显示条件',
      verdict: '只有图片（MIME 是 image/*，或扩展名是常见图片）且有可预览地址时才显示',
      reason:
        '母版如此。`thumbUrl` 优先于 `url`：前者是本地上传生成的 ObjectURL，' +
        '后者是服务端地址，缩略图应该用前者。',
      breaking: false,
    },
  ],
});
