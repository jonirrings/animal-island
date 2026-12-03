import { Badge, Button, Collapse, Cursor, Modal, Typewriter } from '@animal-island/vue';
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
  component === 'cursor'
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
