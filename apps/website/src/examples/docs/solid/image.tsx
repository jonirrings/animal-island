/**
 * Image 组件的文档示例。
 *
 * 对应参考站 animal-island-ui/demo 的 Image 页面：点击预览、三种相框、底色与加载失败。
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

const COLORS: ImageColor[] = ['app-teal', 'app-blue', 'app-yellow'];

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

      {label('相框类型 — default 大圆角 / bordered 小圆角 / stamp 邮票齿孔')}
      <div style={rowStyle}>
        <Image src="/img/example.svg" alt="默认相框" width={330} height={200} preview={false} />
        <Image
          src="/img/example.svg"
          alt="边框相框"
          width={330}
          height={200}
          variant="bordered"
          preview={false}
        />
        <Image
          src="/img/example.svg"
          alt="邮票相框"
          width={210}
          height={154}
          variant="stamp"
          stampYear="2026"
          preview={false}
        />
      </div>

      {label('color 底色（仅 bordered 相框生效）')}
      <div style={rowStyle}>
        <For each={COLORS}>
          {(color) => (
            <Image
              src="/img/example.svg"
              alt={`${color} 底色`}
              width={220}
              height={140}
              color={color}
              variant="bordered"
              preview={false}
            />
          )}
        </For>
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
