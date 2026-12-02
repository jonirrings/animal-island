import { Button, Collapse, Modal } from '@animal-island/svelte';
import { createRawSnippet, mount } from 'svelte';

/**
 * Svelte fixture。URL 参数与其余三个框架完全一致（PORTING-PLAN §8.1）。
 *
 * Svelte 5 的 children 是 snippet，不能用字符串直接传，因此用 createRawSnippet 构造。
 */
const params = new URLSearchParams(location.search);
const component = params.get('c') ?? 'button';
const flag = (key: string) => params.get(key) === '1';
const text = (key: string, fallback: string) => params.get(key) ?? fallback;

const labelSnippet = (value: string) =>
  createRawSnippet(() => ({
    render: () => `<span>${value}</span>`,
  }));

const bodySnippet = (value: string) =>
  createRawSnippet(() => ({
    render: () => `<span>${value}</span>`,
  }));

async function bootstrap() {
  if (!flag('nostyles')) await import('../styles.js');
  const target = document.getElementById('app')!;

  if (component === 'collapse') {
  mount(Collapse, {
    target,
    props: {
      question: text('question', '这是问题'),
      answer: text('answer', '这是答案'),
      defaultExpanded: flag('defaultExpanded'),
      disabled: flag('disabled'),
      onExpandedChange: (expanded: boolean) => {
        (window as unknown as { __expanded?: boolean }).__expanded = expanded;
      },
    },
  });
} else if (component === 'modal') {
  mount(Modal, {
    target,
    props: {
      open: true,
      title: text('title', '标题'),
      typewriter: flag('typewriter'),
      maskClosable: !flag('noMaskClosable'),
      footer: flag('noFooter') ? null : undefined,
      onClose: () => {
        (window as unknown as { __closed?: boolean }).__closed = true;
        const dialog = document.querySelector('[role="dialog"]');
        const mask = dialog?.closest('[data-part="mask"]');
        mask?.remove();
      },
      children: bodySnippet(text('body', '弹窗正文')),
    },
  });
} else {
  mount(Button, {
    target,
    props: {
      type: text('type', 'primary') as 'primary',
      size: text('size', 'middle') as 'middle',
      danger: flag('danger'),
      ghost: flag('ghost'),
      block: flag('block'),
      loading: flag('loading'),
      disabled: flag('disabled'),
      onclick: () => {
        (window as unknown as { __clicked?: number }).__clicked =
          ((window as unknown as { __clicked?: number }).__clicked ?? 0) + 1;
      },
      children: labelSnippet(text('label', '按钮')),
    },
  });
}
}

void bootstrap();
