/**
 * Tooltip 组件的文档示例。
 *
 * 对应参考站 animal-island-ui/demo 的 Tooltip 页面：hover 基础用法、island 有机气泡、
 * 12 个方向、click / focus 触发、多行内容。气泡是绝对定位，示例外面留出空间避免被裁掉。
 */

import { Button, Tooltip } from '@animal-island/react';
import { label } from './shared';

const stage = {
  display: 'flex',
  flexWrap: 'wrap',
  alignItems: 'center',
  gap: 24,
  padding: '36px 24px',
} as const;

const stageTight = {
  display: 'flex',
  flexWrap: 'wrap',
  alignItems: 'center',
  gap: 16,
  padding: '12px 24px 36px',
} as const;

const placementBox = {
  display: 'flex',
  flexDirection: 'column',
  alignItems: 'center',
  gap: 12,
} as const;

const placementRow = { display: 'flex', gap: 12 } as const;

const leftCol = {
  display: 'flex',
  flexDirection: 'column',
  gap: 12,
  alignItems: 'flex-start',
} as const;

const rightCol = {
  display: 'flex',
  flexDirection: 'column',
  gap: 12,
  alignItems: 'flex-end',
} as const;

const centerMark = {
  width: 80,
  height: 80,
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  borderRadius: 16,
  background: '#f0e8d8',
  color: '#a0936e',
  fontSize: 12,
  fontWeight: 600,
  textAlign: 'center',
  lineHeight: 1.3,
  flexShrink: 0,
} as const;

const inputStyle = {
  padding: '8px 16px',
  borderRadius: 50,
  border: '2px solid #c4b89e',
  background: 'rgb(247, 243, 223)',
  fontFamily: 'inherit',
  fontSize: 14,
  color: '#725d42',
  outline: 'none',
} as const;

export default function TooltipExample() {
  return (
    <>
      {label('基础用法 — hover 触发')}
      <div style={stage}>
        <Tooltip title="提示文字">
          <Button type="primary" size="small">
            Hover 我
          </Button>
        </Tooltip>
      </div>

      {label('风格 — island 不规则气泡')}
      <div style={stage}>
        <Tooltip title="标准矩形气泡" placement="top">
          <Button size="small">default</Button>
        </Tooltip>
        <Tooltip title="无边框矩形" placement="top" bordered={false}>
          <Button size="small">default 无边框</Button>
        </Tooltip>
        <Tooltip
          variant="island"
          bordered
          placement="top"
          title={
            <>
              钓到<span style={{ color: '#d4834a' }}>石头</span>了！
              <br />
              竟然连这种都能钓起来…
            </>
          }
        >
          <Button size="small">island 有边框</Button>
        </Tooltip>
        <Tooltip
          variant="island"
          bordered={false}
          placement="top"
          title={
            <>
              无边框有机气泡
              <br />
              圆点指示方向
            </>
          }
        >
          <Button size="small">island 无边框</Button>
        </Tooltip>
      </div>

      {label('12 个方向')}
      <div style={stageTight}>
        <div style={placementBox}>
          <div style={placementRow}>
            <Tooltip title="top-start" placement="top-start">
              <Button size="small">top-start</Button>
            </Tooltip>
            <Tooltip title="top" placement="top">
              <Button size="small">top</Button>
            </Tooltip>
            <Tooltip title="top-end" placement="top-end">
              <Button size="small">top-end</Button>
            </Tooltip>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: 48 }}>
            <div style={leftCol}>
              <Tooltip
                title={
                  <>
                    left-start
                    <br />
                    箭头在右侧
                    <br />
                    指向触发按钮
                  </>
                }
                placement="left-start"
              >
                <Button size="small">left-start</Button>
              </Tooltip>
              <Tooltip
                title={
                  <>
                    left
                    <br />
                    箭头在右侧
                    <br />
                    指向触发按钮
                  </>
                }
                placement="left"
              >
                <Button size="small">left</Button>
              </Tooltip>
              <Tooltip
                title={
                  <>
                    left-end
                    <br />
                    箭头在右侧
                    <br />
                    指向触发按钮
                  </>
                }
                placement="left-end"
              >
                <Button size="small">left-end</Button>
              </Tooltip>
            </div>

            <div style={centerMark}>
              12
              <br />
              placements
            </div>

            <div style={rightCol}>
              <Tooltip
                title={
                  <>
                    right-start
                    <br />
                    箭头在左侧
                    <br />
                    指向触发按钮
                  </>
                }
                placement="right-start"
              >
                <Button size="small">right-start</Button>
              </Tooltip>
              <Tooltip
                title={
                  <>
                    right
                    <br />
                    箭头在左侧
                    <br />
                    指向触发按钮
                  </>
                }
                placement="right"
              >
                <Button size="small">right</Button>
              </Tooltip>
              <Tooltip
                title={
                  <>
                    right-end
                    <br />
                    箭头在左侧
                    <br />
                    指向触发按钮
                  </>
                }
                placement="right-end"
              >
                <Button size="small">right-end</Button>
              </Tooltip>
            </div>
          </div>

          <div style={placementRow}>
            <Tooltip title="bottom-start" placement="bottom-start">
              <Button size="small">bottom-start</Button>
            </Tooltip>
            <Tooltip title="bottom" placement="bottom">
              <Button size="small">bottom</Button>
            </Tooltip>
            <Tooltip title="bottom-end" placement="bottom-end">
              <Button size="small">bottom-end</Button>
            </Tooltip>
          </div>
        </div>
      </div>

      {label('触发方式 — click')}
      <div style={stage}>
        <Tooltip title="点击触发，再点关闭" trigger="click" placement="bottom">
          <Button size="small">Click 触发</Button>
        </Tooltip>
      </div>

      {label('触发方式 — focus')}
      <div style={stage}>
        <Tooltip title="聚焦时显示" trigger="focus" placement="right">
          <input type="text" placeholder="点击输入框聚焦" style={inputStyle} />
        </Tooltip>
      </div>

      {label('多行内容')}
      <div style={stage}>
        <Tooltip
          title={
            <>
              第一行文字
              <br />
              第二行文字
              <br />
              第三行文字
            </>
          }
          placement="top"
        >
          <Button size="small">多行 JSX</Button>
        </Tooltip>

        <Tooltip title={'第一行\n第二行\n第三行'} placement="top">
          <Button size="small">换行符 \n</Button>
        </Tooltip>

        <Tooltip
          title="这是一段比较长的提示文字，用来测试 Tooltip 的自动换行效果。当文字超过最大宽度时会自动换行。"
          placement="top"
        >
          <Button size="small">自动换行长文本</Button>
        </Tooltip>
      </div>
    </>
  );
}
