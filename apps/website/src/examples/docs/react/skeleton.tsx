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
} from '@animal-island/react';
import { useState } from 'react';
import { box, label, row } from './shared';

/** 变体卡片：与上游一样把每个 variant 放进一张浅色卡片里对照。 */
const CARD = {
  width: 240,
  padding: 16,
  borderRadius: 16,
  background: '#fafaf5',
  border: '1.5px solid #e8dcc8',
  display: 'flex',
  flexDirection: 'column',
  gap: 10,
} as const;

const CARD_TITLE = { fontSize: 13, fontWeight: 600, color: '#9f927d' } as const;

const SOFT = {
  padding: 12,
  background: '#e6f9f6',
  borderRadius: 12,
  color: '#19c8b9',
  fontWeight: 600,
} as const;

export default function SkeletonExample() {
  const [loading, setLoading] = useState(true);

  return (
    <>
      {label('loading 切换')}
      {row(
        <>
          <Switch aria-label="加载状态" checked={loading} onChange={setLoading} />
          <span style={{ fontSize: 13, color: '#725d42' }}>{loading ? '加载中' : '已加载'}</span>
        </>,
      )}
      {label('variant — text / circle / rect / paragraph 四种变体')}
      {row(
        <>
          {box(
            CARD,
            <>
              <span style={CARD_TITLE}>text</span>
              <Skeleton loading={loading} variant="text" width="100%" />
              <Skeleton loading={loading} variant="text" width="80%" />
              <Skeleton loading={loading} variant="text" width="60%" />
            </>,
          )}
          {box(
            CARD,
            <>
              <span style={CARD_TITLE}>circle</span>
              <Skeleton loading={loading} variant="circle" widthValue={56} />
            </>,
          )}
          {box(
            CARD,
            <>
              <span style={CARD_TITLE}>rect</span>
              <Skeleton loading={loading} variant="rect" widthValue={200} heightValue={120} />
            </>,
          )}
          {box(
            CARD,
            <>
              <span style={CARD_TITLE}>paragraph</span>
              <Skeleton loading={loading} variant="paragraph" rows={4} />
            </>,
          )}
        </>,
      )}
      {label('预设：Skeleton.Button / Skeleton.Input / Skeleton.Avatar')}
      {row(
        <>
          {box(
            CARD,
            <>
              <span style={CARD_TITLE}>Button</span>
              {loading ? <SkeletonButton size="middle" /> : <Button>加载完成</Button>}
            </>,
          )}
          {box(
            CARD,
            <>
              <span style={CARD_TITLE}>Input</span>
              {loading ? <SkeletonInput size="middle" /> : <span>输入框已加载</span>}
            </>,
          )}
          {box(
            CARD,
            <>
              <span style={CARD_TITLE}>Avatar</span>
              <div style={{ display: 'flex', gap: 8 }}>
                {loading ? (
                  <>
                    <SkeletonAvatar size="small" />
                    <SkeletonAvatar size="middle" />
                    <SkeletonAvatar size="large" />
                  </>
                ) : (
                  <span>头像已加载</span>
                )}
              </div>
            </>,
          )}
        </>,
      )}
      {label('loading=false 时直接渲染 children')}
      <div style={{ maxWidth: 320 }}>
        <Skeleton loading={false} variant="text">
          <div style={SOFT}>内容已加载，骨架屏自动隐藏</div>
        </Skeleton>
      </div>
      {label('active=false 关闭流光')}
      <Skeleton width="200px" active={false} />
    </>
  );
}
