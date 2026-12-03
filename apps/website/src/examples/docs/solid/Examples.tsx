/**
 * 文档站示例（Solid）。
 *
 * slug 是静态 prop，直接 switch 即可，不需要 `<Switch>` 的响应式分支。
 * Solid 用 `class` 而非 `className`，style 对象的键保持 CSS 原名。
 */
import {
  Avatar,
  AvatarGroup,
  Badge,
  Background,
  Button,
  Card,
  Collapse,
  Cursor,
  Divider,
  Footer,
  Input,
  NoData,
  Progress,
  Scrollbar,
  Skeleton,
  Tabs,
  Tag,
  Title,
  Typewriter,
} from '@animal-island/solid';
import type { JSX } from '@solidjs/web';

export interface DocsExampleProps {
  slug: string;
}

const chipStyle = {
  display: 'inline-block',
  padding: '8px 14px',
  background: '#f5f0e6',
  'border-radius': '10px',
} as const;

const tabs = [
  { key: 'overview', label: '概览', children: '概览面板的内容。' },
  { key: 'usage', label: '用法', children: '用法面板的内容。' },
  { key: 'api', label: 'API', children: 'API 面板的内容。' },
];

export default function DocsExample(props: DocsExampleProps): JSX.Element {
  switch (props.slug) {
    case 'title':
      return (
        <div class="docs-preview__row">
          <Title>海岛标题</Title>
          <Title variant="layer" color="app-pink">
            双层纸
          </Title>
          <Title variant="tab" color="app-teal" size="small">
            折角便签
          </Title>
        </div>
      );

    case 'button':
      return (
        <div class="docs-preview__row">
          <Button type="primary">主按钮</Button>
          <Button>次按钮</Button>
          <Button type="dashed">虚线</Button>
          <Button type="text">文字</Button>
          <Button loading>加载中</Button>
          <Button disabled>禁用</Button>
        </div>
      );

    case 'divider':
      return (
        <div style={{ width: '100%' }}>
          <Divider />
          <Divider type="squiggle" />
          <Divider type="wave-yellow" />
        </div>
      );

    case 'tag':
      return (
        <div class="docs-preview__row">
          <Tag>默认</Tag>
          <Tag variant="solid" color="app-teal">
            实心
          </Tag>
          <Tag variant="outlined" color="app-pink" closable>
            可关闭
          </Tag>
          <Tag variant="dashed" color="app-yellow">
            虚线
          </Tag>
          <Tag disabled>禁用</Tag>
        </div>
      );

    case 'scrollbar':
      return (
        <Scrollbar height="120px" width="260px" showTrack>
          <div style={{ padding: '12px', 'font-size': '13px', 'line-height': '2' }}>
            {Array.from({ length: 12 }, (_, index) => (
              <div>第 {index + 1} 行内容</div>
            ))}
          </div>
        </Scrollbar>
      );

    case 'background':
      return (
        <Background type="grid" style={{ padding: '24px', 'border-radius': '12px' }}>
          内容渲染在壁纸之上。
        </Background>
      );

    case 'footer':
      return <Footer year={2026} />;

    case 'input':
      return (
        <div style={{ display: 'grid', gap: '10px', 'max-width': '320px' }}>
          <Input placeholder="请输入" />
          <Input defaultValue="可清除的内容" allowClear />
          <Input defaultValue="校验失败" status="error" />
        </div>
      );

    case 'progress':
      return (
        <div style={{ display: 'grid', gap: '12px', width: '100%' }}>
          <Progress percent={60} />
          <Progress percent={35} wave />
          <Progress percent={100} infoPosition="inside" />
        </div>
      );

    case 'skeleton':
      return (
        <div style={{ width: '100%', 'max-width': '360px' }}>
          <Skeleton variant="paragraph" rows={4} />
        </div>
      );

    case 'no-data':
      return (
        <NoData
          title="暂无数据"
          description="试试换个关键词，或稍后再来。"
          bordered
          extra={<Button size="small">重试</Button>}
        />
      );

    case 'card':
      return (
        <div style={{ display: 'grid', gap: '12px', width: '100%' }}>
          <Card>默认卡片</Card>
          <Card pattern="app-teal">带花纹的卡片</Card>
          <Card type="dashed">虚线卡片</Card>
        </div>
      );

    case 'collapse':
      return (
        <div style={{ width: '100%', 'max-width': '420px' }}>
          <Collapse question="什么是 Animal Island？" answer="一套手绘风格的四框架组件库。" />
          <Collapse question="默认展开" answer="这条默认是展开的。" defaultExpanded />
        </div>
      );

    case 'tabs':
      return (
        <div style={{ width: '100%', 'max-width': '460px' }}>
          <Tabs items={tabs} ariaLabel="示例标签页" />
        </div>
      );

    case 'avatar':
      return (
        <div class="docs-preview__row">
          <Avatar size="small">小</Avatar>
          <Avatar src="/docs/scenes/sweet-corner.svg" alt="示例图片" />
          <Avatar size="large" shape="square">
            AB
          </Avatar>
        </div>
      );

    case 'avatar-group':
      return (
        <AvatarGroup maxCount={3}>
          <Avatar>A</Avatar>
          <Avatar>B</Avatar>
          <Avatar>C</Avatar>
          <Avatar>D</Avatar>
          <Avatar>E</Avatar>
        </AvatarGroup>
      );

    case 'badge':
      return (
        <div class="docs-preview__row">
          <Badge count={5}>
            <span style={chipStyle}>消息</span>
          </Badge>
          <Badge count={100}>
            <span style={chipStyle}>收件箱</span>
          </Badge>
          <Badge dot>
            <span style={chipStyle}>通知</span>
          </Badge>
        </div>
      );

    case 'cursor':
      return (
        <Cursor forceAll={false}>
          <div style={{ padding: '18px 22px', background: '#fffdf7', 'border-radius': '12px' }}>
            把鼠标移到这块区域上，光标会变成手绘箭头。
          </div>
        </Cursor>
      );

    case 'typewriter':
      return (
        <div style={{ 'font-size': '16px', 'line-height': '1.8' }}>
          <Typewriter speed={60}>这段文字会逐字显示，且没有任何外层包裹元素。</Typewriter>
        </div>
      );

    default:
      return <p class="docs-empty">该组件暂无实时预览。</p>;
  }
}
