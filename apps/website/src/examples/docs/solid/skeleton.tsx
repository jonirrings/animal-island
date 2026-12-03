/**
 * Skeleton 组件的文档示例。
 *
 * 由 Examples.tsx 拆分而来，只负责 skeleton 一个组件的形态展示。
 */

import {
  Avatar,
  Button,
  Input,
  Skeleton,
  SkeletonAvatar,
  SkeletonButton,
  SkeletonInput,
} from '@animal-island/solid';
import { createSignal } from 'solid-js';
import type { JSX } from '@solidjs/web';
import { label, row } from './shared';

export default function SkeletonExample() {
  return (
    <>
      {label('text / circle / rect')}
      {row(
        <>
          <Skeleton width="160px" />
          <Skeleton variant="circle" widthValue={48} />
          <Skeleton variant="rect" widthValue={120} heightValue={72} />
        </>,
      )}
      {label('paragraph 段落（rows / rowWidths）')}
      <div style={{ width: '100%', 'max-width': '360px' }}>
        <Skeleton variant="paragraph" rows={4} />
      </div>
      {label('预设：Button / Input / Avatar')}
      {row(
        <>
          <SkeletonButton />
          <SkeletonInput />
          <SkeletonAvatar />
        </>,
      )}
      {label('active=false 关闭流光')}
      <Skeleton width="200px" active={false} />
      <SkeletonLoadingDemo />
    </>
  );
}

function SkeletonLoadingDemo(): JSX.Element {
  const [loading, setLoading] = createSignal(true);
  return (
    <>
      {label('loading 切换（false 时渲染 children）')}
      <Button size="small" onClick={() => setLoading((value) => !value)}>
        {loading() ? '模拟加载完成' : '重新加载'}
      </Button>
      <div style={{ 'margin-top': '12px', width: '100%', 'max-width': '320px' }}>
        <Skeleton loading={loading()}>
          <p style={{ margin: 0 }}>内容已经加载完成，骨架屏切换为真实内容。</p>
        </Skeleton>
      </div>
    </>
  );
}
