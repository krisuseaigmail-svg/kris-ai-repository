/**
 * 方案2 · USB-C 一线通触摸屏 · 完整技术方案 PPT
 * NODE_PATH=/tmp/node_modules node build-tech-solution-deck.mjs
 */
import pptxgen from "pptxgenjs";
import { createRequire } from "module";
import { copyFileSync, existsSync } from "fs";
import { dirname, join } from "path";
import { fileURLToPath } from "url";

const __dirname = dirname(fileURLToPath(import.meta.url));
const DOCS_DIR = join(__dirname, "..");
const REPO_ROOT = join(__dirname, "../../..");
const ASSETS = join(DOCS_DIR, "assets");
const require = createRequire(import.meta.url);
const { applyTheme } = require(join(REPO_ROOT, ".agents/skills/pptx/scripts/apply_theme.js"));

const OUT = join(DOCS_DIR, "方案2-USB-C一线通触摸屏-完整技术方案.pptx");
const ARTIFACT = "/opt/cursor/artifacts/方案2-USB-C一线通触摸屏-完整技术方案.pptx";

const THEME = {
  name: "Cleanroom Signal",
  headFontFace: "Arial",
  bodyFontFace: "Arial",
  colors: {
    dk1: "1A1F24",
    lt1: "FFFFFF",
    dk2: "3D4A54",
    lt2: "F4F6F8",
    accent1: "0E7C66",
    accent2: "C45C26",
    accent3: "2B6CB0",
    accent4: "5A6A75",
    accent5: "8B9AA5",
    accent6: "D6DEE5",
    hlink: "0E7C66",
    folHlink: "2B6CB0",
  },
};

const C = {
  text1: "1A1F24",
  text2: "3D4A54",
  bg1: "FFFFFF",
  bg2: "F4F6F8",
  teal: "0E7C66",
  rust: "C45C26",
  blue: "2B6CB0",
  mute: "5A6A75",
  line: "D6DEE5",
  dark: "1A1F24",
  card: "F4F6F8",
};

const FOOTER = "方案2 · USB-C 一线通触摸屏 · 完整技术方案 | 2026-12-13";

const pres = new pptxgen();
pres.layout = "LAYOUT_WIDE"; // 13.3" × 7.5"
pres.author = "方案2项目组";
pres.title = "方案2 USB-C一线通触摸屏完整技术方案";
pres.subject = "超聚变 2288H V7 洁净室检修手持触摸方案";
pres.theme = { headFontFace: THEME.headFontFace, bodyFontFace: THEME.bodyFontFace };

function addFooter(slide, n) {
  slide.addText(FOOTER, {
    x: 0.5,
    y: 7.1,
    w: 11.5,
    h: 0.28,
    fontSize: 10,
    color: C.mute,
    margin: 0,
    isTextBox: true,
  });
  slide.addText(String(n), {
    x: 12.3,
    y: 7.1,
    w: 0.5,
    h: 0.28,
    fontSize: 10,
    color: C.mute,
    align: "right",
    margin: 0,
    isTextBox: true,
  });
}

function titleBar(slide, num, title, sub) {
  slide.addText(num, {
    x: 0.5,
    y: 0.28,
    w: 1.0,
    h: 0.45,
    fontSize: 28,
    bold: true,
    color: C.teal,
    margin: 0,
    isTextBox: true,
  });
  slide.addText(title, {
    x: 1.4,
    y: 0.28,
    w: 11.0,
    h: 0.45,
    fontSize: 28,
    bold: true,
    color: C.text1,
    margin: 0,
    isTextBox: true,
  });
  if (sub) {
    slide.addText(sub, {
      x: 0.5,
      y: 0.78,
      w: 12.3,
      h: 0.32,
      fontSize: 13,
      color: C.text2,
      margin: 0,
      isTextBox: true,
    });
  }
}

function card(slide, x, y, w, h, fill = C.card) {
  slide.addShape(pres.shapes.ROUNDED_RECTANGLE, {
    x,
    y,
    w,
    h,
    fill: { color: fill },
    rectRadius: 0.08,
    objectName: "card",
  });
}

// ——— 01 封面 ———
{
  const s = pres.addSlide();
  s.addShape(pres.shapes.RECTANGLE, {
    x: 0,
    y: 0,
    w: 13.3,
    h: 7.5,
    fill: { color: C.dark },
  });
  s.addShape(pres.shapes.RECTANGLE, {
    x: 0,
    y: 0,
    w: 0.18,
    h: 7.5,
    fill: { color: C.teal },
  });
  s.addText("方案 2", {
    x: 0.8,
    y: 1.8,
    w: 11,
    h: 0.45,
    fontSize: 18,
    color: C.teal,
    bold: true,
    margin: 0,
    isTextBox: true,
  });
  s.addText("轻薄手持 USB-C 一线通触摸屏", {
    x: 0.8,
    y: 2.35,
    w: 11.5,
    h: 0.7,
    fontSize: 36,
    bold: true,
    color: "FFFFFF",
    margin: 0,
    isTextBox: true,
  });
  s.addText("完整技术方案", {
    x: 0.8,
    y: 3.1,
    w: 11.5,
    h: 0.55,
    fontSize: 28,
    color: "A8D5C8",
    margin: 0,
    isTextBox: true,
  });
  s.addText(
    "超聚变 FusionServer 2288H V7  ·  光刻机洁净室检修  ·  SUSE 15 SP7 + GNOME\n成熟产品组合验证优先  ·  未宣称实物三合一已实现  ·  2026-12-13",
    {
      x: 0.8,
      y: 4.2,
      w: 11,
      h: 0.9,
      fontSize: 14,
      color: "B8C0C8",
      margin: 0,
      isTextBox: true,
    }
  );
  s.addNotes("封面：完整技术方案，非仅6页汇报摘要。");
}

// ——— 02 执行摘要 ———
{
  const s = pres.addSlide();
  s.addShape(pres.shapes.RECTANGLE, { x: 0, y: 0, w: 13.3, h: 7.5, fill: { color: C.bg1 } });
  titleBar(s, "01", "执行摘要", "协议可行 · 零售一体盒未闭环 · 最小集已冻结 · 以实测为闸门");

  const rows = [
    ["协议层", "可行", "HDMI→DP Alt Mode 必须有源；HID + 供电可同口协商"],
    ["零售一体盒", "未确认", "未见官方文档同时写清：视频 + 对屏供电 + 触摸回传"],
    ["策略", "成熟组合", "先买可退货组合进实验室；禁止未验证前自研整屏"],
    ["冻结最小集", "TD1600-2 + 皮乐仕", "冲击屏幕侧单线；供电不足回退双 Type-C（路径1）"],
    ["自研触发", "有条件", "仅当成熟路径无法闭合视频/触摸/供电且换型失败 → 定制转换盒"],
  ];
  s.addTable(
    [
      [
        { text: "判断项", options: { fill: { color: C.dark }, color: "FFFFFF", bold: true } },
        { text: "结论", options: { fill: { color: C.dark }, color: "FFFFFF", bold: true } },
        { text: "要点", options: { fill: { color: C.dark }, color: "FFFFFF", bold: true } },
      ],
      ...rows.map((r, i) =>
        r.map((cell, j) => ({
          text: cell,
          options: {
            fill: { color: i % 2 ? "EEF2F4" : "FFFFFF" },
            color: j === 1 ? C.teal : C.text1,
            bold: j === 1,
            fontSize: 13,
          },
        }))
      ),
    ],
    {
      x: 0.5,
      y: 1.3,
      w: 12.3,
      colW: [2.0, 2.2, 8.1],
      border: [{ pt: 0.5, color: C.line }],
      fontFace: "Arial",
      fontSize: 13,
      color: C.text1,
      align: "left",
      valign: "middle",
    }
  );

  card(s, 0.5, 5.35, 12.3, 1.45);
  s.addText("一句话目标", {
    x: 0.7,
    y: 5.5,
    w: 11.8,
    h: 0.3,
    fontSize: 12,
    bold: true,
    color: C.teal,
    margin: 0,
    isTextBox: true,
  });
  s.addText(
    "服务器 HDMI + USB + DC → 有源转换 → 一根 USB-C → 15.6\" 触摸屏同时完成 1080p60 视频 + HID 触摸 + 稳定供电；SUSE 上验收。未实测不得宣称已交付。",
    {
      x: 0.7,
      y: 5.85,
      w: 11.8,
      h: 0.7,
      fontSize: 14,
      color: C.text1,
      margin: 0,
      isTextBox: true,
    }
  );
  addFooter(s, 2);
  s.addNotes("开场结论页：先给判断，再展开。");
}

// ——— 03 场景与需求 ———
{
  const s = pres.addSlide();
  s.addShape(pres.shapes.RECTANGLE, { x: 0, y: 0, w: 13.3, h: 7.5, fill: { color: C.bg1 } });
  titleBar(s, "02", "场景与需求拆解", "方案2独立于移动工作站方案1 · 强调轻薄手持检修");

  card(s, 0.5, 1.25, 6.0, 5.4);
  s.addText("现场问题", {
    x: 0.7,
    y: 1.4,
    w: 5.5,
    h: 0.35,
    fontSize: 16,
    bold: true,
    color: C.rust,
    margin: 0,
    isTextBox: true,
  });
  const problems = [
    "2288H V7：HDMI + USB，无可靠原生 USB-C DP Alt Mode",
    "检修需手持查看并触摸操作 SUSE + GNOME",
    "方案1移动站过重；方案2要轻薄可拿取、可临时放置",
    "不改造主板；洁净室准入以现场规范为准",
  ];
  problems.forEach((t, i) => {
    s.addText("▸  " + t, {
      x: 0.7,
      y: 1.95 + i * 0.95,
      w: 5.5,
      h: 0.85,
      fontSize: 14,
      color: C.text1,
      margin: 0,
      isTextBox: true,
    });
  });

  card(s, 6.8, 1.25, 6.0, 5.4);
  s.addText("不可妥协目标", {
    x: 7.0,
    y: 1.4,
    w: 5.5,
    h: 0.35,
    fontSize: 16,
    bold: true,
    color: C.teal,
    margin: 0,
    isTextBox: true,
  });
  const goals = [
    ["屏幕侧", "理想仅 1 根 USB-C 全功能线"],
    ["同线三功能", "视频（DP Alt）+ HID 触摸 + 供电"],
    ["服务器侧", "HDMI 视频 + USB 数据 + 独立 DC 给转换"],
    ["产品原则", "成熟产品优先 · 无电池偏好 · 无风扇"],
    ["验收环境", "SUSE 15 SP7 + GNOME，非仅 Windows"],
  ];
  goals.forEach((g, i) => {
    s.addText(g[0], {
      x: 7.0,
      y: 1.95 + i * 0.8,
      w: 5.5,
      h: 0.28,
      fontSize: 12,
      bold: true,
      color: C.teal,
      margin: 0,
      isTextBox: true,
    });
    s.addText(g[1], {
      x: 7.0,
      y: 2.22 + i * 0.8,
      w: 5.5,
      h: 0.35,
      fontSize: 14,
      color: C.text1,
      margin: 0,
      isTextBox: true,
    });
  });
  addFooter(s, 3);
}

// ——— 04 系统架构 ———
{
  const s = pres.addSlide();
  s.addShape(pres.shapes.RECTANGLE, { x: 0, y: 0, w: 13.3, h: 7.5, fill: { color: C.bg1 } });
  titleBar(s, "03", "系统架构与角色模型", "把笔记本全功能 Type-C 主机角色搬到服务器侧转换模块");

  const boxes = [
    { x: 0.5, t: "2288H V7", d: "HDMI OUT\nUSB 3.0\nDC / 市电" },
    { x: 3.7, t: "有源转换模块", d: "HDMI→DP Alt\nUSB HID 桥接\nPD Source / 稳压" },
    { x: 6.9, t: "USB-C 全功能线", d: "视频链路\nHID 数据\nVBUS / PD" },
    { x: 10.1, t: "15.6\" 触摸屏", d: "Sink / UFP\n1080p60 显示\nHID + 受电" },
  ];
  boxes.forEach((b, i) => {
    card(s, b.x, 1.4, 2.7, 2.6, i === 1 || i === 3 ? "E8F5F1" : C.card);
    s.addText(b.t, {
      x: b.x + 0.15,
      y: 1.55,
      w: 2.4,
      h: 0.45,
      fontSize: 14,
      bold: true,
      color: C.text1,
      align: "center",
      margin: 0,
      isTextBox: true,
    });
    s.addText(b.d, {
      x: b.x + 0.15,
      y: 2.15,
      w: 2.4,
      h: 1.5,
      fontSize: 13,
      color: C.text2,
      align: "center",
      margin: 0,
      isTextBox: true,
    });
    if (i < 3) {
      s.addText("→", {
        x: b.x + 2.55,
        y: 2.4,
        w: 0.4,
        h: 0.4,
        fontSize: 22,
        color: C.teal,
        bold: true,
        margin: 0,
        isTextBox: true,
      });
    }
  });

  const concepts = [
    ["A 有 Type-C 口", "仅物理口存在", "不足"],
    ["B 笔记本一线通", "屏对接已具备 DP+PD+USB 的主机", "对服务器仍不足"],
    ["C 本项目目标", "经有源转换提供视频+触摸+供电", "需验证"],
  ];
  s.addText("三个易混淆概念", {
    x: 0.5,
    y: 4.3,
    w: 12,
    h: 0.35,
    fontSize: 14,
    bold: true,
    color: C.text1,
    margin: 0,
    isTextBox: true,
  });
  concepts.forEach((c, i) => {
    const x = 0.5 + i * 4.2;
    card(s, x, 4.75, 4.0, 1.9);
    s.addText(c[0], {
      x: x + 0.2,
      y: 4.9,
      w: 3.6,
      h: 0.35,
      fontSize: 14,
      bold: true,
      color: C.teal,
      margin: 0,
      isTextBox: true,
    });
    s.addText(c[1], {
      x: x + 0.2,
      y: 5.35,
      w: 3.6,
      h: 0.55,
      fontSize: 13,
      color: C.text1,
      margin: 0,
      isTextBox: true,
    });
    s.addText(c[2], {
      x: x + 0.2,
      y: 6.0,
      w: 3.6,
      h: 0.35,
      fontSize: 13,
      bold: true,
      color: i === 2 ? C.teal : C.rust,
      margin: 0,
      isTextBox: true,
    });
  });
  addFooter(s, 4);
}

// ——— 05 协议与规范 ———
{
  const s = pres.addSlide();
  s.addShape(pres.shapes.RECTANGLE, { x: 0, y: 0, w: 13.3, h: 7.5, fill: { color: C.bg1 } });
  titleBar(s, "04", "关键协议与行业规范", "选型必须遵守的硬事实");

  const facts = [
    { t: "HDMI ≠ DP", d: "被动线无法把服务器 HDMI 变成 USB-C DP Alt Mode；必须有源桥接（常见芯片族：龙迅 LT6711/LT6711A）" },
    { t: "一线通定义", d: "同口同时承载：DP Alt Mode 视频 + USB HID 设备数据 + VBUS/PD 供电；口上有 Type-C ≠ 已支持三功能" },
    { t: "角色模型", d: "屏 = Sink / UFP；转换器承担 Source / Host（视频源 + USB 主机 + 对屏供电）" },
    { t: "视频路径", d: "HDMI Sink → DP Source → Alt Mode 输出 → HPD/链路训练；风险：无对屏供电则黑屏/反复重协商" },
    { t: "触摸路径", d: "屏侧 USB HID → 经同一 USB-C 回传 → 服务器 USB 枚举；大量「HDMI→C」只做视频不做数据" },
    { t: "洁净室", d: "发尘 / 释气 / ESD / 清洁剂以现场规范为准；CCC/RoHS ≠ 洁净室认证；消费级屏均无厂级认证可引用" },
  ];
  facts.forEach((f, i) => {
    const col = i % 2;
    const row = Math.floor(i / 2);
    const x = 0.5 + col * 6.4;
    const y = 1.25 + row * 1.8;
    card(s, x, y, 6.15, 1.65);
    s.addText(f.t, {
      x: x + 0.25,
      y: y + 0.2,
      w: 5.65,
      h: 0.35,
      fontSize: 15,
      bold: true,
      color: C.teal,
      margin: 0,
      isTextBox: true,
    });
    s.addText(f.d, {
      x: x + 0.25,
      y: y + 0.6,
      w: 5.65,
      h: 0.85,
      fontSize: 13,
      color: C.text1,
      margin: 0,
      isTextBox: true,
    });
  });
  addFooter(s, 5);
}

// ——— 06 约束全景 ———
{
  const s = pres.addSlide();
  s.addShape(pres.shapes.RECTANGLE, { x: 0, y: 0, w: 13.3, h: 7.5, fill: { color: C.bg1 } });
  titleBar(s, "05", "约束全景", "已冻结 / 已放宽 / 仍不确定");

  const cols = [
    {
      title: "已冻结",
      color: C.teal,
      items: [
        "HDMI+USB，不改主板",
        "15.6\" / 1080p / 电容触控",
        "终态偏好无电池、无风扇",
        "SUSE 15 SP7 + GNOME",
        "成熟产品优先验证",
      ],
    },
    {
      title: "已放宽（加速）",
      color: C.blue,
      items: [
        "允许双 Type-C 分路（路径1）",
        "电池路径仅作对照（路径3）",
        "先冲单线，功率不够再回退",
        "最小集先闭合协议，不求完美形态",
      ],
    },
    {
      title: "仍不确定",
      color: C.rust,
      items: [
        "皮乐仕触摸/供电真实性",
        "USB-A 取电是否够 ~8–10 W+",
        "SUSE 坐标映射与热插拔",
        "亮度 250 nit / 厚度 14.7 mm",
        "洁净室材料准入",
      ],
    },
  ];
  cols.forEach((col, i) => {
    const x = 0.5 + i * 4.2;
    card(s, x, 1.25, 4.0, 5.4);
    s.addShape(pres.shapes.ROUNDED_RECTANGLE, {
      x: x + 0.25,
      y: 1.45,
      w: 3.5,
      h: 0.45,
      fill: { color: col.color },
      rectRadius: 0.06,
    });
    s.addText(col.title, {
      x: x + 0.25,
      y: 1.5,
      w: 3.5,
      h: 0.35,
      fontSize: 14,
      bold: true,
      color: "FFFFFF",
      align: "center",
      margin: 0,
      isTextBox: true,
    });
    col.items.forEach((it, j) => {
      s.addText("•  " + it, {
        x: x + 0.3,
        y: 2.2 + j * 0.75,
        w: 3.4,
        h: 0.65,
        fontSize: 14,
        color: C.text1,
        margin: 0,
        isTextBox: true,
      });
    });
  });
  addFooter(s, 6);
}

// ——— 07 路径对比 ———
{
  const s = pres.addSlide();
  s.addShape(pres.shapes.RECTANGLE, { x: 0, y: 0, w: 13.3, h: 7.5, fill: { color: C.bg1 } });
  titleBar(s, "06", "三条工程路径对比", "终态一线通 vs 路径1双口分路 vs 路径3电池对照");

  s.addTable(
    [
      ["维度", "终态一线通", "路径1 双口（回退）", "路径3 电池（对照）"],
      ["屏幕侧线缆", "1×Type-C", "2×Type-C（供电+信号）", "1×Type-C（仅信号）"],
      ["供电来源", "转换器对屏 PD/VBUS", "独立适配器→第二口", "内置电池"],
      ["转换器难度", "视频+触摸+供电全要", "视频+触摸即可", "视频+触摸即可"],
      ["与任务书", "完全对齐", "主动放宽线缆", "违背无电池原则"],
      ["洁净室", "最优形态方向", "无电池；双线负担", "锂电/释气风险高"],
      ["本阶段定位", "主目标", "最小集失败时回退", "不进最小集"],
      ["代表屏", "TD1600-2 单口冲击", "TD1600-2 / TD1655", "MB16AMT 等"],
    ].map((row, ri) =>
      row.map((cell, ci) => ({
        text: cell,
        options: {
          fill: { color: ri === 0 ? C.dark : ri % 2 ? "EEF2F4" : "FFFFFF" },
          color: ri === 0 ? "FFFFFF" : ci === 1 && ri > 0 ? C.teal : C.text1,
          bold: ri === 0 || ci === 0,
          fontSize: 12,
        },
      }))
    ),
    {
      x: 0.5,
      y: 1.25,
      w: 12.3,
      colW: [2.2, 3.4, 3.5, 3.2],
      border: [{ pt: 0.5, color: C.line }],
      fontFace: "Arial",
      fontSize: 12,
      align: "left",
      valign: "middle",
    }
  );

  card(s, 0.5, 5.85, 12.3, 0.95);
  s.addText(
    "决策含义：路径1/3 是加速验证支线，不是终态等价物。最小集策略 = 先冲单线（终态）→ 失败立即启用路径1 保住视频+触摸闭环。",
    {
      x: 0.7,
      y: 6.05,
      w: 11.9,
      h: 0.55,
      fontSize: 14,
      color: C.text1,
      margin: 0,
      isTextBox: true,
    }
  );
  addFooter(s, 7);
}

// ——— 08 市场洞察 ———
{
  const s = pres.addSlide();
  s.addShape(pres.shapes.RECTANGLE, { x: 0, y: 0, w: 13.3, h: 7.5, fill: { color: C.bg1 } });
  titleBar(s, "07", "市场洞察：能力分裂", "屏侧成熟 · 转换侧稀缺文档闭环的一体盒");

  card(s, 0.5, 1.25, 6.15, 3.3);
  s.addText("零售转换器三型切分", {
    x: 0.7,
    y: 1.4,
    w: 5.7,
    h: 0.35,
    fontSize: 15,
    bold: true,
    color: C.text1,
    margin: 0,
    isTextBox: true,
  });
  const types = [
    ["视频+触摸，弱供电", "Lindy 43423", "路径1最匹配"],
    ["视频+PD，弱/无触摸", "Delock 61058", "供电对照"],
    ["仅视频，要求屏自供电", "Club 3D CAC-1333", "仅视频基线"],
  ];
  types.forEach((t, i) => {
    s.addText(t[0], {
      x: 0.7,
      y: 1.95 + i * 0.75,
      w: 5.7,
      h: 0.28,
      fontSize: 14,
      bold: true,
      color: C.teal,
      margin: 0,
      isTextBox: true,
    });
    s.addText(`${t[1]}  ·  ${t[2]}`, {
      x: 0.7,
      y: 2.25 + i * 0.75,
      w: 5.7,
      h: 0.28,
      fontSize: 13,
      color: C.text2,
      margin: 0,
      isTextBox: true,
    });
  });

  card(s, 6.85, 1.25, 6.0, 3.3);
  s.addText("关键洞察", {
    x: 7.05,
    y: 1.4,
    w: 5.6,
    h: 0.35,
    fontSize: 15,
    bold: true,
    color: C.text1,
    margin: 0,
    isTextBox: true,
  });
  const insights = [
    "真正文档闭环的「HDMI→屏三合一」零售盒稀缺",
    "双 Type-C 屏是保险：单线失败可退双口",
    "自研只盯缺口：只定制服务器侧转换盒，不自研整屏",
    "国产线材文案强、手册弱 → 必须实测闭环",
  ];
  insights.forEach((t, i) => {
    s.addText((i + 1) + ".  " + t, {
      x: 7.05,
      y: 1.95 + i * 0.55,
      w: 5.6,
      h: 0.5,
      fontSize: 13,
      color: C.text1,
      margin: 0,
      isTextBox: true,
    });
  });

  card(s, 0.5, 4.8, 12.3, 1.9, C.dark);
  s.addText("OEM 最接近三合一的公开候选", {
    x: 0.7,
    y: 5.0,
    w: 11.9,
    h: 0.35,
    fontSize: 14,
    bold: true,
    color: C.teal,
    margin: 0,
    isTextBox: true,
  });
  s.addText(
    "DisplayModule HDMI→Type-C 板：HDMI 入 + DP Alt 出 + USB 数据 + 5V/3A。适合二阶段工程化；本阶段优先京东可快速试错的皮乐仕「带供电触摸款」。芯片层 LT6711 证明自研可行，但本阶段不开展 PCB。",
    {
      x: 0.7,
      y: 5.45,
      w: 11.9,
      h: 0.95,
      fontSize: 14,
      color: "FFFFFF",
      margin: 0,
      isTextBox: true,
    }
  );
  addFooter(s, 8);
}

// ——— 09 屏幕选型 ———
{
  const s = pres.addSlide();
  s.addShape(pres.shapes.RECTANGLE, { x: 0, y: 0, w: 13.3, h: 7.5, fill: { color: C.bg1 } });
  titleBar(s, "08", "屏幕选型", "选定 TD1600-2（VS18170）· 对标 TD1655");

  if (existsSync(join(ASSETS, "td1600-2-official-hero.jpg"))) {
    s.addImage({
      path: join(ASSETS, "td1600-2-official-hero.jpg"),
      x: 0.5,
      y: 1.25,
      w: 4.6,
      h: 3.2,
      objectName: "td1600",
    });
  }

  const specs = [
    ["尺寸/面板", "15.6\" IPS 1080p@60 · 十点电容"],
    ["接口", "双 Type-C（供电/信号/触控）+ Mini HDMI"],
    ["功耗/电源", "典型 ~8 W · 标配 5V3A · 无电池"],
    ["尺寸重量", "14.7 mm · 0.94 kg"],
    ["安规", "CCC / China RoHS · 型号 VS18170"],
    ["参考价", "京东约 ¥1599（查询日快照）"],
    ["已知差距", "亮度 250 nit · Linux 待测 · 偏厚"],
  ];
  specs.forEach((row, i) => {
    s.addText(row[0], {
      x: 5.4,
      y: 1.25 + i * 0.55,
      w: 2.0,
      h: 0.45,
      fontSize: 13,
      bold: true,
      color: C.teal,
      margin: 0,
      isTextBox: true,
    });
    s.addText(row[1], {
      x: 7.4,
      y: 1.25 + i * 0.55,
      w: 5.4,
      h: 0.45,
      fontSize: 13,
      color: C.text1,
      margin: 0,
      isTextBox: true,
    });
  });

  card(s, 0.5, 4.7, 12.3, 2.0);
  s.addText("短名单分层", {
    x: 0.7,
    y: 4.85,
    w: 11.9,
    h: 0.3,
    fontSize: 13,
    bold: true,
    color: C.text1,
    margin: 0,
    isTextBox: true,
  });
  s.addText(
    "选定：TD1600-2　　同系/对照：TD1655、华硕 MB16AHT　　性价比池：Eimio / 爱国者 / 维辰思　　本阶段不选：电池屏量产、非触摸便携屏\n筛选原则：国内可购可追溯 · 无电池 · 双口可回退 · 15.6\" 十点触控",
    {
      x: 0.7,
      y: 5.25,
      w: 11.9,
      h: 1.2,
      fontSize: 13,
      color: C.text2,
      margin: 0,
      isTextBox: true,
    }
  );
  addFooter(s, 9);
}

// ——— 10 转换器选型 ———
{
  const s = pres.addSlide();
  s.addShape(pres.shapes.RECTANGLE, { x: 0, y: 0, w: 13.3, h: 7.5, fill: { color: C.bg1 } });
  titleBar(s, "09", "转换器选型", "选定皮乐仕 HDMI→Type-C「带供电触摸款」弯头 1 m");

  if (existsSync(join(ASSETS, "pileishi-jd-hero.png"))) {
    s.addImage({
      path: join(ASSETS, "pileishi-jd-hero.png"),
      x: 0.5,
      y: 1.25,
      w: 4.6,
      h: 2.8,
      objectName: "pileishi",
    });
  }

  const cspecs = [
    ["方向", "主机 HDMI → 便携屏 Type-C（正确）"],
    ["主机侧", "HDMI 公头 + USB-A（触摸/供电）"],
    ["屏侧", "Type-C 弯头 1 m"],
    ["宣称", "一线通 · 触控 · 带供电"],
    ["参考价", "京东约 ¥119（查询日快照）"],
    ["证据等级", "文案级 > 手册级 · 必须实测"],
  ];
  cspecs.forEach((row, i) => {
    s.addText(row[0], {
      x: 5.4,
      y: 1.25 + i * 0.5,
      w: 2.0,
      h: 0.42,
      fontSize: 13,
      bold: true,
      color: C.teal,
      margin: 0,
      isTextBox: true,
    });
    s.addText(row[1], {
      x: 7.4,
      y: 1.25 + i * 0.5,
      w: 5.4,
      h: 0.42,
      fontSize: 13,
      color: C.text1,
      margin: 0,
      isTextBox: true,
    });
  });

  s.addTable(
    [
      ["层级", "型号", "用途"],
      ["选定", "皮乐仕带供电触摸款", "最小集第一刀"],
      ["视频对照", "绿联 CM323", "视频基线"],
      ["触摸文档对照", "Lindy 43423", "官方 Supports touch"],
      ["供电对照", "Delock 61058", "视频+PD"],
      ["二阶段 OEM", "DisplayModule / LT6711", "工程化/定制前兆"],
    ].map((row, ri) =>
      row.map((cell, ci) => ({
        text: cell,
        options: {
          fill: { color: ri === 0 ? C.dark : ri === 1 ? "E8F5F1" : ri % 2 ? "EEF2F4" : "FFFFFF" },
          color: ri === 0 ? "FFFFFF" : C.text1,
          bold: ri === 0 || (ri === 1 && ci === 0),
          fontSize: 12,
        },
      }))
    ),
    {
      x: 0.5,
      y: 4.35,
      w: 12.3,
      colW: [2.5, 4.5, 5.3],
      border: [{ pt: 0.5, color: C.line }],
      fontFace: "Arial",
      fontSize: 12,
      align: "left",
      valign: "middle",
    }
  );
  addFooter(s, 10);
}

// ——— 11 冻结方案 ———
{
  const s = pres.addSlide();
  s.addShape(pres.shapes.RECTANGLE, { x: 0, y: 0, w: 13.3, h: 7.5, fill: { color: C.bg1 } });
  titleBar(s, "10", "冻结方案：最小技术验证集", "主路径冲击单线 · 回退路径保住视频+触摸");

  card(s, 0.5, 1.25, 12.3, 2.5, C.dark);
  s.addText("主路径（冲击屏幕侧单线）", {
    x: 0.7,
    y: 1.4,
    w: 11.9,
    h: 0.35,
    fontSize: 15,
    bold: true,
    color: C.teal,
    margin: 0,
    isTextBox: true,
  });
  s.addText(
    "2288H HDMI + USB-A  →  皮乐仕有源线  →  TD1600-2 任一 Type-C\n不再接第二根线  ·  功率计监测 VBUS  ·  验收 1080p60 + SUSE 触摸 + 供电稳定",
    {
      x: 0.7,
      y: 1.9,
      w: 11.9,
      h: 1.4,
      fontSize: 16,
      color: "FFFFFF",
      margin: 0,
      isTextBox: true,
    }
  );

  card(s, 0.5, 4.0, 12.3, 2.6);
  s.addText("回退路径（路径1）—— 供电不足立即启用", {
    x: 0.7,
    y: 4.2,
    w: 11.9,
    h: 0.35,
    fontSize: 15,
    bold: true,
    color: C.rust,
    margin: 0,
    isTextBox: true,
  });
  s.addText(
    "皮乐仕 → 屏幕 Type-C（视频 + 触摸）\n原装 5V3A → 屏幕另一 Type-C（仅供电）\n记录单线失败原因（功率 / 协商 / 触控），仍可证明协议与触摸闭环",
    {
      x: 0.7,
      y: 4.7,
      w: 11.9,
      h: 1.5,
      fontSize: 15,
      color: C.text1,
      margin: 0,
      isTextBox: true,
    }
  );
  addFooter(s, 11);
}

// ——— 12 BOM ———
{
  const s = pres.addSlide();
  s.addShape(pres.shapes.RECTANGLE, { x: 0, y: 0, w: 13.3, h: 7.5, fill: { color: C.bg1 } });
  titleBar(s, "11", "最小可采购 BOM", "国内可购 · 可开票 · 可退货试错");

  s.addTable(
    [
      ["#", "物料", "型号 / 规格", "数量", "渠道"],
      ["1", "触摸屏", "优派 TD1600-2（VS18170）", "1", "京东 100255577183"],
      ["2", "有源转换线", "皮乐仕带供电触摸款弯头 1m", "1", "京东 10096166039763"],
      ["3", "屏幕电源", "包装内 5V3A Type-C", "1", "随屏"],
      ["4", "备用 C-C 线", "全功能线", "1", "京东绿联/山泽等"],
      ["5", "功率计", "USB-C 功率计", "1", "京东"],
      ["6", "服务器环境", "2288H V7 + SUSE 15 SP7", "1", "项目现有"],
      ["—", "可选对照", "绿联 CM323", "1", "不阻塞开测"],
    ].map((row, ri) =>
      row.map((cell) => ({
        text: cell,
        options: {
          fill: { color: ri === 0 ? C.dark : ri % 2 ? "EEF2F4" : "FFFFFF" },
          color: ri === 0 ? "FFFFFF" : C.text1,
          bold: ri === 0,
          fontSize: 12,
        },
      }))
    ),
    {
      x: 0.5,
      y: 1.25,
      w: 12.3,
      colW: [0.7, 2.0, 5.0, 1.2, 3.4],
      border: [{ pt: 0.5, color: C.line }],
      fontFace: "Arial",
      fontSize: 12,
      align: "left",
      valign: "middle",
    }
  );

  card(s, 0.5, 5.7, 12.3, 1.0);
  s.addText(
    "下单锁死：皮乐仕必须选「带供电触摸款」——同店存在「带触摸无供电」SKU。开箱核对丝印与发货实物。",
    {
      x: 0.7,
      y: 5.95,
      w: 11.9,
      h: 0.5,
      fontSize: 14,
      color: C.text1,
      margin: 0,
      isTextBox: true,
    }
  );
  addFooter(s, 12);
}

// ——— 13 验收与判定 ———
{
  const s = pres.addSlide();
  s.addShape(pres.shapes.RECTANGLE, { x: 0, y: 0, w: 13.3, h: 7.5, fill: { color: C.bg1 } });
  titleBar(s, "12", "验收门槛与阶段判定", "禁止仅 Windows 笔记本测通就宣称服务器场景已验证");

  card(s, 0.5, 1.25, 6.15, 3.5);
  s.addText("必须同时通过", {
    x: 0.7,
    y: 1.4,
    w: 5.7,
    h: 0.35,
    fontSize: 15,
    bold: true,
    color: C.teal,
    margin: 0,
    isTextBox: true,
  });
  const pass = [
    "1920×1080@60 稳定显示",
    "HID 触摸在 SUSE+GNOME 可用",
    "单线供电足够 或 回退双线已闭环",
    "热插拔信号线 ≥10 次可恢复",
    "连续运行 ≥8 h 无致命异常",
  ];
  pass.forEach((t, i) => {
    s.addText((i + 1) + ".  " + t, {
      x: 0.7,
      y: 1.95 + i * 0.5,
      w: 5.7,
      h: 0.45,
      fontSize: 14,
      color: C.text1,
      margin: 0,
      isTextBox: true,
    });
  });

  card(s, 6.85, 1.25, 6.0, 3.5);
  s.addText("阶段判定矩阵", {
    x: 7.05,
    y: 1.4,
    w: 5.6,
    h: 0.35,
    fontSize: 15,
    bold: true,
    color: C.teal,
    margin: 0,
    isTextBox: true,
  });
  const verdicts = [
    ["A", "单线可部署", "一线通成功"],
    ["B", "双线可部署", "路径1可接受现场"],
    ["C", "转换器换型", "换 Lindy/CM323/OEM"],
    ["D", "定制转换盒", "成熟路径无法闭合"],
  ];
  verdicts.forEach((v, i) => {
    s.addShape(pres.shapes.OVAL, {
      x: 7.05,
      y: 1.95 + i * 0.6,
      w: 0.4,
      h: 0.4,
      fill: { color: C.teal },
    });
    s.addText(v[0], {
      x: 7.05,
      y: 2.0 + i * 0.6,
      w: 0.4,
      h: 0.3,
      fontSize: 12,
      bold: true,
      color: "FFFFFF",
      align: "center",
      margin: 0,
      isTextBox: true,
    });
    s.addText(v[1] + "  —  " + v[2], {
      x: 7.6,
      y: 2.0 + i * 0.6,
      w: 5.0,
      h: 0.35,
      fontSize: 14,
      color: C.text1,
      margin: 0,
      isTextBox: true,
    });
  });

  card(s, 0.5, 5.0, 12.3, 1.7);
  s.addText("联调顺序", {
    x: 0.7,
    y: 5.15,
    w: 11.9,
    h: 0.3,
    fontSize: 13,
    bold: true,
    color: C.text1,
    margin: 0,
    isTextBox: true,
  });
  s.addText(
    "1 采购到货锁 SKU  →  2 单线联调+功率计  →  3 供电不足则双口回退  →  4 SUSE 触摸/热插拔/长稳  →  5 A/B/C/D 判定会  →  6 洁净室材料问卷并行（不阻塞电性能）",
    {
      x: 0.7,
      y: 5.55,
      w: 11.9,
      h: 0.9,
      fontSize: 14,
      color: C.text2,
      margin: 0,
      isTextBox: true,
    }
  );
  addFooter(s, 13);
}

// ——— 14 结论与决策 ———
{
  const s = pres.addSlide();
  s.addShape(pres.shapes.RECTANGLE, { x: 0, y: 0, w: 13.3, h: 7.5, fill: { color: C.bg1 } });
  titleBar(s, "13", "结论与请求决策", "请项目组批准按最小集采购开测");

  const conclusions = [
    "背景：不改服务器前提下，用成熟便携触控屏解决洁净室检修 HMI；卡点在 HDMI→USB-C 有源整合",
    "规范：必须有源转换；一线通=视频+HID+供电；洁净室另册评估",
    "洞察：屏成熟、转换器能力分裂；双 Type-C 提供工程退路",
    "选型：TD1600-2（可追溯）+ 皮乐仕带供电触摸款（方向正确、国内快采）",
    "验收语言：仅以 §验收门槛 的实测为准；不确定项 U1–U10 不因冻结消失",
  ];
  conclusions.forEach((t, i) => {
    card(s, 0.5, 1.2 + i * 0.85, 12.3, 0.75);
    s.addText(t, {
      x: 0.7,
      y: 1.35 + i * 0.85,
      w: 11.9,
      h: 0.5,
      fontSize: 14,
      color: C.text1,
      margin: 0,
      isTextBox: true,
    });
  });
  addFooter(s, 14);
}

await pres.writeFile({ fileName: OUT });
await applyTheme(OUT, THEME);
console.log("Wrote", OUT);
if (existsSync(dirname(ARTIFACT))) {
  copyFileSync(OUT, ARTIFACT);
  console.log("Copied", ARTIFACT);
}
