import {
  Background,
  Badge,
  Button,
  Card,
  Collapse,
  Cursor,
  Divider,
  Footer,
  Modal,
  NoData,
  Progress,
  Scrollbar,
  Skeleton,
  SkeletonAvatar,
  SkeletonButton,
  SkeletonInput,
  Tag,
  Title,
  Typewriter,
} from '@animal-island/vue';
import { createApp, defineComponent, h, ref } from 'vue';

/**
 * Vue fixture。URL 参数与其余三个框架完全一致（PORTING-PLAN §8.1）。
 * 例：/vue/?c=button&type=primary&size=small&danger=1
 */
const params = new URLSearchParams(location.search);
const component = params.get('c') ?? 'button';
const flag = (key: string) => params.get(key) === '1';
const text = (key: string, fallback: string) => params.get(key) ?? fallback;

const ButtonFixture = defineComponent({
  setup() {
    return () =>
      h(
        Button,
        {
          type: text('type', 'primary'),
          size: text('size', 'middle'),
          danger: flag('danger'),
          ghost: flag('ghost'),
          block: flag('block'),
          loading: flag('loading'),
          disabled: flag('disabled'),
          onClick: () => {
            (window as unknown as { __clicked?: number }).__clicked =
              ((window as unknown as { __clicked?: number }).__clicked ?? 0) + 1;
          },
        },
        { default: () => text('label', '按钮') },
      );
  },
});

const badgeCount = () => {
  const raw = params.has('count') ? (params.get('count') as string) : '5';
  return /^-?\d+$/.test(raw) ? Number(raw) : raw;
};

const badgeOverflow = () => {
  if (!params.has('overflowCount')) return undefined;
  const value = Number(params.get('overflowCount'));
  return Number.isNaN(value) ? undefined : value;
};

const BadgeFixture = defineComponent({
  setup() {
    return () =>
      h(
        Badge,
        {
          count: badgeCount(),
          overflowCount: badgeOverflow(),
          showZero: flag('showZero'),
          dot: flag('dot'),
          size: text('size', 'medium'),
          color: text('color', 'app-red'),
        },
        flag('standalone') ? {} : { default: () => text('label', '消息') },
      );
  },
});

const CollapseFixture = defineComponent({
  setup() {
    return () =>
      h(Collapse, {
        question: text('question', '这是问题'),
        answer: text('answer', '这是答案'),
        defaultExpanded: flag('defaultExpanded'),
        disabled: flag('disabled'),
        onExpandedChange: (expanded: boolean) => {
          (window as unknown as { __expanded?: boolean }).__expanded = expanded;
        },
      });
  },
});

const CursorFixture = defineComponent({
  setup() {
    return () =>
      h(
        Cursor,
        { type: text('type', 'default'), forceAll: !flag('scoped') },
        { default: () => text('label', '光标区域') },
      );
  },
});

const TypewriterFixture = defineComponent({
  setup() {
    return () =>
      h(
        'div',
        { class: 'animal-fixture' },
        h(
          Typewriter,
          {
            speed: Number(text('speed', '5')),
            autoPlay: !flag('noAutoPlay'),
            trigger: text('trigger', 'x'),
            onDone: () => {
              const w = window as unknown as { __done?: number };
              w.__done = (w.__done ?? 0) + 1;
            },
          },
          { default: () => text('text', '打字机') },
        ),
      );
  },
});

const FooterFixture = defineComponent({
  setup() {
    return () =>
      h(Footer, {
        text: text('text', 'All Rights Reserved.'),
        year: params.has('year') ? Number(params.get('year')) : undefined,
      });
  },
});

const DividerFixture = defineComponent({
  setup() {
    const IconStub = defineComponent({
      setup: () => () => h('span', { 'data-testid': 'icon' }, '◆'),
    });
    return () =>
      h(
        'div',
        { style: { width: text('width', '200px') } },
        h(Divider, {
          type: text('type', 'dashed-brown'),
          animated: !flag('noAnimated'),
          icon: flag('icon') ? IconStub : undefined,
          iconSize: Number(text('iconSize', '24')),
          iconGap: Number(text('iconGap', '8')),
        }),
      );
  },
});

const TitleFixture = defineComponent({
  setup() {
    return () =>
      h(
        Title,
        {
          size: text('size', 'middle'),
          color: text('color', 'default'),
          variant: text('variant', 'ribbon'),
        },
        { default: () => text('label', '标题') },
      );
  },
});

const NoDataFixture = defineComponent({
  setup() {
    return () =>
      h(NoData, {
        variant: text('variant', 'default'),
        size: text('size', 'medium'),
        title: flag('noTitle') ? null : (params.get('title') ?? undefined),
        description: flag('withDescription') ? text('description', '说明文字') : undefined,
        bordered: flag('bordered'),
        extra: flag('withExtra') ? h('button', { type: 'button' }, '重试') : undefined,
      });
  },
});

const SkeletonFixture = defineComponent({
  setup() {
    return () => {
      const preset = text('preset', '');
      if (preset === 'button') {
        return h(SkeletonButton, { size: text('size', 'middle'), active: !flag('noActive') });
      }
      if (preset === 'input') {
        return h(SkeletonInput, { size: text('size', 'middle'), active: !flag('noActive') });
      }
      if (preset === 'avatar') {
        return h(SkeletonAvatar, {
          size: text('size', 'middle'),
          shape: text('shape', 'circle'),
          active: !flag('noActive'),
        });
      }
      return h(Skeleton, {
        variant: text('variant', 'text'),
        active: !flag('noActive'),
        rows: Number(text('rows', '3')),
        width: text('width', '120px'),
        widthValue: text('widthValue', '60px'),
        heightValue: text('heightValue', '40px'),
      });
    };
  },
});

const ProgressFixture = defineComponent({
  setup() {
    return () =>
      h(Progress, {
        percent: Number(text('percent', '40')),
        size: text('size', 'middle'),
        variant: params.has('variant') ? text('variant', 'sweet-corner') : undefined,
        wave: flag('wave'),
        animated: !flag('noAnimated'),
        showInfo: !flag('noInfo'),
        infoPosition: text('infoPosition', 'right'),
        duration: Number(text('duration', '0.6')),
        ariaLabel: text('ariaLabel', '进度'),
      });
  },
});

const TagFixture = defineComponent({
  setup() {
    return () =>
      h(
        Tag,
        {
          size: text('size', 'medium'),
          variant: text('variant', 'soft'),
          color: text('color', 'default'),
          closable: flag('closable'),
          disabled: flag('disabled'),
          onClick: flag('clickable')
            ? () => {
                const w = window as unknown as { __tagClicked?: number };
                w.__tagClicked = (w.__tagClicked ?? 0) + 1;
              }
            : undefined,
          onClose: () => {
            const w = window as unknown as { __tagClosed?: number };
            w.__tagClosed = (w.__tagClosed ?? 0) + 1;
          },
        },
        { default: () => text('label', '标签') },
      );
  },
});

const CardFixture = defineComponent({
  setup() {
    return () =>
      h(
        Card,
        {
          type: text('type', 'default'),
          color: text('color', 'default'),
          pattern: text('pattern', 'none'),
          hoverable: flag('hoverable'),
        },
        { default: () => text('label', '卡片内容') },
      );
  },
});

const BackgroundFixture = defineComponent({
  setup() {
    return () =>
      h(
        Background,
        { type: text('type', 'default') },
        { default: () => text('label', '背景内容') },
      );
  },
});

const ScrollbarFixture = defineComponent({
  setup() {
    return () =>
      h(
        Scrollbar,
        {
          direction: text('direction', 'vertical'),
          height: text('height', '120px'),
          width: text('width', '200px'),
          thumbSize: Number(text('thumbSize', '8')),
          showTrack: flag('showTrack'),
          thumbColor: params.has('thumbColor') ? (params.get('thumbColor') as string) : undefined,
        },
        { default: () => h('div', { style: { height: '400px', width: '600px' } }, '可滚动内容') },
      );
  },
});

const ModalFixture = defineComponent({
  setup() {
    const open = ref(true);
    return () => [
      h(
        'button',
        {
          type: 'button',
          onClick: () => {
            open.value = true;
          },
        },
        'reopen',
      ),
      h(
        Modal,
        {
          open: open.value,
          title: text('title', '标题'),
          typewriter: flag('typewriter'),
          maskClosable: !flag('noMaskClosable'),
          footer: flag('noFooter') ? null : undefined,
          onClose: () => {
            open.value = false;
          },
        },
        { default: () => text('body', '弹窗正文') },
      ),
    ];
  },
});

const App =
  component === 'scrollbar'
    ? ScrollbarFixture
    : component === 'background'
    ? BackgroundFixture
    : component === 'card'
    ? CardFixture
    : component === 'tag'
    ? TagFixture
    : component === 'progress'
    ? ProgressFixture
    : component === 'skeleton'
    ? SkeletonFixture
    : component === 'no-data'
    ? NoDataFixture
    : component === 'title'
    ? TitleFixture
    : component === 'divider'
    ? DividerFixture
    : component === 'footer'
    ? FooterFixture
    : component === 'cursor'
    ? CursorFixture
    : component === 'typewriter'
      ? TypewriterFixture
      : component === 'badge'
        ? BadgeFixture
    : component === 'collapse'
      ? CollapseFixture
      : component === 'modal'
        ? ModalFixture
        : ButtonFixture;

async function bootstrap() {
  if (!flag('nostyles')) await import('../styles.js');
  createApp(App).mount('#app');
}

void bootstrap();
