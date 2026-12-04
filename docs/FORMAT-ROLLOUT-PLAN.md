# 全仓 Oxfmt 格式化铺开计划

> 状态：待执行（配置已就绪，尚未动任何源文件）
>
> 日期：2026-12-04
>
> 工具：vite-plus 1.9.0 的 `vp fmt`（底层 Oxfmt）
>
> 前置：`vite.config.ts` 的 `fmt.singleQuote` 已生效（见 §1）

本文只讲**怎么安全地把格式化铺满全仓**，不讨论格式风格本身。文中文件数、diff 行数
均取自本仓的实测（命令见附录 A）；凡是推断而非实测的，会写明"待验证"。

---

## 0. 结论摘要

| #   | 事项             | 结论                                                                         |
| --- | ---------------- | ---------------------------------------------------------------------------- |
| 1   | 需要格式化的文件 | **352 个**（排除生成物后，实测）                                             |
| 2   | 预计 diff 规模   | **+9,322 / −8,631 行**，净 +691（实测）                                      |
| 3   | 生成物           | **4 类必须排除**，其中 2 类有 `--check` 门禁，格式化后会立刻让门禁失败（§3） |
| 4   | 非纯空白改动     | 3 类：冗余括号、文件末尾空行、Less 续行对齐（会改变 dist 字节，§4）          |
| 5   | 批次             | 6 批，每批一个 commit（§5）                                                  |
| 6   | 回滚             | 逐批 `git revert`；纯格式改动无数据迁移（§7）                                |

---

## 1. 现状

### 1.1 已完成

- 根 `vite.config.ts` 的 `fmt` 块从 `{}` 改为 `{ singleQuote: true }`。
  仓库存量代码统一用单引号，Oxfmt 默认双引号，不配置会让全仓 diff 从 1291 个文件
  涨到 1741 个（实测），其中约 450 个纯粹是引号翻转，无审查价值。
- 同一文件的引号本身已按新配置格式化（`import ... from 'vite-plus'`），
  `vp fmt vite.config.ts --check` 通过。
- `packages/styles/scripts/build.mjs` 的 `COMPONENTS` 长行已折行
  （顺手修了漏掉的 `loading` / `countdown` / `count-up`，与本计划无关）。

### 1.2 配置形态

```ts
fmt: {
  singleQuote: true,
  ignorePatterns: [
    'icons/**',
    'docs/CONTRACTS.md',
    'docs/API-DIFF-LEDGER.md',
    'tools/contracts/generated/**',
  ],
},
```

`ignorePatterns` 尚未写入，属于本计划第 0 批（§5）。实测加入后
`vp fmt --list-different` 从 1291 个文件降到 352 个，四类生成物全部消失。

---

## 2. 差异口径

### 2.1 按目录

| 目录            | 文件数  | 说明                                                                           |
| --------------- | ------- | ------------------------------------------------------------------------------ |
| `packages/`     | 209     | solid 47、react 44、vue 39、styles 38、svelte 17、icons 15、core 8、messages 1 |
| `apps/website/` | 64      | 只涉及 `apps/website`，不含 `animal-island-ui` 等相邻仓                        |
| `tools/`        | 46      | contracts 34、build-icons 8、scripts 4                                         |
| `tests/`        | 27      | specs 21、fixtures 5、visual 1                                                 |
| `docs/`         | 3       | 手写文档；`CONTRACTS.md` 与 `API-DIFF-LEDGER.md` 已排除                        |
| 仓库根          | 3       | `AGENTS.md`、`RELEASING.md`、`pnpm-workspace.yaml`                             |
| **合计**        | **352** |                                                                                |

### 2.2 按类型

| 类型    | 文件数 | 主要改动                          |
| ------- | ------ | --------------------------------- |
| `.ts`   | 142    | 折行、`extends` 换行位置          |
| `.tsx`  | 114    | 多行 JSX 属性合并回一行           |
| `.less` | 37     | 4 空格缩进 → 2 空格（整文件重排） |
| `.vue`  | 16     | 与 `.ts` 同类折行                 |
| `.json` | 15     | 短数组折叠、`package.json` 键排序 |
| `.md`   | 12     | 表格列宽对齐                      |
| `.mjs`  | 9      | 折行                              |
| `.css`  | 4      | 折行                              |
| `.js`   | 2      | 折行                              |
| `.yaml` | 1      | 列表项引号改单引号                |

`packages/icons/*/src/icons/*.ts` 是生成物，但已被 `.gitignore` 覆盖，
`vp fmt` 默认读 `.gitignore`，因此不在 352 之内（实测）。

---

## 3. 必须排除的生成物

这四类都不是手写源，格式化会造成「生成 → 格式化 → 重新生成 → 又不一致」的循环，
其中两类有自动门禁，会直接让 `pnpm check` 失败。

| 路径                                       | 数量 | 生成者                                                                     | 不排除的后果                                                                                    |
| ------------------------------------------ | ---- | -------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------- |
| `icons/*.json`                             | 936  | `tools/build-icons/scripts/import-naive-meta.py`（`json.dumps(indent=2)`） | 单元素 `categories` 数组被折叠成一行，下次 `pnpm sync:icon-meta` 又展开（实测差异样例见附录 B） |
| `docs/CONTRACTS.md`                        | 1    | `tools/contracts/src/generate.mjs`                                         | `pnpm check:contracts` 用**字符串精确比对**，格式化后 1,852 行表格对齐差异会让门禁永久失败      |
| `docs/API-DIFF-LEDGER.md`                  | 1    | `tools/scripts/api-diff-ledger.mjs`                                        | `pnpm check:ledger` 同样按文件内容比对，90 行表格差异会让门禁失败                               |
| `tools/contracts/generated/contracts.json` | 1    | `renderWhitelist()`（`JSON.stringify`）                                    | 数组被折叠，重新生成即回退；`check:contracts` 会报不同步                                        |

**不排除也不该动**：`packages/messages/src/types.ts`、`packages/messages/src/zh-CN.ts`
同样是生成物，但当前输出恰好符合 Oxfmt（不在差异清单里）。本次不需要处理；
若将来改动生成器模板，需重新确认一次。

---

## 4. 已知的非纯空白改动

Oxfmt 不是只改空白。下列改动语义等价，但必须在审查时逐条确认，
不能靠「格式化提交只看 stat」放过。

| 类型          | 实例                                                                                                   | 影响                                                                                                                                                         |
| ------------- | ------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| 删冗余括号    | `packages/core/src/scroll.ts`：`1 - ((-2 * p + 2) ** 2) / 2` → `1 - (-2 * p + 2) ** 2 / 2`             | 运算符优先级不变，语义相同                                                                                                                                   |
| 删多余空行    | `tools/contracts/contracts/*.ts` 中 19 个文件的连续空行；`packages/vue/test/progress.test.ts` 末尾空行 | 无                                                                                                                                                           |
| 键排序        | 14 个 `package.json`（`files`、`publishConfig` 等前移）                                                | pnpm 不依赖键序；需跑一次 `pnpm install --frozen-lockfile` 确认锁文件不变                                                                                    |
| Less 续行对齐 | `card.less`、`image.less` 等多行属性值的第二行缩进                                                     | **会改变 dist 字节**：实测 `animal.css`、`animal-full.css`、`components/card.css`、`components/image.css` 4 个产物 sha256 变化，差异全部是空白，CSS 语义不变 |

最后一条决定了 §5 第 5 批的验证方式：构建后要比对产物，并接受这 4 个文件的空白差异，
而不是要求「产物零 diff」。

---

## 5. 分批执行

每批单独一个 commit，批内只做格式化，不夹带功能改动。
命令统一在主工作区执行（临时 worktree 缺 `node_modules`，pnpm 会拒绝 symlink，
实测 `ERR_PNPM_UNSAFE_TASK_RUN_STATE_PATH`）。

| 批次 | 范围                                                   | 文件数 | 提交信息                           |
| ---- | ------------------------------------------------------ | ------ | ---------------------------------- |
| 0    | `vite.config.ts` 写入 `ignorePatterns`                 | 1      | `chore(fmt): 排除生成物`           |
| 1    | `tools/`、`tests/`、根三文件                           | 76     | `chore(fmt): 格式化工具链与测试`   |
| 2    | `packages/core`、`packages/messages`、`packages/icons` | 24     | `chore(fmt): 格式化 core 与图标包` |
| 3    | `packages/react`、`packages/solid`                     | 91     | `chore(fmt): 格式化 react / solid` |
| 4    | `packages/vue`、`packages/svelte`                      | 56     | `chore(fmt): 格式化 vue / svelte`  |
| 5    | `packages/styles`                                      | 38     | `chore(fmt): 格式化样式包`         |
| 6    | `apps/website`、`docs/` 手写文档                       | 67     | `chore(fmt): 格式化站点与文档`     |

每批的写法：

```bash
vp fmt <该批路径...> --write
vp fmt <该批路径...> --check
git add -A && git commit -m "chore(fmt): ..."
```

批 0 之后、批 1 之前，先跑一次全仓 `vp fmt --list-different`，确认数量是 352。
若数字变化，说明有别的东西在此期间生成过，先查清楚再继续。

---

## 6. 每批验证

| 批次 | 验证命令                                                                                                     | 说明                                                                                |
| ---- | ------------------------------------------------------------------------------------------------------------ | ----------------------------------------------------------------------------------- |
| 0    | `vp fmt --list-different \| wc -l`                                                                           | 期望 352                                                                            |
| 1    | `pnpm check:contracts`、`pnpm check:ledger`、`pnpm check:exports`、`pnpm lint:vite-imports`                  | 契约源被格式化后，生成物必须仍然对得上                                              |
| 1    | `pnpm install --frozen-lockfile`                                                                             | 确认 `pnpm-workspace.yaml` 改引号不影响锁文件                                       |
| 2    | `pnpm typecheck:icons`、`pnpm typecheck:tests`；`packages/core` 可单独 `tsc -p tsconfig.build.json --noEmit` | core 不依赖其它 workspace 包，可独立验证（实测通过）                                |
| 3    | `pnpm build:components` 后跑 `pnpm typecheck:components`、`pnpm test:components`                             | 跨包类型依赖需要先 build，否则报 `Cannot find module '@animal-island/core'`（实测） |
| 4    | 同批 3，另加 `vue-tsc`、`svelte-check` 对应的 `typecheck` 脚本                                               |                                                                                     |
| 5    | `pnpm --filter @animal-island/styles build`；对比 38 个 CSS 的 sha256                                        | 预期且仅允许 4 个文件出现空白差异（§4）                                             |
| 6    | `pnpm --filter @animal-island/website build`；`pnpm check:ledger`                                            | 站点读 `components.json`，确认数组折叠不影响渲染                                    |

可选的终验（更慢）：`pnpm test:visual` 需要浏览器，样式批改动若通过产物比对，
视觉测试可只在最后一批跑一次。

---

## 7. 提交与回滚

- **逐批提交**：审查粒度小，出问题时只回滚一批。
- **回滚**：`git revert <sha>`。纯格式改动不涉及数据或协议，revert 无副作用。
- **不要**把格式化与功能修复混在同一个 commit；本仓的 `check:ledger`、`check:contracts`
  依赖生成物逐字节稳定，混提交会让定位变难。
- 若中途发现某批 diff 里出现非空白改动且看不懂，停下来单独看那个文件，
  不要继续往下推。

---

## 8. 固化：防止格式回退

当前仓库**没有** `.github/` 目录，也没有 pre-commit 钩子（`.git/hooks` 下只有
`docs.url`），所以现在没有任何机制阻止新代码写回旧风格。

两个可选落点：

1. **本地钩子**：`vp staged`（vite-plus 自带，对暂存文件跑格式化 + lint）。
   需要写 `.git/hooks/pre-commit`，或用 `vp hooks` 安装。
2. **CI 门禁**：新增 workflow 跑 `vp fmt --check`。这会把 352 个文件的格式状态
   变成硬约束，前提是本计划已全部执行完。

两者都属于另一件事，本计划执行完再决定；不在格式化批次里夹带。

---

## 9. 未决事项

| #   | 问题         | 选项 A（推荐）                                   | 选项 B                                                    |
| --- | ------------ | ------------------------------------------------ | --------------------------------------------------------- |
| 1   | 生成物的处理 | 用 `ignorePatterns` 排除（§1.2），生成器保持现状 | 改 4 个生成器的输出，使其符合 Oxfmt，再把生成物纳入格式化 |
| 2   | 批次粒度     | 6 批 6 个 commit                                 | 单 commit `vp fmt . --write`，回滚更简单但 diff 不可审    |
| 3   | 门禁落点     | 先只做本地钩子                                   | 钩子 + CI，同时把 `vp check` 加进 PR 流程                 |

选项 A/B 的取舍：B 能消除「手写源与生成物格式分叉」的长期隐患，但要改
`generate.mjs`、`api-diff-ledger.mjs`、`import-naive-meta.py` 三处输出逻辑，
并让 936 个图标 JSON 重新生成一次——那是独立的一次改动，不应和格式化混在一起。

---

## 附录 A：测量命令

```bash
# 待格式化清单（读 .gitignore，跳过 node_modules / dist）
vp fmt --list-different > /tmp/fmt-list.txt

# 按目录 / 扩展名统计
awk -F/ '{print $1}' /tmp/fmt-list.txt | sort | uniq -c | sort -rn
sed 's|.*\.||' /tmp/fmt-list.txt | sort | uniq -c | sort -rn

# diff 规模（在临时 worktree 的 base commit 上执行）
vp fmt . --write && git diff --stat
```

实测环境：vite-plus 1.9.0，8 线程，352 文件耗时约 0.5 s（不含读盘）。

## 附录 B：生成物差异样例

`icons/yacht.json`（sync 脚本输出 → Oxfmt 输出）：

```diff
-  "categories": [
-    "transport"
-  ]
+  "categories": ["transport"]
```

`docs/CONTRACTS.md`（表格对齐）：

```diff
-| part | 类名 |
-| --- | --- |
+| part     | 类名                    |
+| -------- | ----------------------- |
```

两处都只是排版，但分别是 `pnpm sync:icon-meta` 和 `pnpm check:contracts` 的输入/输出，
所以选择排除而不是就地格式化。
