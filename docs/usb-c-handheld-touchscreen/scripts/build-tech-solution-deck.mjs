/**
 * USB-C 一线通触摸屏 · 技术方案（对外专家版）
 * NODE_PATH=./node_modules node build-tech-solution-deck.mjs
 */
import pptxgen from "pptxgenjs";
import { createRequire } from "module";
import { copyFileSync, existsSync } from "fs";
import { dirname, join } from "path";
import { fileURLToPath } from "url";

const __dirname = dirname(fileURLToPath(import.meta.url));
const DOCS = join(__dirname, "..");
const ROOT = join(__dirname, "../../..");
const ASSETS = join(DOCS, "assets");
const require = createRequire(import.meta.url);
const { applyTheme } = require(join(ROOT, ".agents/skills/pptx/scripts/apply_theme.js"));

const OUT = join(DOCS, "方案2-USB-C一线通触摸屏-完整技术方案.pptx");
const ARTIFACT = "/opt/cursor/artifacts/方案2-USB-C一线通触摸屏-完整技术方案.pptx";

const THEME = {
  name: "Cleanroom Signal",
  headFontFace: "Arial",
  bodyFontFace: "Arial",
  colors: {
    dk1: "12171C",
    lt1: "FFFFFF",
    dk2: "3A4650",
    lt2: "F3F5F7",
    accent1: "0B6E5A",
    accent2: "B85A2A",
    accent3: "2A5F9E",
    accent4: "5A6A75",
    accent5: "8B9AA5",
    accent6: "D5DDE4",
    hlink: "0B6E5A",
    folHlink: "2A5F9E",
  },
};

const C = {
  ink: "12171C",
  body: "3A4650",
  mute: "6B7A86",
  teal: "0B6E5A",
  rust: "B85A2A",
  blue: "2A5F9E",
  line: "D5DDE4",
  wash: "F3F5F7",
  white: "FFFFFF",
  dark: "12171C",
};

const FOOTER = "超聚变 2288H V7 · USB-C 一线通触摸屏技术方案";

const pres = new pptxgen();
pres.layout = "LAYOUT_WIDE";
pres.author = "技术方案";
pres.title = "USB-C一线通触摸屏技术方案";
pres.theme = { headFontFace: THEME.headFontFace, bodyFontFace: THEME.bodyFontFace };

function foot(s, n) {
  s.addText(FOOTER, {
    x: 0.55,
    y: 7.12,
    w: 11.4,
    h: 0.25,
    fontSize: 10,
    color: C.mute,
    margin: 0,
    isTextBox: true,
  });
  s.addText(String(n), {
    x: 12.3,
    y: 7.12,
    w: 0.5,
    h: 0.25,
    fontSize: 10,
    color: C.mute,
    align: "right",
    margin: 0,
    isTextBox: true,
  });
}

function h1(s, title, sub) {
  s.addText(title, {
    x: 0.55,
    y: 0.35,
    w: 12.2,
    h: 0.5,
    fontSize: 30,
    bold: true,
    color: C.ink,
    margin: 0,
    isTextBox: true,
  });
  if (sub) {
    s.addText(sub, {
      x: 0.55,
      y: 0.9,
      w: 12.2,
      h: 0.32,
      fontSize: 14,
      color: C.body,
      margin: 0,
      isTextBox: true,
    });
  }
}

function panel(s, x, y, w, h, fill = C.wash) {
  s.addShape(pres.shapes.ROUNDED_RECTANGLE, {
    x,
    y,
    w,
    h,
    fill: { color: fill },
    rectRadius: 0.08,
  });
}

function cell(text, opts = {}) {
  return { text, options: { fontSize: 13, color: C.ink, ...opts } };
}

// —— 1 封面 ——
{
  const s = pres.addSlide();
  s.addShape(pres.shapes.RECTANGLE, { x: 0, y: 0, w: 13.3, h: 7.5, fill: { color: C.dark } });
  s.addShape(pres.shapes.RECTANGLE, { x: 0, y: 0, w: 0.16, h: 7.5, fill: { color: C.teal } });
  s.addText("技术方案", {
    x: 0.85,
    y: 2.0,
    w: 11,
    h: 0.4,
    fontSize: 16,
    color: C.teal,
    bold: true,
    margin: 0,
    isTextBox: true,
  });
  s.addText("服务器侧 USB-C 一线通触摸屏", {
    x: 0.85,
    y: 2.5,
    w: 11.5,
    h: 0.7,
    fontSize: 36,
    bold: true,
    color: C.white,
    margin: 0,
    isTextBox: true,
  });
  s.addText("一张线，同时完成显示、触控与供电", {
    x: 0.85,
    y: 3.3,
    w: 11.5,
    h: 0.45,
    fontSize: 20,
    color: "A8C8BF",
    margin: 0,
    isTextBox: true,
  });
  s.addText(
    "适用：超聚变 FusionServer 2288H V7（HDMI + USB）\n场景：光刻机洁净室现场检修 · SUSE Linux + GNOME\n形态：15.6\" 轻薄手持触摸屏，不改造服务器主板",
    {
      x: 0.85,
      y: 4.3,
      w: 11,
      h: 1.4,
      fontSize: 15,
      color: "B0B8C0",
      margin: 0,
      isTextBox: true,
    }
  );
}

// —— 2 问题 ——
{
  const s = pres.addSlide();
  s.addShape(pres.shapes.RECTANGLE, { x: 0, y: 0, w: 13.3, h: 7.5, fill: { color: C.white } });
  h1(s, "现场要解决什么", "移动工作站太重；现场需要轻薄、可拿取、可触摸操作的显示终端");

  const left = [
    ["服务器现实", "只有 HDMI 出画面、USB 走数据，没有可用的原生 USB-C 视频主机口"],
    ["人机交互", "检修时要边看 GNOME 桌面边点触操作，不能靠键鼠工作站"],
    ["工程底线", "不改主板；优先成熟产品；终态屏侧尽量一根线"],
  ];
  left.forEach((row, i) => {
    const y = 1.5 + i * 1.7;
    panel(s, 0.55, y, 6.0, 1.5);
    s.addText(row[0], {
      x: 0.8,
      y: y + 0.25,
      w: 5.5,
      h: 0.35,
      fontSize: 15,
      bold: true,
      color: C.teal,
      margin: 0,
      isTextBox: true,
    });
    s.addText(row[1], {
      x: 0.8,
      y: y + 0.7,
      w: 5.5,
      h: 0.55,
      fontSize: 14,
      color: C.ink,
      margin: 0,
      isTextBox: true,
    });
  });

  panel(s, 6.85, 1.5, 5.9, 5.1, C.dark);
  s.addText("一句话目标", {
    x: 7.15,
    y: 1.85,
    w: 5.3,
    h: 0.35,
    fontSize: 14,
    bold: true,
    color: C.teal,
    margin: 0,
    isTextBox: true,
  });
  s.addText(
    "把笔记本上常见的「USB-C 一线通」能力，搬到只有 HDMI 的服务器旁边：\n\n一根线到屏幕 = 1080p 画面 + 触摸 + 供电。",
    {
      x: 7.15,
      y: 2.45,
      w: 5.3,
      h: 2.4,
      fontSize: 16,
      color: C.white,
      margin: 0,
      isTextBox: true,
    }
  );
  s.addText("洁净室材料准入另走现场规范，不阻塞电性能验证。", {
    x: 7.15,
    y: 5.4,
    w: 5.3,
    h: 0.7,
    fontSize: 13,
    color: "A8B0B8",
    margin: 0,
    isTextBox: true,
  });
  foot(s, 2);
}

// —— 3 架构 ——
{
  const s = pres.addSlide();
  s.addShape(pres.shapes.RECTANGLE, { x: 0, y: 0, w: 13.3, h: 7.5, fill: { color: C.white } });
  h1(s, "系统怎么接", "服务器不直接出 USB-C 视频；中间必须有有源转换器充当「主机」");

  const nodes = [
    { t: "2288H", d: "HDMI\nUSB\n市电" },
    { t: "有源转换", d: "HDMI→DP Alt\n触摸回传\n对屏供电" },
    { t: "全功能线", d: "视频\nHID\nVBUS" },
    { t: "15.6\" 触摸屏", d: "显示\n触控\n受电" },
  ];
  nodes.forEach((n, i) => {
    const x = 0.55 + i * 3.2;
    panel(s, x, 1.55, 2.9, 2.4, i === 1 ? "E6F3EF" : C.wash);
    s.addText(n.t, {
      x: x + 0.15,
      y: 1.75,
      w: 2.6,
      h: 0.4,
      fontSize: 16,
      bold: true,
      color: C.ink,
      align: "center",
      margin: 0,
      isTextBox: true,
    });
    s.addText(n.d, {
      x: x + 0.15,
      y: 2.35,
      w: 2.6,
      h: 1.3,
      fontSize: 14,
      color: C.body,
      align: "center",
      margin: 0,
      isTextBox: true,
    });
    if (i < 3) {
      s.addText("→", {
        x: x + 2.75,
        y: 2.45,
        w: 0.4,
        h: 0.4,
        fontSize: 22,
        bold: true,
        color: C.teal,
        margin: 0,
        isTextBox: true,
      });
    }
  });

  const rules = [
    ["必须有源", "HDMI 与 DP 不是同一链路；被动线变不成 USB-C 视频"],
    ["角色对调", "屏幕是 Sink；转换器要当视频源 + USB 主机 + 电源"],
    ["一线通含义", "同口同时跑：DP Alt 视频 + HID 触摸 + 供电——缺一不可"],
  ];
  rules.forEach((r, i) => {
    const x = 0.55 + i * 4.2;
    panel(s, x, 4.35, 4.0, 2.25);
    s.addText(r[0], {
      x: x + 0.25,
      y: 4.55,
      w: 3.5,
      h: 0.4,
      fontSize: 15,
      bold: true,
      color: C.teal,
      margin: 0,
      isTextBox: true,
    });
    s.addText(r[1], {
      x: x + 0.25,
      y: 5.1,
      w: 3.5,
      h: 1.15,
      fontSize: 14,
      color: C.ink,
      margin: 0,
      isTextBox: true,
    });
  });
  foot(s, 3);
}

// —— 4 为什么难 ——
{
  const s = pres.addSlide();
  s.addShape(pres.shapes.RECTANGLE, { x: 0, y: 0, w: 13.3, h: 7.5, fill: { color: C.white } });
  h1(s, "难点不在屏幕，在转换侧", "消费级便携触摸屏很成熟；能同时做好视频+触摸+供电的转换产品稀缺");

  s.addTable(
    [
      ["市面常见类型", "视频", "对屏供电", "触摸回传", "对本方案"],
      ["视频 + 触摸，供电弱", "有", "弱/无", "有", "可先验证画面与触控"],
      ["视频 + PD，触摸弱", "有", "强", "弱/无", "适合供电对照"],
      ["仅视频", "有", "要求屏自供电", "无", "不够"],
    ].map((row, ri) =>
      row.map((t, ci) =>
        cell(t, {
          fill: { color: ri === 0 ? C.dark : ri % 2 ? "EEF2F4" : C.white },
          color: ri === 0 ? C.white : C.ink,
          bold: ri === 0 || ci === 0,
          fontSize: 13,
        })
      )
    ),
    {
      x: 0.55,
      y: 1.45,
      w: 12.2,
      colW: [3.4, 1.6, 2.4, 2.2, 2.6],
      border: [{ pt: 0.5, color: C.line }],
      fontFace: "Arial",
      valign: "middle",
    }
  );

  panel(s, 0.55, 4.55, 12.2, 2.1, C.dark);
  s.addText(
    "因此方案策略是：先用成熟屏 + 宣称三功能齐全的有源线做最小闭环；屏选双 Type-C，单线供电不够时立刻退成「信号一口 + 电源一口」，保证画面和触摸仍能跑通。只有成熟组合反复失败，才考虑定制服务器侧转换盒——不自研整屏。",
    {
      x: 0.85,
      y: 4.85,
      w: 11.6,
      h: 1.5,
      fontSize: 15,
      color: C.white,
      margin: 0,
      isTextBox: true,
    }
  );
  foot(s, 4);
}

// —— 5 推荐方案 ——
{
  const s = pres.addSlide();
  s.addShape(pres.shapes.RECTANGLE, { x: 0, y: 0, w: 13.3, h: 7.5, fill: { color: C.white } });
  h1(s, "推荐方案", "优派 TD1600-2 + 皮乐仕 HDMI→Type-C（带触摸与供电）");

  if (existsSync(join(ASSETS, "td1600-2-official-hero.jpg"))) {
    s.addImage({
      path: join(ASSETS, "td1600-2-official-hero.jpg"),
      x: 0.55,
      y: 1.4,
      w: 4.3,
      h: 2.9,
    });
  }
  if (existsSync(join(ASSETS, "pileishi-jd-hero.png"))) {
    s.addImage({
      path: join(ASSETS, "pileishi-jd-hero.png"),
      x: 0.55,
      y: 4.5,
      w: 4.3,
      h: 2.2,
    });
  }

  panel(s, 5.1, 1.4, 7.65, 2.9);
  s.addText("屏幕 · 优派 TD1600-2", {
    x: 5.4,
    y: 1.6,
    w: 7.1,
    h: 0.35,
    fontSize: 16,
    bold: true,
    color: C.teal,
    margin: 0,
    isTextBox: true,
  });
  s.addText(
    "15.6\" IPS 1080p · 十点触控 · 无电池\n双 Type-C + Mini HDMI · 约 0.94 kg · 典型功耗约 8 W\n安规型号 VS18170，规格可追溯，国内可采购",
    {
      x: 5.4,
      y: 2.15,
      w: 7.1,
      h: 1.8,
      fontSize: 14,
      color: C.ink,
      margin: 0,
      isTextBox: true,
    }
  );

  panel(s, 5.1, 4.5, 7.65, 2.2);
  s.addText("转换 · 皮乐仕有源线", {
    x: 5.4,
    y: 4.7,
    w: 7.1,
    h: 0.35,
    fontSize: 16,
    bold: true,
    color: C.teal,
    margin: 0,
    isTextBox: true,
  });
  s.addText(
    "主机 HDMI + USB-A → 屏侧 Type-C 弯头\n方向正确：服务器接便携屏；宣称一线通 + 触摸 + 供电\n低成本、可快速试错；供电能力需上机实测确认",
    {
      x: 5.4,
      y: 5.2,
      w: 7.1,
      h: 1.25,
      fontSize: 14,
      color: C.ink,
      margin: 0,
      isTextBox: true,
    }
  );
  foot(s, 5);
}

// —— 6 主路径与回退 ——
{
  const s = pres.addSlide();
  s.addShape(pres.shapes.RECTANGLE, { x: 0, y: 0, w: 13.3, h: 7.5, fill: { color: C.white } });
  h1(s, "接线：主路径与回退", "先冲单线；供电不够立即双口，不卡死联调");

  panel(s, 0.55, 1.45, 12.2, 2.5, C.dark);
  s.addText("主路径 · 屏幕侧单线", {
    x: 0.9,
    y: 1.7,
    w: 11.5,
    h: 0.4,
    fontSize: 16,
    bold: true,
    color: C.teal,
    margin: 0,
    isTextBox: true,
  });
  s.addText(
    "服务器 HDMI + USB-A  →  皮乐仕  →  TD1600-2 任意一只 Type-C\n目标：同线完成 1080p60 + 触摸 + 供电（功率计监测）",
    {
      x: 0.9,
      y: 2.3,
      w: 11.5,
      h: 1.2,
      fontSize: 17,
      color: C.white,
      margin: 0,
      isTextBox: true,
    }
  );

  panel(s, 0.55, 4.2, 12.2, 2.45);
  s.addText("回退 · 双 Type-C 分路", {
    x: 0.9,
    y: 4.45,
    w: 11.5,
    h: 0.4,
    fontSize: 16,
    bold: true,
    color: C.rust,
    margin: 0,
    isTextBox: true,
  });
  s.addText(
    "皮乐仕 → 一口：视频 + 触摸\n原装 5V3A → 另一口：只供电\n单线失败时仍可证明：协议、画面、触控都能闭环；再决定是否换转换器或定制转换盒",
    {
      x: 0.9,
      y: 5.0,
      w: 11.5,
      h: 1.35,
      fontSize: 15,
      color: C.ink,
      margin: 0,
      isTextBox: true,
    }
  );
  foot(s, 6);
}

// —— 7 清单与对照 ——
{
  const s = pres.addSlide();
  s.addShape(pres.shapes.RECTANGLE, { x: 0, y: 0, w: 13.3, h: 7.5, fill: { color: C.white } });
  h1(s, "采购最小集与备用件", "先买能开测的，再备对照，不铺开全量选品");

  s.addTable(
    [
      ["角色", "型号", "备注"],
      ["触摸屏", "优派 TD1600-2", "主选；双口可回退"],
      ["有源线", "皮乐仕 HDMI→C 带触摸供电弯头 1 m", "下单锁死「带供电触摸」SKU"],
      ["屏电源", "随屏 5V3A", "回退路径用"],
      ["功率计", "USB-C 功率计 ×1", "判断供电是否够"],
      ["视频对照（可选）", "绿联 CM323", "画面基线"],
      ["触摸对照（可选）", "Lindy 43423", "文档写明支持 touch"],
    ].map((row, ri) =>
      row.map((t, ci) =>
        cell(t, {
          fill: { color: ri === 0 ? C.dark : ri === 1 || ri === 2 ? "E6F3EF" : ri % 2 ? "EEF2F4" : C.white },
          color: ri === 0 ? C.white : C.ink,
          bold: ri === 0 || ci === 0,
          fontSize: 13,
        })
      )
    ),
    {
      x: 0.55,
      y: 1.4,
      w: 12.2,
      colW: [2.8, 5.6, 3.8],
      border: [{ pt: 0.5, color: C.line }],
      fontFace: "Arial",
      valign: "middle",
    }
  );

  s.addText("不进入本方案：电池便携屏（洁净室与无电池原则冲突）；Type-C→HDMI 反方向线；非触摸便携屏。", {
    x: 0.55,
    y: 6.35,
    w: 12.2,
    h: 0.45,
    fontSize: 13,
    color: C.body,
    margin: 0,
    isTextBox: true,
  });
  foot(s, 7);
}

// —— 8 验收与下一步 ——
{
  const s = pres.addSlide();
  s.addShape(pres.shapes.RECTANGLE, { x: 0, y: 0, w: 13.3, h: 7.5, fill: { color: C.white } });
  h1(s, "如何判定成功", "只认服务器 + SUSE 实测；笔记本 Windows 测通不算数");

  const gates = [
    ["画面", "1920×1080@60 稳定"],
    ["触摸", "SUSE + GNOME 可点可用"],
    ["供电", "单线够用，或双口回退已闭环"],
    ["可靠", "热插拔恢复 · 连续工作 ≥8 h"],
  ];
  gates.forEach((g, i) => {
    const x = 0.55 + (i % 4) * 3.15;
    panel(s, x, 1.45, 3.0, 1.7);
    s.addText(g[0], {
      x: x + 0.2,
      y: 1.7,
      w: 2.6,
      h: 0.35,
      fontSize: 14,
      bold: true,
      color: C.teal,
      margin: 0,
      isTextBox: true,
    });
    s.addText(g[1], {
      x: x + 0.2,
      y: 2.2,
      w: 2.6,
      h: 0.7,
      fontSize: 14,
      color: C.ink,
      margin: 0,
      isTextBox: true,
    });
  });

  const next = [
    ["A", "单线可部署", "一线通成立"],
    ["B", "双线可部署", "现场接受分路供电"],
    ["C", "换转换器", "对照件顶上"],
    ["D", "定制转换盒", "成熟件无法闭合"],
  ];
  next.forEach((n, i) => {
    const x = 0.55 + i * 3.15;
    panel(s, x, 3.45, 3.0, 1.55, C.dark);
    s.addText(n[0], {
      x: x + 0.2,
      y: 3.65,
      w: 2.6,
      h: 0.35,
      fontSize: 18,
      bold: true,
      color: C.teal,
      margin: 0,
      isTextBox: true,
    });
    s.addText(n[1], {
      x: x + 0.2,
      y: 4.1,
      w: 2.6,
      h: 0.3,
      fontSize: 14,
      bold: true,
      color: C.white,
      margin: 0,
      isTextBox: true,
    });
    s.addText(n[2], {
      x: x + 0.2,
      y: 4.45,
      w: 2.6,
      h: 0.3,
      fontSize: 12,
      color: "A8B0B8",
      margin: 0,
      isTextBox: true,
    });
  });

  panel(s, 0.55, 5.3, 12.2, 1.4);
  s.addText(
    "下一步：按最小集采购 → 单线联调 → 不够电则双口 → SUSE 长稳 → 按 A/B/C/D 定形态。洁净室材料评估并行，不挡电性能。",
    {
      x: 0.85,
      y: 5.65,
      w: 11.6,
      h: 0.8,
      fontSize: 15,
      color: C.ink,
      margin: 0,
      isTextBox: true,
    }
  );
  foot(s, 8);
}

await pres.writeFile({ fileName: OUT });
await applyTheme(OUT, THEME);
console.log("Wrote", OUT);
if (existsSync(dirname(ARTIFACT))) {
  copyFileSync(OUT, ARTIFACT);
  console.log("Copied", ARTIFACT);
}
