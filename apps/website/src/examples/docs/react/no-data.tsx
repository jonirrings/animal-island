/**
 * NoData 组件的文档示例。
 *
 * 由 Examples.tsx 拆分而来，只负责 no-data 一个组件的形态展示。
 */

import {
  Button,
  Input,
  NoData,
} from '@animal-island/react';
import { useState } from 'react';
import { label, box } from './shared';

export default function NoDataExample() {
  return (
    <>
      {label('default / search / simple')}
      {box(
        { display: 'grid', gap: 12, width: '100%' },
        <>
          <NoData />
          <NoData variant="search" />
          <NoData variant="simple" title="没有内容" />
        </>,
      )}
      {label('description + extra 操作区')}
      <NoData
        title="暂无数据"
        description="试试换个关键词，或稍后再来。"
        extra={<Button size="small">重试</Button>}
      />
      {label('bordered 边框')}
      <NoData bordered title="带虚线边框" />
      {label('size 三档')}
      {box(
        { display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 10, width: '100%' },
        <>
          <NoData size="small" bordered title="小尺寸" />
          <NoData size="medium" bordered title="标准尺寸" />
          <NoData size="large" bordered title="大尺寸" />
        </>,
      )}
      {label('icon=null（仅文字）')}
      <NoData
        icon={null}
        title="仅文字提示"
        description="图标、标题、说明与操作区都可以单独配置。"
      />
      <NoDataSearchDemo />
    </>
  );
}

function NoDataSearchDemo() {
  const [query, setQuery] = useState('星星');
  const islands = ['薄荷岛', '蜜桃岛', '珊瑚岛'].filter((name) => name.includes(query));
  return (
    <>
      {label('搜索无结果 + extra 中的恢复动作')}
      <div style={{ width: '100%', maxWidth: 360 }}>
        <Input
          placeholder="搜索岛屿名称"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
        />
      </div>
      {islands.length > 0 ? (
        <ul aria-label="岛屿搜索结果" style={{ fontSize: 14, lineHeight: 1.9 }}>
          {islands.map((name) => (
            <li key={name}>{name}</li>
          ))}
        </ul>
      ) : (
        <NoData
          variant="search"
          title={`没有找到“${query}”`}
          description="试试其他名称，或清除条件查看全部岛屿。"
          extra={<Button size="small" onClick={() => setQuery('')}>清除搜索</Button>}
        />
      )}
    </>
  );
}
