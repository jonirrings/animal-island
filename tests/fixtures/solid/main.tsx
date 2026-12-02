import { Button, Collapse, Modal } from '@animal-island/solid';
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
  component === 'collapse' ? CollapseFixture : component === 'modal' ? ModalFixture : ButtonFixture;

async function bootstrap() {
  if (!flag('nostyles')) await import('../styles.js');
  render(App, document.getElementById('root')!);
}

void bootstrap();
