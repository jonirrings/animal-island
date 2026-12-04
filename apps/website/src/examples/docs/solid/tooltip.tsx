/**
 * Tooltip 组件的文档示例。
 *
 * 对应参考站 animal-island-ui/demo 的 Tooltip 页面：方位矩阵、三种触发方式与
 * island / bordered 变体。气泡是绝对定位，示例外面留出空间避免被容器裁掉。
 */

import { Button, Tooltip } from '@animal-island/solid';
import type { JSX } from '@solidjs/web';
import { label } from './shared';

const stage = {
  display: 'flex',
  'flex-wrap': 'wrap',
  gap: '24px',
  padding: '36px 24px',
} as const;

const stageGap = {
  display: 'flex',
  'flex-wrap': 'wrap',
  gap: '24px',
  padding: '12px 24px 36px',
} as const;

export default function TooltipExample(): JSX.Element {
  return (
    <>
      {label('基础用法 — 悬停显示，支持 \\n 多行')}
      <div style={stage}>
        <Tooltip title={'海洋最会做菜的人\n第二行也会保留'}>
          <Button size="small" type="primary">
            悬停看看
          </Button>
        </Tooltip>
      </div>

      {label('placement — 12 个方位（这里挑 4 个方向对照）')}
      <div style={stageGap}>
        <Tooltip title="上方" placement="top">
          <Button size="small">top</Button>
        </Tooltip>
        <Tooltip title="下方" placement="bottom">
          <Button size="small">bottom</Button>
        </Tooltip>
        <Tooltip title="右上方" placement="right-start">
          <Button size="small">right-start</Button>
        </Tooltip>
        <Tooltip title="左下方" placement="left-end">
          <Button size="small">left-end</Button>
        </Tooltip>
      </div>

      {label('trigger — hover / focus / click')}
      <div style={stageGap}>
        <Tooltip title="鼠标悬停出现" trigger="hover">
          <Button size="small">hover</Button>
        </Tooltip>
        <Tooltip title="键盘聚焦出现" trigger="focus">
          <Button size="small">focus</Button>
        </Tooltip>
        <Tooltip title="点一下固定住，再点收起" trigger="click">
          <Button size="small">click</Button>
        </Tooltip>
      </div>

      {label('variant="island" — 有机气泡；bordered={false} 去掉描边')}
      <div style={stageGap}>
        <Tooltip title="海风把消息吹来了" variant="island">
          <Button size="small" type="primary">
            island
          </Button>
        </Tooltip>
        <Tooltip title="没有边框，只有底色" bordered={false}>
          <Button size="small">bordered=false</Button>
        </Tooltip>
      </div>

      {label('触发元素外侧自动包一层 trigger，多行文本用 pre-line 保留换行')}
      <div style={stageGap}>
        <Tooltip title={'第一行\n第二行\n第三行'} placement="right-end">
          <span
            style={{
              display: 'inline-block',
              padding: '8px 14px',
              background: '#f5f0e6',
              'border-radius': '10px',
            }}
          >
            多行提示
          </span>
        </Tooltip>
      </div>
    </>
  );
}
