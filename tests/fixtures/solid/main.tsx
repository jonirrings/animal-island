import { Badge, Button, Collapse, Cursor, Modal, Typewriter } from '@animal-island/solid';
import { createSignal } from 'solid-js';
import { render } from '@solidjs/web';

/**
 * Solid fixture。URL 参数与其余三个框架完全一致（PORTING-PLAN §8.1）。
 * 注意 Solid 不解构 props：这里把参数读成局部常量后再传，属于 fixture 侧的自由。
 */
const params = new URLSearchParams(location.search);
const component = params.get('c') ?? 'button';
const flag = (key: string) => params.get(key) === '1';
const text = (key: string, fallback: string) => params.get(key) ?? fallback;

const bumpClick = () => {
  const win = window as unknown as { __clicked?: number };
  win.__clicked = (win.__clicked ?? 0) + 1;
};

function ButtonFixture() {
  return (
    <Button
      type={text('type', 'primary') as 'primary'}
      size={text('size', 'middle') as 'middle'}
      danger={flag('danger')}
      ghost={flag('ghost')}
      block={flag('block')}
      loading={flag('loading')}
      disabled={flag('disabled')}
      onClick={bumpClick}
    >
      {text('label', '按钮')}
    </Button>
  );
}

function BadgeFixture() {
  const raw = params.has('count') ? (params.get('count') as string) : '5';
  const count = /^-?\d+$/.test(raw) ? Number(raw) : raw;
  const overflow = params.has('overflowCount') ? Number(params.get('overflowCount')) : undefined;
  return (
    <Badge
      count={count}
      overflowCount={Number.isNaN(overflow as number) ? undefined : overflow}
      showZero={flag('showZero')}
      dot={flag('dot')}
      size={text('size', 'medium') as 'medium'}
      color={text('color', 'app-red') as 'app-red'}
    >
      {flag('standalone') ? undefined : text('label', '消息')}
    </Badge>
  );
}

function CollapseFixture() {
  return (
    <Collapse
      question={text('question', '这是问题')}
      answer={text('answer', '这是答案')}
      defaultExpanded={flag('defaultExpanded')}
      disabled={flag('disabled')}
      onExpandedChange={(expanded: boolean) => {
        (window as unknown as { __expanded?: boolean }).__expanded = expanded;
      }}
    />
  );
}

function CursorFixture() {
  return (
    <Cursor type={text('type', 'default') as 'default'} forceAll={!flag('scoped')}>
      {text('label', '光标区域')}
    </Cursor>
  );
}

function TypewriterFixture() {
  return (
    <div class="animal-fixture">
      <Typewriter
        speed={Number(text('speed', '5'))}
        autoPlay={!flag('noAutoPlay')}
        trigger={text('trigger', 'x')}
        onDone={() => {
          const w = window as unknown as { __done?: number };
          w.__done = (w.__done ?? 0) + 1;
        }}
      >
        {text('text', '打字机')}
      </Typewriter>
    </div>
  );
}

function ModalFixture() {
  const [open, setOpen] = createSignal(true);
  return (
    <>
      <button type="button" onClick={() => setOpen(true)}>
        reopen
      </button>
      <Modal
        open={open()}
        title={text('title', '标题')}
        typewriter={flag('typewriter')}
        maskClosable={!flag('noMaskClosable')}
        footer={flag('noFooter') ? null : undefined}
        onClose={() => setOpen(false)}
      >
        {text('body', '弹窗正文')}
      </Modal>
    </>
  );
}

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
  render(App, document.getElementById('root')!);
}

void bootstrap();
