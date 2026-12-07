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
  Countdown,
  CountUp,
  Cursor,
  Divider,
  Footer,
  Input,
  Loading,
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
  Time,
  Pagination,
  Carousel,
  Table,
  Image,
  Tooltip,
  Drawer,
  Select,
  TimePicker,
  Notification,
  DatePicker,
  Calendar,
  Upload,
  Form,
  FormItem,
  Chart,
} from '@animal-island/react';
import React, { useEffect, useRef, useState } from 'react';

import {
  UNKNOWN_TYPE,
  chartCategoriesFor,
  chartRangeFor,
  chartRegionsFor,
  chartSeriesFor,
} from '../chart-data.js';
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
      onExpandedChange={(expanded) => {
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
    <div className="animal-fixture">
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

function FooterFixture() {
  const year = params.has('year') ? Number(params.get('year')) : undefined;
  return <Footer text={text('text', 'All Rights Reserved.')} year={year} />;
}

function DividerFixture() {
  const withIcon = flag('icon');
  return (
    <div style={{ width: text('width', '200px') }}>
      <Divider
        type={text('type', 'dashed-brown') as 'dashed-brown'}
        animated={!flag('noAnimated')}
        icon={withIcon ? <span data-testid="icon">◆</span> : undefined}
        iconSize={Number(text('iconSize', '24'))}
        iconGap={Number(text('iconGap', '8'))}
      />
    </div>
  );
}

const tableColumns = [
  { title: '姓名', dataIndex: 'name' },
  { title: '年龄', dataIndex: 'age', align: 'right' as const },
];

const tableData = Array.from({ length: 25 }, (_, index) => ({
  key: index + 1,
  name: `岛民 ${index + 1}`,
  age: 20 + index,
}));

const imageSrc =
  "data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHdpZHRoPSI2MCIgaGVpZ2h0PSI0MCI+PHJlY3Qgd2lkdGg9IjYwIiBoZWlnaHQ9IjQwIiBmaWxsPSIjMTljOGI5Ii8+PC9zdmc+";

const selectOptions = [
  { key: 'apple', label: '苹果' },
  { key: 'banana', label: 'Banana' },
  { key: 'cherry', label: '樱桃' },
];

function fireNotification() {
  const type = text('type', 'success') as 'success' | 'info' | 'warning' | 'error';
  const config: Record<string, unknown> = {
    message: text('message', '通知标题'),
    duration: Number(text('duration', '0')),
    position: text('position', 'top'),
  };
  if (params.has('description')) config.description = text('description', '');
  if (params.has('key')) config.key = params.get('key');
  if (flag('clickable')) {
    config.onClick = () => {
      (window as unknown as { __notificationClicked?: number }).__notificationClicked = 1;
    };
  }
  if (flag('withBtn')) config.btn = <button type="button">撤销</button>;

  Notification[type](config as never);

  (window as unknown as { __notification: unknown }).__notification = {
    destroyAll: () => Notification.destroy(),
    openSameKey: () =>
      Notification.info({ message: '更新后的标题', key: 'fixed', duration: 0 }),
  };
}

function NotificationFixture() {
  // 命令式调用放在 effect 里：渲染期产生副作用会在并发渲染下重复执行。
  React.useEffect(() => {
    fireNotification();
  }, []);
  return <p>命令式通知：内容渲染在 body 上的宿主里。</p>;
}

function TimePickerFixture() {
  const controlled = params.has('open');
  const [open, setOpen] = useState(flag('open'));
  return (
    <div style={{ padding: 60 }}>
      <TimePicker
        value={params.get('value') ?? undefined}
        defaultValue={params.get('defaultValue') ?? undefined}
        placeholder={params.get('placeholder') ?? undefined}
        disabled={flag('disabled')}
        allowClear={flag('allowClear')}
        size={text('size', 'middle') as 'middle'}
        status={(params.get('status') as 'error' | undefined) ?? undefined}
        format={text('format', 'HH:mm:ss')}
        hourStep={Number(text('hourStep', '1'))}
        minuteStep={Number(text('minuteStep', '1'))}
        secondStep={Number(text('secondStep', '1'))}
        open={controlled ? open : undefined}
        onOpenChange={controlled ? setOpen : undefined}
        ariaLabel={text('ariaLabel', '选择时间')}
        onChange={(value) => {
          (window as unknown as { __timeValue?: string | null }).__timeValue = value;
        }}
      />
    </div>
  );
}

function SelectFixture() {
  return (
    <div style={{ padding: 60 }}>
      <Select
        options={selectOptions}
        defaultValue={params.get('defaultValue') ?? undefined}
        value={params.get('value') ?? undefined}
        placeholder={params.get('placeholder') ?? undefined}
        disabled={flag('disabled')}
        variant={text('variant', 'default') as 'default'}
        allowClear={flag('allowClear')}
        showSearch={flag('showSearch')}
        filterOption={flag('noFilter') ? false : true}
        notFoundContent={params.get('notFound') ?? undefined}
        ariaLabel={text('ariaLabel', '岛屿选择')}
        onChange={(key) => {
          (window as unknown as { __selectValue?: string }).__selectValue = key;
        }}
      />
    </div>
  );
}


const CALENDAR_EVENTS = [
  { title: '早市', start: '2026-06-03', color: 'teal' as const },
  { title: '出海', start: '2026-06-03', end: '2026-06-05', color: 'amber' as const },
  { title: '集会', start: '2026-06-03' },
  { title: '演出', start: '2026-06-03' },
  // 独立日期上的无色事项：验证不传 color 时走基础样式，且不被上面那天的折叠吞掉。
  { title: '浇花', start: '2026-06-16' },
];

/** 日期值可能是单值也可能是范围：`a|b` 视为 [开始, 结束]。 */
function fixtureDateValue(raw: string | null): string | [string, string] | undefined {
  if (!raw) return undefined;
  return raw.includes('|') ? (raw.split('|') as [string, string]) : raw;
}

function DatePickerFixture() {
  const controlled = params.has('value');
  const [value, setValue] = useState<unknown>(params.get('value') ?? null);
  const [open, setOpen] = useState(flag('open'));
  const record = (next: unknown) => {
    setValue(next);
    (window as unknown as { __dateValue?: unknown }).__dateValue = next;
  };

  return (
    <div style={{ padding: 60 }}>
      <DatePicker
        value={controlled ? (value as never) : undefined}
        defaultValue={fixtureDateValue(params.get('defaultValue'))}
        onChange={record}
        range={flag('range')}
        picker={text('picker', 'date') as 'date'}
        placeholder={params.get('placeholder') ?? undefined}
        disabled={flag('disabled')}
        allowClear={flag('allowClear')}
        size={text('size', 'middle') as 'middle'}
        status={(params.get('status') as 'error' | undefined) ?? undefined}
        open={flag('open') ? open : undefined}
        onOpenChange={flag('open') ? setOpen : undefined}
        showToday={!flag('noToday')}
        ariaLabel={text('ariaLabel', '选择日期')}
      />
    </div>
  );
}

function CalendarFixture() {
  const controlled = params.has('value');
  const [value, setValue] = useState(params.get('value') ?? '2026-06-15');
  return (
    <div style={{ padding: 40, maxWidth: 760 }}>
      <Calendar
        value={controlled ? value : undefined}
        defaultValue={params.get('value') ?? '2026-06-15'}
        defaultPanelValue={params.get('panelValue') ?? '2026-06-01'}
        onChange={(date) => {
          setValue(date);
          (window as unknown as { __calendarValue?: string }).__calendarValue = date;
        }}
        onPanelChange={(month) => {
          (window as unknown as { __panelMonth?: string }).__panelMonth = month;
        }}
        events={flag('events') ? CALENDAR_EVENTS : []}
        showEventTime={!flag('noEventTime')}
        draggableEvents={flag('draggable')}
        onEventCreate={(start, end) => {
          (window as unknown as { __eventRange?: [string, string] }).__eventRange = [start, end];
        }}
        ariaLabel={text('ariaLabel', '日历')}
      />
    </div>
  );
}


const UPLOAD_FILES = [
  { uid: 'f1', name: 'island.png', size: 2048, type: 'image/png', status: 'done' as const, percent: 100 },
  { uid: 'f2', name: 'notes.txt', size: 512, type: 'text/plain', status: 'uploading' as const, percent: 40 },
  { uid: 'f3', name: 'broken.jpg', size: 1024, type: 'image/jpeg', status: 'error' as const, percent: 100 },
];

function UploadFixture() {
  const controlled = params.has('controlled');
  const [files, setFiles] = useState<typeof UPLOAD_FILES>(UPLOAD_FILES);
  const useFiles = () => (controlled ? files : undefined);

  return (
    <div style={{ padding: '40px', maxWidth: '560px' }}>
      <Upload
        fileList={useFiles()}
        defaultFileList={flag('preset') ? UPLOAD_FILES : []}
        listType={text('listType', 'text') as 'text'}
        drag={flag('drag')}
        disabled={flag('disabled')}
        maxCount={params.has('maxCount') ? Number(params.get('maxCount')) : undefined}
        multiple={flag('multiple')}
        accept={params.get('accept') ?? undefined}
        progress={flag('progress') ? { type: 'bar' } : false}
        showUploadList={flag('noList') ? false : true}
        tip={params.get('tip') ?? undefined}
        beforeUpload={flag('rejectAll') ? () => false : undefined}
        customRequest={
          flag('customRequest')
            ? ({ onProgress, onSuccess }) => {
                onProgress(50);
                onSuccess({ ok: true });
              }
            : undefined
        }
        onChange={(info) => {
          setFiles(info.fileList as typeof UPLOAD_FILES);
          (window as unknown as { __uploadChange?: unknown }).__uploadChange = {
            status: info.file.status,
            count: info.fileList.length,
          };
        }}
        onRemove={(file) => {
          (window as unknown as { __uploadRemove?: string }).__uploadRemove = file.uid;
          return !flag('blockRemove');
        }}
        onPreview={(file) => {
          (window as unknown as { __uploadPreview?: string }).__uploadPreview = file.uid;
        }}
        onExceed={(dropped) => {
          (window as unknown as { __uploadExceed?: number }).__uploadExceed = dropped.length;
        }}
        ariaLabel="上传附件"
      />
    </div>
  );
}

function DrawerFixture() {
  const [open, setOpen] = useState(flag('open'));
  // placement 可通过 window 函数在运行时切换，用于复现「换方向后位置错乱」这类问题。
  const [placement, setPlacement] = useState(text('placement', 'right') as 'right');
  React.useEffect(() => {
    const w = window as unknown as {
      __openDrawer?: (next: string) => void;
      __closeDrawer?: () => void;
    };
    w.__openDrawer = (next: string) => {
      setPlacement(next as 'right');
      setOpen(true);
    };
    w.__closeDrawer = () => setOpen(false);
  }, []);
  return (
    <>
      <button type="button" id="reopen" onClick={() => setOpen(true)}>
        打开抽屉
      </button>
      <Drawer
        open={open}
        title={text('title', '抽屉标题')}
        placement={placement}
        width={params.has('width') ? Number(params.get('width')) : 378}
        height={params.has('height') ? Number(params.get('height')) : 300}
        maskClosable={!flag('noMaskClosable')}
        pushBackground={!flag('noPush')}
        footer={flag('noFooter') ? null : <span>底部操作</span>}
        onClose={() => setOpen(false)}
      >
        <p>抽屉内容</p>
      </Drawer>
    </>
  );
}

function TooltipFixture() {
  return (
    <Tooltip
      title={text('title', '提示内容')}
      placement={text('placement', 'top') as 'top'}
      trigger={text('trigger', 'hover') as 'hover'}
      variant={text('variant', 'default') as 'default'}
      bordered={!flag('noBorder')}
    >
      <button type="button">触发</button>
    </Tooltip>
  );
}

function ImageFixture() {
  return (
    <Image
      src={text('src', imageSrc)}
      alt={text('alt', '海滩')}
      variant={text('variant', 'default') as 'default'}
      color={text('color', 'white') as 'white'}
      stampYear={params.get('stampYear') ?? undefined}
      preview={!flag('noPreview')}
      lazy={flag('lazy')}
      width={120}
      height={80}
    />
  );
}

function TableFixture() {
  return (
    <Table
      columns={tableColumns}
      dataSource={flag('empty') ? [] : tableData}
      pagination={
        flag('noPagination')
          ? false
          : {
              pageSize: Number(text('pageSize', '10')),
              onChange: (page: number, size: number) => {
                (window as unknown as { __pageChange?: [number, number] }).__pageChange = [
                  page,
                  size,
                ];
              },
            }
      }
      loading={flag('loading')}
      striped={!flag('noStriped')}
      showHeader={!flag('noHeader')}
      scroll={flag('scroll') ? { y: 200 } : undefined}
    />
  );
}

function CarouselFixture() {
  return (
    <Carousel
      items={[
        <div key="1" style={{ padding: '24px' }}>第一张</div>,
        <div key="2" style={{ padding: '24px' }}>第二张</div>,
        <div key="3" style={{ padding: '24px' }}>第三张</div>,
      ]}
      autoplay={flag('autoplay')}
      interval={Number(text('interval', '3000'))}
      loop={!flag('noLoop')}
      showArrows={!flag('noArrows')}
      showDots={!flag('noDots')}
      onChange={(index: number) => {
        (window as unknown as { __slide?: number }).__slide = index;
      }}
    />
  );
}

function PaginationFixture() {
  const total = Number(text('total', '100'));
  const pageSize = Number(text('pageSize', '10'));
  const current = Number(text('current', '1'));
  return (
    <div style={{ paddingTop: '220px' }}>
      <Pagination
        total={total}
        pageSize={pageSize}
        current={flag('controlled') ? current : undefined}
        defaultCurrent={current}
        showSizeChanger={flag('sizeChanger')}
        showQuickJumper={flag('quickJumper')}
        showTotal={flag('showTotal')}
        disabled={flag('disabled')}
        variant={text('variant', 'orange') as 'orange'}
        onChange={(page: number, size: number) => {
          (window as unknown as { __pageChange?: [number, number] }).__pageChange = [page, size];
        }}
        onShowSizeChange={(page: number, size: number) => {
          (window as unknown as { __sizeChange?: [number, number] }).__sizeChange = [page, size];
        }}
      />
    </div>
  );
}

function TimeFixture() {
  return (
    <Time
      variant={text('variant', 'default') as 'default'}
      weekdayFormat={text('weekdayFormat', 'dddd')}
      dateFormat={params.get('dateFormat') ?? undefined}
      locale={text('locale', 'en') as 'en'}
    />
  );
}

function TitleFixture() {
  return (
    <Title
      size={text('size', 'middle') as 'middle'}
      color={text('color', 'default') as 'default'}
      variant={text('variant', 'ribbon') as 'ribbon'}
    >
      {text('label', '标题')}
    </Title>
  );
}

function NoDataFixture() {
  const hideTitle = flag('noTitle');
  return (
    <NoData
      variant={text('variant', 'default') as 'default'}
      size={text('size', 'medium') as 'medium'}
      title={flag('noTitle') ? null : params.has('title') ? (params.get('title') as string) : undefined}
      description={flag('withDescription') ? text('description', '说明文字') : undefined}
      bordered={flag('bordered')}
      extra={flag('withExtra') ? <button type="button">重试</button> : undefined}
    />
  );
}

function SkeletonFixture() {
  const preset = text('preset', '');
  if (preset === 'button') return <SkeletonButton size={text('size', 'middle') as 'middle'} active={!flag('noActive')} />;
  if (preset === 'input') return <SkeletonInput size={text('size', 'middle') as 'middle'} active={!flag('noActive')} />;
  if (preset === 'avatar') {
    return (
      <SkeletonAvatar
        size={text('size', 'middle') as 'middle'}
        shape={text('shape', 'circle') as 'circle'}
        active={!flag('noActive')}
      />
    );
  }
  return (
    <Skeleton
      variant={text('variant', 'text') as 'text'}
      active={!flag('noActive')}
      rows={Number(text('rows', '3'))}
      width={text('width', '120px')}
      widthValue={text('widthValue', '60px')}
      heightValue={text('heightValue', '40px')}
    />
  );
}

function ProgressFixture() {
  return (
    <Progress
      percent={Number(text('percent', '40'))}
      size={text('size', 'middle') as 'middle'}
      variant={params.has('variant') ? (params.get('variant') as 'sweet-corner') : undefined}
      tone={text('tone', 'mint') as 'mint'}
      color={params.has('color') ? text('color', '') : undefined}
      wave={flag('wave')}
      animated={!flag('noAnimated')}
      showInfo={!flag('noInfo')}
      infoPosition={text('infoPosition', 'right') as 'right'}
      duration={Number(text('duration', '0.6'))}
      ariaLabel={text('ariaLabel', '进度')}
    />
  );
}

function TagFixture() {
  return (
    <Tag
      size={text('size', 'medium') as 'medium'}
      variant={text('variant', 'soft') as 'soft'}
      color={text('color', 'default') as 'default'}
      closable={flag('closable')}
      disabled={flag('disabled')}
      onClick={
        flag('clickable')
          ? () => {
              const w = window as unknown as { __tagClicked?: number };
              w.__tagClicked = (w.__tagClicked ?? 0) + 1;
            }
          : undefined
      }
      onClose={() => {
        const w = window as unknown as { __tagClosed?: number };
        w.__tagClosed = (w.__tagClosed ?? 0) + 1;
      }}
    >
      {text('label', '标签')}
    </Tag>
  );
}

/**
 * BackTop 夹具：一个自制滚动容器 + 指向它的 BackTop。
 * 用容器而不用 window，因为 fixture 页面本身不滚动。
 */
function BackTopFixture() {
  const scroller = React.useRef<HTMLDivElement | null>(null);
  return (
    <>
      <div
        ref={scroller}
        data-testid="scroller"
        // 可滚动区域必须能通过键盘到达（axe: scrollable-region-focusable）。
        // 这是夹具造的滚动容器，但真实页面同样需要 tabIndex。
        tabIndex={0}
        style={{ height: '160px', overflow: 'auto' }}
      >
        {Array.from({ length: 30 }, (_, index) => (
          <div key={index} style={{ height: '40px' }}>
            第 {index + 1} 行
          </div>
        ))}
      </div>
      <BackTop
        target={() => scroller.current ?? window}
        visibilityHeight={Number(text('visibilityHeight', '100'))}
        duration={Number(text('duration', '0'))}
        style={{ position: 'absolute', right: '8px', bottom: '8px' }}
        onClick={() => {
          (window as unknown as { __backTopClicked?: number }).__backTopClicked =
            ((window as unknown as { __backTopClicked?: number }).__backTopClicked ?? 0) + 1;
        }}
      />
    </>
  );
}

function FormOptions() {
  // 三个选项覆盖「正常 / 已禁用 / 第二个正常」，供四个表单组件共用。
  return [
    { label: '选项一', value: 'a' },
    { label: '选项二', value: 'b', disabled: flag('disableB') },
    { label: '选项三', value: 'c' },
  ];
}

function CheckboxFixture() {
  return (
    <Checkbox
      options={FormOptions()}
      size={text('size', 'middle') as 'middle'}
      direction={text('direction', 'horizontal') as 'horizontal'}
      disabled={flag('disabled')}
      value={flag('controlled') ? (text('value', 'a').split(',').filter(Boolean) as string[]) : undefined}
      defaultValue={flag('controlled') ? undefined : (text('value', 'a').split(',').filter(Boolean) as string[])}
      onChange={(values) => {
        (window as unknown as { __formValue?: unknown }).__formValue = values;
      }}
    />
  );
}

function RadioFixture() {
  return (
    <Radio
      options={FormOptions()}
      size={text('size', 'middle') as 'middle'}
      direction={text('direction', 'horizontal') as 'horizontal'}
      disabled={flag('disabled')}
      value={flag('controlled') ? text('value', 'a') : undefined}
      defaultValue={flag('controlled') ? undefined : text('value', 'a')}
      onChange={(value) => {
        (window as unknown as { __formValue?: unknown }).__formValue = value;
      }}
    />
  );
}

function SwitchFixture() {
  return (
    <Switch
      size={text('size', 'default') as 'default'}
      disabled={flag('disabled')}
      loading={flag('loading')}
      checked={flag('controlled') ? flag('checked') : undefined}
      defaultChecked={flag('controlled') ? undefined : flag('checked')}
      checkedChildren={text('onText', '')}
      unCheckedChildren={text('offText', '')}
      // 开关没有任何可见文字时，必须有可访问名，否则屏幕阅读器读不出它是
      // 什么（axe: button-name, critical）。真实用法一定会给 label，
      // 夹具给一个默认值以便 a11y 用例覆盖到「正常使用」。
      ariaLabel={text('ariaLabel', '启用通知')}
      onChange={(checked) => {
        (window as unknown as { __formValue?: unknown }).__formValue = checked;
      }}
    />
  );
}

function LoadingFixture() {
  return (
    <Loading
      type={text('type', 'snow') as 'snow'}
      active={!flag('inactive')}
      showBoat={!flag('noBoat')}
      tip={params.has('tip') ? text('tip', '') : undefined}
      delay={Number(text('delay', '0'))}
      fadeDuration={Number(text('fadeDuration', '0.6'))}
      zIndex={Number(text('zIndex', '3000'))}
    />
  );
}

/**
 * 剩余时间用 `remaining`（毫秒）从当前时刻倒推，而不是传绝对时间戳 ——
 * 绝对时间戳在测试运行间会漂移，`remaining` 每次都稳定。
 */
function CountdownFixture() {
  return (
    <Countdown
      value={Date.now() + Number(text('remaining', '3661000'))}
      format={text('format', 'HH:mm:ss')}
      prefix={params.has('prefix') ? text('prefix', '') : undefined}
      size={text('size', 'middle') as 'middle'}
      variant={text('variant', 'default') as 'default'}
      bordered={flag('bordered')}
      reminder={flag('noReminder') ? false : flag('reminder')}
      shake={flag('noShake') ? false : flag('shake') ? Number(text('shakeSeconds', '10')) : false}
      onChange={(remaining) => {
        (window as unknown as { __countdownRemaining?: number }).__countdownRemaining = remaining;
      }}
      onFinish={() => {
        (window as unknown as { __countdownFinished?: number }).__countdownFinished =
          ((window as unknown as { __countdownFinished?: number }).__countdownFinished ?? 0) + 1;
      }}
    />
  );
}

function CountUpFixture() {
  return (
    <CountUp
      start={Number(text('start', '0'))}
      end={Number(text('end', '1000'))}
      duration={Number(text('duration', '0'))}
      isCounting={!flag('paused')}
      decimalPlaces={params.has('decimalPlaces') ? Number(params.get('decimalPlaces')) : undefined}
      decimalSeparator={text('decimalSeparator', '.')}
      thousandsSeparator={text('thousandsSeparator', '')}
      easing={text('easing', 'easeOutCubic') as 'easeOutCubic'}
      updateInterval={Number(text('updateInterval', '0'))}
      prefix={params.has('prefix') ? text('prefix', '') : undefined}
      suffix={params.has('suffix') ? text('suffix', '') : undefined}
      size={text('size', 'middle') as 'middle'}
      variant={text('variant', 'default') as 'default'}
      bordered={flag('bordered')}
      celebrate={flag('celebrate') ? { text: text('celebrateText', '完成') } : false}
      onUpdate={(value) => {
        (window as unknown as { __countupValue?: number }).__countupValue = value;
      }}
      onComplete={() => {
        (window as unknown as { __countupDone?: number }).__countupDone =
          ((window as unknown as { __countupDone?: number }).__countupDone ?? 0) + 1;
      }}
    />
  );
}

function RateFixture() {
  return (
    <Rate
      size={text('size', 'middle') as 'middle'}
      count={Number(text('count', '5'))}
      readonly={flag('readonly')}
      allowClear={!flag('noClear')}
      value={flag('controlled') ? Number(text('value', '0')) : undefined}
      defaultValue={flag('controlled') ? undefined : Number(text('value', '0'))}
      onChange={(value) => {
        (window as unknown as { __formValue?: unknown }).__formValue = value;
      }}
    />
  );
}

function CodeBlockFixture() {
  return (
    <CodeBlock
      code={text('code', '<Button type="primary">Hi</Button>')}
      copyable={!flag('noCopy')}
      onCopy={() => {
        const w = window as unknown as { __codeCopied?: string };
        w.__codeCopied = 'yes';
      }}
    />
  );
}

function CardFixture() {
  return (
    <Card
      type={text('type', 'default') as 'default'}
      color={text('color', 'default') as 'default'}
      pattern={text('pattern', 'none') as 'none'}
      hoverable={flag('hoverable')}
    >
      {text('label', '卡片内容')}
    </Card>
  );
}

function BackgroundFixture() {
  return (
    <Background type={text('type', 'default') as 'default'}>{text('label', '背景内容')}</Background>
  );
}

function ScrollbarFixture() {
  return (
    <Scrollbar
      direction={text('direction', 'vertical') as 'vertical'}
      height={text('height', '120px')}
      width={text('width', '200px')}
      thumbSize={Number(text('thumbSize', '8'))}
      showTrack={flag('showTrack')}
      thumbColor={params.has('thumbColor') ? (params.get('thumbColor') as string) : undefined}
    >
      <div style={{ height: '400px', width: '600px' }}>可滚动内容</div>
    </Scrollbar>
  );
}

function InputFixture() {
  const [value, setValue] = useState(text('defaultValue', ''));
  return (
    <Input
      size={text('size', 'middle') as 'middle'}
      defaultValue={text('defaultValue', '')}
      value={params.has('controlled') ? value : undefined}
      onChange={(event) => {
        setValue(event.target.value);
        (window as unknown as { __inputValue?: string }).__inputValue = event.target.value;
      }}
      allowClear={flag('allowClear')}
      disabled={flag('disabled')}
      shadow={flag('shadow')}
      status={params.has('status') ? (params.get('status') as 'error') : undefined}
      placeholder={text('placeholder', '请输入')}
      prefix={flag('prefix') ? 'P' : undefined}
      suffix={flag('suffix') ? 'S' : undefined}
    />
  );
}

function TabsFixture() {
  const keys = ['one', 'two', 'three'];
  const items = keys.map((key, index) => ({
    key,
    label: `标签${index + 1}`,
    children: `面板${index + 1}`,
  }));
  return (
    <Tabs
      items={items}
      activeKey={params.has('activeKey') ? (params.get('activeKey') as string) : undefined}
      shadow={!flag('noShadow')}
      ariaLabel={text('ariaLabel', '示例标签页')}
      onChange={(key) => {
        (window as unknown as { __tabKey?: string }).__tabKey = key;
      }}
    />
  );
}

function AvatarFixture() {
  const sizeParam = text('size', 'middle');
  const size = /^\d+$/.test(sizeParam) ? Number(sizeParam) : (sizeParam as 'middle');
  if (component === 'avatar-group') {
    return (
      <AvatarGroup maxCount={Number(text('maxCount', '2'))} size={size} gap={Number(text('gap', '8'))}>
        <Avatar>A</Avatar>
        <Avatar>B</Avatar>
        <Avatar>C</Avatar>
      </AvatarGroup>
    );
  }
  return (
    <Avatar
      shape={text('shape', 'circle') as 'circle'}
      size={size}
      src={params.has('src') ? (params.get('src') as string) : undefined}
      alt={text('alt', '头像')}
      gap={Number(text('gap', '4'))}
      icon={flag('icon') ? <span>ICON</span> : undefined}
    >
      {flag('icon') || flag('noText') ? undefined : text('label', 'AB')}
    </Avatar>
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


/**
 * Form —— 契约夹具。
 *
 * 四种场景由 URL 参数切：
 *   缺省            → username（必填）+ age（数字，>= 18）+ submit + reset
 *   preset=initial  → username 的初始值是 tom
 *   layout=vertical → 布局
 *   grid=1          → labelCol span 6 / wrapperCol span 10 offset 2
 *   flags=1         → 一个 hidden 字段与一个 noStyle 字段
 */
function FormFixture() {
  const [finished, setFinished] = useState<string | null>(null);
  const [failedFields, setFailedFields] = useState<string | null>(null);
  const submitRef = useRef<HTMLButtonElement>(null);

  const layout = text('layout', 'horizontal') as 'horizontal' | 'vertical' | 'inline';
  const initialValues = params.get('preset') === 'initial' ? { username: 'tom' } : undefined;
  const withFlags = flag('flags');

  // submit=1：挂载后自动提交一次，让视觉基线能覆盖错误态。
  // 校验是异步的，视觉 spec 会等 `[data-part="failed"]` 出现再截图。
  useEffect(() => {
    if (flag('submit')) submitRef.current?.click();
  }, []);

  const textField = (
    id: string,
    value: unknown,
    onChange: (event: unknown) => void,
    extra: Record<string, string | undefined> = {},
  ) => (
    <input id={id} value={String(value ?? '')} onChange={onChange} {...extra} />
  );

  return (
    <div>
      <Form
        data-part="root"
        layout={layout}
        requiredMark
        labelCol={flag('grid') ? { span: 6 } : undefined}
        wrapperCol={flag('grid') ? { span: 10, offset: 2 } : undefined}
        initialValues={initialValues}
        onFinish={(values) => {
          setFinished(JSON.stringify(values));
          setFailedFields(null);
        }}
        onFinishFailed={(info) => {
          setFailedFields(JSON.stringify(info.errorFields.map((field) => String(field.name))));
        }}
      >
        {withFlags ? (
          <>
            <FormItem name="token" hidden>
              {(field) => textField(field.id, field.value, field.onChange)}
            </FormItem>
            <FormItem name="nickname" noStyle rules={[{ required: true }]}>
              {(field) => textField(field.id, field.value, field.onChange)}
            </FormItem>
          </>
        ) : (
          <>
            <FormItem name="username" label="用户名" rules={[{ required: true }]}>
              {(field) =>
                textField(field.id, field.value, field.onChange, {
                  'aria-errormessage': field['aria-errormessage'],
                })
              }
            </FormItem>
            <FormItem name="age" label="年龄" rules={[{ type: 'number', min: 18 }]}>
              {(field) => textField(field.id, field.value, field.onChange)}
            </FormItem>
          </>
        )}
        <button ref={submitRef} type="submit" data-part="submit">
          提交
        </button>
        <button type="reset" data-part="reset">
          重置
        </button>
      </Form>
      {finished ? <output data-part="result">{finished}</output> : null}
      {failedFields ? <output data-part="failed">{failedFields}</output> : null}
    </div>
  );
}


/**
 * Chart —— 契约夹具。
 *
 * 宽度固定 420：视觉测试要确定性，不能依赖 ResizeObserver 的时序。
 * 数据形状按 `type` 从共享模块取，四个框架用同一份（tests/fixtures/chart-data.ts）。
 */
function ChartFixture() {
  const [clicked, setClicked] = useState<string | null>(null);

  const type = flag('unsupported') ? UNKNOWN_TYPE : text('type', 'column');
  const series = flag('empty') ? [] : chartSeriesFor(type, params.get('preset'));
  const range = chartRangeFor(type);

  return (
    <div style={{ padding: '20px' }}>
      <Chart
        data-part="root"
        type={type as 'column'}
        series={series}
        categories={chartCategoriesFor(type)}
        title="月度统计"
        description="按月的访问与下单"
        width={420}
        height={260}
        regions={chartRegionsFor(type)}
        min={range.min}
        max={range.max}
        legend={!flag('noLegend')}
        tooltip={!flag('noTooltip')}
        showAxes={!flag('noAxes')}
        showLabels={flag('labels')}
        stacked={flag('stacked')}
        smooth={flag('smooth')}
        loading={flag('loading')}
        // 视觉基线截末态：默认不播入场，`?animated=1` 才开。
        animated={flag('animated')}
        entryDuration={Number(text('duration', '800'))}
        // `?candle=volume,movingAverage,drawing` 或 `?candle=advanced`
        defaultCandleFeatures={
          text('candle', '') === 'advanced'
            ? 'advanced'
            : (text('candle', '')
                .split(',')
                .filter(Boolean) as ('volume' | 'movingAverage' | 'drawing')[])
        }
        onDatumClick={(datum) => setClicked(`${datum.name}:${datum.value}`)}
      />
      {clicked ? <output data-part="clicked">{clicked}</output> : null}
    </div>
  );
}

function App() {
  if (component === 'badge') return <BadgeFixture />;
  if (component === 'cursor') return <CursorFixture />;
  if (component === 'footer') return <FooterFixture />;
  if (component === 'input') return <InputFixture />;
  if (component === 'avatar' || component === 'avatar-group') return <AvatarFixture />;
  if (component === 'tabs') return <TabsFixture />;
  if (component === 'divider') return <DividerFixture />;
  if (component === 'title') return <TitleFixture />;
  if (component === 'no-data') return <NoDataFixture />;
  if (component === 'skeleton') return <SkeletonFixture />;
  if (component === 'progress') return <ProgressFixture />;
  if (component === 'back-top') return <BackTopFixture />;
  if (component === 'checkbox') return <CheckboxFixture />;
  if (component === 'radio') return <RadioFixture />;
  if (component === 'switch') return <SwitchFixture />;
  if (component === 'rate') return <RateFixture />;
  if (component === 'loading') return <LoadingFixture />;
  if (component === 'countdown') return <CountdownFixture />;
  if (component === 'count-up') return <CountUpFixture />;
  if (component === 'code-block') return <CodeBlockFixture />;
  if (component === 'tag') return <TagFixture />;
  if (component === 'card') return <CardFixture />;
  if (component === 'background') return <BackgroundFixture />;
  if (component === 'scrollbar') return <ScrollbarFixture />;
  if (component === 'typewriter') return <TypewriterFixture />;
  if (component === 'collapse') return <CollapseFixture />;
  if (component === 'modal') return <ModalFixture />;
  if (component === 'time') return <TimeFixture />;
  if (component === 'pagination') return <PaginationFixture />;
  if (component === 'carousel') return <CarouselFixture />;
  if (component === 'table') return <TableFixture />;
  if (component === 'image') return <ImageFixture />;
  if (component === 'tooltip') return <TooltipFixture />;
  if (component === 'drawer') return <DrawerFixture />;
  if (component === 'select') return <SelectFixture />;
  if (component === 'time-picker') return <TimePickerFixture />;
  if (component === 'notification') return <NotificationFixture />;
  if (component === 'date-picker') return <DatePickerFixture />;
  if (component === 'calendar') return <CalendarFixture />;
  if (component === 'upload') return <UploadFixture />;
  if (component === 'form') return <FormFixture />;
  if (component === 'chart') return <ChartFixture />;
  return <ButtonFixture />;
}

async function bootstrap() {
  if (!flag('nostyles')) await import('../styles.js');
  createRoot(document.getElementById('root')!).render(<App />);
}

void bootstrap();
