/**
 * Upload 组件的文档示例。
 *
 * 对应参考站 animal-island-ui/demo 的 Upload 页面。customRequest 用定时器
 * 模拟进度，文档站不依赖后端。
 */

import { defineComponent, h, ref, type VNode } from 'vue';
import { Upload, type UploadFile } from '@animal-island/vue';
import { lbl } from './shared';

const preset: UploadFile[] = [
  { uid: 'a', name: 'island.png', size: 204800, type: 'image/png', status: 'done', percent: 100 },
  { uid: 'b', name: 'notes.txt', size: 512, type: 'text/plain', status: 'done', percent: 100 },
  { uid: 'c', name: 'broken.jpg', size: 1024, type: 'image/jpeg', status: 'error', percent: 100 },
];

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

export default defineComponent({
  name: 'UploadExample',
  setup() {
    const files = ref<UploadFile[]>([...preset]);

    return (): VNode[] => [
      lbl('点击上传 — customRequest 接管上传（这里用定时器模拟进度）'),
      h(Upload, {
        fileList: files.value,
        onChange: (info: { fileList: UploadFile[] }) => {
          files.value = info.fileList;
        },
        customRequest: fakeRequest,
        progress: { type: 'bar' },
        tip: '支持 png / txt，单个文件不超过 2 MB',
        ariaLabel: '上传附件',
      }),

      lbl('drag + multiple — 拖拽上传，最多 3 个'),
      h(Upload, {
        drag: true,
        multiple: true,
        maxCount: 3,
        customRequest: fakeRequest,
        tip: '最多 3 个文件',
        ariaLabel: '拖拽上传',
      }),

      lbl('listType="picture" — 带行内缩略图'),
      h(Upload, {
        listType: 'picture',
        accept: 'image/*',
        customRequest: fakeRequest,
        ariaLabel: '图片上传',
      }),

      lbl('listType="picture-card" — 图片卡片形态'),
      h(Upload, {
        listType: 'picture-card',
        accept: 'image/*',
        customRequest: fakeRequest,
        ariaLabel: '图片卡片上传',
      }),

      lbl('beforeUpload 返回 false 可以拦截'),
      h(Upload, {
        accept: '.png,.jpg',
        customRequest: fakeRequest,
        beforeUpload: (file: File) => file.size <= 2 * 1024 * 1024,
        tip: '超过 2 MB 的文件会被拦截',
        ariaLabel: '带校验的上传',
      }),
    ];
  },
});
