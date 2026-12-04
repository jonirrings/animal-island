/**
 * Upload 组件的文档示例。
 *
 * 对应参考站 animal-island-ui/demo 的 Upload 页面：点击 / 拖拽两种触发、
 * 三种列表形态、customRequest 与 action。示例不真的发请求：
 * customRequest 用一个定时器模拟进度，避免文档站依赖后端。
 */

import { Upload, type UploadFile } from '@animal-island/react';
import { useState } from 'react';
import { label } from './shared';

const preset: UploadFile[] = [
  { uid: 'a', name: 'island.png', size: 204800, type: 'image/png', status: 'done', percent: 100 },
  { uid: 'b', name: 'notes.txt', size: 512, type: 'text/plain', status: 'done', percent: 100 },
  { uid: 'c', name: 'broken.jpg', size: 1024, type: 'image/jpeg', status: 'error', percent: 100 },
];

/** 模拟上传：每 200ms 涨一点，到头置 done。 */
const fakeRequest = ({ onProgress, onSuccess }: { onProgress: (n: number) => void; onSuccess: (r?: unknown) => void }) => {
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

export default function UploadExample() {
  const [files, setFiles] = useState<UploadFile[]>(preset);

  return (
    <>
      {label('点击上传 — customRequest 接管上传（这里用定时器模拟进度）')}
      <Upload
        fileList={files}
        onChange={(info) => setFiles(info.fileList)}
        customRequest={fakeRequest}
        progress={{ type: 'bar' }}
        tip="支持 png / txt，单个文件不超过 2 MB"
        ariaLabel="上传附件"
      />

      {label('drag + multiple — 拖拽上传，最多 3 个')}
      <Upload drag multiple maxCount={3} customRequest={fakeRequest} tip="最多 3 个文件" ariaLabel="拖拽上传" />

      {label('listType="picture" — 带行内缩略图')}
      <Upload listType="picture" accept="image/*" customRequest={fakeRequest} ariaLabel="图片上传" />

      {label('listType="picture-card" — 图片卡片形态')}
      <Upload listType="picture-card" accept="image/*" customRequest={fakeRequest} ariaLabel="图片卡片上传" />

      {label('beforeUpload 返回 false 可以拦截；description 用 tip 承载')}
      <Upload
        accept=".png,.jpg"
        customRequest={fakeRequest}
        beforeUpload={(file) => file.size <= 2 * 1024 * 1024}
        tip="超过 2 MB 的文件会被拦截"
        ariaLabel="带校验的上传"
      />
    </>
  );
}
