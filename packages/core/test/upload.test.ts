import { describe, expect, it } from 'vite-plus/test';

import {
  clampUploadPercent,
  formatUploadSize,
  isUploadImage,
  matchUploadAccept,
  patchUploadFile,
  removeUploadFile,
  resolveUploadAdmission,
} from '../src/upload.js';

describe('clampUploadPercent', () => {
  it('四舍五入并夹在 0–100', () => {
    expect(clampUploadPercent(45.6)).toBe(46);
    expect(clampUploadPercent(-5)).toBe(0);
    expect(clampUploadPercent(150)).toBe(100);
  });

  it('NaN 按 0 处理', () => {
    expect(clampUploadPercent(Number.NaN)).toBe(0);
  });
});

describe('formatUploadSize', () => {
  it('按 B / KB / MB 分档', () => {
    expect(formatUploadSize(512)).toBe('512 B');
    expect(formatUploadSize(2048)).toBe('2.0 KB');
    expect(formatUploadSize(3 * 1024 * 1024)).toBe('3.0 MB');
  });

  it('无效值返回空串', () => {
    expect(formatUploadSize(undefined)).toBe('');
    expect(formatUploadSize(null)).toBe('');
    expect(formatUploadSize(Number.NaN)).toBe('');
  });
});

describe('matchUploadAccept', () => {
  it('未指定 accept 时全部通过', () => {
    expect(matchUploadAccept({ name: 'a.exe', type: 'application/x-msdownload' })).toBe(true);
    expect(matchUploadAccept({ name: 'a.exe' }, '')).toBe(true);
  });

  it('按扩展名匹配', () => {
    expect(matchUploadAccept({ name: 'photo.PNG', type: 'image/png' }, '.png')).toBe(true);
    expect(matchUploadAccept({ name: 'photo.jpg', type: 'image/jpeg' }, '.png,.jpg')).toBe(true);
    expect(matchUploadAccept({ name: 'doc.pdf', type: 'application/pdf' }, '.png')).toBe(false);
  });

  it('按主类型通配匹配', () => {
    expect(matchUploadAccept({ name: 'a.png', type: 'image/png' }, 'image/*')).toBe(true);
    expect(matchUploadAccept({ name: 'a.txt', type: 'text/plain' }, 'image/*')).toBe(false);
  });

  it('按完整 MIME 精确匹配', () => {
    expect(matchUploadAccept({ name: 'a.png', type: 'image/png' }, 'image/png')).toBe(true);
    expect(matchUploadAccept({ name: 'a.svg', type: 'image/svg+xml' }, 'image/png')).toBe(false);
  });

  it('没有 MIME 时只按扩展名判断', () => {
    expect(matchUploadAccept({ name: 'a.png' }, '.png')).toBe(true);
    expect(matchUploadAccept({ name: 'a.png' }, 'image/*')).toBe(false);
  });
});

describe('resolveUploadAdmission', () => {
  it('不限量时全收', () => {
    expect(resolveUploadAdmission({ currentCount: 5, incoming: 3 })).toEqual({
      accepted: 3,
      dropped: 0,
      replace: false,
    });
    expect(resolveUploadAdmission({ currentCount: 5, incoming: 3, maxCount: 0 })).toEqual({
      accepted: 3,
      dropped: 0,
      replace: false,
    });
  });

  it('maxCount=1 是替换语义', () => {
    expect(resolveUploadAdmission({ currentCount: 3, incoming: 1, maxCount: 1 })).toEqual({
      accepted: 1,
      dropped: 0,
      replace: true,
    });
    expect(resolveUploadAdmission({ currentCount: 3, incoming: 2, maxCount: 1 })).toEqual({
      accepted: 1,
      dropped: 1,
      replace: true,
    });
  });

  it('maxCount>1 时保留最早的 N 个，超出的丢弃', () => {
    expect(resolveUploadAdmission({ currentCount: 1, incoming: 3, maxCount: 3 })).toEqual({
      accepted: 2,
      dropped: 1,
      replace: false,
    });
    expect(resolveUploadAdmission({ currentCount: 3, incoming: 2, maxCount: 3 })).toEqual({
      accepted: 0,
      dropped: 2,
      replace: false,
    });
  });
});

describe('列表操作', () => {
  const list = [
    { uid: 'a', name: 'a.png' },
    { uid: 'b', name: 'b.png' },
  ];

  it('按 uid 删除', () => {
    expect(removeUploadFile(list, 'a').map((file) => file.uid)).toEqual(['b']);
    expect(removeUploadFile(list, 'missing')).toHaveLength(2);
  });

  it('按 uid 打补丁，不存在的 uid 不新增项', () => {
    expect(patchUploadFile(list, 'b', { name: 'B' })[1]!.name).toBe('B');
    expect(patchUploadFile(list, 'missing', { name: 'X' })).toHaveLength(2);
  });
});

describe('isUploadImage', () => {
  it('按 MIME 或扩展名判断', () => {
    expect(isUploadImage({ name: 'a', type: 'image/png' })).toBe(true);
    expect(isUploadImage({ name: 'a.JPG' })).toBe(true);
    expect(isUploadImage({ name: 'a.pdf', type: 'application/pdf' })).toBe(false);
  });
});
