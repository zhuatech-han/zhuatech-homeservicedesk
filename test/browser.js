import { chromium } from "playwright";
import { base, env, empPass } from "./client.js";
import { mkdirSync, readFileSync } from "node:fs";
import { unzipSync, strFromU8 } from "fflate";
import assert from "node:assert/strict";
const dir = "review/screens/";
mkdirSync(dir, { recursive: true });
const b = await chromium.launch({ channel: process.env.CHANNEL || "msedge" }),
  errors = [];
console.log("Chromium", b.version());
let p,
  shots = 0;
const widths = [
  [1440, 900],
  [1366, 768],
  [768, 980],
  [721, 890],
  [720, 900],
  [421, 860],
  [420, 860],
  [390, 844],
  [360, 800],
  [320, 790],
];
const button = (t) =>
  p
    .getByRole("button", { name: t, exact: true })
    .filter({ visible: true })
    .first();
const click = (t) => button(t).click();
const size = ([width, height]) => p.setViewportSize({ width, height });
const ready = async () => {
  await p
    .locator(".empty")
    .filter({ hasText: "正在加载" })
    .waitFor({ state: "hidden" });
  await p.waitForTimeout(140);
  let err = await p.locator("[role=alert]:visible").allTextContents();
  assert(!err.length, err.join());
};
async function shot(name) {
  await p.waitForTimeout(110);
  assert(
    await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth),
    name + " width",
  );
  await p.screenshot({ path: dir + name + ".png", fullPage: false });
  shots++;
}
async function login(login, width, self = false) {
  p = await b.newPage({ locale: "zh-CN", timezoneId: "Asia/Shanghai" });
  p.setDefaultTimeout(7500);
  p.on("pageerror", (e) => errors.push(e.message));
  await size(width);
  await p.goto(base + (self ? "/" : "/admin.html"));
  await p.getByLabel("账号").fill(login);
  await p
    .getByLabel("密码")
    .fill(login === "admin" ? env.ADMIN_PASSWORD : empPass);
  await click("登录");
  await p.locator("main.workspace").waitFor();
  await ready();
}
async function nav(t) {
  if (p.viewportSize().width <= 720) await click("菜单");
  await p.locator("nav").getByText(t, { exact: true }).click();
  await ready();
}
async function submit() {
  await click("确认提交");
  await p.locator(".editor").waitFor({ state: "hidden" });
  await p.locator("[role=status]").waitFor();
  await ready();
}
async function cycle(prefix) {
  for (let w of widths) {
    await size(w);
    await ready();
    assert.equal(await p.locator(".menu-toggle").isVisible(), w[0] <= 720);
    await shot(prefix + "-" + w[0]);
    if (prefix === "orders") {
      await click("详情");
      await shot("detail-" + w[0]);
      await click("关闭详情");
    } else {
      await click("填写上门信息");
      await shot("editor-" + w[0]);
      await click("返回");
    }
    console.log(prefix, ...w);
  }
}
try {
  await login("admin", widths[0]);
  await p.evaluate(async () => {
    for (let font of ["NextIcon", "WindIcon"])
      if (!(await document.fonts.load("16px " + font)).length)
        throw Error(font);
  });
  await cycle("orders");
  await size(widths[0]);
  await click("下一页");
  await ready();
  await click("详情");
  await click("关闭详情");
  await p.getByLabel("关键词").fill("油烟机");
  await p.getByLabel("关键词").press("Enter");
  await ready();
  assert((await p.locator("tbody").innerText()).includes("油烟机"));
  await click("重置");
  await ready();
  for (let [label, id] of Object.entries({
    上门工单: "orders",
    服务项目: "services",
    服务片区: "zones",
    技师排班: "shifts",
    账号与会员: "accounts",
    预约规则: "policy",
    收支流水: "ledger",
    履约统计: "stats",
    客户频次: "rank",
    服务评价: "reviews",
    站内通知: "notices",
    操作日志: "audit",
  })) {
    await nav(label);
    await shot(id);
    if (["ledger", "orders", "stats", "rank"].includes(id)) {
      let [f] = await Promise.all([
        p.waitForEvent("download"),
        click("导出 Excel"),
      ]);
      let xml = strFromU8(
        unzipSync(readFileSync(await f.path()))["xl/worksheets/sheet1.xml"],
      );
      let rows = xml.split("<row>").length - 2;
      assert(rows > 0);
      console.log("xlsx", id, rows);
    }
    if (id === "shifts") {
      await click("新增排班");
      await shot("roster");
      await click("返回");
    }
    if (id === "services") {
      await click("编辑");
      await shot("service-form");
      await p.route(
        "**/api/command",
        (r) => r.fulfill({ status: 409, json: { message: "记录已变更" } }),
        { times: 1 },
      );
      await click("确认提交");
      await p.getByText("记录已变更").waitFor();
      assert(await p.locator(".editor input").first().inputValue());
      await shot("conflict");
      await submit();
    }
  }
  await p.route(
    "**/api/page?*",
    (r) => r.fulfill({ status: 503, json: { message: "读取失败" } }),
    { times: 1 },
  );
  await click("查询");
  await button("重试").waitFor();
  await shot("retry");
  await click("重试");
  await ready();
  await click("退出");
  await button("登录").waitFor();
  await login("home2", widths[7], true);
  await p.locator(".dates button").nth(6).click();
  await ready();
  await cycle("menu");
  await size(widths[7]);
  await click("填写上门信息");
  for (let [label, v] of Object.entries({
    联系人: "许女士",
    手机: "10000000000",
    详细地址: "样例小区 6 栋 201 室",
    清洁面积: "建筑面积 68 平方米",
  }))
    await p.locator(".editor").getByLabel(label).fill(v);
  await shot("address");
  await submit();
  await shot("myorders");
  await click("支付");
  await shot("pay");
  await submit();
  await click("详情");
  await shot("customer-ticket");
  await p
    .locator(".record-drawer")
    .getByRole("button", { name: "改约", exact: true })
    .click();
  await p.locator(".editor input[type=time]").fill("16:00");
  await submit();
  await click("详情");
  await p
    .locator(".record-drawer")
    .getByRole("button", { name: "取消预约", exact: true })
    .click();
  await shot("cancel");
  await submit();
  await nav("收支流水");
  await shot("wallet");
  await nav("站内通知");
  await shot("messages");
  await login("home0", widths[7]);
  await shot("tech");
  await click("接单");
  await submit();
  await p
    .locator(".mobile-record-list article")
    .filter({ hasText: "已接单" })
    .first()
    .getByRole("button", { name: "详情" })
    .click();
  await p
    .locator(".record-drawer")
    .getByText("已接单", { exact: true })
    .waitFor();
  await shot("accepted");
  await click("关闭详情");
  await nav("技师排班");
  await shot("calendar");
  assert.deepEqual(errors, []);
  console.log(
    shots,
    "screens, no page errors; 409, 503, login, logout, edit, reserve, pay, move, cancel, accept OK",
  );
} catch (e) {
  await p?.screenshot({ path: dir + "failed.png" });
  throw e;
} finally {
  await b.close();
}
