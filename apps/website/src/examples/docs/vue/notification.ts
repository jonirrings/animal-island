/**
 * Notification 组件的文档示例。
 *
 * 对应参考站 animal-island-ui/demo 的 Notification 页面。命令式 API：调用即插入，
 * 不需要在组件树里放宿主；同一 key 再次调用会更新原通知而不是新增。
 */

import { defineComponent, h, ref, type VNode } from 'vue';
import { Button, Notification } from '@animal-island/vue';
import { lbl, r } from './shared';

export default defineComponent({
  name: 'NotificationExample',
  setup() {
    const count = ref(0);

    return (): VNode[] => [
      lbl('四种类型 — success / info / warning / error'),
      r(
        h(Button, { type: 'primary', onClick: () => Notification.success({ message: '保存成功' }) }, () => '成功'),
        h(Button, { onClick: () => Notification.info({ message: '新的航标已就位' }) }, () => '信息'),
        h(Button, { onClick: () => Notification.warning({ message: '库存不足' }) }, () => '警告'),
        h(Button, { danger: true, onClick: () => Notification.error({ message: '上传失败' }) }, () => '错误'),
      ),

      lbl('description + btn — 正文与操作按钮'),
      r(
        h(
          Button,
          {
            onClick: () =>
              Notification.info({
                message: '发现一座新岛',
                description: '地图上的西北角出现了一块没见过的轮廓，要不要去看看？',
                btn: h(Button, { size: 'small', type: 'primary' }, () => '查看详情'),
              }),
          },
          () => '带操作的通知',
        ),
      ),

      lbl('position — 六个方向；这里试右下与左下'),
      r(
        h(
          Button,
          { onClick: () => Notification.warning({ message: '右下角', position: 'bottomRight' }) },
          () => 'bottomRight',
        ),
        h(
          Button,
          { onClick: () => Notification.info({ message: '左下角', position: 'bottomLeft' }) },
          () => 'bottomLeft',
        ),
      ),

      lbl('duration: 0 — 不自动关闭，必须手动收起'),
      r(
        h(
          Button,
          {
            onClick: () =>
              Notification.error({
                message: '网络中断',
                description: '请检查连接后重试。这条通知不会自己消失。',
                duration: 0,
              }),
          },
          () => '常驻通知',
        ),
      ),

      lbl('key — 同 key 再次调用会更新现有通知'),
      r(
        h(
          Button,
          {
            onClick: () => {
              count.value += 1;
              Notification.open({ key: 'upload', message: `上传中… ${count.value}` });
            },
          },
          () => '累加同一 key',
        ),
      ),

      lbl('destroy — 清空全部'),
      r(h(Button, { onClick: () => Notification.destroy() }, () => '清空通知')),
    ];
  },
});
