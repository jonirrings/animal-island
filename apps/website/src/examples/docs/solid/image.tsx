/**
 * Image 组件的文档示例。
 *
 * 对应参考站 animal-island-ui/demo 的 Image 页面：点击预览、default / bordered / stamp
 * 三种相框、自定义宽高、14 种底色、懒加载与加载失败占位。
 * 插画用文档站自己的 `/img/example.svg`，不依赖包内图片资源。
 */

import { Button, Image, type ImageColor } from '@animal-island/solid';
import { For, createSignal } from 'solid-js';
import type { JSX } from '@solidjs/web';
import { label, row } from './shared';

const rowStyle = {
  display: 'flex',
  'flex-wrap': 'wrap',
  'align-items': 'flex-start',
  gap: '16px',
} as const;

const colorGrid = {
  display: 'grid',
  'grid-template-columns': 'repeat(auto-fill, minmax(200px, 1fr))',
  gap: '14px',
  width: '100%',
} as const;

/** 14 种底色的 prop 值 ↔ 中文名。 */
const COLORS: [ImageColor, string][] = [
  ['white', 'White 白色'],
  ['default', 'Default 奶油色'],
  ['app-pink', 'App Pink 应用粉'],
  ['purple', 'Purple 紫色'],
  ['app-blue', 'App Blue 应用蓝'],
  ['app-yellow', 'App Yellow 应用黄'],
  ['app-orange', 'App Orange 应用橙'],
  ['app-teal', 'App Teal 应用青'],
  ['app-green', 'App Green 应用绿'],
  ['app-red', 'App Red 应用红'],
  ['lime-green', 'Lime Green 青柠绿'],
  ['yellow-green', 'Yellow-Green 黄绿色'],
  ['brown', 'Brown 棕色'],
  ['warm-peach-pink', 'Warm Peach Pink 暖桃粉'],
];

export default function ImageExample(): JSX.Element {
  // 失败占位要在组件挂载之后才可靠：SSR 阶段的 img 在 hydrate 前就已 404，
  // load / error 事件早于水合完成，框架不会补发。所以这里用按钮在挂载后换地址。
  const [src, setSrc] = createSignal('/img/example.svg');
  const toggle = () => {
    setSrc(src() === '/img/missing.svg' ? '/img/example.svg' : '/img/missing.svg');
  };

  return (
    <>
      {label('点击预览（preview 默认开启，ESC / 遮罩 / 关闭按钮均可关闭）')}
      <div style={rowStyle}>
        <Image src="/img/example.svg" alt="点击预览大图" width={330} height={200} lazy />
      </div>

      {label('相框类型 — default 卡片大阴影大圆角 / bordered 柔和阴影小圆角')}
      <div style={rowStyle}>
        <Image
          src="/img/example.svg"
          alt="默认相框"
          width={330}
          height={200}
          variant="default"
          preview={false}
        />
        <Image
          src="/img/example.svg"
          alt="边框相框"
          width={330}
          height={200}
          variant="bordered"
          preview={false}
        />
      </div>

      {label('邮票类型 — stamp 四周齿孔，stampYear 在右上角印发行年份')}
      <div style={rowStyle}>
        <Image
          src="/img/example.svg"
          alt="邮票（带年份）"
          width={210}
          height={154}
          variant="stamp"
          stampYear="2026"
          preview={false}
        />
        <Image
          src="/img/example.svg"
          alt="纯邮票边框"
          width={210}
          height={154}
          variant="stamp"
          preview={false}
        />
      </div>

      {label('基础用法（自定义宽高）')}
      <div style={rowStyle}>
        <Image src="/img/example.svg" alt="小图" width={330} height={200} lazy preview={false} />
        <Image src="/img/example.svg" alt="大图" width={480} height={300} lazy preview={false} />
      </div>

      {label('背景颜色（color，14 色全展开；仅 bordered 相框可见）')}
      <div style={colorGrid}>
        <For each={COLORS}>
          {([color, text]) => (
            <div style={{ 'text-align': 'center' }}>
              <Image
                src="/img/example.svg"
                alt={text}
                width={200}
                height={140}
                color={color}
                variant="bordered"
                lazy
                preview={false}
              />
              <div style={{ 'font-size': '12px', color: '#a0936e', 'margin-top': '6px' }}>
                {text}
              </div>
            </div>
          )}
        </For>
      </div>

      {label('懒加载（lazy，滚动到视口附近才加载）')}
      <div style={rowStyle}>
        <Image src="/img/example.svg" alt="懒加载" width={360} height={230} lazy preview={false} />
      </div>

      {label('加载失败占位（点按钮把地址换成不存在的文件）')}
      {row(
        <Button size="small" onClick={toggle}>
          {src() === '/img/missing.svg' ? '换回正常图片' : '触发加载失败'}
        </Button>,
      )}
      <div style={rowStyle}>
        <Image src={src()} alt="加载失败演示" width={210} height={210} preview={false} />
      </div>
    </>
  );
}
