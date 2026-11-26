# 给 DeepSeek：保险费“开始前条件”批量配置的解决方法

日期：2026-11-11。原问题已完成配置，并在用户指出名称回显问题后修正、重新验证。

> **历史操作记录：** 本文的账号、`ruleId`、CDP 端口、Playwright 路径、`ruleSave` 接口和保存报文均为 2026-11-11 当时记录，不是当前工具、接口或授权指南。当前可用工具、登录、权限和字段须重新核实；不要连接历史端口、复用旧 UUID 或直接重放旧请求。

## 1. 当前结论和任务状态

- 环境：`https://fip.cscec.com/`，标准审核规则配置 → 标准规则维护 → 通用报销单。
- 业务编号：`BZSH-6280750173`，保单保费金额与单据金额一致性校验。
- 本次内部 `ruleId`：`5230d1cd-e970-475a-9e5b-d58a88e085a9`。后续须从当前页面重新核对，不能只依赖历史编号。
- 原交接文档写“33 个”，但附表实际有 **34 个不重复编码**；用户已明确确认：以附表为准，配置全部 34 个。
- 最终配置：开始前条件为一个 `or` 组，34 条 `CSBXQTFY.F_BXFYXM Contain 对应编码`。
- 保存成功，关闭重开后 34 条都有名称和编码，且控件值均能匹配实际字典选项。
- 已再做一次未替换请求的普通保存并重开，结果仍正确。原金额条件、那么、否则正文未变。
- 规则已经配好。接手应先读取和核对，不要重复新增条件或直接重放旧保存参数。

## 2. 第一个卡点：搜索词没有发送到服务端

该字典控件的当前实现将“输入搜索词”和“请求服务端搜索”分开：

- `onSearch` 只更新搜索文本。
- `onInputKeyDown` 在按 **Enter** 时，才将输入值作为 `FilterDCTCond` 调用字典接口。
- 下拉可用 **ArrowDown** 打开。

本次实测可行的原生序列：

```js
const input = frame.locator('input.ant-select-selection-search-input').nth(3);
await input.press('ArrowDown');
await input.fill('00700080');
await input.press('Enter');
// 等待对应字典响应，确认候选项中包含准确编码，再点击该选项。
```

实测请求：

```json
{
  "unitId": "",
  "returnAllData": false,
  "clientId": "",
  "groupType": "flat",
  "tableName": "CSYWMXZD",
  "FilterDCTCond": "00700080"
}
```

接口：`POST /rule/dictHelp/getDictHelpData_ZJ`。本次编码搜索返回 3 项，其中存在准确的“管理费用\保险费 (00700080)”。因此不能默认点击第一个模糊匹配结果，要核对完整编码。

仅 `fill()`、失焦或按 ArrowDown，不足以证明服务端已经过滤。应检查实际发出的请求和返回选项。

## 3. 第二个卡点：编码落库，不代表重开时能匹配字典选项

第一次批量保存后，服务端重新加载结果确实保留了全部 34 个编码，但界面只有前 3 条显示名称，后 31 条只显示编码。用户指出后，进一步检查发现：

1. 编辑器默认查询未过滤的字典，只返回前 100 项。
2. 前 3 个保险费科目在这 100 项中，其余 31 个不在。
3. 控件虽持有已保存的编码，但当前 `options` 中找不到对应项，Ant Design 就直接显示编码。
4. 只在保存 XML 中附加 `content-label`，没有解决本次重新加载后缺少匹配选项的问题。
5. 临时拦截字典请求并过滤，只能解决当前加载；去掉拦截再重开，问题会复现。

所以本次最终方案还必须处理字典初始化加载范围。

## 4. 持久修正：设置该条件字段的字典帮助过滤元数据

前端字典组件初始化时会读取字段的 `foreignKey_where`，并将它作为 `FilterDCTCond` 发送。因此将这 34 条条件左值的：

```xml
foreignKey="CSYWMXZD" foreignKey_where=""
```

改为：

```xml
foreignKey="CSYWMXZD" foreignKey_where="保险费"
```

结果：每次重新打开规则，字典帮助组件原生请求“保险费”的过滤结果。本次返回的 100 项中包含全部 34 个目标编码，34 个控件都能匹配真实选项并显示名称。

**必须区分两件事：**

- `foreignKey_where="保险费"`：字典帮助候选项的加载范围；过滤结果仍可能包含社会保险费。
- 每条规则的 `value content="具体编码"`：实际配置的条件值；仍严格使用用户确认的 34 个明确编码。

没有把业务条件改成一条“包含保险费”，也没有选择过滤结果中的社会保险费。此次修改只作用于该规则的字段帮助元数据，没有修改系统全局前端或后台代码。

这是在本系统当前实现下实测有效的配置方式。其它版本、字典或过滤语法需先验证，不要直接套用。

## 5. 批量配置如何保存

从一条在编辑器中配完整的条件捕获正式保存请求，复用系统自己生成的结构，而非猜测结构。

- 接口：`POST /rule/api/ruleSave`。
- 请求体是 JSON，其中 `ruleCon` 是 **XML 字符串**，不是条件 JSON 数组。
- 同一请求还带 `ruleId`、`ruleVar`、`systemId`、`libId`、`envRoot` 等上下文。应保留当前页面生成的上下文，不可省略或盲用历史值。
- 开始前条件的 XML 标签拼写是 **`befor`**，不是 `before`。
- “或者”对应 `<or>`，“包含”对应 `op="Contain"`。

结构示意（单项；完整有效参数见本次最终普通保存记录）：

```xml
<befor>
  <or>
    <atom op="Contain">
      <left var-category="CSBXQTFY"
            var-library="通用报销单"
            var="F_BXFYXM"
            var-label="报销费用事项"
            datatype="String"
            variable-id="100300020002"
            var-definition="费用事项"
            foreignKey="CSYWMXZD"
            foreignKey_where="保险费"
            isForeignKey="1"
            url=""
            type="variable"></left>
      <value content="00700080" type="Input"></value>
    </atom>
  </or>
</befor>
```

本次先克隆有效单项，逐项写入真实字典中的编码和名称，只扩展 `befor`。随后修正上述字典帮助元数据，再用编辑器普通保存验证其能自然保留。不要直接执行旧参数覆盖当前规则；先备份当前加载结果，并检查他人是否已有后续修改。

## 6. 正确的验收顺序

1. 对照用户确认的编码清单检查数量、唯一性、缺项和多项。本次是 34 项。
2. 检查左值均为 `CSBXQTFY.F_BXFYXM`，操作符均为 `Contain`，组连接符为 `or`。
3. 保存接口 `success=true`，同时编辑器显示“保存成功”。不能只看 HTTP 200。
4. 关闭并重新打开详情，检查服务端重新加载的编码和结构仍然一致。
5. 检查全部控件都能匹配真实字典 option，显示“名称（编码）”；不能仅统计界面有 34 行。
6. 检查代表性下拉选项实际有选中标记。本次额外检查了第四条。
7. 不替换保存请求，再做一次编辑器普通保存、关闭和重开，确认字典范围和名称回显仍保留。
8. 对比原金额条件、那么、否则和通过方式；确认列表中没有新增空行。

本次上述配置和持久化检查通过。**尚未做真实业务单据的规则执行测试，也未做发布/启用操作**，不能将配置验收等同于业务执行验收。

## 7. 可供核对的本地证据

以下文件可在[批量配置修正的归档证据](../../docs/archive/outputs/gpt-rule-fix/)中查阅：

- `original-rule.json`：最初修改前的服务端加载结果。
- `before-display-fix.json`：名称回显修正前的加载结果。
- `normal-save-after-display-fix.json`：最终普通保存的真实参数和响应；优先参考此文件，不要把早期 `prepared-save.json` 当最终版。
- `final-reopened-rule.json`：最终重新打开后的服务端加载结果。
- `final-display-verification.json`：34 个控件的真实值、匹配选项名称、显示文字及验收结论。
- `final-names-reopened.png`：重开后的名称回显截图。
- `fourth-option-selected.png`：第四条下拉选中证据。
- `解决记录.md`：完整过程；其中“后续修正”一节为最终结论。

当时浏览器入口为 CDP 9333，本机 Playwright 依赖位于 `outputs/gpt-rule-fix/tooling/node_modules/playwright-core`。这些仅是历史环境记录，不表示端口、路径或权限当前仍可用；执行前按本次工具、登录和授权重新确认。该目录是工具依赖，不包含浏览器登录凭证。
