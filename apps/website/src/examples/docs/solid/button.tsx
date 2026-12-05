/**
 * Button 组件的文档示例。
 *
 * 由 Examples.tsx 拆分而来，只负责 button 一个组件的形态展示。
 */

import { Button } from '@animal-island/solid';
import {
  SearchIcon,
  StarIcon,
} from '@animal-island/solid-icons';
import { label, row } from './shared';

export default function ButtonExample() {
  return (
    <>
      {label('type 类型')}
      {row(
        <>
          <Button type="primary">Primary</Button>
          <Button>Default</Button>
          <Button type="dashed">Dashed</Button>
          <Button type="text">Text</Button>
          <Button type="link">Link</Button>
        </>,
      )}
      {label('danger / ghost / loading / disabled')}
      {row(
        <>
          <Button type="primary" danger>Danger</Button>
          <Button type="primary" ghost>Ghost</Button>
          <Button type="primary" loading>Loading</Button>
          <Button type="primary" disabled>Disabled</Button>
        </>,
      )}
      {label('size 尺寸')}
      {row(
        <>
          <Button type="primary" size="small">Small</Button>
          <Button type="primary" size="middle">Middle</Button>
          <Button type="primary" size="large">Large</Button>
        </>,
      )}
      {label('icon 图标')}
      {row(
        <>
          <Button type="primary" icon={<SearchIcon />}>搜索</Button>
          <Button icon={<StarIcon />}>收藏</Button>
          <Button type="dashed" icon={<span>＋</span>}>新增</Button>
        </>,
      )}
      {label('block 块级')}
      <div style={{ 'max-width': '320px' }}>
        <Button type="primary" block>Block</Button>
      </div>
      {label('danger 组合')}
      {row(
        <>
          <Button type="primary" danger>Primary Danger</Button>
          <Button danger>Default Danger</Button>
          <Button type="dashed" danger>Dashed Danger</Button>
          <Button type="text" danger>Text Danger</Button>
          <Button type="link" danger>Link Danger</Button>
        </>,
      )}
    </>
  );
}
