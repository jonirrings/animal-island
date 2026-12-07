import {
  Avatar,
  AvatarGroup,
  BackTop,
  Background,
  Badge,
  Button,
  Card,
  Checkbox,
  CodeBlock,
  Collapse,
  Cursor,
  Divider,
  Footer,
  Input,
  Modal,
  NoData,
  Progress,
  Radio,
  Rate,
  Scrollbar,
  Skeleton,
  SkeletonAvatar,
  SkeletonButton,
  SkeletonInput,
  Switch,
  Tabs,
  Tag,
  Title,
  Typewriter,
  Countdown,
  CountUp,
  Loading,
  Time,
  Pagination,
  Carousel,
  Table,
  Image,
  Tooltip,
} from '@animal-island/svelte';

// `?candle=volume,movingAverage,drawing` 或 `?candle=advanced`
const candleParam = (): 'advanced' | ('volume' | 'movingAverage' | 'drawing')[] => {
  const raw = text('candle', '');
  return raw === 'advanced'
    ? 'advanced'
    : (raw.split(',').filter(Boolean) as ('volume' | 'movingAverage' | 'drawing')[]);
};
import { createRawSnippet, mount } from 'svelte';

import DrawerFixture from './DrawerFixture.svelte';
import SelectFixture from './SelectFixture.svelte';
import TimePickerFixture from './TimePickerFixture.svelte';
import NotificationFixture from './NotificationFixture.svelte';
import DatePickerFixture from './DatePickerFixture.svelte';
import CalendarFixture from './CalendarFixture.svelte';
import UploadFixture from './UploadFixture.svelte';
import FormFixture from './FormFixture.svelte';
import ChartFixture from './ChartFixture.svelte';

/**
 * Svelte fixture。URL 参数与其余三个框架完全一致（PORTING-PLAN §8.1）。
 *
 * Svelte 5 的 children 是 snippet，不能用字符串直接传，因此用 createRawSnippet 构造。
 */
const params = new URLSearchParams(location.search);
const component = params.get('c') ?? 'button';
const flag = (key: string) => params.get(key) === '1';
const text = (key: string, fallback: string) => params.get(key) ?? fallback;

/** 三个选项覆盖「正常 / 可禁用 / 正常」，四个表单组件共用。 */
function formOptions() {
  return [
    { label: '选项一', value: 'a' },
    { label: '选项二', value: 'b', disabled: flag('disableB') },
    { label: '选项三', value: 'c' },
  ];
}

function recordFormValue(value: unknown) {
  (window as unknown as { __formValue?: unknown }).__formValue = value;
}


const labelSnippet = (value: string) =>
  createRawSnippet(() => ({
    render: () => `<span>${value}</span>`,
  }));

/** 纯文本 snippet：Typewriter 的零包裹断言要求这里不能带元素壳。 */
const avatarSnippet = (value: string) =>
  createRawSnippet(() => ({
    render: () => `<span class="animal-avatar">${value}</span>`,
  }));

const rawTextSnippet = (value: string) =>
  createRawSnippet(() => ({
    render: () => value,
  }));

const bodySnippet = (value: string) =>
  createRawSnippet(() => ({
    render: () => `<span>${value}</span>`,
  }));

async function bootstrap() {
  if (!flag('nostyles')) await import('../styles.js');
  const target = document.getElementById('app')!;

  if (component === 'scrollbar') {
    mount(Scrollbar, {
      target,
      props: {
        direction: text('direction', 'vertical') as 'vertical',
        height: text('height', '120px'),
        width: text('width', '200px'),
        thumbSize: Number(text('thumbSize', '8')),
        showTrack: flag('showTrack'),
        thumbColor: params.has('thumbColor') ? (params.get('thumbColor') as string) : undefined,
        children: createRawSnippet(() => ({
          render: () => '<div style="height:400px;width:600px">可滚动内容</div>',
        })),
      },
    });
  } else if (component === 'background') {
    mount(Background, {
      target,
      props: {
        type: text('type', 'default') as 'default',
        children: rawTextSnippet(text('label', '背景内容')),
      },
    });
  } else if (component === 'card') {
    mount(Card, {
      target,
      props: {
        type: text('type', 'default') as 'default',
        color: text('color', 'default') as 'default',
        pattern: text('pattern', 'none') as 'none',
        hoverable: flag('hoverable'),
        children: rawTextSnippet(text('label', '卡片内容')),
      },
    });
  } else if (component === 'back-top') {
    // 自制滚动容器：fixture 页面本身不滚动，必须给 BackTop 一个能滚的目标。
    const scroller = document.createElement('div');
    scroller.dataset.testid = 'scroller';
    // 可滚动区域要能键盘到达（axe: scrollable-region-focusable）
    scroller.tabIndex = 0;
    scroller.style.height = '160px';
    scroller.style.overflow = 'auto';
    for (let index = 1; index <= 30; index += 1) {
      const row = document.createElement('div');
      row.style.height = '40px';
      row.textContent = `第 ${index} 行`;
      scroller.appendChild(row);
    }
    target.appendChild(scroller);

    mount(BackTop, {
      target,
      props: {
        target: () => scroller,
        visibilityHeight: Number(text('visibilityHeight', '100')),
        duration: Number(text('duration', '0')),
        style: 'position:absolute;right:8px;bottom:8px',
        onClick: () => {
          const w = window as unknown as { __backTopClicked?: number };
          w.__backTopClicked = (w.__backTopClicked ?? 0) + 1;
        },
      },
    });
  } else if (component === 'checkbox') {
    mount(Checkbox, {
      target,
      props: {
        options: formOptions(),
        size: text('size', 'middle') as 'middle',
        direction: text('direction', 'horizontal') as 'horizontal',
        disabled: flag('disabled'),
        value: flag('controlled')
          ? (text('value', 'a').split(',').filter(Boolean) as string[])
          : undefined,
        defaultValue: flag('controlled')
          ? undefined
          : (text('value', 'a').split(',').filter(Boolean) as string[]),
        onChange: recordFormValue,
      },
    });
  } else if (component === 'radio') {
    mount(Radio, {
      target,
      props: {
        options: formOptions(),
        size: text('size', 'middle') as 'middle',
        direction: text('direction', 'horizontal') as 'horizontal',
        disabled: flag('disabled'),
        value: flag('controlled') ? text('value', 'a') : undefined,
        defaultValue: flag('controlled') ? undefined : text('value', 'a'),
        onChange: recordFormValue,
      },
    });
  } else if (component === 'switch') {
    mount(Switch, {
      target,
      props: {
        size: text('size', 'default') as 'default',
        disabled: flag('disabled'),
        loading: flag('loading'),
        checked: flag('controlled') ? flag('checked') : undefined,
        defaultChecked: flag('controlled') ? undefined : flag('checked'),
        checkedChildren: text('onText', ''),
        unCheckedChildren: text('offText', ''),
        // 无可见文字时必须给可访问名（axe: button-name）。
        ariaLabel: text('ariaLabel', '启用通知'),
        onChange: recordFormValue,
      },
    });
  } else if (component === 'rate') {
    mount(Rate, {
      target,
      props: {
        size: text('size', 'middle') as 'middle',
        count: Number(text('count', '5')),
        readonly: flag('readonly'),
        allowClear: !flag('noClear'),
        value: flag('controlled') ? Number(text('value', '0')) : undefined,
        defaultValue: flag('controlled') ? undefined : Number(text('value', '0')),
        onChange: recordFormValue,
      },
    });
  } else if (component === 'code-block') {
    mount(CodeBlock, {
      target,
      props: {
        code: text('code', '<Button type="primary">Hi</Button>'),
        copyable: !flag('noCopy'),
        onCopy: () => {
          const w = window as unknown as { __codeCopied?: string };
          w.__codeCopied = 'yes';
        },
      },
    });
  } else if (component === 'tag') {
    mount(Tag, {
      target,
      props: {
        size: text('size', 'medium') as 'medium',
        variant: text('variant', 'soft') as 'soft',
        color: text('color', 'default') as 'default',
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
        children: rawTextSnippet(text('label', '标签')),
      },
    });
  } else if (component === 'loading') {
    mount(Loading, {
      target,
      props: {
        type: text('type', 'snow') as 'snow',
        active: !flag('inactive'),
        showBoat: !flag('noBoat'),
        tip: params.has('tip') ? text('tip', '') : undefined,
        delay: Number(text('delay', '0')),
        fadeDuration: Number(text('fadeDuration', '0.6')),
        zIndex: Number(text('zIndex', '3000')),
      },
    });
  } else if (component === 'countdown') {
    mount(Countdown, {
      target,
      props: {
        value: Date.now() + Number(text('remaining', '3661000')),
        format: text('format', 'HH:mm:ss'),
        prefix: params.has('prefix') ? text('prefix', '') : undefined,
        size: text('size', 'middle') as 'middle',
        variant: text('variant', 'default') as 'default',
        bordered: flag('bordered'),
        reminder: flag('noReminder') ? false : flag('reminder'),
        shake: flag('noShake') ? false : flag('shake') ? Number(text('shakeSeconds', '10')) : false,
        onChange: (remaining: number) => {
          (window as unknown as { __countdownRemaining?: number }).__countdownRemaining = remaining;
        },
        onFinish: () => {
          (window as unknown as { __countdownFinished?: number }).__countdownFinished =
            ((window as unknown as { __countdownFinished?: number }).__countdownFinished ?? 0) + 1;
        },
      },
    });
  } else if (component === 'count-up') {
    mount(CountUp, {
      target,
      props: {
        start: Number(text('start', '0')),
        end: Number(text('end', '1000')),
        duration: Number(text('duration', '0')),
        isCounting: !flag('paused'),
        decimalPlaces: params.has('decimalPlaces') ? Number(params.get('decimalPlaces')) : undefined,
        decimalSeparator: text('decimalSeparator', '.'),
        thousandsSeparator: text('thousandsSeparator', ''),
        easing: text('easing', 'easeOutCubic') as 'easeOutCubic',
        updateInterval: Number(text('updateInterval', '0')),
        prefix: params.has('prefix') ? text('prefix', '') : undefined,
        suffix: params.has('suffix') ? text('suffix', '') : undefined,
        size: text('size', 'middle') as 'middle',
        variant: text('variant', 'default') as 'default',
        bordered: flag('bordered'),
        celebrate: flag('celebrate') ? { text: text('celebrateText', '完成') } : false,
        onUpdate: (value: number) => {
          (window as unknown as { __countupValue?: number }).__countupValue = value;
        },
        onComplete: () => {
          (window as unknown as { __countupDone?: number }).__countupDone =
            ((window as unknown as { __countupDone?: number }).__countupDone ?? 0) + 1;
        },
      },
    });
  } else if (component === 'progress') {
    mount(Progress, {
      target,
      props: {
        percent: Number(text('percent', '40')),
        size: text('size', 'middle') as 'middle',
        variant: params.has('variant') ? (params.get('variant') as 'sweet-corner') : undefined,
        tone: text('tone', 'mint') as 'mint',
        color: params.has('color') ? text('color', '') : undefined,
        wave: flag('wave'),
        animated: !flag('noAnimated'),
        showInfo: !flag('noInfo'),
        infoPosition: text('infoPosition', 'right') as 'right',
        duration: Number(text('duration', '0.6')),
        ariaLabel: text('ariaLabel', '进度'),
      },
    });
  } else if (component === 'skeleton') {
    const preset = text('preset', '');
    if (preset === 'button') {
      mount(SkeletonButton, {
        target,
        props: { size: text('size', 'middle') as 'middle', active: !flag('noActive') },
      });
    } else if (preset === 'input') {
      mount(SkeletonInput, {
        target,
        props: { size: text('size', 'middle') as 'middle', active: !flag('noActive') },
      });
    } else if (preset === 'avatar') {
      mount(SkeletonAvatar, {
        target,
        props: {
          size: text('size', 'middle') as 'middle',
          shape: text('shape', 'circle') as 'circle',
          active: !flag('noActive'),
        },
      });
    } else {
      mount(Skeleton, {
        target,
        props: {
          variant: text('variant', 'text') as 'text',
          active: !flag('noActive'),
          rows: Number(text('rows', '3')),
          width: text('width', '120px'),
          widthValue: text('widthValue', '60px'),
          heightValue: text('heightValue', '40px'),
        },
      });
    }
  } else if (component === 'no-data') {
    mount(NoData, {
      target,
      props: {
        variant: text('variant', 'default') as 'default',
        size: text('size', 'medium') as 'medium',
        title: flag('noTitle') ? null : (params.get('title') ?? undefined),
        description: flag('withDescription') ? text('description', '说明文字') : undefined,
        bordered: flag('bordered'),
        extra: flag('withExtra')
          ? createRawSnippet(() => ({ render: () => '<button type="button">重试</button>' }))
          : undefined,
      },
    });
  } else if (component === 'image') {
    mount(Image, {
      target,
      props: {
        src: text('src', "data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHdpZHRoPSI2MCIgaGVpZ2h0PSI0MCI+PHJlY3Qgd2lkdGg9IjYwIiBoZWlnaHQ9IjQwIiBmaWxsPSIjMTljOGI5Ii8+PC9zdmc+"),
        alt: text('alt', '海滩'),
        variant: text('variant', 'default') as 'default',
        color: text('color', 'white') as 'white',
        stampYear: params.get('stampYear') ?? undefined,
        preview: !flag('noPreview'),
        lazy: flag('lazy'),
        width: 120,
        height: 80,
      },
    });
  } else if (component === 'table') {
    mount(Table, {
      target,
      props: {
        columns: [
          { title: '姓名', dataIndex: 'name' },
          { title: '年龄', dataIndex: 'age', align: 'right' as const },
        ],
        dataSource: flag('empty')
          ? []
          : Array.from({ length: 25 }, (_, index) => ({
              key: index + 1,
              name: `岛民 ${index + 1}`,
              age: 20 + index,
            })),
        pagination: flag('noPagination')
          ? false
          : {
              pageSize: Number(text('pageSize', '10')),
              onChange: (page: number, size: number) => {
                (window as unknown as { __pageChange?: [number, number] }).__pageChange = [
                  page,
                  size,
                ];
              },
            },
        loading: flag('loading'),
        striped: !flag('noStriped'),
        showHeader: !flag('noHeader'),
        scroll: flag('scroll') ? { y: 200 } : undefined,
      },
    });
  } else if (component === 'carousel') {
    mount(Carousel, {
      target,
      props: {
        items: ['第一张', '第二张', '第三张'],
        autoplay: flag('autoplay'),
        interval: Number(text('interval', '3000')),
        loop: !flag('noLoop'),
        showArrows: !flag('noArrows'),
        showDots: !flag('noDots'),
        onChange: (index: number) => {
          (window as unknown as { __slide?: number }).__slide = index;
        },
      },
    });
  } else if (component === 'pagination') {
    const total = Number(text('total', '100'));
    const pageSize = Number(text('pageSize', '10'));
    const current = Number(text('current', '1'));
    const paginationWrap = document.createElement('div');
    paginationWrap.style.paddingTop = '220px';
    target.appendChild(paginationWrap);
    mount(Pagination, {
      target: paginationWrap,
      props: {
        total,
        pageSize,
        current: flag('controlled') ? current : undefined,
        defaultCurrent: current,
        showSizeChanger: flag('sizeChanger'),
        showQuickJumper: flag('quickJumper'),
        showTotal: flag('showTotal'),
        disabled: flag('disabled'),
        variant: text('variant', 'orange') as 'orange',
        onChange: (page: number, size: number) => {
          (window as unknown as { __pageChange?: [number, number] }).__pageChange = [page, size];
        },
        onShowSizeChange: (page: number, size: number) => {
          (window as unknown as { __sizeChange?: [number, number] }).__sizeChange = [page, size];
        },
      },
    });
  } else if (component === 'time') {
    mount(Time, {
      target,
      props: {
        variant: text('variant', 'default') as 'default',
        weekdayFormat: text('weekdayFormat', 'dddd'),
        dateFormat: params.get('dateFormat') ?? undefined,
        locale: text('locale', 'en') as 'en',
      },
    });
  } else if (component === 'title') {
    mount(Title, {
      target,
      props: {
        size: text('size', 'middle') as 'middle',
        color: text('color', 'default') as 'default',
        variant: text('variant', 'ribbon') as 'ribbon',
        children: rawTextSnippet(text('label', '标题')),
      },
    });
  } else if (component === 'divider') {
    const wrap = document.createElement('div');
    wrap.style.width = text('width', '200px');
    target.appendChild(wrap);
    mount(Divider, {
      target: wrap,
      props: {
        type: text('type', 'dashed-brown') as 'dashed-brown',
        animated: !flag('noAnimated'),
        icon: flag('icon')
          ? createRawSnippet(() => ({ render: () => '<span data-testid="icon">◆</span>' }))
          : undefined,
        iconSize: Number(text('iconSize', '24')),
        iconGap: Number(text('iconGap', '8')),
      },
    });
  } else if (component === 'avatar' || component === 'avatar-group') {
    const sizeParam = text('size', 'middle');
    const size = /^\d+$/.test(sizeParam) ? Number(sizeParam) : (sizeParam as 'middle');
    if (component === 'avatar-group') {
      mount(AvatarGroup, {
        target,
        props: {
          maxCount: Number(text('maxCount', '2')),
          size,
          gap: Number(text('gap', '8')),
          items: [avatarSnippet('A'), avatarSnippet('B'), avatarSnippet('C')],
        },
      });
    } else {
      mount(Avatar, {
        target,
        props: {
          shape: text('shape', 'circle') as 'circle',
          size,
          src: params.has('src') ? (params.get('src') as string) : undefined,
          alt: text('alt', '头像'),
          gap: Number(text('gap', '4')),
          icon: flag('icon')
            ? createRawSnippet(() => ({ render: () => '<span>ICON</span>' }))
            : undefined,
          children:
            flag('icon') || flag('noText') ? undefined : rawTextSnippet(text('label', 'AB')),
        },
      });
    }
  } else if (component === 'tabs') {
    const items = ['one', 'two', 'three'].map((key, index) => ({
      key,
      label: rawTextSnippet(`标签${index + 1}`),
      children: rawTextSnippet(`面板${index + 1}`),
    }));
    mount(Tabs, {
      target,
      props: {
        items,
        activeKey: params.has('activeKey') ? (params.get('activeKey') as string) : undefined,
        shadow: !flag('noShadow'),
        ariaLabel: text('ariaLabel', '示例标签页'),
        onChange: (key: string) => {
          (window as unknown as { __tabKey?: string }).__tabKey = key;
        },
      },
    });
  } else if (component === 'input') {
    mount(Input, {
      target,
      props: {
        size: text('size', 'middle') as 'middle',
        defaultValue: text('defaultValue', ''),
        allowClear: flag('allowClear'),
        disabled: flag('disabled'),
        shadow: flag('shadow'),
        status: params.has('status') ? (params.get('status') as 'error') : undefined,
        placeholder: text('placeholder', '请输入'),
        prefix: flag('prefix')
          ? createRawSnippet(() => ({ render: () => '<span>P</span>' }))
          : undefined,
        suffix: flag('suffix')
          ? createRawSnippet(() => ({ render: () => '<span>S</span>' }))
          : undefined,
        onChange: (next: string) => {
          (window as unknown as { __inputValue?: string }).__inputValue = next;
        },
      },
    });
  } else if (component === 'footer') {
    mount(Footer, {
      target,
      props: {
        text: text('text', 'All Rights Reserved.'),
        year: params.has('year') ? Number(params.get('year')) : undefined,
      },
    });
  } else if (component === 'cursor') {
    mount(Cursor, {
      target,
      props: {
        type: text('type', 'default') as 'default',
        forceAll: !flag('scoped'),
        children: labelSnippet(text('label', '光标区域')),
      },
    });
  } else if (component === 'typewriter') {
    const wrap = document.createElement('div');
    wrap.className = 'animal-fixture';
    target.appendChild(wrap);
    mount(Typewriter, {
      target: wrap,
      props: {
        speed: Number(text('speed', '5')),
        autoPlay: !flag('noAutoPlay'),
        trigger: text('trigger', 'x'),
        onDone: () => {
          const w = window as unknown as { __done?: number };
          w.__done = (w.__done ?? 0) + 1;
        },
        children: rawTextSnippet(text('text', '打字机')),
      },
    });
  } else if (component === 'badge') {
    const raw = params.has('count') ? (params.get('count') as string) : '5';
    const count = /^-?\d+$/.test(raw) ? Number(raw) : raw;
    const overflow = params.has('overflowCount') ? Number(params.get('overflowCount')) : undefined;
    mount(Badge, {
      target,
      props: {
        count,
        overflowCount: Number.isNaN(overflow as number) ? undefined : overflow,
        showZero: flag('showZero'),
        dot: flag('dot'),
        size: text('size', 'medium') as 'medium',
        color: text('color', 'app-red') as 'app-red',
        children: flag('standalone') ? undefined : labelSnippet(text('label', '消息')),
      },
    });
  } else if (component === 'collapse') {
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
} else if (component === 'notification') {
  mount(NotificationFixture, {
    target,
    props: {
      type: text('type', 'success') as 'success',
      message: text('message', '通知标题'),
      description: params.has('description') ? text('description', '') : undefined,
      duration: Number(text('duration', '0')),
      position: text('position', 'top'),
      key: params.get('key') ?? undefined,
      clickable: flag('clickable'),
      withBtn: flag('withBtn'),
    },
  });
} else if (component === 'upload') {
  mount(UploadFixture, {
    target,
    props: {
      preset: flag('preset'),
      controlled: params.has('controlled'),
      listType: text('listType', 'text') as 'text',
      drag: flag('drag'),
      disabled: flag('disabled'),
      maxCount: params.has('maxCount') ? Number(params.get('maxCount')) : undefined,
      multiple: flag('multiple'),
      accept: params.get('accept') ?? undefined,
      progress: flag('progress'),
      noList: flag('noList'),
      tip: params.get('tip') ?? undefined,
      rejectAll: flag('rejectAll'),
      customRequest: flag('customRequest'),
      blockRemove: flag('blockRemove'),
      ariaLabel: text('ariaLabel', '上传附件'),
    },
  });
} else if (component === 'date-picker') {
  mountDatePicker(target);
} else if (component === 'calendar') {
  mountCalendar(target);
} else if (component === 'time-picker') {
  mount(TimePickerFixture, {
    target,
    props: {
      value: params.get('value') ?? undefined,
      defaultValue: params.get('defaultValue') ?? undefined,
      placeholder: params.get('placeholder') ?? undefined,
      disabled: flag('disabled'),
      allowClear: flag('allowClear'),
      size: text('size', 'middle') as 'middle',
      status: (params.get('status') as 'error' | undefined) ?? undefined,
      format: text('format', 'HH:mm:ss'),
      hourStep: Number(text('hourStep', '1')),
      minuteStep: Number(text('minuteStep', '1')),
      secondStep: Number(text('secondStep', '1')),
      controlled: params.has('open'),
      open: flag('open'),
      ariaLabel: text('ariaLabel', '选择时间'),
    },
  });
} else if (component === 'chart') {
  mount(ChartFixture, {
    target,
    props: {
      type: params.get('unsupported') === '1' ? 'unknown' : text('type', 'column'),
      preset: params.get('preset') ?? undefined,
      empty: flag('empty'),
      loading: flag('loading'),
      noAxes: flag('noAxes'),
      noLegend: flag('noLegend'),
      noTooltip: flag('noTooltip'),
      labels: flag('labels'),
      stacked: flag('stacked'),
      smooth: flag('smooth'),
      // 视觉基线截末态：默认不播入场，`?animated=1` 才开。
      animated: flag('animated'),
      entryDuration: Number(text('duration', '800')),
      defaultCandleFeatures: candleParam(),
    },
  });
} else if (component === 'form') {
  mount(FormFixture, {
    target,
    props: {
      layout: text('layout', 'horizontal') as 'horizontal' | 'vertical' | 'inline',
      initialValues: params.get('preset') === 'initial' ? { username: 'tom' } : undefined,
      grid: flag('grid'),
      flags: flag('flags'),
      submit: flag('submit'),
    },
  });
} else if (component === 'select') {
  mount(SelectFixture, {
    target,
    props: {
      options: [
        { key: 'apple', label: '苹果' },
        { key: 'banana', label: 'Banana' },
        { key: 'cherry', label: '樱桃' },
      ],
      defaultValue: params.get('defaultValue') ?? undefined,
      value: params.get('value') ?? undefined,
      placeholder: params.get('placeholder') ?? undefined,
      disabled: flag('disabled'),
      variant: text('variant', 'default') as 'default',
      allowClear: flag('allowClear'),
      showSearch: flag('showSearch'),
      filterOption: !flag('noFilter'),
      notFoundContent: params.get('notFound') ?? undefined,
      ariaLabel: text('ariaLabel', '岛屿选择'),
    },
  });
} else if (component === 'drawer') {
  mount(DrawerFixture, {
    target,
    props: {
      open: flag('open'),
      title: text('title', '抽屉标题'),
      placement: text('placement', 'right') as 'right',
      width: params.has('width') ? Number(params.get('width')) : 378,
      height: params.has('height') ? Number(params.get('height')) : 300,
      maskClosable: !flag('noMaskClosable'),
      pushBackground: !flag('noPush'),
      footer: flag('noFooter') ? null : '底部操作',
    },
  });
} else if (component === 'tooltip') {
  mount(Tooltip, {
    target,
    props: {
      title: text('title', '提示内容'),
      placement: text('placement', 'top') as 'top',
      trigger: text('trigger', 'hover') as 'hover',
      variant: text('variant', 'default') as 'default',
      bordered: !flag('noBorder'),
      children: createRawSnippet(() => ({
        render: () => '<button type="button">触发</button>',
      })),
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

/** 日期值可能是单值也可能是范围：`a|b` 视为 [开始, 结束]。 */
function fixtureDateValue(raw: string | null): string | [string, string] | undefined {
  if (!raw) return undefined;
  return raw.includes('|') ? (raw.split('|') as [string, string]) : raw;
}

function mountDatePicker(target: HTMLElement) {
  mount(DatePickerFixture, {
    target,
    props: {
      value: params.get('value') ?? undefined,
      defaultValue: fixtureDateValue(params.get('defaultValue')),
      range: flag('range'),
      picker: text('picker', 'date') as 'date',
      placeholder: params.get('placeholder') ?? undefined,
      disabled: flag('disabled'),
      allowClear: flag('allowClear'),
      size: text('size', 'middle') as 'middle',
      status: (params.get('status') as 'error' | undefined) ?? undefined,
      // `value` 与 `open` 的受控是两件独立的事，与另外三个框架的 fixture 一致：
      //
      //   React / Vue / Solid: controlled = params.has('value')，
      //                        open 受控看 flag('open')
      //
      // 此前这里写成 `params.has('open')`，于是「只传 open 不传 value」的
      // 视觉场景（date-picker-open）会把 value 也变成受控的 `null`，
      // 覆盖掉 defaultValue，面板回退到当前月 —— 基线锁定「今天」的高亮，
      // 日期一过就失败。
      controlled: params.has('value'),
      openControlled: params.has('open'),
      open: flag('open'),
      showToday: !flag('noToday'),
      // 面板初始月份由 defaultValue 决定（打开时定位到已选值所在月）——
      // DatePicker 没有 panelValue prop（那是 Calendar 的），传了会被忽略。
      // 所以视觉场景必须传 defaultValue，否则面板回退到当前月，
      // 基线会锁定「今天」的高亮，日期一过就失败。
      ariaLabel: text('ariaLabel', '选择日期'),
    },
  });
}

function mountCalendar(target: HTMLElement) {
  mount(CalendarFixture, {
    target,
    props: {
      value: params.get('value') ?? '2026-06-15',
      panelValue: params.get('panelValue') ?? '2026-06-01',
      events: flag('events'),
      showEventTime: !flag('noEventTime'),
      draggable: flag('draggable'),
      controlled: params.has('value'),
      ariaLabel: text('ariaLabel', '日历'),
    },
  });
}
