import { Button, Collapse, Modal } from '@animal-island/react';
import { useState } from 'react';
import { createRoot } from 'react-dom/client';

/**
 * 契约测试夹具。props 由 URL 参数驱动（PORTING-PLAN §8.1），
 * 四个框架的 fixture 必须接受同一组参数、渲染出同一份 DOM。
 *
 * 例：/react/?c=button&type=primary&size=small&danger=1
 * 加 nostyles=1 则不引入样式包，用于验证「裸 DOM 可用」。
 */
const params = new URLSearchParams(location.search);
const component = params.get('c') ?? 'button';
const flag = (key: string) => params.get(key) === '1';
const text = (key: string, fallback: string) => params.get(key) ?? fallback;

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
      onClick={() => {
        (window as unknown as { __clicked?: number }).__clicked =
          ((window as unknown as { __clicked?: number }).__clicked ?? 0) + 1;
      }}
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
      onExpandedChange={(expanded) => {
        (window as unknown as { __expanded?: boolean }).__expanded = expanded;
      }}
    />
  );
}

function ModalFixture() {
  const [open, setOpen] = useState(true);
  return (
    <>
      <button type="button" onClick={() => setOpen(true)}>
        reopen
      </button>
      <Modal
        open={open}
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

function App() {
  if (component === 'collapse') return <CollapseFixture />;
  if (component === 'modal') return <ModalFixture />;
  return <ButtonFixture />;
}

async function bootstrap() {
  if (!flag('nostyles')) await import('../styles.js');
  createRoot(document.getElementById('root')!).render(<App />);
}

void bootstrap();
