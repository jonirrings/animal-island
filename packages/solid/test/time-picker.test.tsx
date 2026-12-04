import { afterEach, describe, expect, it, vi } from 'vite-plus/test';

import { TimePicker } from '../src/time-picker/index.js';
import { flush, mount } from './helpers.js';

const part = (name: string) => document.querySelector<HTMLElement>(`[data-part="${name}"]`);

const options = () => Array.from(document.querySelectorAll<HTMLElement>('[data-part="option"]'));

/** 让打开时那次 rAF（滚动居中）执行完。 */
const flushFrame = () => {
  vi.advanceTimersByTime(20);
  flush();
};

describe('TimePicker', () => {
  afterEach(() => {
    vi.useRealTimers();
  });

  it('closed 时是 combobox，显示 placeholder，无面板', () => {
    mount(() => <TimePicker />);

    const trigger = part('trigger')!;
    expect(trigger.getAttribute('role')).toBe('combobox');
    expect(trigger.getAttribute('aria-haspopup')).toBe('dialog');
    expect(trigger.getAttribute('aria-expanded')).toBe('false');
    expect(trigger.getAttribute('tabindex')).toBe('0');
    expect(part('value')!.textContent!.trim()).toBe('请选择时间');
    expect(part('value')!.hasAttribute('data-placeholder')).toBe(true);
    expect(part('panel')).toBeNull();
    expect(part('root')!.getAttribute('data-state')).toBe('closed');
    expect(part('root')!.className).toBe('animal-time-picker animal-time-picker--middle');
  });

  it('展开后是 dialog，三列分别是 24 / 60 / 60 项', () => {
    vi.useFakeTimers();
    mount(() => <TimePicker />);
    part('trigger')!.click();
    flush();

    const panel = part('panel')!;
    expect(panel.getAttribute('role')).toBe('dialog');
    expect(panel.getAttribute('aria-label')).toBe('选择时间');
    expect(part('trigger')!.getAttribute('aria-controls')).toBe(panel.id);
    expect(part('trigger')!.getAttribute('aria-expanded')).toBe('true');

    expect(part('root')!.getAttribute('data-state')).toBe('open');
    expect(document.querySelectorAll('[data-part="column"]')).toHaveLength(3);
    expect(options()).toHaveLength(24 + 60 + 60);
    expect(document.querySelector('[data-part="columnTitle"]')!.textContent!.trim()).toBe('时');
  });

  it('format 不含 ss 时只有两列，root 带 --two-columns', () => {
    vi.useFakeTimers();
    mount(() => <TimePicker format="HH:mm" />);
    part('trigger')!.click();
    flush();

    expect(document.querySelectorAll('[data-part="column"]')).toHaveLength(2);
    expect(options()).toHaveLength(24 + 60);
    expect(part('root')!.className).toContain('animal-time-picker--two-columns');
  });

  it('defaultValue 决定选中项与显示文本', () => {
    vi.useFakeTimers();
    mount(() => <TimePicker defaultValue="09:05:03" />);

    expect(part('value')!.textContent!.trim()).toBe('09:05:03');
    expect(part('value')!.hasAttribute('data-placeholder')).toBe(false);

    part('trigger')!.click();
    flush();
    const selected = document.querySelectorAll('[data-part="option"][data-selected]');
    expect(selected).toHaveLength(3);
    expect(Array.from(selected).map((el) => el.textContent!.trim())).toEqual(['09', '05', '03']);
  });

  it('点击列项只改待选值，不发 onChange', () => {
    vi.useFakeTimers();
    let changes: (string | null)[] = [];
    mount(() => (
      <TimePicker defaultValue="00:00:00" onChange={(value) => changes.push(value)} />
    ));
    part('trigger')!.click();
    flush();

    const hourOptions = options().slice(0, 24);
    hourOptions[9].click();
    flush();

    expect(changes).toEqual([]);
    expect(part('value')!.textContent!.trim()).toBe('09:00:00');
    expect(hourOptions[9].hasAttribute('data-selected')).toBe(true);
    expect(hourOptions[0].hasAttribute('data-selected')).toBe(false);
  });

  it('确定后才提交补零值、关闭并归还焦点', () => {
    vi.useFakeTimers();
    let changes: (string | null)[] = [];
    mount(() => (
      <TimePicker defaultValue="09:05:03" onChange={(value) => changes.push(value)} />
    ));

    const trigger = part('trigger')!;
    trigger.click();
    flush();
    options()[25].click(); // 分钟列第二项：01
    flush();
    part('confirm')!.click();
    flush();

    expect(changes).toEqual(['09:01:03']);
    expect(part('panel')).toBeNull();
    expect(part('value')!.textContent!.trim()).toBe('09:01:03');
    expect(document.activeElement).toBe(trigger);
  });

  it('值没变化时点确定不发 onChange', () => {
    vi.useFakeTimers();
    let changes: (string | null)[] = [];
    mount(() => (
      <TimePicker defaultValue="09:05:03" onChange={(value) => changes.push(value)} />
    ));

    part('trigger')!.click();
    flush();
    part('confirm')!.click();
    flush();

    expect(changes).toEqual([]);
    expect(part('panel')).toBeNull();
  });

  it('此刻把待选值设为当前时间', () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date(2026, 5, 8, 14, 7, 9));
    mount(() => <TimePicker />);

    part('trigger')!.click();
    flush();
    part('now')!.click();
    flush();

    expect(part('value')!.textContent!.trim()).toBe('14:07:09');
  });

  it('allowClear：清除后回调 null 并回到占位文案', () => {
    let changes: (string | null)[] = [];
    mount(() => (
      <TimePicker
        defaultValue="09:05:03"
        allowClear
        onChange={(value) => changes.push(value)}
      />
    ));

    const clear = part('clear')!;
    expect(clear.getAttribute('aria-label')).toBe('清除时间');

    clear.click();
    flush();

    expect(changes).toEqual([null]);
    expect(part('value')!.textContent!.trim()).toBe('请选择时间');
    expect(part('value')!.hasAttribute('data-placeholder')).toBe(true);
  });

  it('受控时只回调，显示仍由 value 决定', () => {
    vi.useFakeTimers();
    let changes: (string | null)[] = [];
    mount(() => <TimePicker value="08:00:00" onChange={(value) => changes.push(value)} />);

    part('trigger')!.click();
    flush();
    options()[9].click();
    flush();
    part('confirm')!.click();
    flush();

    expect(changes).toEqual(['09:00:00']);
    expect(part('value')!.textContent!.trim()).toBe('08:00:00');
  });

  it('Escape 关闭并把焦点还给 trigger', () => {
    vi.useFakeTimers();
    mount(() => <TimePicker />);

    const trigger = part('trigger')!;
    trigger.click();
    flush();
    expect(part('panel')).not.toBeNull();

    trigger.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
    flush();
    expect(part('panel')).toBeNull();
    expect(document.activeElement).toBe(trigger);
  });

  it('trigger 上的 Enter 打开，列项上的 Enter 不确认', () => {
    vi.useFakeTimers();
    let changes: (string | null)[] = [];
    mount(() => (
      <TimePicker defaultValue="01:02:03" onChange={(value) => changes.push(value)} />
    ));

    const trigger = part('trigger')!;
    trigger.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }));
    flush();
    expect(part('panel')).not.toBeNull();

    options()[9].dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }));
    flush();
    expect(changes).toEqual([]);

    trigger.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }));
    flush();
    expect(part('panel')).toBeNull();
  });

  it('点外部关闭', () => {
    vi.useFakeTimers();
    const outside = document.createElement('button');
    document.body.appendChild(outside);
    mount(() => <TimePicker />);

    part('trigger')!.click();
    flush();
    expect(part('panel')).not.toBeNull();

    outside.dispatchEvent(new MouseEvent('mousedown', { bubbles: true }));
    flush();
    expect(part('panel')).toBeNull();

    outside.remove();
  });

  it('步进过滤列项', () => {
    vi.useFakeTimers();
    mount(() => <TimePicker hourStep={6} minuteStep={15} secondStep={10} />);
    part('trigger')!.click();
    flush();

    const all = options();
    expect(all.slice(0, 4).map((el) => el.textContent!.trim())).toEqual(['00', '06', '12', '18']);
    expect(all).toHaveLength(4 + 4 + 6);
  });

  it('非法值按未选中处理', () => {
    mount(() => <TimePicker defaultValue="24:00:00" />);

    expect(part('value')!.textContent!.trim()).toBe('请选择时间');
    expect(part('value')!.hasAttribute('data-placeholder')).toBe(true);
  });

  it('format 决定显示文本', () => {
    mount(() => <TimePicker defaultValue="09:05:00" format="h:mm A" />);
    expect(part('value')!.textContent!.trim()).toBe('9:05 AM');
  });

  it('size 与 status 输出修饰符', () => {
    mount(() => <TimePicker size="small" status="error" />);
    expect(part('root')!.className).toBe(
      'animal-time-picker animal-time-picker--small animal-time-picker--error',
    );
  });

  it('disabled：不展开、不进入 tab 序列', () => {
    mount(() => <TimePicker disabled allowClear defaultValue="09:00:00" />);

    const trigger = part('trigger')!;
    expect(trigger.getAttribute('tabindex')).toBe('-1');
    expect(trigger.getAttribute('aria-disabled')).toBe('true');
    expect(part('root')!.hasAttribute('data-disabled')).toBe(true);
    expect(part('clear')).toBeNull();

    trigger.click();
    flush();
    expect(part('panel')).toBeNull();
  });

  it('展开时把选中项滚到列中央', () => {
    vi.useFakeTimers();
    mount(() => <TimePicker defaultValue="10:00:00" />);
    part('trigger')!.click();
    flush();
    flushFrame();

    const hourList = document.querySelectorAll<HTMLElement>('[data-part="list"]')[0];
    expect(hourList.scrollTop).toBe(10 * 38 + 19);
  });

  it('messages 覆盖全部文案', () => {
    vi.useFakeTimers();
    mount(() => (
      <TimePicker
        allowClear
        defaultValue="09:00:00"
        messages={{
          placeholder: '挑个时间',
          clearAria: '清空',
          panelAria: '时间面板',
          now: '现在',
          confirm: '好了',
          hourUnit: '小时',
          minuteUnit: '分钟',
          secondUnit: '秒钟',
        }}
      />
    ));

    expect(part('clear')!.getAttribute('aria-label')).toBe('清空');
    part('trigger')!.click();
    flush();

    expect(part('panel')!.getAttribute('aria-label')).toBe('时间面板');
    expect(part('now')!.textContent!.trim()).toBe('现在');
    expect(part('confirm')!.textContent!.trim()).toBe('好了');
    expect(document.querySelector('[data-part="columnTitle"]')!.textContent!.trim()).toBe('小时');
    expect(options()[0].getAttribute('aria-label')).toBe('0 小时');
  });
});
