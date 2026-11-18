# 07 · 自动化脚本说明

> 全部通过 CDP 驱动本机 Chrome，零安装（复用 DSH 仓库自带的 Playwright）。
> 2026-11-04 实测可用；脚本按当天页面结构编写，界面改版后选择器可能失效。

---

## 一、环境准备

### 1.1 起浏览器（沙箱环境必须加两个参数）

```powershell
$chrome = 'C:\Program Files\Google\Chrome\Application\chrome.exe'
$profile = '<工作区>\.agent-browser-ws\profile'
Start-Process $chrome -ArgumentList @(
  "--user-data-dir=$profile",
  '--remote-debugging-port=9333',
  '--disable-crash-reporter',      # 关键：不加会在沙箱里 crashpad OpenProcess 0x5 自退
  '--remote-allow-origins=*',
  '--no-first-run','--no-default-browser-check'
)
```

验证：`Invoke-RestMethod http://127.0.0.1:9333/json/version`

### 1.2 依赖

- Node ≥ 18（实测 v24）
- Playwright：`D:/AI/deepseek-harness-master/apps/web/node_modules/playwright`
- 登录态：CAS 会话级 cookie，**浏览器进程一关就失效**，必须人工登录

> 注意：`agent-browser` CLI 在本机连 CDP 会超时（10060），不要用；统一用 `cdp.cjs`。

---

## 二、脚本清单

### `cdp.cjs` —— 主力（Playwright over CDP）

```bash
node cdp.cjs list                          # 列出页面
node cdp.cjs frames                        # 列出 iframe
node cdp.cjs eval "document.title"         # 执行 JS 并返回
node cdp.cjs evalfile script.js            # 执行 JS 文件（推荐，避免引号地狱）
node cdp.cjs text 2000                     # 正文前 2000 字
node cdp.cjs shot out.png [full]           # 截图
node cdp.cjs click "tr:has-text('BZSH-xxx') button"
node cdp.cjs click "div.FD26IYC-D-c:has-text('保存')"
node cdp.cjs press "textarea" "Enter"
```

环境变量：

| 变量 | 作用 |
|---|---|
| `CDP_URL` | 默认 `http://127.0.0.1:9333` |
| `CDP_PAGE` | 页面序号或 URL 片段 |
| `CDP_FRAME` | 目标 iframe（规则编辑器用 `rule/index.html`） |

### `pw2.cjs` —— 坐标级操作

```bash
node pw2.cjs clickxy 950 417        # 真实鼠标点击（带 mousedown/mouseup）
node pw2.cjs dblclickxy 960 443     # 双击（生效日期列必须双击）
node pw2.cjs press Tab              # 键盘
node pw2.cjs typestr "RULE0003"     # 键盘输入（中文可用）
node pw2.cjs typexy 700 443 "文本"  # 点击+输入
```

### `pw3.cjs` —— 网格横向滚动

```bash
node pw3.cjs 900 417 900    # 在 (900,417) 处横向滚动 900px
```

GXT 网格列超出视口时用它把「生效时间 / 规则类型」滚进可视区。

### `dismiss.js` —— 关掉 GWT 提示框

```bash
node cdp.cjs evalfile dismiss.js
```

定位 `div.FD26IYC-D-c` 且文本为「确定」的按钮并点击。

### `set-rtype.js` —— 填规则类型

演示用：点击规则类型单元格 → 原生 setter 写值 → 派发 input → Tab。
（实测更稳的是 `clickxy` + `typestr` + `press Tab`，见 01 章）

### `build-attach-cond.js` —— 建「附件↔附件」条件

把「附件影像.付款凭证.支付时间 小于 附件影像.差旅费发票.开票日期」整条搭完，
含三级字段树导航。可作为其他条件的模板改字段名。

### `add-actions2.js` —— 加「那么/否则」动作

依次给两个动作行加「信息输出 → 输入值 → 文案」。

---

## 三、推荐执行顺序

```text
1. cdp.cjs list                     确认页面/登录态
2. 人工点「+增加」
3. pw2 clickxy ×N  + typestr       填名称/描述（Enter 提交）
4. pw2 dblclickxy + typestr + Tab  填生效日期
5. pw2 clickxy + typestr + Tab     填规则类型 RULE0003
6. cdp.cjs click "tr:has-text('BZSH-…') button"   打开规则详情
7. CDP_FRAME=rule/index.html evalfile build-attach-cond.js
8. CDP_FRAME=rule/index.html evalfile add-actions2.js
9. CDP_FRAME=rule/index.html click "button:has-text('保存')"   看到"保存成功"
10. cdp.cjs click "button:has-text('×')"                       关闭弹窗
11. pw2 clickxy 1352 185                                       列表保存
12. evalfile dismiss.js                                        关"保存成功！"
```

---

## 四、坐标基准

当天窗口 CSS 尺寸 **1536×824**（截图 1920×923，比例 1.25）。常用点：

| 目标 | CSS 坐标 |
|---|---|
| 工具条「保存」 | (1352,185) |
| 提示框「确定」 | (768,416) |
| 第 8 行「规则详情」 | (647,444) |
| 第 8 行「名称」 | (700,443) |
| 第 8 行「描述」 | (1000,443) |
| 第 8 行「生效日期」 | (960,443) 双击 |
| 第 8 行「规则类型」 | (1060,443) |

> 窗口缩放/滚动都会改变这些值，**每次先量 `td` 的 rect 再点**。

---

## 五、失败排查

| 症状 | 原因 | 处置 |
|---|---|---|
| `ERR frame not found: rule/index.html` | 弹窗没开或已关 | 先确认 `#ruleDetailIframe` 存在 |
| 点击超时 `locator.click Timeout` | 元素被遮挡/不可见 | 改用 `clickxy` 坐标点 |
| 填了但单元格为空 | 提交键不对 | 类型用 `Tab`，文本用 `Enter` |
| 弹「类型编号不存在」 | 输了中文或数字 | 输 `RULE0003` 这类编码 |
| `Chrome exited early` | 缺 `--disable-crash-reporter` | 见 1.1 |
