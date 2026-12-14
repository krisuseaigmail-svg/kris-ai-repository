/**
 * USB-C 一线通触摸屏 · 技术方案（对外专家版）
 * NODE_PATH=./node_modules node build-tech-solution-deck.mjs
 */
import pptxgen from "pptxgenjs";
import { createRequire } from "module";
import { copyFileSync, existsSync, mkdtempSync, readFileSync, writeFileSync, rmSync } from "fs";
import { dirname, join } from "path";
import { fileURLToPath } from "url";
import { tmpdir } from "os";
import { execFileSync } from "child_process";
import JSZip from "jszip";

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
  headFontFace: "Microsoft YaHei",
  bodyFontFace: "Microsoft YaHei",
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

const FONT = "Microsoft YaHei";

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
    fontFace: FONT,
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
    fontFace: FONT,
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
    fontFace: FONT,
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
      fontFace: FONT,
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
  return { text, options: { fontSize: 13, fontFace: FONT, color: C.ink, ...opts } };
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
    fontFace: FONT,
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
    fontFace: FONT,
    bold: true,
    color: C.white,
    margin: 0,
    isTextBox: true,
  });
  s.addText("单线同时完成显示、触控与供电", {
    x: 0.85,
    y: 3.3,
    w: 11.5,
    h: 0.45,
    fontSize: 20,
    fontFace: FONT,
    color: "A8C8BF",
    margin: 0,
    isTextBox: true,
  });
  s.addText(
    "适用：超聚变 FusionServer 2288H V7（HDMI + USB）\n场景：光刻机洁净室现场检修 · SUSE Linux + GNOME\n形态：15.6\" 轻薄手持触摸屏，不改造服务器主板\n关键约束：服务器与屏幕间距 20–30 m",
    {
      x: 0.85,
      y: 4.2,
      w: 11,
      h: 1.7,
      fontSize: 15,
      fontFace: FONT,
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
  h1(s, "现场需求与目标", "轻薄可持触摸终端；服务器与屏幕间距 20–30 m");

  const left = [
    ["服务器接口", "HDMI 视频 + USB 数据；无可用原生 USB-C 视频主机口"],
    ["布线距离", "服务器机柜至检修点 20–30 m，普通 HDMI/USB 被动线无法可靠覆盖"],
    ["人机交互", "检修需在 GNOME 桌面完成查看与触控，键鼠工作站形态不适用"],
    ["工程约束", "不改造主板；优先成熟产品；屏幕侧终态尽量单线连接"],
  ];
  left.forEach((row, i) => {
    const y = 1.35 + i * 1.35;
    panel(s, 0.55, y, 6.0, 1.2);
    s.addText(row[0], {
      x: 0.8,
      y: y + 0.15,
      w: 5.5,
      h: 0.3,
      fontSize: 14,
      fontFace: FONT,
      bold: true,
      color: C.teal,
      margin: 0,
      isTextBox: true,
    });
    s.addText(row[1], {
      x: 0.8,
      y: y + 0.5,
      w: 5.5,
      h: 0.55,
      fontSize: 13,
      fontFace: FONT,
      color: C.ink,
      margin: 0,
      isTextBox: true,
    });
  });

  panel(s, 6.85, 1.35, 5.9, 5.4, C.dark);
  s.addText("一句话目标", {
    x: 7.15,
    y: 1.65,
    w: 5.3,
    h: 0.35,
    fontSize: 14,
    fontFace: FONT,
    bold: true,
    color: C.teal,
    margin: 0,
    isTextBox: true,
  });
  s.addText(
    "在 20–30 m 距离下，把服务器 HDMI + USB 延伸到检修点，再经有源转换实现屏幕侧 USB-C 一线通：\n\n1080p 画面 + 触摸 + 供电。",
    {
      x: 7.15,
      y: 2.2,
      w: 5.3,
      h: 2.6,
      fontSize: 15,
      fontFace: FONT,
      color: C.white,
      margin: 0,
      isTextBox: true,
    }
  );
  s.addText("洁净室材料准入另走现场规范，不阻塞电性能验证。", {
    x: 7.15,
    y: 5.5,
    w: 5.3,
    h: 0.7,
    fontSize: 13,
    fontFace: FONT,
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
  h1(s, "系统架构", "20–30 m 长距延长在机柜至检修点；一线通转换放在屏幕近端");

  const nodes = [
    { t: "2288H", d: "HDMI\nUSB" },
    { t: "20–30 m 延长", d: "HDMI 光纤/有源\n+ USB 延长" },
    { t: "近端转换", d: "HDMI→DP Alt\n触摸 + 供电" },
    { t: "15.6\" 触摸屏", d: "短距 USB-C\n显示/触控/受电" },
  ];
  nodes.forEach((n, i) => {
    const x = 0.55 + i * 3.2;
    panel(s, x, 1.45, 2.9, 2.35, i === 1 || i === 2 ? "E6F3EF" : C.wash);
    s.addText(n.t, {
      x: x + 0.15,
      y: 1.6,
      w: 2.6,
      h: 0.4,
      fontSize: 15,
      fontFace: FONT,
      bold: true,
      color: C.ink,
      align: "center",
      margin: 0,
      isTextBox: true,
    });
    s.addText(n.d, {
      x: x + 0.15,
      y: 2.15,
      w: 2.6,
      h: 1.35,
      fontSize: 13,
      fontFace: FONT,
      color: C.body,
      align: "center",
      margin: 0,
      isTextBox: true,
    });
    if (i < 3) {
      s.addText("→", {
        x: x + 2.75,
        y: 2.3,
        w: 0.4,
        h: 0.4,
        fontSize: 22,
        fontFace: FONT,
        bold: true,
        color: C.teal,
        margin: 0,
        isTextBox: true,
      });
    }
  });

  const rules = [
    ["长距分段", "20–30 m 用 HDMI 光纤/有源线 + USB 延长器；禁止指望单根被动线或 1 m 转换线跨距"],
    ["近端转换", "皮乐仕等转换器部署在检修点附近；屏幕侧仍保持短距 USB-C 一线通"],
    ["一线通含义", "同口同时跑：DP Alt 视频 + HID 触摸 + 供电；长距段与末段职责分离"],
  ];
  rules.forEach((r, i) => {
    const x = 0.55 + i * 4.2;
    panel(s, x, 4.15, 4.0, 2.45);
    s.addText(r[0], {
      x: x + 0.25,
      y: 4.35,
      w: 3.5,
      h: 0.4,
      fontSize: 15,
      fontFace: FONT,
      bold: true,
      color: C.teal,
      margin: 0,
      isTextBox: true,
    });
    s.addText(r[1], {
      x: x + 0.25,
      y: 4.9,
      w: 3.5,
      h: 1.4,
      fontSize: 13,
      fontFace: FONT,
      color: C.ink,
      margin: 0,
      isTextBox: true,
    });
  });
  foot(s, 3);
}

// —— 4 关键约束 ——
{
  const s = pres.addSlide();
  s.addShape(pres.shapes.RECTANGLE, { x: 0, y: 0, w: 13.3, h: 7.5, fill: { color: C.white } });
  h1(s, "关键约束", "20–30 m 长距 + 转换侧能力分裂，二者同时成立");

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
          fontFace: FONT,
        })
      )
    ),
    {
      x: 0.55,
      y: 1.45,
      w: 12.2,
      colW: [3.4, 1.6, 2.4, 2.2, 2.6],
      border: [{ pt: 0.5, color: C.line }],
      fontFace: "Microsoft YaHei",
      valign: "middle",
    }
  );

  panel(s, 0.55, 4.4, 12.2, 2.25, C.dark);
  s.addText(
    "距离策略：机柜至检修点 20–30 m 走 HDMI 光纤/有源延长 + USB 延长；皮乐仕等转换器放在近端，末段仍用短距 USB-C。\n转换策略：成熟屏 + 宣称三功能有源线做最小闭环；双 Type-C 可回退分路供电。成熟路径无法闭合时，再评估定制近端转换盒，不自研整屏。",
    {
      x: 0.85,
      y: 4.65,
      w: 11.6,
      h: 1.7,
      fontSize: 14,
      fontFace: FONT,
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
    fontFace: FONT,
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
      fontFace: FONT,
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
    fontFace: FONT,
    bold: true,
    color: C.teal,
    margin: 0,
    isTextBox: true,
  });
  s.addText(
    "主机 HDMI + USB-A → 屏侧 Type-C 弯头\n方向正确：服务器接便携屏；宣称一线通 + 触摸 + 供电\n采购周期短、成本可控；对屏供电能力以上机实测结果为准",
    {
      x: 5.4,
      y: 5.2,
      w: 7.1,
      h: 1.25,
      fontSize: 14,
      fontFace: FONT,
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
  h1(s, "主路径与回退路径", "长距延长固定；末段优先单线，供电不足则双口分路");

  panel(s, 0.55, 1.35, 12.2, 2.55, C.dark);
  s.addText("主路径 · 20–30 m 延长 + 近端单线", {
    x: 0.9,
    y: 1.55,
    w: 11.5,
    h: 0.4,
    fontSize: 16,
    fontFace: FONT,
    bold: true,
    color: C.teal,
    margin: 0,
    isTextBox: true,
  });
  s.addText(
    "2288H HDMI/USB  →  20–30 m 光纤/有源延长  →  近端皮乐仕  →  TD1600-2 单 Type-C\n目标：全链路 1080p60 + 触摸 + 供电（功率计监测末段）",
    {
      x: 0.9,
      y: 2.15,
      w: 11.5,
      h: 1.35,
      fontSize: 16,
      fontFace: FONT,
      color: C.white,
      margin: 0,
      isTextBox: true,
    }
  );

  panel(s, 0.55, 4.15, 12.2, 2.5);
  s.addText("回退 · 近端双 Type-C 分路", {
    x: 0.9,
    y: 4.35,
    w: 11.5,
    h: 0.4,
    fontSize: 16,
    fontFace: FONT,
    bold: true,
    color: C.rust,
    margin: 0,
    isTextBox: true,
  });
  s.addText(
    "长距延长段保持不变。近端：皮乐仕 → 一口视频+触摸；原装 5V3A → 另一口只供电。\n单线失败时仍可完成协议、画面与触控闭环，并据此更换转换器或评估定制近端转换盒。",
    {
      x: 0.9,
      y: 4.9,
      w: 11.5,
      h: 1.4,
      fontSize: 15,
      fontFace: FONT,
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
  h1(s, "采购最小集与备用件", "以可开测最小集为主，对照件按需增补；价格为公开渠道快照");

  s.addTable(
    [
      ["角色", "型号", "参考价", "备注"],
      ["触摸屏", "优派 TD1600-2", "约 ¥1599", "主选；双口可回退"],
      ["近端有源线", "皮乐仕 HDMI→C 带触摸供电弯头 1 m", "约 ¥119", "部署在检修点近端"],
      ["长距 HDMI", "HDMI 光纤/有源延长 20–30 m", "约 ¥200–800", "覆盖机柜至检修点"],
      ["长距 USB", "USB 延长器（光纤/Cat 类）20–30 m", "约 ¥150–500", "触摸 HID 回传"],
      ["屏电源", "随屏 5V3A", "含在屏价", "回退路径近端供电"],
      ["功率计", "USB-C 功率计 ×1", "约 ¥50–100", "监测近端供电"],
      ["对照（可选）", "绿联 CM323 / Lindy 43423", "约 ¥150–360", "近端转换对照"],
    ].map((row, ri) =>
      row.map((t, ci) =>
        cell(t, {
          fill: {
            color:
              ri === 0
                ? C.dark
                : ri === 1 || ri === 2
                  ? "E6F3EF"
                  : ri === 3 || ri === 4
                    ? "EEF4FA"
                    : ri % 2
                      ? "EEF2F4"
                      : C.white,
          },
          color: ri === 0 ? C.white : C.ink,
          bold: ri === 0 || ci === 0 || ci === 2,
          fontSize: 11,
          fontFace: FONT,
        })
      )
    ),
    {
      x: 0.55,
      y: 1.25,
      w: 12.2,
      colW: [2.2, 5.0, 2.1, 2.9],
      border: [{ pt: 0.5, color: C.line }],
      fontFace: "Microsoft YaHei",
      valign: "middle",
    }
  );

  panel(s, 0.55, 5.65, 12.2, 1.05);
  s.addText(
    "最小集（屏+近端线+长距HDMI/USB+功率计）粗估约 ¥2120–3120。延长器选型以下单前实测与洁净室走线规范为准。\n不采用：指望 1 m 转换线跨 20–30 m、内置电池屏、反方向 Type-C→HDMI 线。",
    {
      x: 0.8,
      y: 5.8,
      w: 11.7,
      h: 0.75,
      fontSize: 12,
      fontFace: FONT,
      color: C.ink,
      margin: 0,
      isTextBox: true,
    }
  );
  foot(s, 7);
}

// —— 8 验收与下一步 ——
{
  const s = pres.addSlide();
  s.addShape(pres.shapes.RECTANGLE, { x: 0, y: 0, w: 13.3, h: 7.5, fill: { color: C.white } });
  h1(s, "验收标准与阶段结论", "以服务器 + SUSE 实测为准；笔记本 Windows 环境结果不作为验收依据");

  const gates = [
    ["画面", "全链路 20–30 m 下 1080p60 稳定"],
    ["触摸", "SUSE + GNOME 可点可用"],
    ["供电", "近端单线够用，或双口回退已闭环"],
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
      fontFace: FONT,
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
      fontFace: FONT,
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
      fontFace: FONT,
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
      fontFace: FONT,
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
      fontFace: FONT,
      color: "A8B0B8",
      margin: 0,
      isTextBox: true,
    });
  });

  panel(s, 0.55, 5.3, 12.2, 1.4);
  s.addText(
    "实施顺序：采购长距延长件与近端最小集 → 先短距验证近端一线通 → 再接入 20–30 m 全链路 → 供电不足则近端双口回退 → SUSE 长稳 → 按 A/B/C/D 定形态。洁净室走线与电性能并行。",
    {
      x: 0.85,
      y: 5.65,
      w: 11.6,
      h: 0.8,
      fontSize: 15,
      fontFace: FONT,
      color: C.ink,
      margin: 0,
      isTextBox: true,
    }
  );
  foot(s, 8);
}

await pres.writeFile({ fileName: OUT });
await applyTheme(OUT, THEME);

// Force theme East-Asian / Hans slots to Microsoft YaHei
{
  const buf = readFileSync(OUT);
  const zip = await JSZip.loadAsync(buf);
  const themeFile = zip.file("ppt/theme/theme1.xml");
  let xml = await themeFile.async("string");
  xml = xml.replace(/<a:ea typeface="[^"]*"/g, `<a:ea typeface="${FONT}"`);
  xml = xml.replace(/(<a:font script="Hans" typeface=")[^"]*(")/g, `$1${FONT}$2`);
  zip.file("ppt/theme/theme1.xml", xml);
  const out = await zip.generateAsync({
    type: "nodebuffer",
    compression: "DEFLATE",
  });
  writeFileSync(OUT, out);
}

console.log("Wrote", OUT);
if (existsSync(dirname(ARTIFACT))) {
  copyFileSync(OUT, ARTIFACT);
  console.log("Copied", ARTIFACT);
}
