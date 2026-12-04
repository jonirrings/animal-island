import { fireEvent, render } from '@testing-library/svelte';
import { tick } from 'svelte';
import { afterEach, describe, expect, it } from 'vite-plus/test';

import { Upload } from '../src/upload/index.js';
import type { UploadFile } from '../src/upload/index.js';

const part = (name: string) => document.querySelector<HTMLElement>(`[data-part="${name}"]`);
const parts = (name: string) =>
  Array.from(document.querySelectorAll<HTMLElement>(`[data-part="${name}"]`));

const FILES: UploadFile[] = [
  { uid: 'f1', name: 'island.png', size: 2048, type: 'image/png', status: 'done', percent: 100 },
  { uid: 'f2', name: 'notes.txt', size: 512, type: 'text/plain', status: 'uploading', percent: 40 },
  { uid: 'f3', name: 'broken.jpg', size: 1024, type: 'image/jpeg', status: 'error', percent: 100 },
];

const mountUpload = (props: Record<string, unknown> = {}) => render(Upload, { props });

describe('Upload', () => {
  afterEach(() => {
    document.body.innerHTML = '';
  });

  it('空列表渲染 empty，root 带 listType 修饰符', () => {
    mountUpload();

    expect(part('root')!.className).toBe('animal-upload animal-upload--text');
    expect(parts('item')).toHaveLength(0);
    expect(part('empty')).not.toBeNull();
  });

  it('预置列表渲染三条事项，各自带 data-status', () => {
    mountUpload({ defaultFileList: FILES });

    const items = parts('item');
    expect(items).toHaveLength(3);
    expect(items[0]!.getAttribute('data-status')).toBe('done');
    expect(items[1]!.getAttribute('data-status')).toBe('uploading');
    expect(items[2]!.getAttribute('data-status')).toBe('error');
    expect(parts('name')[0]!.textContent).toBe('island.png');
    expect(parts('size')[0]!.textContent).toBe('2.0 KB');
  });

  it('listType=picture-card 渲染缩略图位', () => {
    mountUpload({ defaultFileList: FILES, listType: 'picture-card' });

    expect(part('root')!.className).toBe('animal-upload animal-upload--picture-card');
    expect(parts('thumb')).toHaveLength(3);
  });

  it('删除：回调 onRemove，列表移除，onChange 带 removed', async () => {
    const removed: string[] = [];
    const changes: string[] = [];
    mountUpload({
      defaultFileList: FILES,
      onRemove: (file: UploadFile) => {
        removed.push(file.uid);
      },
      onChange: (info: { file: UploadFile }) => changes.push(info.file.status ?? ''),
    });

    await fireEvent.click(parts('remove')[0]!);
    await tick();

    expect(removed).toEqual(['f1']);
    expect(parts('item')).toHaveLength(2);
    expect(changes).toEqual(['removed']);
  });

  it('onRemove 返回 false 时阻止删除', async () => {
    mountUpload({ defaultFileList: FILES, onRemove: () => false });

    await fireEvent.click(parts('remove')[0]!);
    await tick();
    expect(parts('item')).toHaveLength(3);
  });

  it('disabled：触发器与删除按钮禁用，root 带 data-disabled', () => {
    mountUpload({ defaultFileList: FILES, disabled: true });

    expect(part('root')!.hasAttribute('data-disabled')).toBe(true);
    expect(part('trigger')!.hasAttribute('disabled')).toBe(true);
    expect(parts('remove')[0]!.hasAttribute('disabled')).toBe(true);
  });

  it('drag 模式渲染拖拽区文案', () => {
    mountUpload({ drag: true });

    expect(part('drag')).not.toBeNull();
    expect(part('drag')!.textContent).toContain('拖拽文件到这里');
  });

  it('showUploadList=false 时不渲染列表', () => {
    mountUpload({ defaultFileList: FILES, showUploadList: false });

    expect(part('list')).toBeNull();
    expect(parts('item')).toHaveLength(0);
  });

  it('progress 开启时上传中的项带进度条', () => {
    mountUpload({ defaultFileList: FILES, progress: { type: 'bar' } });

    expect(parts('progress')).toHaveLength(1);
    expect(parts('percent')[0]!.textContent!.trim()).toBe('40%');
  });

  it('没有可预览地址时不渲染预览图标', () => {
    mountUpload({ defaultFileList: FILES, listType: 'picture' });
    expect(parts('preview')).toHaveLength(0);
  });
});
