import pptxgen from "pptxgenjs";
import { createRequire } from "module";
import { copyFileSync, existsSync, mkdirSync } from "fs";
import { dirname, join } from "path";
import { fileURLToPath } from "url";

const __dirname = dirname(fileURLToPath(import.meta.url));
const DOCS_DIR = join(__dirname, "..");
const REPO_ROOT = join(__dirname, "../../..");
const require = createRequire(import.meta.url);
const { applyTheme } = require(join(REPO_ROOT, ".agents/skills/pptx/scripts/apply_theme.js"));

const OUT = join(DOCS_DIR, "方案2-USB-C一线通触摸屏-项目组汇报.pptx");
const ARTIFACT = "/opt/cursor/artifacts/方案2-USB-C一线通触摸屏-项目组汇报.pptx";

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

const H = THEME.colors;
const pres = new pptxgen();
pres.layout = "LAYOUT_16x9";
pres.author = "方案2项目组";
pres.title = "方案2 USB-C一线通触摸屏 项目组汇报";
pres.subject = "TD1600-2 + 皮乐仕最小验证集";
pres.company = "FusionServer 2288H V7";
pres.theme = { headFontFace: THEME.headFontFace, bodyFontFace: THEME.bodyFontFace };

const C = pres.SchemeColor;

pres.defineSlideMaster({
  title: "CONTENT",
  background: { color: C.background1 },
  margin: [0.45, 0.45, 0.45, 0.4],
  objects: [
    {
      text: {
        text: "方案2 · 轻薄手持 USB-C 一线通触摸屏  |  项目组汇报",
        options: {
          x: 0.45,
          y: 5.3,
          w: 8.2,
          h: 0.22,
          fontSize: 10,
          color: C.text2,
          margin: 0,
        },
      },
    },
  ],
  slideNumber: { x: 9.15, y: 5.28, w: 0.4, h: 0.22, color: C.text2, fontSize: 10 },
});

function softShadow() {
  return { type: "outer", color: "1A1F24", blur: 8, offset: 2, angle: 90, opacity: 0.08 };
}

function card(slide, x, y, w, h, name = "card", fill) {
  slide.addShape(pres.shapes.ROUNDED_RECTANGLE, {
    x,
    y,
    w,
    h,
    fill: { color: fill || C.background2 },
    rectRadius: 0.08,
    objectName: name,
    shadow: softShadow(),
  });
}

function title(slide, text) {
  slide.addText(text, {
    x: 0.45,
    y: 0.32,
    w: 9.1,
    h: 0.48,
    fontSize: 28,
    bold: true,
    color: C.text1,
    margin: 0,
    isTextBox: true,
    objectName: "title",
  });
}

pres.addSection({ title: "汇报正文" });

// ===== 1 背景价值 =====
{
  const s = pres.addSlide({ masterName: "CONTENT", sectionTitle: "汇报正文" });
  title(s, "01  背景与价值");
  s.addText("超聚变 2288H V7 · 光刻机洁净室检修 · 方案2独立于移动工作站方案1", {
    x: 0.45,
    y: 0.82,
    w: 9.1,
    h: 0.28,
    fontSize: 13,
    color: C.text2,
    margin: 0,
    isTextBox: true,
  });

  card(s, 0.45, 1.25, 4.4, 2.55, "problem");
  s.addText("现场问题", {
    x: 0.7,
    y: 1.4,
    w: 3.9,
    h: 0.3,
    fontSize: 16,
    bold: true,
    color: C.accent2,
    margin: 0,
    isTextBox: true,
  });
  s.addText(
    [
      { text: "服务器仅有 HDMI + USB，无可靠原生 USB-C DP Alt Mode", options: { bullet: true, breakLine: true } },
      { text: "检修需手持查看并触摸操作 SUSE + GNOME", options: { bullet: true, breakLine: true } },
      { text: "方案1移动站过重；方案2要轻薄可拿取", options: { bullet: true, breakLine: true } },
      { text: "不改造主板；洁净室准入待现场规范", options: { bullet: true } },
    ],
    {
      x: 0.7,
      y: 1.8,
      w: 3.9,
      h: 1.8,
      fontSize: 13,
      color: C.text1,
      paraSpaceAfter: 7,
      margin: 0,
      isTextBox: true,
    }
  );

  card(s, 5.15, 1.25, 4.4, 2.55, "value");
  s.addText("方案价值", {
    x: 5.4,
    y: 1.4,
    w: 3.9,
    h: 0.3,
    fontSize: 16,
    bold: true,
    color: C.accent1,
    margin: 0,
    isTextBox: true,
  });
  s.addText(
    [
      { text: "成熟产品组合先验证，避免过早自研整屏", options: { bullet: true, breakLine: true } },
      { text: "目标：单 USB-C = 视频 + 触摸 + 供电", options: { bullet: true, breakLine: true } },
      { text: "国内可购、可开票、可快速试错", options: { bullet: true, breakLine: true } },
      { text: "实测三合一作为是否定制转换盒闸门", options: { bullet: true } },
    ],
    {
      x: 5.4,
      y: 1.8,
      w: 3.9,
      h: 1.8,
      fontSize: 13,
      color: C.text1,
      paraSpaceAfter: 7,
      margin: 0,
      isTextBox: true,
    }
  );

  card(s, 0.45, 4.0, 9.1, 1.0, "arch", C.text1);
  s.addText("目标链路", {
    x: 0.7,
    y: 4.12,
    w: 1.5,
    h: 0.25,
    fontSize: 12,
    bold: true,
    color: C.accent1,
    margin: 0,
    isTextBox: true,
  });
  s.addText("2288H HDMI+USB+DC  →  有源转换  →  USB-C 全功能线  →  15.6\" 触摸屏（视频+HID+供电）", {
    x: 0.7,
    y: 4.45,
    w: 8.6,
    h: 0.35,
    fontSize: 14,
    color: C.background1,
    margin: 0,
    isTextBox: true,
  });
  s.addNotes("开场：方案2独立于方案1；价值=工程降险+轻薄检修。");
}

// ===== 2 规范洞察 =====
{
  const s = pres.addSlide({ masterName: "CONTENT", sectionTitle: "汇报正文" });
  title(s, "02  业界规范与方案洞察");

  const norms = [
    { t: "有源转换", d: "HDMI ≠ DP\n被动线无法变成\nUSB-C DP Alt Mode" },
    { t: "一线通定义", d: "同口同时承载\n视频 + USB HID\n+ VBUS / PD" },
    { t: "角色模型", d: "屏 = Sink / UFP\n转换器承担\nSource / Host" },
    { t: "洁净室", d: "发尘 / 释气 / ESD\n以现场规范为准\n非 IP 等级宣称" },
  ];
  norms.forEach((n, i) => {
    const x = 0.45 + i * 2.4;
    card(s, x, 1.05, 2.25, 1.7, `n${i}`);
    s.addText(n.t, {
      x: x + 0.15,
      y: 1.2,
      w: 1.95,
      h: 0.35,
      fontSize: 15,
      bold: true,
      color: C.accent1,
      margin: 0,
      isTextBox: true,
    });
    s.addText(n.d, {
      x: x + 0.15,
      y: 1.6,
      w: 1.95,
      h: 1.0,
      fontSize: 12,
      color: C.text1,
      margin: 0,
      isTextBox: true,
    });
  });

  card(s, 0.45, 3.0, 9.1, 1.95, "insight");
  s.addText("关键洞察", {
    x: 0.7,
    y: 3.15,
    w: 8.6,
    h: 0.3,
    fontSize: 16,
    bold: true,
    color: C.text1,
    margin: 0,
    isTextBox: true,
  });
  s.addText(
    [
      { text: "屏侧成熟、转换侧分裂：零售常见「视频+触摸弱供电」与「视频+PD 弱触摸」两拨", options: { bullet: true, breakLine: true } },
      { text: "双 Type-C 屏是保险：单线供电失败可回退「信号口 + 独立供电口」（路径1）", options: { bullet: true, breakLine: true } },
      { text: "自研只盯缺口：成熟路径无法闭合且换型失败 → 仅定制服务器侧转换盒，不自研整屏", options: { bullet: true } },
    ],
    {
      x: 0.7,
      y: 3.55,
      w: 8.6,
      h: 1.2,
      fontSize: 14,
      color: C.text1,
      paraSpaceAfter: 6,
      margin: 0,
      isTextBox: true,
    }
  );
  s.addNotes("不是缺屏幕，是缺经验证的服务器侧有源整合。");
}

// ===== 3 逻辑约束 =====
{
  const s = pres.addSlide({ masterName: "CONTENT", sectionTitle: "汇报正文" });
  title(s, "03  选型逻辑与约束");

  const cols = [
    {
      title: "已冻结",
      fill: H.accent1,
      items: ["HDMI+USB，不改主板", "15.6\" / 1080p / 触控", "终态偏好无电池", "SUSE 15 SP7+GNOME", "成熟产品优先"],
    },
    {
      title: "已放宽（加速）",
      fill: H.accent3,
      items: ["允许双 Type-C 分路", "电池路径仅对照", "先冲单线再回退", "最小集先验证协议"],
    },
    {
      title: "仍不确定",
      fill: H.accent2,
      items: ["皮乐仕触摸/供电真实性", "USB-A 供电是否够", "SUSE 坐标映射", "亮度250 / 厚度14.7", "洁净室材料准入"],
    },
  ];
  cols.forEach((col, i) => {
    const x = 0.45 + i * 3.2;
    card(s, x, 1.05, 3.05, 3.9, `c${i}`);
    s.addShape(pres.shapes.ROUNDED_RECTANGLE, {
      x: x + 0.2,
      y: 1.22,
      w: 2.65,
      h: 0.38,
      fill: { color: col.fill },
      rectRadius: 0.06,
      objectName: `pill${i}`,
    });
    s.addText(col.title, {
      x: x + 0.2,
      y: 1.22,
      w: 2.65,
      h: 0.38,
      fontSize: 13,
      bold: true,
      color: C.background1,
      align: "center",
      valign: "middle",
      margin: 0,
      isTextBox: true,
    });
    s.addText(
      col.items.map((t, idx) => ({
        text: t,
        options: { bullet: true, breakLine: idx < col.items.length - 1 },
      })),
      {
        x: x + 0.25,
        y: 1.8,
        w: 2.55,
        h: 2.9,
        fontSize: 13,
        color: C.text1,
        paraSpaceAfter: 10,
        margin: 0,
        isTextBox: true,
      }
    );
  });
  s.addNotes("冻结项不可退；不确定项用最小集实测关闭。");
}

// ===== 4 名单 =====
{
  const s = pres.addSlide({ masterName: "CONTENT", sectionTitle: "汇报正文" });
  title(s, "04  市面产品选型名单");

  const headerOpts = {
    bold: true,
    color: "FFFFFF",
    fill: { color: H.dk1 },
    align: "center",
    valign: "middle",
  };
  const cell = (text, opts = {}) => ({
    text,
    options: { color: H.dk1, align: "left", valign: "middle", ...opts },
  });

  s.addTable(
    [
      [
        { text: "层级", options: headerOpts },
        { text: "屏幕", options: headerOpts },
        { text: "转换器", options: headerOpts },
      ],
      [
        cell("选定", { bold: true, color: H.accent1 }),
        cell("优派 TD1600-2（VS18170）"),
        cell("皮乐仕 HDMI→C 带供电触摸款"),
      ],
      [cell("同系/对照"), cell("TD1655；华硕 MB16AHT"), cell("绿联 CM323；Lindy 43423")],
      [cell("性价比池"), cell("Eimio / 爱国者 / 维辰思触控便携"), cell("LT6711 成品；Delock 61058")],
      [
        cell("本阶段不选", { color: H.accent2 }),
        cell("电池屏量产；非触摸便携屏"),
        cell("被动线；Type-C→HDMI 反方向"),
      ],
    ],
    {
      x: 0.45,
      y: 1.1,
      w: 9.1,
      colW: [1.55, 3.8, 3.75],
      border: [
        { type: "solid", pt: 0.5, color: H.accent6 },
        { type: "solid", pt: 0.5, color: H.accent6 },
        { type: "solid", pt: 0.5, color: H.accent6 },
        { type: "solid", pt: 0.5, color: H.accent6 },
      ],
      fontFace: "Arial",
      fontSize: 13,
      rowH: [0.42, 0.55, 0.5, 0.5, 0.55],
    }
  );

  card(s, 0.45, 4.05, 9.1, 0.95, "note");
  s.addText("筛选原则：方向正确（HDMI→便携屏）· 规格可追溯 · 国内可退货试错 · 双口屏保留回退路径", {
    x: 0.7,
    y: 4.3,
    w: 8.6,
    h: 0.45,
    fontSize: 14,
    color: C.text1,
    margin: 0,
    isTextBox: true,
  });
  s.addNotes("名单服务于最小集决策；完整链接见中国市场采购清单文档。");
}

// ===== 5 最小集 =====
{
  const s = pres.addSlide({ masterName: "CONTENT", sectionTitle: "汇报正文" });
  title(s, "05  最小集技术验证方案");

  card(s, 0.45, 1.05, 4.4, 2.35, "screen");
  s.addText("屏幕 · 优派 TD1600-2", {
    x: 0.7,
    y: 1.2,
    w: 3.9,
    h: 0.32,
    fontSize: 16,
    bold: true,
    color: C.accent1,
    margin: 0,
    isTextBox: true,
  });
  s.addText(
    [
      { text: "VS18170 · 对标 TD1655", options: { bullet: true, breakLine: true } },
      { text: "15.6\" IPS 1080p · 十点触控", options: { bullet: true, breakLine: true } },
      { text: "双 Type-C + Mini HDMI · 无电池", options: { bullet: true, breakLine: true } },
      { text: "0.94 kg · 典型功耗 ~8W · 5V3A", options: { bullet: true, breakLine: true } },
      { text: "京东约 ¥1599（查询日快照）", options: { bullet: true } },
    ],
    {
      x: 0.7,
      y: 1.6,
      w: 3.9,
      h: 1.6,
      fontSize: 13,
      color: C.text1,
      paraSpaceAfter: 4,
      margin: 0,
      isTextBox: true,
    }
  );

  card(s, 5.15, 1.05, 4.4, 2.35, "cable");
  s.addText("转换 · 皮乐仕带供电触摸款", {
    x: 5.4,
    y: 1.2,
    w: 3.9,
    h: 0.32,
    fontSize: 16,
    bold: true,
    color: C.accent2,
    margin: 0,
    isTextBox: true,
  });
  s.addText(
    [
      { text: "HDMI + USB-A → Type-C 弯头 1m", options: { bullet: true, breakLine: true } },
      { text: "方向正确：主机 → 便携屏", options: { bullet: true, breakLine: true } },
      { text: "宣称：一线通 + 触摸 + 供电", options: { bullet: true, breakLine: true } },
      { text: "风险：文案级证据，供电可能不足", options: { bullet: true, breakLine: true } },
      { text: "京东约 ¥119（查询日快照）", options: { bullet: true } },
    ],
    {
      x: 5.4,
      y: 1.6,
      w: 3.9,
      h: 1.6,
      fontSize: 13,
      color: C.text1,
      paraSpaceAfter: 4,
      margin: 0,
      isTextBox: true,
    }
  );

  card(s, 0.45, 3.55, 9.1, 1.45, "paths", C.text1);
  s.addText("主路径：服务器 HDMI+USB-A → 皮乐仕 → 屏单 Type-C（冲击一线通）", {
    x: 0.7,
    y: 3.7,
    w: 8.6,
    h: 0.35,
    fontSize: 14,
    bold: true,
    color: C.background1,
    margin: 0,
    isTextBox: true,
  });
  s.addText("回退路径：皮乐仕走信号/触摸 + 原装 5V3A 接第二 Type-C（路径1）  |  验收：1080p60 + SUSE触摸 + 热插拔 + 8h", {
    x: 0.7,
    y: 4.15,
    w: 8.6,
    h: 0.55,
    fontSize: 13,
    color: C.background2,
    margin: 0,
    isTextBox: true,
  });
  s.addNotes("强调：未实测不得宣称已实现；回退路径保证视频+触摸仍可闭环。");
}

// ===== 6 下一步 =====
{
  const s = pres.addSlide({ masterName: "CONTENT", sectionTitle: "汇报正文" });
  title(s, "06  下一步计划");

  const steps = [
    { n: "1", t: "采购到货", d: "TD1600-2 + 皮乐仕锁 SKU\n开箱核对丝印" },
    { n: "2", t: "单线联调", d: "功率计监测\n视频/触摸/供电" },
    { n: "3", t: "回退验证", d: "供电不足则双口\n保住信号+触摸" },
    { n: "4", t: "SUSE验收", d: "GNOME映射\n热插拔/长稳8h" },
    { n: "5", t: "阶段判定", d: "A单线 / B双线\nC换型 / D定制盒" },
    { n: "6", t: "洁净室并行", d: "材料问卷\n不阻塞电性能" },
  ];
  steps.forEach((st, i) => {
    const row = Math.floor(i / 3);
    const col = i % 3;
    const x = 0.45 + col * 3.2;
    const y = 1.1 + row * 1.85;
    card(s, x, y, 3.05, 1.65, `s${i}`);
    s.addShape(pres.shapes.OVAL, {
      x: x + 0.2,
      y: y + 0.25,
      w: 0.42,
      h: 0.42,
      fill: { color: C.accent1 },
      objectName: `num${i}`,
    });
    s.addText(st.n, {
      x: x + 0.2,
      y: y + 0.25,
      w: 0.42,
      h: 0.42,
      fontSize: 14,
      bold: true,
      color: C.background1,
      align: "center",
      valign: "middle",
      margin: 0,
      isTextBox: true,
    });
    s.addText(st.t, {
      x: x + 0.75,
      y: y + 0.28,
      w: 2.05,
      h: 0.35,
      fontSize: 16,
      bold: true,
      color: C.text1,
      margin: 0,
      isTextBox: true,
    });
    s.addText(st.d, {
      x: x + 0.2,
      y: y + 0.85,
      w: 2.65,
      h: 0.65,
      fontSize: 12,
      color: C.text2,
      margin: 0,
      isTextBox: true,
    });
  });
  s.addNotes("请项目组决策：是否批准按最小集采购开测；A/B/C/D 判定会在联调后召开。");
}

await pres.writeFile({ fileName: OUT });
await applyTheme(OUT, THEME);
console.log("Wrote", OUT);
if (existsSync(dirname(ARTIFACT))) {
  copyFileSync(OUT, ARTIFACT);
  console.log("Copied", ARTIFACT);
}
