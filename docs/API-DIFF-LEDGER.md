# 43 组件 API 差异台账

> 本文件由 `tools/scripts/api-diff-ledger.mjs` 生成，请勿手改。
> 重新生成：`pnpm ledger`；校验：`pnpm check:ledger`。

## 口径

- 比对 `export interface XxxProps` 里**显式声明**的字段，React 取 `<Name>.tsx`，Vue 取 `types.ts`。
- **不展开 `extends`**：两边各自的 `HTMLAttributes` 基类差异不进入本表。
- **不比对默认值、联合类型取值与运行语义**。这些要按 PORTING-PLAN §4.4 逐组件裁决，
  结论写进对应契约文件的 `decision` 字段。
- 字段名按大小写严格比较：`title` 与 `Title` 视为不同字段。
- `children` / `className` / `style` 在 React 侧显式声明、Vue 侧走插槽与 attrs，
  属框架惯用法，单列为「框架惯用」，不计入实质差异。

## 汇总（43 个组件，26 个存在实质字段差异）

| 组件 | React | Vue | 仅 React | 仅 Vue |
| --- | --- | --- | --- | --- |
| Avatar | 7 | 7 | — | — |
| BackTop | 1 | 1 | — | — |
| Background | 2 | 2 | — | — |
| Badge | 7 | 6 | — | — |
| Button | 10 | 8 | `icon` | — |
| Calendar | 5 | 11 | `onChange` | `ariaLabel`、`ariaLabelledBy`、`draggableEvents`、`events`、`modelValue`、`showEventTime`、`width` |
| Card | 5 | 4 | — | — |
| Carousel | 4 | 10 | `onChange` | `ariaLabel`、`autoplay`、`interval`、`loop`、`modelValue`、`pauseOnHover`、`showArrows`、`showDots` |
| Chart | 18 | 18 | `candleFeatures`、`defaultCandleFeatures`、`onCandleFeaturesChange` | `max`、`min`、`valueFormatter` |
| Checkbox | 7 | 6 | `onChange`、`value` | `modelValue` |
| CodeBlock | 5 | 2 | `onCopy` | — |
| Collapse | 6 | 5 | — | `expanded` |
| CountUp | 9 | 9 | — | — |
| Countdown | 9 | 5 | `onChange`、`prefix`、`reminder`、`shake` | — |
| Cursor | 5 | 2 | — | — |
| DatePicker | 5 | 11 | `onChange`、`value` | `allowClear`、`disabled`、`disabledDate`、`format`、`modelValue`、`placeholder`、`size`、`status` |
| Divider | 7 | 4 | `animated` | — |
| Drawer | 9 | 9 | `onClose` | `maskStyle` |
| Footer | 4 | 2 | — | — |
| Form | 11 | 11 | — | — |
| Image | 10 | 9 | `onLoad` | — |
| Input | 8 | 14 | `onChange`、`onClear` | `clearAriaLabel`、`defaultValue`、`disabled`、`maxLength`、`modelValue`、`placeholder`、`readonly`、`type` |
| Loading | 7 | 7 | — | — |
| Modal | 7 | 10 | `onClose` | `maskStyle`、`showFooter`、`typeSpeed`、`typewriter` |
| NoData | 8 | 7 | — | — |
| Notification | 2 | 2 | — | — |
| Pagination | 6 | 11 | `onChange` | `disabled`、`pageSizeOptions`、`showQuickJumper`、`showSizeChanger`、`showTotal`、`variant` |
| Progress | 9 | 6 | `animated`、`color`、`tone`、`wave` | `infoPosition` |
| Radio | 7 | 6 | `onChange`、`value` | `modelValue` |
| Rate | 7 | 7 | `onChange` | `modelValue` |
| Scrollbar | 9 | 0 | `direction`、`height`、`maxHeight`、`maxWidth`、`showTrack`、`thumbColor`、`thumbSize`、`width` | — |
| Select | 3 | 12 | `onChange`、`value` | `allowClear`、`ariaLabel`、`ariaLabelledBy`、`clearAriaLabel`、`disabled`、`filterOption`、`modelValue`、`notFoundContent`、`optionFilterProp`、`placeholder`、`showSearch` |
| Skeleton | 11 | 8 | — | — |
| Switch | 8 | 8 | `onChange` | `modelValue` |
| Table | 3 | 3 | — | — |
| Tabs | 4 | 7 | `onChange` | `ariaLabel`、`leafAnimation`、`modelValue`、`shadow` |
| Tag | 6 | 5 | `onClose` | `disabled` |
| Time | 4 | 0 | `dateFormat`、`locale`、`variant`、`weekdayFormat` | — |
| TimePicker | 3 | 14 | `onChange`、`value` | `allowClear`、`ariaLabel`、`ariaLabelledBy`、`disabled`、`format`、`hourStep`、`minuteStep`、`modelValue`、`open`、`placeholder`、`secondStep`、`size`、`status` |
| Title | 6 | 3 | — | — |
| Tooltip | 8 | 5 | — | — |
| Typewriter | 5 | 5 | — | — |
| Upload | 11 | 13 | `fileList`、`onPreview`、`progress` | `ariaLabel`、`beforeUpload`、`drag`、`modelValue`、`tip` |

## 差异明细

### Button

- 共有：`block`、`danger`、`disabled`、`ghost`、`htmlType`、`loading`、`size`、`type`
- 仅 React（需裁决）：`icon`
- 仅 Vue（需裁决）：—
- 框架惯用（不计入差异）：仅 React `children`；仅 Vue —

### Calendar

- 共有：`defaultPanelValue`、`defaultValue`、`panelValue`、`value`
- 仅 React（需裁决）：`onChange`
- 仅 Vue（需裁决）：`ariaLabel`、`ariaLabelledBy`、`draggableEvents`、`events`、`modelValue`、`showEventTime`、`width`

### Carousel

- 共有：`activeIndex`、`defaultActiveIndex`
- 仅 React（需裁决）：`onChange`
- 仅 Vue（需裁决）：`ariaLabel`、`autoplay`、`interval`、`loop`、`modelValue`、`pauseOnHover`、`showArrows`、`showDots`
- 框架惯用（不计入差异）：仅 React `children`；仅 Vue —

### Chart

- 共有：`categories`、`colors`、`description`、`height`、`highlight`、`legend`、`selectable`、`series`、`showAxes`、`showLabels`、`smooth`、`stacked`、`title`、`tooltip`、`type`
- 仅 React（需裁决）：`candleFeatures`、`defaultCandleFeatures`、`onCandleFeaturesChange`
- 仅 Vue（需裁决）：`max`、`min`、`valueFormatter`

### Checkbox

- 共有：`defaultValue`、`direction`、`disabled`、`options`、`size`
- 仅 React（需裁决）：`onChange`、`value`
- 仅 Vue（需裁决）：`modelValue`

### CodeBlock

- 共有：`code`、`copyable`
- 仅 React（需裁决）：`onCopy`
- 仅 Vue（需裁决）：—
- 框架惯用（不计入差异）：仅 React `className`、`style`；仅 Vue —

### Collapse

- 共有：`answer`、`defaultExpanded`、`disabled`、`question`
- 仅 React（需裁决）：—
- 仅 Vue（需裁决）：`expanded`
- 框架惯用（不计入差异）：仅 React `className`、`style`；仅 Vue —

### Countdown

- 共有：`bordered`、`format`、`size`、`value`、`variant`
- 仅 React（需裁决）：`onChange`、`prefix`、`reminder`、`shake`
- 仅 Vue（需裁决）：—

### DatePicker

- 共有：`defaultValue`、`picker`、`range`
- 仅 React（需裁决）：`onChange`、`value`
- 仅 Vue（需裁决）：`allowClear`、`disabled`、`disabledDate`、`format`、`modelValue`、`placeholder`、`size`、`status`

### Divider

- 共有：`icon`、`iconGap`、`iconSize`、`type`
- 仅 React（需裁决）：`animated`
- 仅 Vue（需裁决）：—
- 框架惯用（不计入差异）：仅 React `className`、`style`；仅 Vue —

### Drawer

- 共有：`footer`、`height`、`maskClosable`、`open`、`placement`、`pushBackground`、`title`、`width`
- 仅 React（需裁决）：`onClose`
- 仅 Vue（需裁决）：`maskStyle`

### Image

- 共有：`alt`、`color`、`height`、`lazy`、`preview`、`src`、`stampYear`、`variant`、`width`
- 仅 React（需裁决）：`onLoad`
- 仅 Vue（需裁决）：—

### Input

- 共有：`allowClear`、`prefix`、`shadow`、`size`、`status`、`suffix`
- 仅 React（需裁决）：`onChange`、`onClear`
- 仅 Vue（需裁决）：`clearAriaLabel`、`defaultValue`、`disabled`、`maxLength`、`modelValue`、`placeholder`、`readonly`、`type`

### Modal

- 共有：`footer`、`maskClosable`、`open`、`title`、`variant`、`width`
- 仅 React（需裁决）：`onClose`
- 仅 Vue（需裁决）：`maskStyle`、`showFooter`、`typeSpeed`、`typewriter`

### Pagination

- 共有：`current`、`defaultCurrent`、`defaultPageSize`、`pageSize`、`total`
- 仅 React（需裁决）：`onChange`
- 仅 Vue（需裁决）：`disabled`、`pageSizeOptions`、`showQuickJumper`、`showSizeChanger`、`showTotal`、`variant`

### Progress

- 共有：`infoFormat`、`percent`、`showInfo`、`size`、`variant`
- 仅 React（需裁决）：`animated`、`color`、`tone`、`wave`
- 仅 Vue（需裁决）：`infoPosition`

### Radio

- 共有：`defaultValue`、`direction`、`disabled`、`options`、`size`
- 仅 React（需裁决）：`onChange`、`value`
- 仅 Vue（需裁决）：`modelValue`

### Rate

- 共有：`allowClear`、`count`、`defaultValue`、`readonly`、`size`、`value`
- 仅 React（需裁决）：`onChange`
- 仅 Vue（需裁决）：`modelValue`

### Scrollbar

- 共有：—
- 仅 React（需裁决）：`direction`、`height`、`maxHeight`、`maxWidth`、`showTrack`、`thumbColor`、`thumbSize`、`width`
- 仅 Vue（需裁决）：—
- 框架惯用（不计入差异）：仅 React `children`；仅 Vue —

### Select

- 共有：`options`
- 仅 React（需裁决）：`onChange`、`value`
- 仅 Vue（需裁决）：`allowClear`、`ariaLabel`、`ariaLabelledBy`、`clearAriaLabel`、`disabled`、`filterOption`、`modelValue`、`notFoundContent`、`optionFilterProp`、`placeholder`、`showSearch`

### Switch

- 共有：`checked`、`checkedChildren`、`defaultChecked`、`disabled`、`loading`、`size`、`unCheckedChildren`
- 仅 React（需裁决）：`onChange`
- 仅 Vue（需裁决）：`modelValue`

### Tabs

- 共有：`activeKey`、`defaultActiveKey`、`items`
- 仅 React（需裁决）：`onChange`
- 仅 Vue（需裁决）：`ariaLabel`、`leafAnimation`、`modelValue`、`shadow`

### Tag

- 共有：`closable`、`color`、`size`、`variant`
- 仅 React（需裁决）：`onClose`
- 仅 Vue（需裁决）：`disabled`
- 框架惯用（不计入差异）：仅 React `children`；仅 Vue —

### Time

- 共有：—
- 仅 React（需裁决）：`dateFormat`、`locale`、`variant`、`weekdayFormat`
- 仅 Vue（需裁决）：—

### TimePicker

- 共有：`defaultValue`
- 仅 React（需裁决）：`onChange`、`value`
- 仅 Vue（需裁决）：`allowClear`、`ariaLabel`、`ariaLabelledBy`、`disabled`、`format`、`hourStep`、`minuteStep`、`modelValue`、`open`、`placeholder`、`secondStep`、`size`、`status`

### Upload

- 共有：`accept`、`defaultFileList`、`directory`、`disabled`、`listType`、`maxCount`、`multiple`、`showUploadList`
- 仅 React（需裁决）：`fileList`、`onPreview`、`progress`
- 仅 Vue（需裁决）：`ariaLabel`、`beforeUpload`、`drag`、`modelValue`、`tip`

## 未进入字段比对的组件

- `vue/Scrollbar`：该框架没有这个组件（Vue 版缺 Scrollbar）
- `vue/Time`：Props 是 type 别名（如 `type TimeProps = HTMLAttributes`），无法逐字段解析
