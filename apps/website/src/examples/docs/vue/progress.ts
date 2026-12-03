/**
 * Progress 组件的文档示例。
 *
 * 由 Examples.ts 拆分而来，只负责 progress 一个组件的形态展示。
 */

import { defineComponent, ref, h, type VNode } from 'vue';
import {
  Button,
  Progress,
} from '@animal-island/vue';
import { lbl, r, grid } from './shared';

const progressPercent = ref(40);
const uploadPercent = ref(0);
const uploading = ref(false);
const expPercent = ref(72);
let uploadTimer: ReturnType<typeof setInterval> | undefined;
const startUpload = () => {
  uploadPercent.value = 0;
  uploading.value = true;
  if (uploadTimer) clearInterval(uploadTimer);
  uploadTimer = setInterval(() => {
    if (uploadPercent.value >= 100) {
      if (uploadTimer) clearInterval(uploadTimer);
      setTimeout(() => {
        uploading.value = false;
      }, 600);
      return;
    }
    uploadPercent.value += 5;
  }, 220);
};

export default defineComponent({
  name: 'ProgressExample',
  setup() {
    const progressPercent = ref(40);
    const uploadPercent = ref(0);
    const uploading = ref(false);
    const expPercent = ref(72);
    let uploadTimer: ReturnType<typeof setInterval> | undefined;
    const startUpload = () => {
      uploadPercent.value = 0;
      uploading.value = true;
      if (uploadTimer) clearInterval(uploadTimer);
      uploadTimer = setInterval(() => {
        if (uploadPercent.value >= 100) {
          if (uploadTimer) clearInterval(uploadTimer);
          setTimeout(() => {
            uploading.value = false;
          }, 600);
          return;
        }
        uploadPercent.value += 5;
      }, 220);
    };

    return () => [
        lbl('经典场景 — 上传 / 经验 / 任务'),
        grid(
          { display: 'grid', gap: '18px', width: '100%', maxWidth: '560px' },
          h('div', [
            h('div', { style: { fontSize: '12px', color: '#9f927d', marginBottom: '4px', fontWeight: 600 } }, '岛屿截图上传'),
            h(Progress, {
              percent: uploadPercent.value,
              infoFormat: (percent: number) => (percent >= 100 ? '上传完成 ✓' : `${Math.round(percent)}%`),
            }),
            h('div', { style: { marginTop: '8px' } }, [
              h(
                Button,
                { size: 'small', type: 'primary', disabled: uploading.value, onClick: startUpload },
                () => (uploading.value ? '上传中…' : '开始上传'),
              ),
            ]),
          ]),
          h('div', [
            h('div', { style: { fontSize: '12px', color: '#9f927d', marginBottom: '4px', fontWeight: 600 } }, '岛屿评价经验'),
            h(Progress, {
              percent: expPercent.value,
              infoFormat: (percent: number) => `${Math.round((percent / 100) * 5000)} / 5000 星`,
            }),
            h('div', { style: { marginTop: '8px', display: 'flex', gap: '8px' } }, [
              h(
                Button,
                { size: 'small', onClick: () => { expPercent.value = Math.max(0, expPercent.value - 10); } },
                () => '−10',
              ),
              h(
                Button,
                { size: 'small', onClick: () => { expPercent.value = Math.min(100, expPercent.value + 10); } },
                () => '+10',
              ),
            ]),
          ]),
          h('div', [
            h('div', { style: { fontSize: '12px', color: '#9f927d', marginBottom: '4px', fontWeight: 600 } }, '今日 DIY 任务'),
            h(Progress, { percent: 60, infoFormat: (percent: number) => `${Math.round((percent / 100) * 10)} / 10` }),
          ]),
        ),
        lbl('基础用法（25 / 50 / 100）'),
        grid(
          { display: 'grid', gap: '10px', width: '100%' },
          h(Progress, { percent: 25 }),
          h(Progress, { percent: 50 }),
          h(Progress, { percent: 100 }),
        ),
        lbl('受控 percent'),
        r(
          h(Button, { size: 'small', onClick: () => { progressPercent.value = Math.max(0, progressPercent.value - 10); } }, () => '-10'),
          h(Button, { size: 'small', onClick: () => { progressPercent.value = Math.min(100, progressPercent.value + 10); } }, () => '+10'),
        ),
        h(Progress, { percent: progressPercent.value }),
        lbl('size 尺寸'),
        grid(
          { display: 'grid', gap: '10px', width: '100%' },
          h(Progress, { percent: 40, size: 'small' }),
          h(Progress, { percent: 60, size: 'middle' }),
          h(Progress, { percent: 80, size: 'large' }),
        ),
        lbl('wave 波浪装饰'),
        h(Progress, { percent: 35, wave: true }),
        lbl('infoPosition 文字位置'),
        grid(
          { display: 'grid', gap: '10px', width: '100%' },
          h(Progress, { percent: 50, infoPosition: 'right' }),
          h(Progress, { percent: 50, infoPosition: 'top' }),
          h(Progress, { percent: 50, infoPosition: 'inside' }),
        ),
        lbl('variant 场景图（4 种全展开）'),
        grid(
          { display: 'grid', gap: '10px', width: '100%' },
          h(Progress, { percent: 70, variant: 'sweet-corner' }),
          h(Progress, { percent: 70, variant: 'forest-grove' }),
          h(Progress, { percent: 70, variant: 'starry-camp' }),
          h(Progress, { percent: 70, variant: 'coffee-break' }),
        ),
        lbl('tone 预设配色（mint / yellow / green / brown / pink）'),
        grid(
          { display: 'grid', gap: '10px', width: '100%' },
          h(Progress, { percent: 70, tone: 'mint' }),
          h(Progress, { percent: 70, tone: 'yellow' }),
          h(Progress, { percent: 70, tone: 'green' }),
          h(Progress, { percent: 70, tone: 'brown' }),
          h(Progress, { percent: 70, tone: 'pink' }),
        ),
        lbl('tone 的完成态（100% 各自提亮）'),
        grid(
          { display: 'grid', gap: '10px', width: '100%' },
          h(Progress, { percent: 100, tone: 'yellow' }),
          h(Progress, { percent: 100, tone: 'green' }),
          h(Progress, { percent: 100, tone: 'brown' }),
          h(Progress, { percent: 100, tone: 'pink' }),
        ),
        lbl('完成态 / 自定义颜色'),
        grid(
          { display: 'grid', gap: '10px', width: '100%' },
          h(Progress, { percent: 100 }),
          h(Progress, { percent: 45, color: '#889df0' }),
        ),
        lbl('duration=0 关闭动画 / showInfo=false 只渲染条'),
        grid(
          { display: 'grid', gap: '10px', width: '100%' },
          h(Progress, { percent: 65, duration: 0 }),
          h(Progress, { percent: 65, showInfo: false }),
        ),
        lbl('infoFormat 自定义文案'),
        grid(
          { display: 'grid', gap: '10px', width: '100%' },
          h(Progress, { percent: 60, infoFormat: (percent: number) => `${percent / 10} / 10 任务` }),
          h(Progress, { percent: 72, infoFormat: (percent: number) => `经验 ${percent}/100` }),
        ),
      ];
  },
});
