/**
 * Notification 组件的文档示例。
 *
 * 对应参考站 animal-island-ui/demo 的 Notification 页面。命令式 API：调用即插入，
 * 不需要在组件树里放宿主；同一 key 再次调用会更新原通知而不是新增。
 */

import { Button, Notification } from '@animal-island/solid';
import { createSignal } from 'solid-js';
import type { JSX } from '@solidjs/web';
import { label, row } from './shared';

export default function NotificationExample(): JSX.Element {
  const [count, setCount] = createSignal(0);

  return (
    <>
      {label('四种类型 — success / info / warning / error')}
      {row(
        <>
          <Button type="primary" onClick={() => Notification.success({ message: '保存成功' })}>
            成功
          </Button>
          <Button onClick={() => Notification.info({ message: '新的航标已就位' })}>信息</Button>
          <Button onClick={() => Notification.warning({ message: '库存不足' })}>警告</Button>
          <Button danger onClick={() => Notification.error({ message: '上传失败' })}>
            错误
          </Button>
        </>,
      )}

      {label('description + btn — 正文与操作按钮')}
      {row(
        <Button
          onClick={() =>
            Notification.info({
              message: '发现一座新岛',
              description: '地图上的西北角出现了一块没见过的轮廓，要不要去看看？',
              btn: (
                <Button size="small" type="primary">
                  查看详情
                </Button>
              ),
            })
          }
        >
          带操作的通知
        </Button>,
      )}

      {label('position — 六个方向；这里试右下与左下')}
      {row(
        <>
          <Button onClick={() => Notification.warning({ message: '右下角', position: 'bottomRight' })}>
            bottomRight
          </Button>
          <Button onClick={() => Notification.info({ message: '左下角', position: 'bottomLeft' })}>
            bottomLeft
          </Button>
        </>,
      )}

      {label('duration: 0 — 不自动关闭，必须手动收起')}
      {row(
        <Button
          onClick={() =>
            Notification.error({
              message: '网络中断',
              description: '请检查连接后重试。这条通知不会自己消失。',
              duration: 0,
            })
          }
        >
          常驻通知
        </Button>,
      )}

      {label('key — 同 key 再次调用会更新现有通知')}
      {row(
        <Button
          onClick={() => {
            setCount(count() + 1);
            Notification.open({ key: 'upload', message: `上传中… ${count()}` });
          }}
        >
          累加同一 key
        </Button>,
      )}

      {label('destroy — 清空全部')}
      {row(<Button onClick={() => Notification.destroy()}>清空通知</Button>)}
    </>
  );
}
