/**
 * Skeleton 组件的文档示例。
 *
 * 段落顺序对齐参考站 animal-island-ui/demo/components/Skeleton：
 * loading 切换 → 四种 variant → Button / Input / Avatar 预设 → loading=false 渲染 children。
 * 末尾保留一条 active=false，因为契约里有 active 开关而上游只在 API 表里列出。
 */
import {
  Button,
  Skeleton,
  SkeletonAvatar,
  SkeletonButton,
  SkeletonInput,
  Switch,
} from '@animal-island/solid';
import { createSignal } from 'solid-js';
import type { JSX } from '@solidjs/web';
import { label, row } from './shared';

/** 变体卡片：与上游一样把每个 variant 放进一张浅色卡片里对照。 */
const CARD: JSX.CSSProperties = {
  width: '240px',
  padding: '16px',
  'border-radius': '16px',
  background: '#fafaf5',
  border: '1.5px solid #e8dcc8',
  display: 'flex',
  'flex-direction': 'column',
  gap: '10px',
};

const CARD_TITLE: JSX.CSSProperties = { 'font-size': '13px', 'font-weight': '600', color: '#9f927d' };

const SOFT: JSX.CSSProperties = {
  padding: '12px',
  background: '#e6f9f6',
  'border-radius': '12px',
  color: '#19c8b9',
  'font-weight': '600',
};

export default function SkeletonExample(): JSX.Element {
  const [loading, setLoading] = createSignal(true);

  return (
    <>
      {label('loading 切换')}
      {row(
        <>
          <Switch aria-label="加载状态" checked={loading()} onChange={setLoading} />
          <span style={{ 'font-size': '13px', color: '#725d42' }}>{loading() ? '加载中' : '已加载'}</span>
        </>,
      )}
      {label('variant — text / circle / rect / paragraph 四种变体')}
      {row(
        <>
          <div style={CARD}>
            <span style={CARD_TITLE}>text</span>
            <Skeleton loading={loading()} variant="text" width="100%" />
            <Skeleton loading={loading()} variant="text" width="80%" />
            <Skeleton loading={loading()} variant="text" width="60%" />
          </div>
          <div style={CARD}>
            <span style={CARD_TITLE}>circle</span>
            <Skeleton loading={loading()} variant="circle" widthValue={56} />
          </div>
          <div style={CARD}>
            <span style={CARD_TITLE}>rect</span>
            <Skeleton loading={loading()} variant="rect" widthValue={200} heightValue={120} />
          </div>
          <div style={CARD}>
            <span style={CARD_TITLE}>paragraph</span>
            <Skeleton loading={loading()} variant="paragraph" rows={4} />
          </div>
        </>,
      )}
      {label('预设：Skeleton.Button / Skeleton.Input / Skeleton.Avatar')}
      {row(
        <>
          <div style={CARD}>
            <span style={CARD_TITLE}>Button</span>
            {loading() ? <SkeletonButton size="middle" /> : <Button>加载完成</Button>}
          </div>
          <div style={CARD}>
            <span style={CARD_TITLE}>Input</span>
            {loading() ? <SkeletonInput size="middle" /> : <span>输入框已加载</span>}
          </div>
          <div style={CARD}>
            <span style={CARD_TITLE}>Avatar</span>
            <div style={{ display: 'flex', gap: '8px' }}>
              {loading() ? (
                <>
                  <SkeletonAvatar size="small" />
                  <SkeletonAvatar size="middle" />
                  <SkeletonAvatar size="large" />
                </>
              ) : (
                <span>头像已加载</span>
              )}
            </div>
          </div>
        </>,
      )}
      {label('loading=false 时直接渲染 children')}
      <div style={{ 'max-width': '320px' }}>
        <Skeleton loading={false} variant="text">
          <div style={SOFT}>内容已加载，骨架屏自动隐藏</div>
        </Skeleton>
      </div>
      {label('active=false 关闭流光')}
      <Skeleton width="200px" active={false} />
    </>
  );
}
