/**
 * Notification 组件的文档示例。
 *
 * 对应参考站 animal-island-ui/demo 的 Notification 页面。命令式 API：调用即插入，
 * 首次 open 时宿主自动挂到 body，不需要在组件树里放 <NotificationHost />；
 * 同一 key 再次调用会更新原通知而不是新增。
 */

import { Button, Notification } from '@animal-island/react';
import { FlowerIcon } from '@animal-island/react-icons';
import { useEffect, useRef, useState } from 'react';
import { label, row } from './shared';

const POSITIONS = [
  ['top', 'top（顶部居中）'],
  ['topLeft', 'topLeft（左上）'],
  ['topRight', 'topRight（右上）'],
  ['bottom', 'bottom（底部居中）'],
  ['bottomLeft', 'bottomLeft（左下）'],
  ['bottomRight', 'bottomRight（右下）'],
] as const;

const note = (text: string) => <p className="docs-preview__note">{text}</p>;

export default function NotificationExample() {
  const timers = useRef<number[]>([]);
  const [lastEvent, setLastEvent] = useState('（还没有点击或关闭通知）');

  useEffect(
    () => () => {
      timers.current.forEach((timer) => window.clearTimeout(timer));
    },
    [],
  );

  return (
    <>
      {label('4 种 type + 字符串简写')}
      {row(
        <>
          <Button type="primary" onClick={() => Notification.success('保存成功!')}>
            success 字符串
          </Button>
          <Button onClick={() => Notification.info('这是一条普通提示')}>info 字符串</Button>
          <Button onClick={() => Notification.warning('库存不足，请补充')}>warning 字符串</Button>
          <Button danger onClick={() => Notification.error('网络请求失败')}>
            error 字符串
          </Button>
        </>,
      )}

      {label('带 description 描述')}
      {row(
        <>
          <Button
            type="primary"
            onClick={() =>
              Notification.success({
                message: '岛屿升级成功',
                description: '岛屿评价 +1，新访客即将到来。',
              })
            }
          >
            升级成功
          </Button>
          <Button
            onClick={() =>
              Notification.info({
                message: '系统通知',
                description: '今天有流星雨，记得晚上 8 点去海滩许愿。',
              })
            }
          >
            系统通知
          </Button>
          <Button
            onClick={() =>
              Notification.warning({
                message: '果实快过期',
                description: '桃子和梨还有 1 天就过期，记得吃掉。',
              })
            }
          >
            库存警告
          </Button>
          <Button
            danger
            onClick={() =>
              Notification.error({
                message: '连接失败',
                description: '与服务器断开连接，请检查网络后重试。',
              })
            }
          >
            错误详情
          </Button>
        </>,
      )}

      {label('6 个 position')}
      {row(
        <>
          {POSITIONS.map(([position, text]) => (
            <Button
              key={position}
              onClick={() =>
                Notification.open({
                  message: `位置：${position}`,
                  description: '点击通知本体或操作按钮可以触发 onClick。',
                  position,
                  duration: 3,
                })
              }
            >
              {text}
            </Button>
          ))}
        </>,
      )}

      {label('duration 控制自动关闭（秒）')}
      {row(
        <>
          <Button onClick={() => Notification.info({ message: '5 秒后关闭', duration: 5 })}>
            duration=5
          </Button>
          <Button onClick={() => Notification.info({ message: '停留 10 秒', duration: 10 })}>
            duration=10
          </Button>
          <Button
            onClick={() =>
              Notification.info({ message: '永不自动关闭（手动 × 关闭）', duration: 0 })
            }
          >
            duration=0（不自动关闭）
          </Button>
        </>,
      )}

      {label('onClick / onClose 回调')}
      {row(
        <>
          <Button
            type="primary"
            onClick={() =>
              Notification.success({
                message: '点击我',
                description: '点击通知本体可触发 onClick',
                onClick: () => setLastEvent('通知本体被点击了（onClick）'),
              })
            }
          >
            onClick 可点击
          </Button>
          <Button
            onClick={() =>
              Notification.info({
                message: '观察下方提示',
                description: '关闭时会调用 onClose',
                duration: 2,
                onClose: () => setLastEvent('上一条通知已关闭（onClose）'),
              })
            }
          >
            onClose
          </Button>
        </>,
      )}
      {note(`最近一次回调：${lastEvent}`)}

      {label('btn 自定义操作按钮')}
      {row(
        <Button
          type="primary"
          onClick={() =>
            Notification.open({
              message: '收到邻居的礼物',
              description: '是否接受？',
              btn: (
                <Button
                  size="small"
                  type="primary"
                  onClick={() => Notification.success('已接受礼物')}
                >
                  接受
                </Button>
              ),
              duration: 0,
            })
          }
        >
          带 btn 的常驻通知
        </Button>,
      )}

      {label('custom icon / closeIcon')}
      {row(
        <>
          <Button
            onClick={() =>
              Notification.info({
                message: '自定义 icon',
                description: '替换默认 type 图标',
                icon: <FlowerIcon size={18} />,
              })
            }
          >
            自定义 icon
          </Button>
          <Button
            onClick={() =>
              Notification.info({
                message: '自定义关闭按钮',
                description: '× 替换为文字',
                closeIcon: <span style={{ fontSize: 11, fontWeight: 700 }}>CLOSE</span>,
              })
            }
          >
            自定义 closeIcon
          </Button>
        </>,
      )}

      {label('key 更新现有通知（用户关闭后停止后续状态）')}
      {row(
        <Button
          type="primary"
          onClick={() => {
            // 同 key 走「原地更新」分支；用户点 × 时用同步置位的 dismissed 阻止后续状态
            // 把退场中的通知「复活」。
            const uploadKey = 'upload';
            let dismissed = false;
            const markDismissed = () => {
              dismissed = true;
            };
            const open = (percent: number, type: 'info' | 'success' = 'info', duration = 0) => {
              if (dismissed) return;
              Notification.info({
                message: percent === 100 ? `上传完成 ${percent}%` : `上传中… ${percent}%`,
                key: uploadKey,
                type,
                duration,
                closeIcon: (
                  <span
                    onClick={markDismissed}
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      width: '100%',
                      height: '100%',
                      cursor: 'pointer',
                    }}
                  >
                    ×
                  </span>
                ),
                onClose: () => {
                  dismissed = true;
                },
              });
            };

            open(0);
            timers.current.push(window.setTimeout(() => open(50), 300));
            timers.current.push(window.setTimeout(() => open(100, 'success', 3), 600));
          }}
        >
          模拟上传进度
        </Button>,
      )}

      {label('destroy 全局控制')}
      {row(
        <>
          <Button
            onClick={() => {
              Notification.info('通知 1');
              Notification.success('通知 2');
              Notification.warning('通知 3');
            }}
          >
            弹出 3 条
          </Button>
          <Button danger onClick={() => Notification.destroy()}>
            destroy 关闭全部
          </Button>
          <Button onClick={() => Notification.destroy('upload')}>
            destroy('upload') 关闭指定 key
          </Button>
        </>,
      )}
    </>
  );
}
