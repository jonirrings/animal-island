/**
 * 「使用示例」的 Vue 版本。
 *
 * 写成单文件组件（SFC）而不是 h() 渲染函数 —— 文档是给使用者看的，
 * Vue 读者期望看到 <script setup> + <template>。
 *
 * 事件走 emit：Vue 包里受控回调是 `@change` / `@close` / `@ok` / `@expanded-change`
 * 这样的 kebab-case 事件，与 React 的 onXxx prop 不同。Modal 的 open 与 Collapse
 * 的 expanded 支持 v-model。
 */

export const vue = {
  title: `<script setup lang="ts">
import { Title } from '@animal-island/vue';
</script>

<template>
  <Title>飘带标题</Title>
  <Title size="small">小标题</Title>
  <Title size="large" color="app-pink">大号粉色</Title>
  <Title color="purple">紫色标题</Title>
  <Title variant="layer" color="app-yellow">双层纸</Title>
  <Title variant="tab" color="lime-green">折角便签</Title>
</template>`,

  button: `<script setup lang="ts">
import { h } from 'vue';
import { Button } from '@animal-island/vue';
import { SearchIcon } from '@animal-island/vue-icons';
</script>

<template>
  <!-- 类型 -->
  <Button type="primary">Primary</Button>
  <Button>Default</Button>
  <Button type="dashed">Dashed</Button>
  <Button type="text">Text</Button>
  <Button type="link">Link</Button>

  <!-- 状态 -->
  <Button type="primary" danger>Danger</Button>
  <Button type="primary" ghost>Ghost</Button>
  <Button type="primary" loading>Loading</Button>
  <Button disabled>Disabled</Button>

  <!-- 尺寸与块级 -->
  <Button type="primary" size="large">Large</Button>
  <Button type="primary" size="small">Small</Button>
  <Button type="primary" block>Block</Button>

  <!-- 图标：icon 是 prop，传渲染好的 VNode -->
  <Button type="primary" :icon="h(SearchIcon, { size: 16 })">搜索</Button>
</template>`,

  divider: `<script setup lang="ts">
import { h } from 'vue';
import { Divider } from '@animal-island/vue';
import { FishIcon, StarIcon } from '@animal-island/vue-icons';
</script>

<template>
  <Divider type="dashed-brown" />
  <Divider type="thin" />
  <Divider type="hairline" />
  <Divider type="wave-yellow" />
  <Divider type="squiggle" />
  <Divider type="ocean-wave" />

  <!-- 单图标相连：图标 + 居中短连接线循环铺满 -->
  <Divider :icon="h(FishIcon, { size: 24 })" />
  <Divider :icon="h(StarIcon, { size: 24 })" :icon-gap="16" />
</template>`,

  tag: `<script setup lang="ts">
import { ref } from 'vue';
import { Tag, type TagColor } from '@animal-island/vue';

const items = ref<{ name: string; color: TagColor }[]>([
  { name: 'Apple', color: 'app-pink' },
  { name: 'Blueberry', color: 'app-blue' },
]);

function remove(name: string) {
  items.value = items.value.filter((item) => item.name !== name);
}
</script>

<template>
  <div style="display: flex; gap: 8px; flex-wrap: wrap">
    <!-- 颜色 -->
    <Tag>default</Tag>
    <Tag color="app-pink">app-pink</Tag>
    <Tag color="app-blue">app-blue</Tag>
    <Tag color="app-teal">app-teal</Tag>

    <!-- 变体 -->
    <Tag variant="outlined" color="purple">outlined</Tag>
    <Tag variant="dashed" color="app-orange">dashed</Tag>
    <Tag variant="soft" color="app-teal">soft</Tag>

    <!-- 尺寸 -->
    <Tag size="small">small</Tag>
    <Tag size="medium">medium</Tag>
    <Tag size="large">large</Tag>

    <!-- 可关闭 -->
    <Tag
      v-for="item in items"
      :key="item.name"
      :color="item.color"
      closable
      @close="remove(item.name)"
    >
      {{ item.name }}
    </Tag>

    <!-- 可点击与禁用 -->
    <Tag color="app-blue" @click="() => console.log('clicked')">可点击</Tag>
    <Tag disabled>disabled</Tag>
  </div>
</template>`,

  cursor: `<script setup lang="ts">
import { Cursor } from '@animal-island/vue';
</script>

<template>
  <!-- 默认：手指箭头，forceAll 默认 true，覆盖所有后代 -->
  <Cursor>
    <div>鼠标移入此区域将显示自定义光标</div>
  </Cursor>

  <!-- type="raindrop"：雨滴光标 -->
  <Cursor type="raindrop">
    <div>鼠标移入此区域将显示雨滴光标</div>
  </Cursor>

  <!-- :force-all="false"：保留交互语义 -->
  <Cursor :force-all="false">
    <a href="#">链接保留 pointer</a>
    <button>按钮保留 pointer</button>
    <input type="text" placeholder="输入框保留 text" />
  </Cursor>
</template>`,

  scrollbar: `<script setup lang="ts">
import { Scrollbar } from '@animal-island/vue';

const items = Array.from({ length: 24 }, (_, index) => \`第 \${index + 1} 行\`);
</script>

<template>
  <!-- 纵向滚动 -->
  <Scrollbar :height="220">
    <div v-for="item in items" :key="item">{{ item }}</div>
  </Scrollbar>

  <!-- 显示轨道 -->
  <Scrollbar :height="150" show-track>
    <div v-for="item in items" :key="item">{{ item }}</div>
  </Scrollbar>

  <!-- 自定义滑块 -->
  <Scrollbar :height="150" thumb-color="var(--animal-primary-color)" :thumb-size="10">
    <div v-for="item in items" :key="item">{{ item }}</div>
  </Scrollbar>
</template>`,

  'code-block': `<script setup lang="ts">
import { CodeBlock } from '@animal-island/vue';

const code = "export const greeting = 'hello, island';";
</script>

<template>
  <!-- 默认带复制按钮 -->
  <CodeBlock :code="code" />

  <!-- 关闭复制按钮 -->
  <CodeBlock :code="code" :copyable="false" />
</template>`,

  background: `<script setup lang="ts">
import { Background } from '@animal-island/vue';
</script>

<template>
  <!-- 奶油色波点壁纸（默认） -->
  <Background :style="{ height: '200px' }" />

  <!-- 网格、深绿波点、彩色针糖 -->
  <Background type="grid" :style="{ height: '200px' }" />
  <Background type="dots-dark-green" :style="{ height: '200px' }" />
  <Background type="sprinkles" :style="{ height: '200px' }" />

  <!-- 场景背景图（cover 铺满，图片走 CSS 变量） -->
  <Background type="sweet-corner" :style="{ height: '200px' }" />
  <Background type="coffee-break" :style="{ height: '200px' }" />

  <!-- 作为内容区块的背景容器 -->
  <Background type="sprinkles" :style="{ minHeight: '200px', padding: '24px' }">
    <p>内容渲染在图案背景之上</p>
  </Background>
</template>`,

  footer: `<script setup lang="ts">
import { Footer } from '@animal-island/vue';
</script>

<template>
  <!-- © 2026 All Rights Reserved. -->
  <Footer />

  <!-- 自定义文案 -->
  <Footer text="Acme Ltd." />

  <!-- 自定义年份 -->
  <Footer text="Acme" :year="2020" />
</template>`,

  'back-top': `<script setup lang="ts">
import { ref } from 'vue';
import { BackTop } from '@animal-island/vue';

const box = ref<HTMLElement | null>(null);
</script>

<template>
  <div ref="box" style="height: 320px; overflow: auto">
    <div style="height: 1200px">向下滚动 400px 后右下角出现火箭</div>

    <!-- 页面级：监听 window 滚动 -->
    <BackTop :visibility-height="400" />

    <!-- 自定义动画时长 -->
    <BackTop :duration="800" />

    <!-- 容器内滚动：传一个返回滚动容器的函数 -->
    <BackTop :target="() => box!" :visibility-height="200" />
  </div>
</template>`,

  input: `<script setup lang="ts">
import { ref } from 'vue';
import { Input } from '@animal-island/vue';
import { LocationIcon } from '@animal-island/vue-icons';

const value = ref('');
</script>

<template>
  <!-- 基础 -->
  <Input placeholder="Basic input" />

  <!-- 受控 + 清除按钮 -->
  <Input
    placeholder="With clear"
    allow-clear
    :value="value"
    @change="(next) => (value = next)"
  />

  <!-- 前后缀 -->
  <Input placeholder="Prefix">
    <template #prefix><LocationIcon :size="20" /></template>
  </Input>
  <Input placeholder="Suffix">
    <template #suffix>⏎</template>
  </Input>

  <!-- 尺寸 -->
  <Input placeholder="Small" size="small" />
  <Input placeholder="Large" size="large" />

  <!-- 校验状态 -->
  <Input placeholder="Error" status="error" />
  <Input placeholder="Warning" status="warning" />

  <!-- 阴影 -->
  <Input placeholder="With shadow" shadow />
</template>`,

  switch: `<script setup lang="ts">
import { ref } from 'vue';
import { Switch } from '@animal-island/vue';

const checked = ref(false);
</script>

<template>
  <!-- 受控模式 -->
  <Switch :checked="checked" @change="(next) => (checked = next)" />

  <!-- 自定义两侧文案 -->
  <Switch default-checked checked-children="开" un-checked-children="关" />

  <!-- 小尺寸与加载态 -->
  <Switch size="small" default-checked />
  <Switch default-checked loading />
</template>`,

  checkbox: `<script setup lang="ts">
import { ref } from 'vue';
import { Checkbox } from '@animal-island/vue';

const options = [
  { label: '海滩', value: 'beach' },
  { label: '森林', value: 'forest' },
  { label: '花园', value: 'garden' },
];

const values = ref<(string | number)[]>(['beach']);
</script>

<template>
  <!-- 非受控 -->
  <Checkbox :options="options" :default-value="['beach']" />

  <!-- 受控 -->
  <Checkbox :options="options" :value="values" @change="(next) => (values = next)" />

  <!-- 垂直排列 -->
  <Checkbox :options="options" direction="vertical" />

  <!-- 整体禁用 -->
  <Checkbox :options="options" disabled />
</template>`,

  radio: `<script setup lang="ts">
import { ref } from 'vue';
import { Radio } from '@animal-island/vue';

const options = [
  { label: '春天', value: 'spring' },
  { label: '夏天', value: 'summer' },
  { label: '秋天', value: 'autumn' },
  { label: '冬天', value: 'winter' },
];

const value = ref<string | number>('spring');
</script>

<template>
  <!-- 非受控 -->
  <Radio :options="options" default-value="spring" />

  <!-- 受控 -->
  <Radio :options="options" :value="value" @change="(next) => (value = next)" />

  <!-- 垂直排列 -->
  <Radio :options="options" direction="vertical" />
</template>`,

  rate: `<script setup lang="ts">
import { ref } from 'vue';
import { Rate } from '@animal-island/vue';

const score = ref(3);
</script>

<template>
  <!-- 受控 -->
  <Rate :value="score" @change="(next) => (score = next)" />

  <!-- 非受控 + 尺寸 -->
  <Rate :default-value="4" size="large" />

  <!-- 自定义星星数量 -->
  <Rate :count="10" :default-value="7" />

  <!-- 只读展示 -->
  <Rate :default-value="5" readonly size="small" />
</template>`,

  avatar: `<script setup lang="ts">
import { Avatar } from '@animal-island/vue';
import { UserIcon } from '@animal-island/vue-icons';
</script>

<template>
  <!-- 文字头像 -->
  <Avatar>岛</Avatar>

  <!-- 图标头像 -->
  <Avatar>
    <UserIcon />
  </Avatar>

  <!-- 图片头像，加载失败会回退到图标 -->
  <Avatar src="/photo.png" alt="岛屿风景" />

  <!-- 尺寸与形状 -->
  <Avatar :size="64">64</Avatar>
  <Avatar shape="square">方</Avatar>
</template>`,

  'avatar-group': `<script setup lang="ts">
import { Avatar, AvatarGroup } from '@animal-island/vue';
</script>

<template>
  <AvatarGroup :max-count="3">
    <Avatar src="/a.png" alt="A" />
    <Avatar src="/b.png" alt="B" />
    <Avatar>C</Avatar>
    <Avatar>D</Avatar>
    <Avatar>E</Avatar>
  </AvatarGroup>
</template>`,

  badge: `<script setup lang="ts">
import { Avatar, Badge } from '@animal-island/vue';
import { BellIcon } from '@animal-island/vue-icons';
</script>

<template>
  <div style="display: flex; gap: 28px; align-items: center">
    <!-- 包裹图标 / 头像 -->
    <Badge :count="5">
      <Avatar shape="square" size="large">
        <BellIcon :size="24" />
      </Avatar>
    </Badge>

    <!-- 0 默认隐藏，show-zero 强制展示 -->
    <Badge :count="0" show-zero>
      <Avatar shape="square" size="large">零</Avatar>
    </Badge>

    <!-- 封顶数字：100 → 「99+」 -->
    <Badge :count="100" :overflow-count="99">
      <Avatar shape="square" size="large">100</Avatar>
    </Badge>

    <!-- 小红点 -->
    <Badge dot>
      <Avatar shape="square" size="large">
        <BellIcon :size="24" />
      </Avatar>
    </Badge>

    <!-- 独立使用：不包裹任何元素 -->
    <Badge :count="25" color="app-teal" />

    <!-- 尺寸 -->
    <Badge :count="5" size="small" color="app-blue">
      <Avatar shape="square" size="large">S</Avatar>
    </Badge>
  </div>
</template>`,

  card: `<script setup lang="ts">
import { Card } from '@animal-island/vue';
</script>

<template>
  <!-- 基础卡片 -->
  <Card :style="{ width: '260px' }">基础卡片</Card>

  <!-- 虚线卡片 -->
  <Card type="dashed" :style="{ width: '260px' }">虚线卡片</Card>

  <!-- 颜色变体 -->
  <Card color="app-blue">蓝色卡片</Card>
  <Card color="warm-peach-pink">暖桃粉卡片</Card>

  <!-- 花纹 -->
  <Card pattern="default">默认花纹卡片</Card>

  <!-- hover 需要显式开启 -->
  <Card hoverable :style="{ width: '260px' }">鼠标移上来看看</Card>
</template>`,

  collapse: `<script setup lang="ts">
import { h } from 'vue';
import { Collapse } from '@animal-island/vue';
</script>

<template>
  <!-- 基础用法：answer 是 prop，传 VNode -->
  <Collapse question="问题" :answer="h('p', '回答内容')" />

  <!-- 默认展开 -->
  <Collapse question="默认展开" :answer="h('p', '答案')" default-expanded />

  <!-- 禁用状态 -->
  <Collapse question="禁用" :answer="h('p', '答案')" disabled />
</template>`,

  tabs: `<script setup lang="ts">
import { ref } from 'vue';
import { Tabs } from '@animal-island/vue';

const items = [
  { key: 'tab1', label: '标签一', children: '内容一' },
  { key: 'tab2', label: '标签二', children: '内容二' },
  { key: 'tab3', label: '标签三', children: '内容三' },
];

const activeKey = ref('tab1');
</script>

<template>
  <!-- 非受控模式 -->
  <Tabs :items="items" default-active-key="tab1" aria-label="示例标签页" />

  <!-- 受控模式 -->
  <Tabs
    :items="items"
    :active-key="activeKey"
    aria-label="受控标签页"
    @change="(key) => (activeKey = key)"
  />
</template>`,

  typewriter: `<script setup lang="ts">
import { ref } from 'vue';
import { Typewriter } from '@animal-island/vue';

const trigger = ref(0);
</script>

<template>
  <Typewriter :trigger="trigger">你好，欢迎来到动物岛！</Typewriter>

  <!-- 支持多行与内联样式 -->
  <Typewriter :speed="40" :trigger="trigger">
    <div>第一行</div>
    <div style="color: orange">第二行</div>
  </Typewriter>

  <button @click="trigger++">重新播放</button>
</template>`,

  modal: `<script setup lang="ts">
import { ref } from 'vue';
import { Button, Modal } from '@animal-island/vue';

const open = ref(false);
const close = () => (open.value = false);
</script>

<template>
  <Button type="primary" @click="open = true">打开 Modal</Button>

  <!-- 默认是手绘异形外观（variant="game"），v-model:open 绑定开合 -->
  <Modal v-model:open="open" @ok="close">
    Modal 内容
  </Modal>

  <!-- 常规矩形外观 -->
  <Modal variant="default" :open="open" @close="close">常规弹窗</Modal>

  <!-- 带标题 -->
  <Modal :open="open" title="标题" @close="close">内容</Modal>

  <!-- 自定义 Footer -->
  <Modal :open="open" title="确认" @close="close">
    内容
    <template #footer><Button>自定义按钮</Button></template>
  </Modal>

  <!-- 无 Footer -->
  <Modal :open="open" :footer="null" @close="close">无底部按钮</Modal>

  <!-- 关闭打字机效果 -->
  <Modal :open="open" :typewriter="false" @close="close">直接显示全部内容</Modal>

  <!-- 自定义遮罩样式 -->
  <Modal :open="open" :mask-style="{ background: 'rgba(0, 0, 0, 0.08)' }" @close="close">
    浅色遮罩
  </Modal>
</template>`,

  loading: `<script setup lang="ts">
import { Loading } from '@animal-island/vue';

const loading = ref(true);
</script>

<template>
  <!-- 全屏落雪：加载结束把 active 置 false，按 fadeDuration 淡出 -->
  <Loading :active="loading" tip="正在收拾小岛…" />

  <!-- 帆船 + 圆形扩散：内容已在下面铺好，靠扩散揭开 -->
  <Loading type="circle" :active="loading" />

  <!-- 延迟显示，避免加载过快时闪一下 -->
  <Loading :active="loading" :delay="200" :fade-duration="0.4" />
</template>`,

  countdown: `<script setup lang="ts">
import { Countdown } from '@animal-island/vue';

const deadline = Date.now() + 1000 * 60 * 5;
</script>

<template>
  <!-- 默认 HH:mm:ss -->
  <Countdown :value="deadline" />

  <!-- 带说明与尺寸 -->
  <Countdown :value="deadline" prefix="限时" size="large" />

  <!-- 支持天与任意字面量 -->
  <Countdown :value="deadline" format="DD 天 HH:mm:ss" />

  <!-- 60 秒转橙、10 秒转红；最后 10 秒抖动 -->
  <Countdown :value="deadline" reminder shake bordered />

  <!-- 自定义提醒规则：数组完全替换默认 -->
  <Countdown :value="deadline" :reminder="[{ seconds: 20, color: '#b77dee' }]" />
</template>`,

  'count-up': `<script setup lang="ts">
import { CountUp } from '@animal-island/vue';
</script>

<template>
  <!-- 0 → 1280，2 秒缓动 -->
  <CountUp :end="1280" is-counting />

  <!-- 千分位与小数位 -->
  <CountUp :end="1234.5" :decimal-places="1" thousands-separator="," is-counting />

  <!-- 前后缀与外观 -->
  <CountUp :end="860" prefix="¥" suffix="元" variant="island" bordered is-counting />

  <!-- 结束后庆祝，并带一张贴纸 -->
  <CountUp :end="9999" :celebrate="{ text: '新纪录！' }" is-counting />

  <!-- 作用域插槽：拿到 value 与 reset，完全接管数字 -->
  <CountUp :end="42" is-counting v-slot="{ value, reset }">
    <button type="button" @click="reset()">{{ Math.round(value) }} 分</button>
  </CountUp>
</template>`,

  progress: `<script setup lang="ts">
import { Progress } from '@animal-island/vue';
</script>

<template>
  <!-- 基础 -->
  <Progress :percent="45" />

  <!-- 尺寸 -->
  <Progress :percent="50" size="small" />
  <Progress :percent="50" size="large" />

  <!-- 场景图填充（传 variant 时生效；不传为纯色） -->
  <Progress :percent="50" variant="forest-grove" />

  <!-- 自定义文案，例如 5/10 任务 -->
  <Progress :percent="50" :info-format="(percent) => \`\${Math.round(percent / 10)}/10\`" />

  <!-- 预设配色：yellow / green / brown / pink，默认 mint -->
  <Progress :percent="70" tone="yellow" />
  <Progress :percent="70" tone="green" />
  <Progress :percent="70" tone="brown" />
  <Progress :percent="70" tone="pink" />

  <!-- 自定义颜色 + 海浪；完成时保持原色 -->
  <Progress :percent="45" color="#82d5bb" wave aria-label="薄荷色海浪进度" />

  <!-- :animated="false" 让海浪静止（0% / 100% 本就会自动静止） -->
  <Progress :percent="45" wave :animated="false" aria-label="静态海浪进度" />

  <!-- 关闭填充动画 / 隐藏文字 -->
  <Progress :percent="60" :duration="0" />
  <Progress :percent="75" :show-info="false" />
</template>`,

  skeleton: `<script setup lang="ts">
import { Skeleton } from '@animal-island/vue';
</script>

<template>
  <!-- 文字骨架 -->
  <Skeleton variant="text" width="100%" />

  <!-- 圆形骨架 -->
  <Skeleton variant="circle" :width-value="56" />

  <!-- 矩形骨架 -->
  <Skeleton variant="rect" :width-value="200" :height-value="120" />

  <!-- 段落骨架 -->
  <Skeleton variant="paragraph" :rows="4" />

  <!-- 关闭流光 -->
  <Skeleton variant="text" :active="false" width="60%" />
</template>`,

  'no-data': `<script setup lang="ts">
import { Button, NoData } from '@animal-island/vue';
</script>

<template>
  <!-- 基础 -->
  <NoData />

  <!-- 搜索场景：自定义文案与操作区 -->
  <NoData variant="search" description="试试其他名称，或清除条件查看全部岛屿。">
    <Button>清除搜索</Button>
  </NoData>

  <!-- 大尺寸 + 边框 -->
  <NoData size="large" bordered description="大号带边框" />
</template>`,

  time: `<script setup lang="ts">
import { Time } from '@animal-island/vue';
</script>

<template>
  <!-- 默认时钟卡片 -->
  <Time />

  <!-- game HUD -->
  <Time variant="game" />

  <!-- 中文日期 -->
  <Time locale="zh-cn" />

  <!-- 自定义格式 -->
  <Time weekday-format="ddd" date-format="YYYY/MM/DD" />
</template>`,

  pagination: `<script setup lang="ts">
import { ref } from 'vue';
import { Pagination } from '@animal-island/vue';

const page = ref(1);
const pageSize = ref(10);
</script>

<template>
  <!-- 非受控 -->
  <Pagination :total="85" :default-current="4" />

  <!-- 总条数 + 每页条数切换 -->
  <Pagination
    :total="85"
    :default-current="3"
    show-total
    show-size-changer
    :page-size-options="[10, 20, 50]"
  />

  <!-- 受控 + 快速跳转 -->
  <Pagination
    v-model:current="page"
    v-model:page-size="pageSize"
    :total="500"
    show-total
    show-quick-jumper
  />

  <!-- 禁用 -->
  <Pagination :total="85" :default-current="4" disabled />
</template>`,

  carousel: `<script setup lang="ts">
import { h } from 'vue';
import { Carousel } from '@animal-island/vue';

const items = [
  h('div', { style: 'height:180px;background:#e0f7f4' }, '第一张'),
  h('div', { style: 'height:180px;background:#ffe8e4' }, '第二张'),
  h('div', { style: 'height:180px;background:#ece7f8' }, '第三张'),
];
</script>

<template>
  <!-- 自动播放，悬停暂停 -->
  <Carousel :items="items" autoplay :interval="3000" />

  <!-- 不循环、隐藏箭头 -->
  <Carousel :items="items" :loop="false" :show-arrows="false" />
</template>`,

  table: `<script setup lang="ts">
import { h, ref } from 'vue';
import { Button, Table } from '@animal-island/vue';

const columns = [
  { title: '岛民', dataIndex: 'name', width: 120 },
  { title: '年龄', dataIndex: 'age', width: 80, align: 'center' },
  { title: '岛屿', dataIndex: 'island' },
  {
    title: '爱好',
    dataIndex: 'hobby',
    render: (value: unknown) => h('span', { style: 'color:#129a8e' }, String(value)),
  },
];

const data = [
  { key: '1', name: 'Mochi', age: 26, island: '彩虹岛', hobby: '音乐' },
  { key: '2', name: 'Pudding', age: 24, island: '彩虹岛', hobby: '运动' },
  { key: '3', name: 'Cream', age: 28, island: '好评岛', hobby: '唱歌' },
];

const loading = ref(false);
const simulateLoading = () => {
  loading.value = true;
  setTimeout(() => (loading.value = false), 2000);
};
</script>

<template>
  <Button @click="simulateLoading">模拟加载</Button>

  <!-- 斑马纹 + 加载态 -->
  <Table :columns="columns" :data-source="data" :loading="loading" />

  <!-- 客户端分页 -->
  <Table
    :columns="columns"
    :data-source="data"
    :pagination="{ defaultPageSize: 3, showTotal: true, showSizeChanger: true }"
  />
</template>`,

  image: `<script setup lang="ts">
import { Image } from '@animal-island/vue';
</script>

<template>
  <!-- 点击预览 -->
  <Image src="/photo.png" alt="点击预览" :width="330" :height="200" preview />

  <!-- 三种相框 -->
  <Image src="/photo.png" alt="默认" :width="330" :height="200" variant="default" />
  <Image src="/photo.png" alt="边框" :width="330" :height="200" variant="bordered" />
  <Image src="/photo.png" alt="邮票" :width="210" :height="154" variant="stamp" stamp-year="2026" />

  <!-- 底色与懒加载 -->
  <Image src="/photo.png" alt="蓝色相框" :width="300" :height="200" color="app-blue" lazy />

  <!-- 加载失败 -->
  <Image src="/missing.png" alt="加载失败" :width="210" :height="210" />
</template>`,

  tooltip: `<script setup lang="ts">
import { Tooltip } from '@animal-island/vue';
</script>

<template>
  <!-- 基础：悬停显示 -->
  <Tooltip title="这颗星球上最会吃的岛民">
    <span>悬停看看</span>
  </Tooltip>

  <!-- 方位 -->
  <Tooltip title="底部提示" placement="bottom">
    <span>bottom</span>
  </Tooltip>
  <Tooltip title="右上方提示" placement="right-start">
    <span>right-start</span>
  </Tooltip>

  <!-- 点击触发 -->
  <Tooltip title="点一下固定住" trigger="click">
    <span>click</span>
  </Tooltip>

  <!-- island 变体 -->
  <Tooltip title="海风把消息吹来了" variant="island">
    <span>island</span>
  </Tooltip>
</template>`,

  drawer: `<script setup lang="ts">
import { ref } from 'vue';
import { Button, Drawer } from '@animal-island/vue';

const open = ref(false);
</script>

<template>
  <Button type="primary" @click="open = true">打开抽屉</Button>

  <Drawer
    v-model:open="open"
    title="岛屿档案"
    placement="right"
    :width="378"
    @close="open = false"
  >
    <p>抽屉从右侧滑入，页面主体同时缩小，形成景深。</p>
    <template #footer>
      <Button type="primary" @click="open = false">知道了</Button>
    </template>
  </Drawer>
</template>`,

  select: `<script setup lang="ts">
import { ref } from 'vue';
import { Select } from '@animal-island/vue';

const options = [
  { key: 'island', label: '彩虹岛' },
  { key: 'museum', label: '博物馆岛' },
  { key: 'music', label: '音乐岛' },
];

const value = ref('museum');
</script>

<template>
  <!-- 非受控 + 搜索 -->
  <Select :options="options" placeholder="选一座岛" show-search />

  <!-- 可清空 -->
  <Select :options="options" default-value="museum" allow-clear />

  <!-- 受控 -->
  <Select v-model:value="value" :options="options" />

  <!-- game 变体 -->
  <Select :options="options" variant="game" default-value="music" />

  <!-- 禁用 -->
  <Select :options="options" disabled placeholder="不可选" />
</template>`,

  'time-picker': `<script setup lang="ts">
import { ref } from 'vue';
import { TimePicker } from '@animal-island/vue';

const time = ref('09:30:00');
</script>

<template>
  <!-- 非受控 -->
  <TimePicker default-value="09:30:00" />

  <!-- 只有时 / 分两列 -->
  <TimePicker format="HH:mm" placeholder="选个时刻" />

  <!-- 受控 -->
  <TimePicker v-model:value="time" />

  <!-- 步进 + 可清空 -->
  <TimePicker :hour-step="6" :minute-step="15" allow-clear default-value="12:00:00" />

  <!-- 禁用 -->
  <TimePicker disabled placeholder="不可选" />
</template>`,

  notification: `<script setup lang="ts">
import { Notification } from '@animal-island/vue';

const ok = () => Notification.success({ message: '保存成功' });
const fail = () =>
  Notification.error({
    message: '上传失败',
    description: '网络中断，请稍后重试。',
    duration: 0,
  });
const corner = () =>
  Notification.warning({ message: '库存不足', position: 'bottomRight' });
</script>

<template>
  <button type="button" @click="ok">成功</button>
  <button type="button" @click="fail">失败（不自动关闭）</button>
  <button type="button" @click="corner">右下角</button>
  <button type="button" @click="Notification.destroy()">清空</button>
</template>`,

  'date-picker': `<script setup lang="ts">
import { ref } from 'vue';
import { DatePicker } from '@animal-island/vue';

const date = ref<string | [string, string] | null>('2026-06-15');
</script>

<template>
  <DatePicker v-model="date" />
  <DatePicker range :default-value="['2026-06-10', '2026-06-20']" />
  <DatePicker picker="month" default-value="2026-06" />
  <DatePicker allow-clear default-value="2026-06-15" />
  <DatePicker disabled placeholder="不可选" />
</template>`,

  calendar: `<script setup lang="ts">
import { Calendar, type CalendarEvent } from '@animal-island/vue';

const events: CalendarEvent[] = [
  { title: '早市', start: '2026-06-03' },
  { title: '出海', start: '2026-06-03', end: '2026-06-05', color: 'amber' },
];
</script>

<template>
  <Calendar
    default-value="2026-06-15"
    :events="events"
    draggable-events
    @event-create="(start, end) => console.log(start, end)"
    @change="(date) => console.log(date)"
  />
</template>`,

  upload: `<script setup lang="ts">
import { Upload } from '@animal-island/vue';
</script>

<template>
  <Upload action="/api/upload" @change="(info) => console.log(info.fileList)" />
  <Upload drag multiple :max-count="3" tip="最多 3 个文件" />
  <Upload list-type="picture-card" accept="image/*" />
</template>`,
  form: `import { Button, Form, FormItem, Input } from '@animal-island/vue';
import { h } from 'vue';

export default {
  setup() {
    return () =>
      h(
        Form,
        {
          requiredMark: true,
          labelCol: { span: 6 },
          wrapperCol: { span: 14 },
          onFinish: (values) => console.log(values),
        },
        {
          default: () => [
            h(
              FormItem,
              { name: 'username', label: '用户名', rules: [{ required: true }] },
              {
                // 插槽交给字段对象：值的读写都走 field.onChange
                // Vue 的 Input 受控值走 modelValue（v-model），不是 value
                default: (field) =>
                  h(Input, {
                    id: field.id,
                    modelValue: String(field.value ?? ''),
                    'onUpdate:modelValue': (value: string | undefined) => field.onChange(value),
                    status: field.status === 'error' ? 'error' : undefined,
                  }),
              },
            ),
            h(
              FormItem,
              {
                name: 'age',
                label: '年龄',
                rules: [{ type: 'number', min: 18, message: '需年满 18 岁' }],
              },
              {
                // Vue 的 Input 受控值走 modelValue（v-model），不是 value
                default: (field) =>
                  h(Input, {
                    id: field.id,
                    modelValue: String(field.value ?? ''),
                    'onUpdate:modelValue': (value: string | undefined) => field.onChange(value),
                    status: field.status === 'error' ? 'error' : undefined,
                  }),
              },
            ),
            h(FormItem, { wrapperCol: { offset: 6, span: 14 } }, {
              default: () => h(Button, { type: 'primary', htmlType: 'submit' }, () => '提交'),
            }),
          ],
        },
      );
  },
}`,
  chart: `import { Chart } from '@animal-island/vue';
import { h } from 'vue';

const months = ['一月', '二月', '三月', '四月'];

export default {
  setup() {
    return () =>
      h('div', null, [
        // 柱状图：分类 + 单系列
        h(Chart, {
          series: [{ name: '访问量', data: [120, 200, 150, 280] }],
          categories: months,
          title: '月度访问',
        }),

        // 折线 + 多系列：悬停按分类聚合
        h(Chart, {
          type: 'line',
          series: [
            { name: '访问量', data: [120, 200, 150, 280] },
            { name: '下单量', data: [40, 90, 70, 130] },
          ],
          categories: months,
        }),

        // 饼图：图例按数据项
        h(Chart, {
          type: 'pie',
          series: [
            {
              name: '占比',
              data: [
                { name: '苹果', value: 38 },
                { name: '梨', value: 24 },
                { name: '桃', value: 38 },
              ],
            },
          ],
        }),
      ]);
  },
}`,
};
