/**
 * 文档站示例（Vue）。
 *
 * 用渲染函数而不是 SFC：按 slug 分支在模板里要写 20 个 `v-if`，
 * 渲染函数里就是一条 switch。`.ts` 不需要 SFC 编译，Astro 直接 hydrate。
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
  NoData,
  Progress,
  Scrollbar,
  Skeleton,
  Tabs,
  Tag,
  Title,
  Typewriter,
} from '@animal-island/vue';
import { defineComponent, h, type VNode } from 'vue';

const chip = (text: string): VNode =>
  h(
    'span',
    { style: { display: 'inline-block', padding: '8px 14px', background: '#f5f0e6', borderRadius: '10px' } },
    text,
  );

const tabs = [
  { key: 'overview', label: '概览', children: h('span', '概览面板的内容。') },
  { key: 'usage', label: '用法', children: h('span', '用法面板的内容。') },
  { key: 'api', label: 'API', children: h('span', 'API 面板的内容。') },
];

export default defineComponent({
  name: 'DocsExample',
  props: {
    slug: { type: String, required: true },
  },
  setup(props) {
    return () => {
      switch (props.slug) {
        case 'title':
          return h('div', { class: 'docs-preview__row' }, [
            h(Title, null, () => '海岛标题'),
            h(Title, { variant: 'layer', color: 'app-pink' }, () => '双层纸'),
            h(Title, { variant: 'tab', color: 'app-teal', size: 'small' }, () => '折角便签'),
          ]);

        case 'button':
          return h('div', { class: 'docs-preview__row' }, [
            h(Button, { type: 'primary' }, () => '主按钮'),
            h(Button, null, () => '次按钮'),
            h(Button, { type: 'dashed' }, () => '虚线'),
            h(Button, { type: 'text' }, () => '文字'),
            h(Button, { loading: true }, () => '加载中'),
            h(Button, { disabled: true }, () => '禁用'),
          ]);

        case 'divider':
          return h('div', { style: { width: '100%' } }, [
            h(Divider),
            h(Divider, { type: 'squiggle' }),
            h(Divider, { type: 'wave-yellow' }),
          ]);

        case 'tag':
          return h('div', { class: 'docs-preview__row' }, [
            h(Tag, null, () => '默认'),
            h(Tag, { variant: 'solid', color: 'app-teal' }, () => '实心'),
            h(Tag, { variant: 'outlined', color: 'app-pink', closable: true }, () => '可关闭'),
            h(Tag, { variant: 'dashed', color: 'app-yellow' }, () => '虚线'),
            h(Tag, { disabled: true }, () => '禁用'),
          ]);

        case 'scrollbar':
          return h(
            Scrollbar,
            { height: '120px', width: '260px', showTrack: true },
            {
              default: () =>
                h(
                  'div',
                  { style: { padding: '12px', fontSize: '13px', lineHeight: '2' } },
                  Array.from({ length: 12 }, (_, index) => h('div', `第 ${index + 1} 行内容`)),
                ),
            },
          );

        case 'background':
          return h(
            Background,
            { type: 'grid', style: { padding: '24px', borderRadius: '12px' } },
            { default: () => '内容渲染在壁纸之上。' },
          );

        case 'footer':
          return h(Footer, { year: 2026 });

        case 'input':
          return h('div', { style: { display: 'grid', gap: '10px', maxWidth: '320px' } }, [
            h(Input, { placeholder: '请输入' }),
            h(Input, { defaultValue: '可清除的内容', allowClear: true }),
            h(Input, { defaultValue: '校验失败', status: 'error' }),
          ]);

        case 'progress':
          return h('div', { style: { display: 'grid', gap: '12px', width: '100%' } }, [
            h(Progress, { percent: 60 }),
            h(Progress, { percent: 35, wave: true }),
            h(Progress, { percent: 100, infoPosition: 'inside' }),
          ]);

        case 'skeleton':
          return h(
            'div',
            { style: { width: '100%', maxWidth: '360px' } },
            h(Skeleton, { variant: 'paragraph', rows: 4 }),
          );

        case 'no-data':
          return h(NoData, {
            title: '暂无数据',
            description: '试试换个关键词，或稍后再来。',
            bordered: true,
            extra: h(Button, { size: 'small' }, () => '重试'),
          });

        case 'card':
          return h('div', { style: { display: 'grid', gap: '12px', width: '100%' } }, [
            h(Card, null, () => '默认卡片'),
            h(Card, { pattern: 'app-teal' }, () => '带花纹的卡片'),
            h(Card, { type: 'dashed' }, () => '虚线卡片'),
          ]);

        case 'collapse':
          return h('div', { style: { width: '100%', maxWidth: '420px' } }, [
            h(Collapse, {
              question: '什么是 Animal Island？',
              answer: '一套手绘风格的四框架组件库。',
            }),
            h(Collapse, {
              question: '默认展开',
              answer: '这条默认是展开的。',
              defaultExpanded: true,
            }),
          ]);

        case 'tabs':
          return h(
            'div',
            { style: { width: '100%', maxWidth: '460px' } },
            h(Tabs, { items: tabs, ariaLabel: '示例标签页' }),
          );

        case 'avatar':
          return h('div', { class: 'docs-preview__row' }, [
            h(Avatar, { size: 'small' }, () => '小'),
            h(Avatar, { src: '/docs/scenes/sweet-corner.svg', alt: '示例图片' }),
            h(Avatar, { size: 'large', shape: 'square' }, () => 'AB'),
          ]);

        case 'avatar-group':
          return h(
            AvatarGroup,
            { maxCount: 3 },
            {
              default: () => [
                h(Avatar, null, () => 'A'),
                h(Avatar, null, () => 'B'),
                h(Avatar, null, () => 'C'),
                h(Avatar, null, () => 'D'),
                h(Avatar, null, () => 'E'),
              ],
            },
          );

        case 'badge':
          return h('div', { class: 'docs-preview__row' }, [
            h(Badge, { count: 5 }, { default: () => chip('消息') }),
            h(Badge, { count: 100 }, { default: () => chip('收件箱') }),
            h(Badge, { dot: true }, { default: () => chip('通知') }),
          ]);

        case 'cursor':
          return h(Cursor, { forceAll: false }, {
            default: () =>
              h(
                'div',
                { style: { padding: '18px 22px', background: '#fffdf7', borderRadius: '12px' } },
                '把鼠标移到这块区域上，光标会变成手绘箭头。',
              ),
          });

        case 'typewriter':
          return h(
            'div',
            { style: { fontSize: '16px', lineHeight: '1.8' } },
            h(Typewriter, { speed: 60 }, () => '这段文字会逐字显示，且没有任何外层包裹元素。'),
          );

        default:
          return h('p', { class: 'docs-empty' }, '该组件暂无实时预览。');
      }
    };
  },
});
