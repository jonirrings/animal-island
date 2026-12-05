/**
 * 「使用示例」的 React 版本。
 *
 * 每段都是完整可运行的组件：带 import、一个 App 与 export default，与参考站点
 * animal-island-ui/demo 的写法保持一致。代码只使用本仓契约里声明过的 props ——
 * 参考站里用到了但这里尚未实现的部分（Skeleton 的 SkeletonButton/Input/Avatar
 * 子组件、NoData 示例里的 Table）已按当前 API 改写，否则文档会演示不存在的组件。
 *
 * 四个框架各一份（react / vue / solid / svelte.mjs），页面按当前框架取对应那份。
 * 代码不写死某个框架的包名之外的东西：图标一并来自同框架的图标包。
 */

export const react = {
  title: `import { Title } from '@animal-island/react';

export default function App() {
  return (
    <>
      <Title>飘带标题</Title>
      <Title size="small">小标题</Title>
      <Title size="large" color="app-pink">
        大号粉色
      </Title>
      <Title color="purple">紫色标题</Title>
      <Title variant="layer" color="app-yellow">
        双层纸
      </Title>
      <Title variant="tab" color="lime-green">
        折角便签
      </Title>
    </>
  );
}`,

  button: `import { Button } from '@animal-island/react';
import { SearchIcon } from '@animal-island/react-icons';

export default function App() {
  return (
    <div>
      {/* 类型 */}
      <Button type="primary">Primary</Button>
      <Button>Default</Button>
      <Button type="dashed">Dashed</Button>
      <Button type="text">Text</Button>
      <Button type="link">Link</Button>

      {/* 状态 */}
      <Button type="primary" danger>Danger</Button>
      <Button type="primary" ghost>Ghost</Button>
      <Button type="primary" loading>Loading</Button>
      <Button disabled>Disabled</Button>

      {/* 尺寸与块级 */}
      <Button type="primary" size="large">Large</Button>
      <Button type="primary" size="small">Small</Button>
      <Button type="primary" block>Block</Button>

      {/* 图标 */}
      <Button type="primary" icon={<SearchIcon size={16} />}>搜索</Button>
    </div>
  );
}`,

  divider: `import { Divider } from '@animal-island/react';
import { FishIcon, StarIcon } from '@animal-island/react-icons';

export default function App() {
  return (
    <div>
      <Divider type="dashed-brown" />
      <Divider type="thin" />
      <Divider type="hairline" />
      <Divider type="wave-yellow" />
      <Divider type="squiggle" />
      <Divider type="ocean-wave" />

      {/* 单图标相连：图标 + 居中短连接线循环铺满 */}
      <Divider icon={<FishIcon size={24} />} />
      <Divider icon={<StarIcon size={24} />} iconGap={16} />
    </div>
  );
}`,

  tag: `import { useState } from 'react';
import { Tag, type TagColor } from '@animal-island/react';

const initial: { name: string; color: TagColor }[] = [
  { name: 'Apple', color: 'app-pink' },
  { name: 'Blueberry', color: 'app-blue' },
];

export default function App() {
  const [items, setItems] = useState(initial);

  return (
    <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
      {/* 颜色 */}
      <Tag>default</Tag>
      <Tag color="app-pink">app-pink</Tag>
      <Tag color="app-blue">app-blue</Tag>
      <Tag color="app-teal">app-teal</Tag>

      {/* 变体 */}
      <Tag variant="outlined" color="purple">outlined</Tag>
      <Tag variant="dashed" color="app-orange">dashed</Tag>
      <Tag variant="soft" color="app-teal">soft</Tag>

      {/* 尺寸 */}
      <Tag size="small">small</Tag>
      <Tag size="medium">medium</Tag>
      <Tag size="large">large</Tag>

      {/* 可关闭 */}
      {items.map((item) => (
        <Tag
          key={item.name}
          color={item.color}
          closable
          onClose={() => setItems(items.filter((x) => x.name !== item.name))}
        >
          {item.name}
        </Tag>
      ))}

      {/* 可点击与禁用 */}
      <Tag color="app-blue" onClick={() => console.log('clicked')}>可点击</Tag>
      <Tag disabled>disabled</Tag>
    </div>
  );
}`,

  cursor: `import { Cursor } from '@animal-island/react';

export default function App() {
  return (
    <div>
      {/* 默认：手指箭头，forceAll 默认 true，覆盖所有后代 */}
      <Cursor>
        <div>鼠标移入此区域将显示自定义光标</div>
      </Cursor>

      {/* type="raindrop"：雨滴光标 */}
      <Cursor type="raindrop">
        <div>鼠标移入此区域将显示雨滴光标</div>
      </Cursor>

      {/* forceAll={false}：保留交互语义（a/button 仍是 pointer，input 仍是 text） */}
      <Cursor forceAll={false}>
        <a href="#">链接保留 pointer</a>
        <button>按钮保留 pointer</button>
        <input type="text" placeholder="输入框保留 text" />
      </Cursor>
    </div>
  );
}`,

  scrollbar: `import { Scrollbar } from '@animal-island/react';

const items = Array.from({ length: 24 }, (_, i) => \`第 \${i + 1} 行\`);

export default function App() {
  return (
    <div>
      {/* 纵向滚动 */}
      <Scrollbar height={220}>
        {items.map((item) => (
          <div key={item}>{item}</div>
        ))}
      </Scrollbar>

      {/* 显示轨道 */}
      <Scrollbar height={150} showTrack>
        {items.map((item) => (
          <div key={item}>{item}</div>
        ))}
      </Scrollbar>

      {/* 自定义滑块 */}
      <Scrollbar height={150} thumbColor="var(--animal-primary-color)" thumbSize={10}>
        {items.map((item) => (
          <div key={item}>{item}</div>
        ))}
      </Scrollbar>
    </div>
  );
}`,

  'code-block': `import { CodeBlock } from '@animal-island/react';

const code = "export const greeting = 'hello, island';";

export default function App() {
  return (
    <div>
      {/* 默认带复制按钮 */}
      <CodeBlock code={code} />

      {/* 关闭复制按钮 */}
      <CodeBlock code={code} copyable={false} />
    </div>
  );
}`,

  background: `import { Background } from '@animal-island/react';

export default function App() {
  return (
    <div>
      {/* 奶油色波点壁纸（默认） */}
      <Background style={{ height: 200 }} />

      {/* 网格、深绿波点、彩色针糖 */}
      <Background type="grid" style={{ height: 200 }} />
      <Background type="dots-dark-green" style={{ height: 200 }} />
      <Background type="sprinkles" style={{ height: 200 }} />

      {/* 场景背景图（cover 铺满，图片走 CSS 变量） */}
      <Background type="sweet-corner" style={{ height: 200 }} />
      <Background type="coffee-break" style={{ height: 200 }} />

      {/* 作为内容区块的背景容器 */}
      <Background type="sprinkles" style={{ minHeight: 200, padding: 24 }}>
        <p>内容渲染在图案背景之上</p>
      </Background>
    </div>
  );
}`,

  footer: `import { Footer } from '@animal-island/react';

export default function App() {
  return (
    <div>
      {/* © 2026 All Rights Reserved. */}
      <Footer />

      {/* 自定义文案 */}
      <Footer text="Acme Ltd." />

      {/* 自定义年份 */}
      <Footer text="Acme" year={2020} />
    </div>
  );
}`,

  'back-top': `import { useRef } from 'react';
import { BackTop } from '@animal-island/react';

export default function App() {
  const box = useRef<HTMLDivElement>(null);

  return (
    <div ref={box} style={{ height: 320, overflow: 'auto' }}>
      <div style={{ height: 1200 }}>向下滚动 400px 后右下角出现火箭</div>

      {/* 页面级：监听 window 滚动 */}
      <BackTop visibilityHeight={400} />

      {/* 自定义动画时长 */}
      <BackTop duration={800} />

      {/* 容器内滚动：传一个返回滚动容器的函数 */}
      <BackTop target={() => box.current!} visibilityHeight={200} />
    </div>
  );
}`,

  input: `import { useState } from 'react';
import { Input } from '@animal-island/react';
import { LocationIcon } from '@animal-island/react-icons';

export default function App() {
  const [value, setValue] = useState('');

  return (
    <div>
      {/* 基础 */}
      <Input placeholder="Basic input" />

      {/* 受控 + 清除按钮 */}
      <Input
        placeholder="With clear"
        allowClear
        value={value}
        onChange={(event) => setValue(event.target.value)}
      />

      {/* 前后缀 */}
      <Input placeholder="Prefix" prefix={<LocationIcon size={20} />} suffix="⏎" />

      {/* 尺寸 */}
      <Input placeholder="Small" size="small" />
      <Input placeholder="Large" size="large" />

      {/* 校验状态 */}
      <Input placeholder="Error" status="error" />
      <Input placeholder="Warning" status="warning" />

      {/* 阴影 */}
      <Input placeholder="With shadow" shadow />
    </div>
  );
}`,

  switch: `import { useState } from 'react';
import { Switch } from '@animal-island/react';

export default function App() {
  const [checked, setChecked] = useState(false);

  return (
    <div>
      {/* 受控模式 */}
      <Switch checked={checked} onChange={setChecked} />

      {/* 自定义两侧文案 */}
      <Switch defaultChecked checkedChildren="开" unCheckedChildren="关" />

      {/* 小尺寸与加载态 */}
      <Switch size="small" defaultChecked />
      <Switch defaultChecked loading />
    </div>
  );
}`,

  checkbox: `import { useState } from 'react';
import { Checkbox } from '@animal-island/react';

const options = [
  { label: '海滩', value: 'beach' },
  { label: '森林', value: 'forest' },
  { label: '花园', value: 'garden' },
];

export default function App() {
  const [values, setValues] = useState<(string | number)[]>(['beach']);

  return (
    <div>
      {/* 非受控 */}
      <Checkbox options={options} defaultValue={['beach']} />

      {/* 受控 */}
      <Checkbox options={options} value={values} onChange={setValues} />

      {/* 垂直排列 */}
      <Checkbox options={options} direction="vertical" />

      {/* 整体禁用 */}
      <Checkbox options={options} disabled />
    </div>
  );
}`,

  radio: `import { useState } from 'react';
import { Radio } from '@animal-island/react';

const options = [
  { label: '春天', value: 'spring' },
  { label: '夏天', value: 'summer' },
  { label: '秋天', value: 'autumn' },
  { label: '冬天', value: 'winter' },
];

export default function App() {
  const [value, setValue] = useState<string | number>('spring');

  return (
    <div>
      {/* 非受控 */}
      <Radio options={options} defaultValue="spring" />

      {/* 受控 */}
      <Radio options={options} value={value} onChange={setValue} />

      {/* 垂直排列 */}
      <Radio options={options} direction="vertical" />
    </div>
  );
}`,

  rate: `import { useState } from 'react';
import { Rate } from '@animal-island/react';

export default function App() {
  const [score, setScore] = useState(3);

  return (
    <div>
      {/* 受控 */}
      <Rate value={score} onChange={setScore} />

      {/* 非受控 + 尺寸 */}
      <Rate defaultValue={4} size="large" />

      {/* 自定义星星数量 */}
      <Rate count={10} defaultValue={7} />

      {/* 只读展示 */}
      <Rate defaultValue={5} readonly size="small" />
    </div>
  );
}`,

  avatar: `import { Avatar } from '@animal-island/react';
import { UserIcon } from '@animal-island/react-icons';

export default function App() {
  return (
    <div>
      {/* 文字头像 */}
      <Avatar>岛</Avatar>

      {/* 图标头像 */}
      <Avatar icon={<UserIcon />} />

      {/* 图片头像，加载失败会回退到图标 */}
      <Avatar src="/photo.png" alt="岛屿风景" />

      {/* 尺寸与形状 */}
      <Avatar size={64}>64</Avatar>
      <Avatar shape="square">方</Avatar>
    </div>
  );
}`,

  'avatar-group': `import { Avatar, AvatarGroup } from '@animal-island/react';

export default function App() {
  return (
    <AvatarGroup maxCount={3}>
      <Avatar src="/a.png" alt="A" />
      <Avatar src="/b.png" alt="B" />
      <Avatar>C</Avatar>
      <Avatar>D</Avatar>
      <Avatar>E</Avatar>
    </AvatarGroup>
  );
}`,

  badge: `import { Avatar, Badge } from '@animal-island/react';
import { BellIcon } from '@animal-island/react-icons';

export default function App() {
  return (
    <div style={{ display: 'flex', gap: 28, alignItems: 'center' }}>
      {/* 包裹图标 / 头像 */}
      <Badge count={5}>
        <Avatar shape="square" size="large">
          <BellIcon size={24} />
        </Avatar>
      </Badge>

      {/* 0 默认隐藏，showZero 强制展示 */}
      <Badge count={0} showZero>
        <Avatar shape="square" size="large">零</Avatar>
      </Badge>

      {/* 封顶数字：100 → 「99+」 */}
      <Badge count={100} overflowCount={99}>
        <Avatar shape="square" size="large">100</Avatar>
      </Badge>

      {/* 小红点 */}
      <Badge dot>
        <Avatar shape="square" size="large">
          <BellIcon size={24} />
        </Avatar>
      </Badge>

      {/* 独立使用：不包裹任何元素 */}
      <Badge count={25} color="app-teal" />

      {/* 尺寸 */}
      <Badge count={5} size="small" color="app-blue">
        <Avatar shape="square" size="large">S</Avatar>
      </Badge>
    </div>
  );
}`,

  card: `import { Card } from '@animal-island/react';

export default function App() {
  return (
    <div>
      {/* 基础卡片 */}
      <Card style={{ width: 260 }}>基础卡片</Card>

      {/* 虚线卡片 */}
      <Card type="dashed" style={{ width: 260 }}>虚线卡片</Card>

      {/* 颜色变体 */}
      <Card color="app-blue">蓝色卡片</Card>
      <Card color="warm-peach-pink">暖桃粉卡片</Card>

      {/* 花纹 */}
      <Card pattern="default">默认花纹卡片</Card>

      {/* hover 需要显式开启 */}
      <Card hoverable style={{ width: 260 }}>鼠标移上来看看</Card>
    </div>
  );
}`,

  collapse: `import { Collapse } from '@animal-island/react';

export default function App() {
  return (
    <div>
      {/* 基础用法 */}
      <Collapse question="问题" answer={<p>回答内容</p>} />

      {/* 默认展开 */}
      <Collapse question="默认展开" answer={<p>答案</p>} defaultExpanded />

      {/* 禁用状态 */}
      <Collapse question="禁用" answer={<p>答案</p>} disabled />
    </div>
  );
}`,

  tabs: `import { useState } from 'react';
import { Tabs } from '@animal-island/react';

const items = [
  { key: 'tab1', label: '标签一', children: <p>内容一</p> },
  { key: 'tab2', label: '标签二', children: <p>内容二</p> },
  { key: 'tab3', label: '标签三', children: <p>内容三</p> },
];

export default function App() {
  const [activeKey, setActiveKey] = useState('tab1');

  return (
    <div>
      {/* 非受控模式 */}
      <Tabs items={items} defaultActiveKey="tab1" ariaLabel="示例标签页" />

      {/* 受控模式 */}
      <Tabs items={items} activeKey={activeKey} onChange={setActiveKey} ariaLabel="受控标签页" />
    </div>
  );
}`,

  typewriter: `import { useState } from 'react';
import { Typewriter } from '@animal-island/react';

export default function App() {
  const [key, setKey] = useState(0);

  return (
    <>
      <Typewriter trigger={key}>你好，欢迎来到动物岛！</Typewriter>

      {/* 支持多行与内联样式 */}
      <Typewriter speed={40} trigger={key}>
        <div>第一行</div>
        <div style={{ color: 'orange' }}>第二行</div>
      </Typewriter>

      <button onClick={() => setKey((value) => value + 1)}>重新播放</button>
    </>
  );
}`,

  modal: `import { useState } from 'react';
import { Button, Modal } from '@animal-island/react';

export default function App() {
  const [open, setOpen] = useState(false);
  const close = () => setOpen(false);

  return (
    <div>
      <Button type="primary" onClick={() => setOpen(true)}>打开 Modal</Button>

      {/* 默认是手绘异形外观（variant="game"） */}
      <Modal open={open} onClose={close} onOk={close}>
        Modal 内容
      </Modal>

      {/* 常规矩形外观 */}
      <Modal variant="default" open={open} onClose={close}>
        常规弹窗
      </Modal>

      {/* 带标题 */}
      <Modal open={open} title="标题" onClose={close}>
        内容
      </Modal>

      {/* 自定义 Footer */}
      <Modal open={open} title="确认" footer={<Button>自定义按钮</Button>} onClose={close}>
        内容
      </Modal>

      {/* 无 Footer */}
      <Modal open={open} footer={null} onClose={close}>
        无底部按钮
      </Modal>

      {/* 关闭打字机效果 */}
      <Modal open={open} typewriter={false} onClose={close}>
        直接显示全部内容
      </Modal>

      {/* 自定义遮罩样式 */}
      <Modal open={open} maskStyle={{ background: 'rgba(0, 0, 0, 0.08)' }} onClose={close}>
        浅色遮罩
      </Modal>
    </div>
  );
}`,

  loading: `import { Loading } from '@animal-island/react';

export default function App() {
  return (
    <>
      {/* 全屏落雪：加载结束把 active 置 false，按 fadeDuration 淡出 */}
      <Loading active={loading} tip="正在收拾小岛…" />

      {/* 帆船 + 圆形扩散：内容已在下面铺好，靠扩散揭开 */}
      <Loading type="circle" active={loading} />

      {/* 延迟显示，避免加载过快时闪一下 */}
      <Loading active={loading} delay={200} fadeDuration={0.4} />
    </>
  );
}`,

  countdown: `import { Countdown } from '@animal-island/react';

const deadline = Date.now() + 1000 * 60 * 5;

export default function App() {
  return (
    <div>
      {/* 默认 HH:mm:ss */}
      <Countdown value={deadline} />

      {/* 带说明与尺寸 */}
      <Countdown value={deadline} prefix="限时" size="large" />

      {/* 支持天与任意字面量 */}
      <Countdown value={deadline} format="DD 天 HH:mm:ss" />

      {/* 60 秒转橙、10 秒转红；最后 10 秒抖动 */}
      <Countdown value={deadline} reminder shake bordered />

      {/* 自定义提醒规则：数组完全替换默认 */}
      <Countdown value={deadline} reminder={[{ seconds: 20, color: '#b77dee' }]} />
    </div>
  );
}`,

  'count-up': `import { CountUp } from '@animal-island/react';

export default function App() {
  return (
    <div>
      {/* 0 → 1280，2 秒缓动 */}
      <CountUp end={1280} isCounting />

      {/* 千分位与小数位 */}
      <CountUp end={1234.5} decimalPlaces={1} thousandsSeparator="," isCounting />

      {/* 前后缀与外观 */}
      <CountUp end={860} prefix="¥" suffix="元" variant="island" bordered isCounting />

      {/* 结束后庆祝，并带一张贴纸 */}
      <CountUp end={9999} celebrate={{ text: '新纪录！' }} isCounting />

      {/* 渲染函数：拿到 value 与 reset，完全接管数字 */}
      <CountUp end={42} isCounting>
        {({ value, reset }) => <button onClick={() => reset()}>{Math.round(value)} 分</button>}
      </CountUp>
    </div>
  );
}`,

  progress: `import { Progress } from '@animal-island/react';

export default function App() {
  return (
    <div>
      {/* 基础 */}
      <Progress percent={45} />

      {/* 尺寸 */}
      <Progress percent={50} size="small" />
      <Progress percent={50} size="large" />

      {/* 场景图填充（传 variant 时生效；不传为纯色） */}
      <Progress percent={50} variant="forest-grove" />

      {/* 自定义文案，例如 5/10 任务 */}
      <Progress percent={50} infoFormat={(percent) => \`\${Math.round(percent / 10)}/10\`} />

      {/* 预设配色：yellow / green / brown / pink，默认 mint */}
      <Progress percent={70} tone="yellow" />
      <Progress percent={70} tone="green" />
      <Progress percent={70} tone="brown" />
      <Progress percent={70} tone="pink" />

      {/* 自定义颜色 + 海浪；完成时保持原色 */}
      <Progress percent={45} color="#82d5bb" wave ariaLabel="薄荷色海浪进度" />

      {/* animated=false 让海浪静止（0% / 100% 本就会自动静止） */}
      <Progress percent={45} wave animated={false} ariaLabel="静态海浪进度" />

      {/* 关闭填充动画 / 隐藏文字 */}
      <Progress percent={60} duration={0} />
      <Progress percent={75} showInfo={false} />
    </div>
  );
}`,

  skeleton: `import { Skeleton } from '@animal-island/react';

export default function App() {
  return (
    <div>
      {/* 文字骨架 */}
      <Skeleton variant="text" width="100%" />

      {/* 圆形骨架 */}
      <Skeleton variant="circle" widthValue={56} />

      {/* 矩形骨架 */}
      <Skeleton variant="rect" widthValue={200} heightValue={120} />

      {/* 段落骨架 */}
      <Skeleton variant="paragraph" rows={4} />

      {/* 关闭流光 */}
      <Skeleton variant="text" active={false} width="60%" />
    </div>
  );
}`,

  'no-data': `import { Button, NoData } from '@animal-island/react';

export default function App() {
  return (
    <div>
      {/* 基础 */}
      <NoData />

      {/* 搜索场景：自定义文案与操作区 */}
      <NoData
        variant="search"
        description="试试其他名称，或清除条件查看全部岛屿。"
        extra={<Button>清除搜索</Button>}
      />

      {/* 大尺寸 + 边框 */}
      <NoData size="large" bordered description="大号带边框" />
    </div>
  );
}`,

  time: `import { Time } from '@animal-island/react';

export default function App() {
  return (
    <div>
      {/* 默认时钟卡片 */}
      <Time />

      {/* game HUD */}
      <Time variant="game" />

      {/* 中文日期 */}
      <Time locale="zh-cn" />

      {/* 自定义格式 */}
      <Time weekdayFormat="ddd" dateFormat="YYYY/MM/DD" />
    </div>
  );
}`,

  pagination: `import { useState } from 'react';
import { Pagination } from '@animal-island/react';

export default function App() {
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  return (
    <div>
      {/* 非受控 */}
      <Pagination total={85} defaultCurrent={4} />

      {/* 总条数 + 每页条数切换 */}
      <Pagination total={85} defaultCurrent={3} showTotal showSizeChanger pageSizeOptions={[10, 20, 50]} />

      {/* 受控 + 快速跳转 */}
      <Pagination
        total={500}
        current={page}
        pageSize={pageSize}
        showTotal
        showQuickJumper
        onChange={(next, size) => {
          setPage(next);
          setPageSize(size);
        }}
      />

      {/* 禁用 */}
      <Pagination total={85} defaultCurrent={4} disabled />
    </div>
  );
}`,

  carousel: `import { Carousel } from '@animal-island/react';

const items = [
  <div key="1" style={{ height: 180, background: '#e0f7f4' }}>第一张</div>,
  <div key="2" style={{ height: 180, background: '#ffe8e4' }}>第二张</div>,
  <div key="3" style={{ height: 180, background: '#ece7f8' }}>第三张</div>,
];

export default function App() {
  return (
    <div>
      {/* 自动播放，悬停暂停 */}
      <Carousel items={items} autoplay interval={3000} />

      {/* 不循环、隐藏箭头 */}
      <Carousel items={items} loop={false} showArrows={false} />
    </div>
  );
}`,

  table: `import { useState } from 'react';
import { Button, Table } from '@animal-island/react';

const columns = [
  { title: '岛民', dataIndex: 'name', width: 120 },
  { title: '年龄', dataIndex: 'age', width: 80, align: 'center' as const },
  { title: '岛屿', dataIndex: 'island' },
  {
    title: '爱好',
    dataIndex: 'hobby',
    render: (value: unknown) => <span style={{ color: '#129a8e' }}>{String(value)}</span>,
  },
];

const data = [
  { key: '1', name: 'Mochi', age: 26, island: '彩虹岛', hobby: '音乐' },
  { key: '2', name: 'Pudding', age: 24, island: '彩虹岛', hobby: '运动' },
  { key: '3', name: 'Cream', age: 28, island: '好评岛', hobby: '唱歌' },
];

export default function App() {
  const [loading, setLoading] = useState(false);

  return (
    <div>
      <Button
        onClick={() => {
          setLoading(true);
          setTimeout(() => setLoading(false), 2000);
        }}
      >
        模拟加载
      </Button>

      {/* 斑马纹 + 加载态 */}
      <Table columns={columns} dataSource={data} loading={loading} />

      {/* 客户端分页 */}
      <Table
        columns={columns}
        dataSource={data}
        pagination={{ defaultPageSize: 3, showTotal: true, showSizeChanger: true }}
      />
    </div>
  );
}`,

  image: `import { Image } from '@animal-island/react';

export default function App() {
  return (
    <div>
      {/* 点击预览 */}
      <Image src="/photo.png" alt="点击预览" width={330} height={200} preview />

      {/* 三种相框 */}
      <Image src="/photo.png" alt="默认" width={330} height={200} variant="default" />
      <Image src="/photo.png" alt="边框" width={330} height={200} variant="bordered" />
      <Image src="/photo.png" alt="邮票" width={210} height={154} variant="stamp" stampYear="2026" />

      {/* 底色与懒加载 */}
      <Image src="/photo.png" alt="蓝色相框" width={300} height={200} color="app-blue" lazy />

      {/* 加载失败 */}
      <Image src="/missing.png" alt="加载失败" width={210} height={210} />
    </div>
  );
}`,

  tooltip: `import { Tooltip } from '@animal-island/react';

export default function App() {
  return (
    <div>
      {/* 基础：悬停显示 */}
      <Tooltip title="这颗星球上最会吃的岛民">
        <span>悬停看看</span>
      </Tooltip>

      {/* 方位 */}
      <Tooltip title="底部提示" placement="bottom">
        <span>bottom</span>
      </Tooltip>
      <Tooltip title="右上方提示" placement="right-start">
        <span>right-start</span>
      </Tooltip>

      {/* 点击触发 */}
      <Tooltip title="点一下固定住" trigger="click">
        <span>click</span>
      </Tooltip>

      {/* island 变体 */}
      <Tooltip title="海风把消息吹来了" variant="island">
        <span>island</span>
      </Tooltip>
    </div>
  );
}`,

  drawer: `import { useState } from 'react';
import { Button, Drawer } from '@animal-island/react';

export default function App() {
  const [open, setOpen] = useState(false);

  return (
    <div>
      <Button type="primary" onClick={() => setOpen(true)}>
        打开抽屉
      </Button>

      <Drawer
        open={open}
        title="岛屿档案"
        placement="right"
        width={378}
        footer={<Button type="primary" onClick={() => setOpen(false)}>知道了</Button>}
        onClose={() => setOpen(false)}
      >
        <p>抽屉从右侧滑入，页面主体同时缩小，形成景深。</p>
      </Drawer>
    </div>
  );
}`,

  select: `import { Select } from '@animal-island/react';

const options = [
  { key: 'island', label: '彩虹岛' },
  { key: 'museum', label: '博物馆岛' },
  { key: 'music', label: '音乐岛' },
];

export default function App() {
  return (
    <div>
      {/* 非受控 + 搜索 */}
      <Select options={options} placeholder="选一座岛" showSearch />

      {/* 可清空 */}
      <Select options={options} defaultValue="museum" allowClear />

      {/* game 变体：贴触发区侧边弹出 */}
      <Select options={options} variant="game" defaultValue="music" />

      {/* 无匹配时自定义文案 */}
      <Select options={options} showSearch notFoundContent="没有这座岛" />

      {/* 禁用 */}
      <Select options={options} disabled placeholder="不可选" />
    </div>
  );
}`,

  'time-picker': `import { TimePicker } from '@animal-island/react';

export default function App() {
  return (
    <div>
      {/* 非受控 */}
      <TimePicker defaultValue="09:30:00" />

      {/* 只有时 / 分两列 */}
      <TimePicker format="HH:mm" placeholder="选个时刻" />

      {/* 步进 + 可清空 */}
      <TimePicker hourStep={6} minuteStep={15} allowClear defaultValue="12:00:00" />

      {/* 校验状态与尺寸 */}
      <TimePicker size="small" status="error" defaultValue="25:00:00" />

      {/* 禁用 */}
      <TimePicker disabled placeholder="不可选" />
    </div>
  );
}`,

  notification: `import { Notification } from '@animal-island/react';

export default function App() {
  return (
    <div>
      <button type="button" onClick={() => Notification.success({ message: '保存成功' })}>
        成功
      </button>
      <button
        type="button"
        onClick={() =>
          Notification.error({
            message: '上传失败',
            description: '网络中断，请稍后重试。',
            duration: 0,
          })
        }
      >
        失败（不自动关闭）
      </button>
      <button
        type="button"
        onClick={() =>
          Notification.warning({ message: '库存不足', position: 'bottomRight' })
        }
      >
        右下角
      </button>
      <button type="button" onClick={() => Notification.destroy()}>
        清空
      </button>
    </div>
  );
}`,

  'date-picker': `import { useState } from 'react';
import { DatePicker } from '@animal-island/react';

export default function App() {
  const [date, setDate] = useState<string | [string, string] | null>('2026-06-15');

  return (
    <div>
      {/* 单个日期 */}
      <DatePicker defaultValue="2026-06-15" onChange={setDate} />

      {/* 范围：双月面板，点两次选起止 */}
      <DatePicker range defaultValue={['2026-06-10', '2026-06-20']} />

      {/* 月份粒度 */}
      <DatePicker picker="month" defaultValue="2026-06" />

      {/* 清空与禁用 */}
      <DatePicker allowClear defaultValue="2026-06-15" />
      <DatePicker disabled placeholder="不可选" />
    </div>
  );
}`,

  calendar: `import { Calendar } from '@animal-island/react';

const events = [
  { title: '早市', start: '2026-06-03' },
  { title: '出海', start: '2026-06-03', end: '2026-06-05', color: 'amber' },
];

export default function App() {
  return (
    <Calendar
      defaultValue="2026-06-15"
      events={events}
      draggableEvents
      onEventCreate={(start, end) => console.log(start, end)}
      onChange={(date) => console.log(date)}
    />
  );
}`,

  upload: `import { Upload } from '@animal-island/react';

export default function App() {
  return (
    <div>
      {/* 点击上传，交给 action 用 XHR 提交 */}
      <Upload action="/api/upload" onChange={(info) => console.log(info.fileList)} />

      {/* 拖拽 + 多选 + 上限 */}
      <Upload drag multiple maxCount={3} tip="最多 3 个文件" />

      {/* 拖拽区换成图片卡片 */}
      <Upload listType="picture-card" accept="image/*" />

      {/* 自定义上传：接管进度与结果 */}
      <Upload
        customRequest={({ file, onProgress, onSuccess }) => {
          onProgress(50);
          onSuccess({ url: 'https://example.com/' + file.name });
        }}
      />
    </div>
  );
}`,
  form: `import { Button, Form, FormItem, Input } from '@animal-island/react';

export default function App() {
  return (
    <Form
      requiredMark
      labelCol={{ span: 6 }}
      wrapperCol={{ span: 14 }}
      onFinish={(values) => console.log(values)}
    >
      <FormItem name="username" label="用户名" rules={[{ required: true }]}>
        {(field) => (
          <Input
            id={field.id}
            value={String(field.value ?? '')}
            status={field.status === 'error' ? 'error' : undefined}
            onChange={field.onChange}
          />
        )}
      </FormItem>

      <FormItem
        name="age"
        label="年龄"
        rules={[{ type: 'number', min: 18, message: '需年满 18 岁' }]}
      >
        {(field) => (
          <Input
            id={field.id}
            value={String(field.value ?? '')}
            status={field.status === 'error' ? 'error' : undefined}
            onChange={field.onChange}
          />
        )}
      </FormItem>

      <FormItem wrapperCol={{ offset: 6, span: 14 }}>
        <Button type="primary" htmlType="submit">提交</Button>
      </FormItem>
    </Form>
  );
}`,
  chart: `import { Chart } from '@animal-island/react';

const months = ['一月', '二月', '三月', '四月'];

export default function App() {
  return (
    <div>
      {/* 柱状图：分类 + 单系列 */}
      <Chart
        series={[{ name: '访问量', data: [120, 200, 150, 280] }]}
        categories={months}
        title="月度访问"
      />

      {/* 折线 + 多系列：悬停按分类聚合 */}
      <Chart
        type="line"
        series={[
          { name: '访问量', data: [120, 200, 150, 280] },
          { name: '下单量', data: [40, 90, 70, 130] },
        ]}
        categories={months}
      />

      {/* 饼图：图例按数据项 */}
      <Chart
        type="pie"
        series={[
          {
            name: '占比',
            data: [
              { name: '苹果', value: 38 },
              { name: '梨', value: 24 },
              { name: '桃', value: 38 },
            ],
          },
        ]}
      />
    </div>
  );
}`,
};
