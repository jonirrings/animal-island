/**
 * Upload 组件的文档示例。
 *
 * 对应参考站 animal-island-ui/demo 的 Upload 页面：基础点击、defaultFileList、
 * 拖拽、maxCount + beforeUpload、图片卡片、customRequest、action、children、
 * 隐藏列表、onPreview 回调、行内缩略图，以及两种上传进度。段落顺序与上游一致。
 *
 * 示例不连后端：customRequest 用定时器模拟进度；action 指向占位地址。
 */

import { defineComponent, h, ref, type VNode } from 'vue';
import { Upload, type UploadFile, type UploadListType } from '@animal-island/vue';
import { lbl } from './shared';

const LIMIT_COUNT = 3;
const ALLOWED_TYPE = /\.(png|jpe?g|gif|webp|svg|bmp|ico)$/i;

const uploaded: UploadFile[] = [
  {
    uid: 'island-1',
    name: '海岛全景.png',
    size: 2400000,
    type: 'image/png',
    status: 'done',
    percent: 100,
  },
  {
    uid: 'island-2',
    name: '露营清单.pdf',
    size: 512000,
    type: 'application/pdf',
    status: 'done',
    percent: 100,
  },
];

const LIST_TYPES: UploadListType[] = ['text', 'picture', 'picture-card'];

const blockStyle = {
  display: 'flex',
  flexDirection: 'column',
  gap: '12px',
  maxWidth: '720px',
} as const;
const stackStyle = { display: 'grid', gap: '16px', maxWidth: '720px' } as const;
const triggerStyle = {
  display: 'inline-block',
  padding: '8px 16px',
  borderRadius: '50px',
  background: '#f5f0e6',
  color: '#794f27',
  fontWeight: 700,
  fontSize: '13px',
} as const;
const dragContentStyle = {
  display: 'flex',
  flexDirection: 'column',
  alignItems: 'center',
  gap: '6px',
  padding: '20px 0',
} as const;

/** 模拟上传：每 200ms 涨一点，到头置 done。 */
const fakeRequest = ({
  onProgress,
  onSuccess,
}: {
  onProgress: (n: number) => void;
  onSuccess: (r?: unknown) => void;
}) => {
  let percent = 0;
  const timer = window.setInterval(() => {
    percent += 20;
    if (percent >= 100) {
      window.clearInterval(timer);
      onProgress(100);
      onSuccess({ ok: true });
    } else {
      onProgress(percent);
    }
  }, 200);
  return () => window.clearInterval(timer);
};

/** 固定进度 46% 的预置文件，用于对比两种进度外观。 */
const uploadingPreset = (uid: string): UploadFile[] => [
  { uid, name: '海岛游记.png', status: 'uploading', percent: 46 },
];

const note = (text: string): VNode => h('p', { class: 'docs-preview__note' }, text);

export default defineComponent({
  name: 'UploadExample',
  setup() {
    const cardFiles = ref<UploadFile[]>([]);
    const pictureFiles = ref<UploadFile[]>([]);
    const pickedCount = ref(uploaded.length);
    const blockedCount = ref(0);
    const exceedCount = ref(0);
    const previewed = ref<UploadFile | null>(null);

    /** maxCount + 类型 / 大小的拦截钩子：返回 false 的文件被跳过。 */
    const guardUpload = (file: File): boolean => {
      if (!ALLOWED_TYPE.test(file.name) || file.size > 1024 * 1024) {
        blockedCount.value += 1;
        return false;
      }
      return true;
    };

    const block = (...children: VNode[]): VNode => h('div', { style: blockStyle }, children);

    return (): VNode[] => [
      lbl('基础用法 — 点击上传，未接入上传实现时用定时器模拟进度'),
      block(
        h(Upload, {
          tip: '没有 customRequest 与 action 时，组件会用定时器模拟上传进度，方便联调 UI',
        }),
      ),

      lbl('defaultFileList — 预置已完成文件，用 onChange 收集列表'),
      block(
        h(Upload, {
          multiple: true,
          accept: 'image/*,.pdf',
          defaultFileList: uploaded,
          onChange: (info: { fileList: UploadFile[] }) => {
            pickedCount.value = info.fileList.length;
          },
          tip: '支持多选，accept 限定图片与 PDF',
        }),
      ),
      note(`列表当前 ${pickedCount.value} 个文件`),

      lbl('拖拽上传 — drag 开启虚线框拖拽区域'),
      block(h(Upload, { drag: true, multiple: true, tip: '点击或把文件拖进虚线框均可' })),

      lbl('数量上限与类型拦截 — maxCount + beforeUpload'),
      block(
        h(Upload, {
          drag: true,
          multiple: true,
          maxCount: LIMIT_COUNT,
          beforeUpload: guardUpload,
          tip: `最多 ${LIMIT_COUNT} 个文件；非图片或超过 1 MB 的文件会被 beforeUpload 拦截`,
        }),
      ),
      note(`beforeUpload 已拦截 ${blockedCount.value} 个文件`),

      lbl('图片卡片 — listType="picture-card"，满员后由 onExceed 告知'),
      block(
        h(Upload, {
          listType: 'picture-card',
          accept: 'image/*',
          multiple: true,
          maxCount: 4,
          fileList: cardFiles.value,
          onChange: (info: { fileList: UploadFile[] }) => {
            cardFiles.value = info.fileList;
          },
          onExceed: (files: File[]) => {
            exceedCount.value += files.length;
          },
          tip: '最多 4 张；满员后新选择的文件会被丢弃，并用 onExceed 回调告知',
        }),
      ),
      note(`超出上限被丢弃的文件：${exceedCount.value} 个`),

      lbl('自定义上传 — customRequest 接管上传（这里用定时器模拟慢速上传）'),
      block(
        h(Upload, {
          customRequest: fakeRequest,
          tip: '真实项目里也可以在 customRequest 里发自己的请求，进度由 onProgress 上报',
        }),
      ),

      lbl('内置真实上传 — action 交给原生 XHR（删除文件会中止请求）'),
      block(
        h(Upload, {
          action: '/api/upload',
          method: 'POST',
          data: { source: 'demo' },
          name: 'file',
          multiple: true,
          tip: '示例指向占位地址 /api/upload，实际项目换成自己的接口；进度与中止由组件处理',
        }),
      ),

      lbl('自定义触发区 — children 替换按钮或拖拽区域的内容'),
      block(
        h(
          Upload,
          { multiple: true, tip: '用 children 完全自定义触发按钮' },
          { default: () => h('span', { style: triggerStyle }, '点击上传头像') },
        ),
        h(
          Upload,
          { drag: true, multiple: true, tip: 'children 同样适用于拖拽区域' },
          {
            default: () =>
              h('div', { style: dragContentStyle }, [
                h('strong', { style: { color: '#794f27', fontSize: '16px' } }, '拖拽上传'),
                h('span', '把文件拖进这片空地'),
              ]),
          },
        ),
      ),

      lbl('隐藏列表 — showUploadList=false，只保留触发按钮'),
      block(
        h(Upload, {
          showUploadList: false,
          multiple: true,
          accept: 'image/*,.pdf',
          tip: '列表由外部自行渲染时，关闭内置列表只保留触发按钮',
        }),
      ),

      lbl('预览回调 — onPreview 收到点击的文件（弹层由使用方自行实现）'),
      block(
        h(Upload, {
          listType: 'picture-card',
          accept: 'image/*',
          multiple: true,
          maxCount: 4,
          fileList: cardFiles.value,
          onChange: (info: { fileList: UploadFile[] }) => {
            cardFiles.value = info.fileList;
          },
          onPreview: (file: UploadFile) => {
            previewed.value = file;
          },
          tip: '悬停缩略图出现预览图标；组件只回调，不内置大图预览弹层',
        }),
      ),
      note(`onPreview 收到：${previewed.value ? previewed.value.name : '（还没点击预览）'}`),

      lbl('行内缩略图 — listType="picture"'),
      block(
        h(Upload, {
          listType: 'picture',
          accept: 'image/*',
          multiple: true,
          maxCount: 4,
          fileList: pictureFiles.value,
          onChange: (info: { fileList: UploadFile[] }) => {
            pictureFiles.value = info.fileList;
          },
          tip: 'text 形态但每条带缩略图，图片文件自动生成预览',
        }),
      ),

      lbl('背景进度 — progress type="background"，覆盖三种列表形态'),
      h(
        'div',
        { style: stackStyle },
        LIST_TYPES.map((listType) =>
          h(Upload, {
            key: `background-${listType}`,
            listType,
            progress: { type: 'background' },
            defaultFileList: uploadingPreset(`background-${listType}`),
          }),
        ),
      ),

      lbl('条形进度 — progress type="bar"，覆盖三种列表形态'),
      h(
        'div',
        { style: stackStyle },
        LIST_TYPES.map((listType) =>
          h(Upload, {
            key: `bar-${listType}`,
            listType,
            progress: { type: 'bar' },
            defaultFileList: uploadingPreset(`bar-${listType}`),
          }),
        ),
      ),
    ];
  },
});
