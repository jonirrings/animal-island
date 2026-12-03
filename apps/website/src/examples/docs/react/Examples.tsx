/**
 * 文档站示例（React）。
 *
 * 结构对齐参考站 animal-island-ui/demo：每个示例块有小标题与分组标签，
 * 分组内部再按「一行一个变体组」排布。示例只求展示形态，不覆盖全部 props ——
 * 完整契约在页面下方由 `src/data/components.json` 渲染。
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
  Modal,
  NoData,
  Progress,
  Scrollbar,
  Skeleton,
  SkeletonAvatar,
  SkeletonButton,
  SkeletonInput,
  Tabs,
  Tag,
  Title,
  Typewriter,
} from '@animal-island/react';
import { SearchIcon, StarIcon, BellIcon, FlameIcon, GiftIcon, ImageIcon, CoffeeCupIcon, RabbitIcon, OwlIcon, CameraIcon, SunIcon, RainbowIcon, CloudIcon, LeafIcon, MushroomIcon, StrawberryIcon, DonutIcon, IcecreamIcon, CoffeeIcon, BalloonIcon, RocketIcon, SailboatIcon, MusicIcon, HeartIcon, FolderIcon } from '@animal-island/react-icons';
import { Fragment, useEffect, useState, type ReactNode } from 'react';
import type {
  BackgroundType,
  BadgeColor,
  CardColor,
  CardPattern,
  TagColor,
  TitleColor,
} from '@animal-island/react';

export interface DocsExampleProps {
  slug: string;
}

const label = (text: string) => <p className="docs-demo__label">{text}</p>;
const row = (children: ReactNode) => <div className="docs-preview__row">{children}</div>;
const box = (style: Record<string, string | number>, children: ReactNode) => (
  <div style={style}>{children}</div>
);

const tabs = [
  { key: 'overview', label: '概览', children: '概览面板：展示组件的基本用法与默认表现。' },
  { key: 'usage', label: '用法', children: '用法面板：切换标签时只渲染当前项的内容。' },
  { key: 'api', label: 'API', children: 'API 面板：props、事件与键盘行为都由契约定义。' },
];

/** 与 Card / Tag / Badge / Title 同源的十色板 + default。 */
const PALETTE: [string, string][] = [
  ['default', '默认'],
  ['app-pink', '应用粉'],
  ['purple', '紫色'],
  ['app-blue', '应用蓝'],
  ['app-yellow', '应用黄'],
  ['app-orange', '应用橙'],
  ['app-teal', '应用青'],
  ['app-green', '应用绿'],
  ['app-red', '应用红'],
  ['lime-green', '青柠绿'],
  ['yellow-green', '黄绿色'],
  ['brown', '棕色'],
  ['warm-peach-pink', '暖桃粉'],
];

const TITLE_COLORS = PALETTE.map(([value]) => value as TitleColor);
const CARD_COLORS = PALETTE.map(([value]) => value as CardColor);
const TAG_COLORS = PALETTE.map(([value]) => value as TagColor);
const CARD_PATTERNS = ['none', ...CARD_COLORS] as CardPattern[];
const BADGE_COLORS: BadgeColor[] = PALETTE.filter(([value]) => value !== 'default').map(
  ([value]) => value as BadgeColor,
);
const TAG_VARIANTS = ['soft', 'solid', 'outlined', 'dashed'] as const;

const BACKGROUND_TYPES: [BackgroundType, string][] = [
  ['default', '奶油色波点'],
  ['grid', '网格'],
  ['dots-dark-green', '深绿波点'],
  ['sprinkles', '彩色针糖'],
  ['sweet-corner', '甜点街角'],
  ['coffee-break', '咖啡时光'],
  ['dots-pink', '应用粉'],
  ['dots-purple', '紫色'],
  ['dots-blue', '应用蓝'],
  ['dots-yellow', '应用黄'],
  ['dots-orange', '应用橙'],
  ['dots-teal', '应用青'],
  ['dots-green', '应用绿'],
  ['dots-red', '应用红'],
  ['dots-lime-green', '青柠绿'],
  ['dots-yellow-green', '黄绿色'],
  ['dots-brown', '棕色'],
  ['dots-warm-peach-pink', '暖桃粉'],
  ['dots-gray', '浅灰波点'],
];

/** demo 同款图标头像墙：动物 / 天气 / 食物 / 物件混合。 */
const ICON_AVATARS = [
  ImageIcon,
  CoffeeCupIcon,
  RabbitIcon,
  OwlIcon,
  CameraIcon,
  SunIcon,
  RainbowIcon,
  CloudIcon,
  StarIcon,
  LeafIcon,
  MushroomIcon,
  StrawberryIcon,
  DonutIcon,
  IcecreamIcon,
  CoffeeIcon,
  BalloonIcon,
  RocketIcon,
  SailboatIcon,
  MusicIcon,
  HeartIcon,
];

export default function DocsExample({ slug }: DocsExampleProps) {
  switch (slug) {
    case 'title':
      return (
        <>
          {label('全部类型（三种 variant）')}
          {row(
            <>
              <Title variant="ribbon">飘带类型</Title>
              <Title variant="layer">双层纸</Title>
              <Title variant="tab">折角便签</Title>
            </>,
          )}
          {label('配色变体（13 色全展开）')}
          {box(
            { display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(150px, 1fr))', gap: 16, width: '100%' },
            <>
              {PALETTE.map(([color, cn]) => (
                <Title key={color} color={color as TitleColor} size="small">
                  {cn}
                </Title>
              ))}
            </>,
          )}
          {label('size 尺寸')}
          {row(
            <>
              <Title size="small">Small</Title>
              <Title size="middle">Middle</Title>
              <Title size="large">Large</Title>
            </>,
          )}
          {label('支持英文文案')}
          <Title>LET&apos;S PLAY!</Title>
          {label('飘带 Ribbon')}
          <Title variant="ribbon">飘带类型</Title>
          {label('双层纸 Layer')}
          {row(
            <>
              <Title variant="layer" color="app-yellow">蜂蜜阳光</Title>
              <Title variant="layer" color="app-blue">海风信箱</Title>
            </>,
          )}
          {label('折角便签 Tab')}
          {row(
            <>
              <Title variant="tab" color="lime-green">青柠苏打</Title>
              <Title variant="tab" color="brown">热可可</Title>
            </>,
          )}
        </>
      );

    case 'button':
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
            </>,
          )}
          {label('block 块级')}
          {box({ maxWidth: 320 }, <Button type="primary" block>Block</Button>)}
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

    case 'divider':
      return (
        <>
          {label('六种装饰')}
          {box(
            { width: '100%' },
            <>
              <Divider />
              <Divider type="thin" />
              <Divider type="hairline" />
              <Divider type="wave-yellow" />
              <Divider type="squiggle" />
              <Divider type="ocean-wave" />
            </>,
          )}
          {label('icon 图标循环')}
          {box(
            { width: '100%' },
            <Divider icon={<StarIcon size={20} />} iconSize={20} iconGap={16} />,
          )}
        </>
      );

    case 'tag':
      return (
        <>
          {label('variant 风格变体（含带图标标签）')}
          {row(
            <>
              <Tag variant="solid">solid</Tag>
              <Tag variant="outlined" color="app-blue">outlined</Tag>
              <Tag variant="soft" color="app-green">soft</Tag>
              <Tag variant="dashed" color="app-orange">dashed</Tag>
              <Tag variant="soft" color="app-red">
                <FlameIcon size={18} style={{ verticalAlign: 'middle' }} /> hot
              </Tag>
            </>,
          )}
          {label('size 尺寸')}
          {row(
            <>
              <Tag size="small" color="app-blue">small</Tag>
              <Tag size="medium" color="app-blue">medium</Tag>
              <Tag size="large" color="app-blue">large</Tag>
            </>,
          )}
          {TAG_VARIANTS.map((variant) => (
            <Fragment key={variant}>
              {label(`color 颜色（${variant} · 13 色）`)}
              {box(
                { display: 'flex', flexWrap: 'wrap', gap: 8, width: '100%' },
                <>
                  {TAG_COLORS.map((color) => (
                    <Tag key={color} variant={variant} color={color}>
                      {color}
                    </Tag>
                  ))}
                </>,
              )}
            </Fragment>
          ))}
          <TagClosableDemo />
          {label('onClick 可点击 / disabled')}
          {row(
            <>
              <Tag color="app-blue" onClick={() => {}}>可点击</Tag>
              <Tag variant="outlined" color="app-green" onClick={() => {}}>outlined 可点击</Tag>
              <Tag color="brown" onClick={() => {}} disabled>disabled</Tag>
            </>,
          )}
        </>
      );

    case 'scrollbar':
      return (
        <>
          {label('vertical（默认）')}
          <Scrollbar height="110px" width="240px" showTrack>
            <div style={{ padding: 12, fontSize: 13, lineHeight: 2 }}>
              {Array.from({ length: 10 }, (_, index) => (
                <div key={index}>第 {index + 1} 行内容</div>
              ))}
            </div>
          </Scrollbar>
          {label('horizontal')}
          <Scrollbar direction="horizontal" width="240px" height="70px" showTrack>
            <div style={{ width: 720, padding: 12, fontSize: 13, whiteSpace: 'nowrap' }}>
              横向滚动的内容，总宽度远超容器，所以会出现横向滑块。
            </div>
          </Scrollbar>
          {label('与原生滚动条对比')}
          {box(
            { display: 'grid', gridTemplateColumns: 'repeat(2, minmax(0, 1fr))', gap: 12, width: '100%', maxWidth: 520 },
            <>
              <div style={{ height: 90, overflow: 'auto', scrollbarWidth: 'thin', padding: 8, fontSize: 13, background: '#fffdf7', borderRadius: 10 }}>
                {Array.from({ length: 6 }, (_, index) => (
                  <div key={index}>原生第 {index + 1} 行</div>
                ))}
              </div>
              <Scrollbar height="90px" showTrack>
                <div style={{ padding: 8, fontSize: 13 }}>
                  {Array.from({ length: 6 }, (_, index) => (
                    <div key={index}>组件第 {index + 1} 行</div>
                  ))}
                </div>
              </Scrollbar>
            </>,
          )}
          {label('showTrack + thumbColor（跟随主题变量）')}
          <Scrollbar
            height="80px"
            width="240px"
            showTrack
            thumbColor="var(--animal-primary-color, #19c8b9)"
          >
            <div style={{ padding: 12, fontSize: 13 }}>
              {Array.from({ length: 8 }, (_, index) => (
                <div key={index}>第 {index + 1} 行</div>
              ))}
            </div>
          </Scrollbar>
          {label('thumbSize=0（隐藏滚动条，仍可滚动）')}
          <Scrollbar height="80px" width="240px" thumbSize={0}>
            <div style={{ padding: 12, fontSize: 13 }}>
              {Array.from({ length: 8 }, (_, index) => (
                <div key={index}>第 {index + 1} 行</div>
              ))}
            </div>
          </Scrollbar>
        </>
      );

    case 'background':
      return (
        <>
          {label('全部 19 种类型（dots-* 底色对应 Card pattern-* 系列）')}
          {box(
            {
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fill, minmax(150px, 1fr))',
              gap: 10,
              width: '100%',
            },
            <>
              {BACKGROUND_TYPES.map(([type, cn]) => (
                <Background
                  key={type}
                  type={type}
                  style={{ padding: 16, borderRadius: 12, minHeight: 84, fontSize: 13 }}
                >
                  <span style={{ display: 'block', fontWeight: 600 }}>{type}</span>
                  <span style={{ display: 'block', fontSize: 12, opacity: 0.85 }}>{cn}</span>
                </Background>
              ))}
            </>,
          )}
          {label('承载内容（children 渲染在图案之上）')}
          <Background type="sprinkles" style={{ padding: 24, borderRadius: 12, minHeight: 100 }}>
            <span>卡片内容、表单、图表都可以放在这里</span>
          </Background>
        </>
      );

    case 'footer':
      return (
        <>
          {label('默认文案')}
          <Footer />
          {label('自定义文字与年份')}
          <Footer text="保留所有权利。" year={2024} />
          {label('自定义样式')}
          <Footer text="保留所有权利。" year={2024} style={{ padding: 16, borderRadius: 12 }} />
        </>
      );

    case 'input':
      return (
        <>
          {label('size 尺寸')}
          {box(
            { display: 'grid', gap: 8, maxWidth: 320 },
            <>
              <Input size="small" placeholder="Small" />
              <Input size="middle" placeholder="Middle" />
              <Input size="large" placeholder="Large" />
            </>,
          )}
          {label('allowClear')}
          {box(
            { display: 'grid', gap: 8, maxWidth: 320 },
            <>
              <Input defaultValue="可清除的内容" allowClear />
              <Input defaultValue="禁用时不可清除" allowClear disabled />
            </>,
          )}
          {label('prefix / suffix')}
          {box(
            { display: 'grid', gap: 8, maxWidth: 320 },
            <>
              <Input placeholder="前缀图标" prefix={<SearchIcon size={16} />} />
              <Input placeholder="后缀文字" suffix=".com" />
            </>,
          )}
          {label('status 校验状态')}
          {box(
            { display: 'grid', gap: 8, maxWidth: 320 },
            <>
              <Input defaultValue="校验失败" status="error" />
              <Input defaultValue="需要注意" status="warning" />
            </>,
          )}
          {label('shadow 投影')}
          <Input placeholder="带底部投影" shadow style={{ maxWidth: 320 }} />
          {label('disabled 禁用')}
          <Input defaultValue="不可编辑" disabled style={{ maxWidth: 320 }} />
        </>
      );

    case 'progress':
      return (
        <>
          <ProgressScenarios />
          {label('基础用法（25 / 50 / 100）')}
          {box(
            { display: 'grid', gap: 10, width: '100%' },
            <>
              <Progress percent={25} />
              <Progress percent={50} />
              <Progress percent={100} />
            </>,
          )}
          <ControlledProgress />
          {label('size 尺寸')}
          {box(
            { display: 'grid', gap: 10, width: '100%' },
            <>
              <Progress percent={40} size="small" />
              <Progress percent={60} size="middle" />
              <Progress percent={80} size="large" />
            </>,
          )}
          {label('wave 波浪装饰')}
          <Progress percent={35} wave />
          {label('infoPosition 文字位置')}
          {box(
            { display: 'grid', gap: 10, width: '100%' },
            <>
              <Progress percent={50} infoPosition="right" />
              <Progress percent={50} infoPosition="top" />
              <Progress percent={50} infoPosition="inside" />
            </>,
          )}
          {label('variant 场景图（4 种全展开）')}
          {box(
            { display: 'grid', gap: 10, width: '100%' },
            <>
              <Progress percent={70} variant="sweet-corner" />
              <Progress percent={70} variant="forest-grove" />
              <Progress percent={70} variant="starry-camp" />
              <Progress percent={70} variant="coffee-break" />
            </>,
          )}
          {label('完成态 / 自定义颜色')}
          {box(
            { display: 'grid', gap: 10, width: '100%' },
            <>
              <Progress percent={100} />
              <Progress percent={45} color="#889df0" />
            </>,
          )}
          {label('duration=0 关闭动画 / showInfo=false 只渲染条')}
          {box(
            { display: 'grid', gap: 10, width: '100%' },
            <>
              <Progress percent={65} duration={0} />
              <Progress percent={65} showInfo={false} />
            </>,
          )}
          {label('infoFormat 自定义文案')}
          {box(
            { display: 'grid', gap: 10, width: '100%' },
            <>
              <Progress percent={60} infoFormat={(percent) => `${percent / 10} / 10 任务`} />
              <Progress percent={72} infoFormat={(percent) => `经验 ${percent}/100`} />
            </>,
          )}
        </>
      );

    case 'skeleton':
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
          {box({ width: '100%', maxWidth: 360 }, <Skeleton variant="paragraph" rows={4} />)}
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

    case 'no-data':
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

    case 'card':
      return (
        <>
          {label('type="default"（短文本 / 长文本）')}
          {box(
            { display: 'grid', gap: 10, width: '100%' },
            <>
              <Card>
                <p>基础卡片</p>
              </Card>
              <Card style={{ maxWidth: 560 }}>
                <p>
                  长文本卡片示例：卡片组件适合展示一段介绍文字、列表内容或图文混排信息，内容过长时会自动换行并保持内边距一致。
                </p>
              </Card>
            </>,
          )}
          {label('type="dashed"')}
          {box(
            { display: 'grid', gap: 10, width: '100%' },
            <>
              <Card type="dashed">
                <p>虚线边框卡片</p>
              </Card>
              <Card type="dashed" style={{ maxWidth: 360 }}>
                <p>欢迎来到小岛！虚线边框适合用于轻量提示或次要信息展示。</p>
              </Card>
            </>,
          )}
          {label('hoverable 启用 hover（默认关闭）')}
          <Card hoverable style={{ maxWidth: 260 }}>
            <p>鼠标移上来看看</p>
          </Card>
          {label('pattern — 风格花纹（14 种全展开）')}
          {box(
            { display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(150px, 1fr))', gap: 10, width: '100%' },
            <>
              {CARD_PATTERNS.map((pattern) => (
                <Card key={pattern} pattern={pattern}>
                  <div style={{ fontWeight: 700, fontSize: 14, marginBottom: 4 }}>{pattern}</div>
                  <div style={{ fontSize: 12, opacity: 0.85 }}>
                    {pattern === 'none' ? '无花纹' : PALETTE.find(([value]) => value === pattern)?.[1]}
                  </div>
                </Card>
              ))}
            </>,
          )}
          {label('color 配色（13 色全展开）')}
          {box(
            { display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(150px, 1fr))', gap: 10, width: '100%' },
            <>
              {CARD_COLORS.map((color) => (
                <Card key={color} color={color} style={{ padding: '16px 20px' }}>
                  <div style={{ fontWeight: 700, fontSize: 14, marginBottom: 4 }}>{color}</div>
                  <div style={{ fontSize: 12, opacity: 0.85 }}>
                    {PALETTE.find(([value]) => value === color)?.[1]}
                  </div>
                </Card>
              ))}
            </>,
          )}
        </>
      );

    case 'collapse':
      return (
        <>
          {label('基础用法')}
          <Collapse question="什么是 Animal Island？" answer="一套手绘风格的四框架组件库。" />
          {label('defaultExpanded')}
          <Collapse question="默认展开" answer="这条默认是展开的。" defaultExpanded />
          {label('disabled')}
          <Collapse question="禁用" answer="禁用时点击不切换。" disabled />
        </>
      );

    case 'tabs':
      return (
        <>
          {label('基础用法（方向键 / Home / End 导航）')}
          <Tabs items={tabs} ariaLabel="示例标签页" />
          {label('shadow=false')}
          <Tabs items={tabs} ariaLabel="无阴影" shadow={false} />
          <ControlledTabs />
        </>
      );

    case 'avatar':
      return (
        <>
          {label('基础用法：文字 / 图标 / 图片三种形态')}
          {row(
            <>
              <Avatar>岛</Avatar>
              <Avatar icon={<ImageIcon size={22} />} />
              <Avatar src="/docs/scenes/sweet-corner.svg" alt="岛屿风景" />
            </>,
          )}
          {label('形状：圆形 / 方形')}
          {row(
            <>
              <Avatar shape="circle">圆</Avatar>
              <Avatar shape="circle" icon={<StarIcon size={22} />} />
              <Avatar shape="square">方</Avatar>
              <Avatar shape="square" icon={<StarIcon size={22} />} />
            </>,
          )}
          {label('尺寸：预设三档 + 任意数值')}
          {row(
            <>
              <Avatar size="small">S</Avatar>
              <Avatar size="middle">M</Avatar>
              <Avatar size="large">L</Avatar>
              <Avatar size={64}>64</Avatar>
              <Avatar size={96} src="/docs/scenes/coffee-break.svg" alt="岛屿远眺" />
            </>,
          )}
          {label('图片头像')}
          {row(
            <>
              <Avatar src="/docs/scenes/sweet-corner.svg" alt="示例图片" />
              <Avatar src="/docs/scenes/coffee-break.svg" alt="示例图片" size="large" />
            </>,
          )}
          {label('加载失败回退（依次尝试 icon → 文字）')}
          {row(
            <>
              <Avatar src="/broken-avatar.png" icon={<StarIcon size={22} />} />
              <Avatar src="/broken-avatar.png">岛</Avatar>
            </>,
          )}
          {label('图标头像：20 个图标作为 children')}
          {box(
            { display: 'flex', flexWrap: 'wrap', gap: 12, width: '100%' },
            <>
              {ICON_AVATARS.map((Icon, index) => (
                <Avatar key={index} size="middle">
                  <Icon />
                </Avatar>
              ))}
            </>,
          )}
        </>
      );

    case 'avatar-group':
      return (
        <>
          {label('maxCount=3 折叠为 +N')}
          <AvatarGroup maxCount={3}>
            <Avatar>A</Avatar>
            <Avatar>B</Avatar>
            <Avatar>C</Avatar>
            <Avatar>D</Avatar>
            <Avatar>E</Avatar>
          </AvatarGroup>
          {label('组级 size 下发给未指定尺寸的子项')}
          <AvatarGroup size="small">
            <Avatar>A</Avatar>
            <Avatar>B</Avatar>
            <Avatar>C</Avatar>
          </AvatarGroup>
          {label('组级 shape / gap 透传')}
          <AvatarGroup size="small" shape="square" gap={12}>
            <Avatar>甲</Avatar>
            <Avatar>乙</Avatar>
            <Avatar>丙</Avatar>
          </AvatarGroup>
        </>
      );

    case 'badge':
      return (
        <>
          {label('基本：包裹图标 / 头像')}
          {row(
            <>
              <Badge count={5}>
                <Avatar shape="square" size="large">
                  <BellIcon size={24} />
                </Avatar>
              </Badge>
              <Badge count={12}>
                <Avatar shape="square" size="large">狸</Avatar>
              </Badge>
              <Badge count={<GiftIcon size={12} />} color="purple">
                <Avatar shape="square" size="large">礼</Avatar>
              </Badge>
            </>,
          )}
          {label('count=0 默认隐藏，showZero 强制展示')}
          {row(
            <>
              <Badge count={0}><span style={chip}>默认隐藏</span></Badge>
              <Badge count={0} showZero><span style={chip}>showZero</span></Badge>
            </>,
          )}
          {label('独立使用：不包裹任何元素')}
          {row(
            <>
              <Badge count={11} />
              <Badge count={25} color="app-teal" />
              <Badge count="新" color="app-orange" />
              <Badge count={0} showZero color="brown" />
            </>,
          )}
          {label('封顶数字：超过 overflowCount（默认 99）显示为「99+」')}
          {row(
            <>
              <Badge count={99}><span style={chip}>99</span></Badge>
              <Badge count={100}><span style={chip}>100 → 99+</span></Badge>
              <Badge count={100} overflowCount={10}><span style={chip}>10 封顶</span></Badge>
              <Badge count={1000} overflowCount={999}><span style={chip}>999 封顶</span></Badge>
            </>,
          )}
          {label('小红点（无具体数字）')}
          {row(
            <>
              <Badge dot><span style={chip}>通知</span></Badge>
              <Badge dot color="app-green"><BellIcon size={26} /></Badge>
              <Badge dot color="app-teal"><span style={chip}>一段文字</span></Badge>
            </>,
          )}
          {label('size 尺寸（medium / small）')}
          {row(
            <>
              <Badge count={5} size="medium"><span style={chip}>M</span></Badge>
              <Badge count={5} size="small"><span style={chip}>S</span></Badge>
              <Badge count={5} size="small" color="app-blue" />
            </>,
          )}
          {label('color 多彩徽标（12 色全展开）')}
          {box(
            { display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(110px, 1fr))', gap: 12, width: '100%' },
            <>
              {BADGE_COLORS.map((color) => (
                <div key={color} style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 12 }}>
                  <Badge count={12} color={color} />
                  <span>{color}</span>
                </div>
              ))}
            </>,
          )}
        </>
      );

    case 'cursor':
      return (
        <>
          {label('默认 forceAll（容器内所有元素都用手绘箭头）')}
          <Cursor>
            <div style={{ padding: '16px 20px', background: '#fffdf7', borderRadius: 12 }}>
              鼠标移入后整块区域都是手绘箭头，包括 <a href="#docs-main">链接</a>。
            </div>
          </Cursor>
          {label('forceAll=false（交互元素保留 pointer）')}
          <Cursor forceAll={false}>
            <div style={{ padding: '16px 20px', background: '#fffdf7', borderRadius: 12 }}>
              鼠标移入会变成手绘箭头，里面的 <a href="#docs-main">链接</a> 仍是 pointer。
            </div>
          </Cursor>
          {label('type=raindrop')}
          <Cursor type="raindrop" forceAll={false}>
            <div style={{ padding: '16px 20px', background: '#fffdf7', borderRadius: 12 }}>
              蓝色雨滴光标
            </div>
          </Cursor>
        </>
      );

    case 'modal':
      return <ModalExamples />;

    case 'typewriter':
      return (
        <>
          {label('基础用法（逐字显示，无包裹元素）')}
          <div style={{ fontSize: 16, lineHeight: 1.8 }}>
            <Typewriter speed={60}>这段文字会逐字显示，且没有任何外层包裹元素。</Typewriter>
          </div>
          {label('保留元素结构')}
          <div style={{ fontSize: 15, lineHeight: 1.9 }}>
            <Typewriter speed={25}>
              <p>
                段落里的 <strong>加粗</strong> 与 <em>斜体</em> 都会保留。
              </p>
            </Typewriter>
          </div>
        </>
      );

    default:
      return <p className="docs-empty">该组件暂无实时预览。</p>;
  }
}

function ModalExamples() {
  const [open, setOpen] = useState<null | 'base' | 'game' | 'footer' | 'notype' | 'mask'>(null);
  const close = () => setOpen(null);
  return (
    <>
      {label('基础弹窗（variant=default，默认 footer）')}
      {row(
        <>
          <Button type="primary" onClick={() => setOpen('base')}>基础弹窗</Button>
          <Button onClick={() => setOpen('game')}>异形弹窗</Button>
        </>,
      )}
      {label('自定义 footer / 关闭打字机 / 自定义遮罩')}
      {row(
        <>
          <Button onClick={() => setOpen('footer')}>自定义 footer</Button>
          <Button onClick={() => setOpen('notype')}>关闭打字机</Button>
          <Button onClick={() => setOpen('mask')}>浅色遮罩</Button>
        </>,
      )}
      <Modal open={open === 'base'} variant="default" title="博物馆捐赠" onClose={close} onOk={close}>
        是否愿意将这条鱼捐赠给博物馆呢？海獭馆长会好好照顾它的。
      </Modal>
      <Modal open={open === 'game'} variant="game" onClose={close} onOk={close}>
        钓到石头了！竟然连这种都能钓起来……
      </Modal>
      <Modal
        open={open === 'footer'}
        variant="default"
        title="确认操作"
        onClose={close}
        footer={
          <>
            <Button onClick={close}>再想想</Button>
            <Button type="primary" danger onClick={close}>确认搬家</Button>
          </>
        }
      >
        确定要让这位居民搬走吗？这个操作不可撤销。
      </Modal>
      <Modal
        open={open === 'notype'}
        variant="default"
        title="天气预报"
        typewriter={false}
        onClose={close}
        onOk={close}
      >
        明天天气晴朗，气温 20-28°C，适合外出活动！
      </Modal>
      <Modal
        open={open === 'mask'}
        variant="default"
        title="浅色遮罩"
        maskStyle={{ background: 'rgba(0, 0, 0, 0.08)' }}
        onClose={close}
        onOk={close}
      >
        这是一个浅色遮罩的弹窗，遮罩几乎透明。
      </Modal>
    </>
  );
}

function ProgressScenarios() {
  const [uploadPercent, setUploadPercent] = useState(0);
  const [uploading, setUploading] = useState(false);
  const [expPercent, setExpPercent] = useState(72);

  useEffect(() => {
    if (!uploading) return;
    const timer = window.setInterval(() => {
      setUploadPercent((value) => {
        if (value >= 100) {
          window.setTimeout(() => setUploading(false), 600);
          return 100;
        }
        return value + 5;
      });
    }, 220);
    return () => window.clearInterval(timer);
  }, [uploading]);

  return (
    <>
      {label('经典场景 — 上传 / 经验 / 任务')}
      {box(
        { display: 'grid', gap: 18, width: '100%', maxWidth: 560 },
        <>
          <div>
            <div style={{ fontSize: 12, color: '#9f927d', marginBottom: 4, fontWeight: 600 }}>岛屿截图上传</div>
            <Progress
              percent={uploadPercent}
              infoFormat={(percent) => (percent >= 100 ? '上传完成 ✓' : `${Math.round(percent)}%`)}
            />
            <div style={{ marginTop: 8 }}>
              <Button
                size="small"
                type="primary"
                disabled={uploading}
                onClick={() => {
                  setUploadPercent(0);
                  setUploading(true);
                }}
              >
                {uploading ? '上传中…' : '开始上传'}
              </Button>
            </div>
          </div>
          <div>
            <div style={{ fontSize: 12, color: '#9f927d', marginBottom: 4, fontWeight: 600 }}>岛屿评价经验</div>
            <Progress
              percent={expPercent}
              infoFormat={(percent) => `${Math.round((percent / 100) * 5000)} / 5000 星`}
            />
            <div style={{ marginTop: 8, display: 'flex', gap: 8 }}>
              <Button size="small" onClick={() => setExpPercent((value) => Math.max(0, value - 10))}>−10</Button>
              <Button size="small" onClick={() => setExpPercent((value) => Math.min(100, value + 10))}>+10</Button>
            </div>
          </div>
          <div>
            <div style={{ fontSize: 12, color: '#9f927d', marginBottom: 4, fontWeight: 600 }}>今日 DIY 任务</div>
            <Progress percent={60} infoFormat={(percent) => `${Math.round((percent / 100) * 10)} / 10`} />
          </div>
        </>,
      )}
    </>
  );
}

function ControlledProgress() {
  const [percent, setPercent] = useState(40);
  return (
    <>
      {label('受控 percent')}
      {row(
        <>
          <Button size="small" onClick={() => setPercent((value) => Math.max(0, value - 10))}>-10</Button>
          <Button size="small" onClick={() => setPercent((value) => Math.min(100, value + 10))}>+10</Button>
        </>,
      )}
      <Progress percent={percent} />
    </>
  );
}

function SkeletonLoadingDemo() {
  const [loading, setLoading] = useState(true);
  return (
    <>
      {label('loading 切换（false 时渲染 children）')}
      <Button size="small" onClick={() => setLoading((value) => !value)}>
        {loading ? '模拟加载完成' : '重新加载'}
      </Button>
      <div style={{ marginTop: 12, width: '100%', maxWidth: 320 }}>
        <Skeleton loading={loading}>
          <p style={{ margin: 0 }}>内容已经加载完成，骨架屏切换为真实内容。</p>
        </Skeleton>
      </div>
    </>
  );
}

function ControlledTabs() {
  const [activeKey, setActiveKey] = useState('overview');
  return (
    <>
      {label('受控 activeKey + onChange')}
      <Tabs items={tabs} activeKey={activeKey} onChange={setActiveKey} ariaLabel="受控标签页" />
      <p className="docs-preview__note">当前激活：{activeKey}</p>
      {label('defaultActiveKey 非受控初值')}
      <Tabs items={tabs} defaultActiveKey="usage" ariaLabel="默认激活用法" />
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

function TagClosableDemo() {
  const [items, setItems] = useState<{ name: string; color: TagColor }[]>([
    { name: 'Apple', color: 'app-pink' },
    { name: 'Banana', color: 'app-yellow' },
    { name: 'Grape', color: 'purple' },
    { name: 'Blueberry', color: 'app-blue' },
    { name: 'Mint', color: 'app-teal' },
    { name: 'Lime', color: 'lime-green' },
    { name: 'Orange', color: 'app-orange' },
  ]);
  return (
    <>
      {label('closable 可关闭（点击 × 移除）')}
      {box(
        { display: 'flex', flexWrap: 'wrap', gap: 8, width: '100%' },
        <>
          {items.map((item) => (
            <Tag
              key={item.name}
              color={item.color}
              closable
              onClose={() => setItems(items.filter((entry) => entry.name !== item.name))}
            >
              {item.name}
            </Tag>
          ))}
          {items.length === 0 && (
            <span style={{ fontSize: 12, color: '#a0936e' }}>所有标签都已关闭</span>
          )}
        </>,
      )}
    </>
  );
}

const chip: React.CSSProperties = {
  display: 'inline-block',
  padding: '8px 14px',
  background: '#f5f0e6',
  borderRadius: 10,
};
