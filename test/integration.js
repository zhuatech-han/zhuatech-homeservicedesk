import { client, checks, empPass, secret } from "./client.js";
import assert from "node:assert/strict";
import { setTimeout as wait } from "node:timers/promises";
import { execFileSync } from "node:child_process";
const file = process.env.HOME_ENV;
assert.equal(file, ".env.qa", "isolated empty QA only");
const sql = (q) =>
  execFileSync(
    "docker",
    [
      "compose",
      "--env-file",
      file,
      "exec",
      "-T",
      "mysql",
      "sh",
      "-ec",
      'export MYSQL_PWD="$MYSQL_PASSWORD"; mysql -N -B -uhomeservicedesk zhuatech_homeservicedesk',
    ],
    { input: q, encoding: "utf8" },
  ).trim();
const admin = client(),
  one = client(),
  two = client(),
  tech = client(),
  other = client();
await admin.call("session", null, 401);
await admin.login();
const today = (await admin.call("session")).today;
const date = (n) =>
  new Date(Date.parse(today) + n * 86400000).toISOString().slice(0, 10);
assert.equal(
  (await admin.list("accounts")).summary.total,
  0,
  "use an empty test volume",
);
let seq = 0;
async function cmd(c, op, d, expected = 200) {
  if (++seq % 10 === 0) await wait(1050);
  return c.cmd(op, d, expected);
}
const run = (...args) => cmd(admin, ...args);
const many = async (n, fn) => {
  await wait(950);
  return Promise.all(Array.from({ length: n }, (_, i) => fn(i)));
};
const race = async (label, n, fn) => {
  let results = await many(n, fn);
  assert.equal(results.filter((x) => x.http === 200).length, 1);
  console.log(
    label,
    results.map((x) => x.http),
  );
  return results.findIndex((x) => x.http === 200);
};
const row = async (c, id) =>
  (await c.list("orders", { q: id })).rows.find((r) => r.id === id);
const ref = async (c, id) => ({ id, revision: (await row(c, id)).revision });
const act = async (c, op, id, data = {}, status) =>
  cmd(c, op, { ...(await ref(c, id)), ...data }, status);
let names = [
  "顾师傅",
  "俞师傅",
  "许女士",
  "陈先生",
  "吴女士",
  "邵先生",
  "孙女士",
  "何女士",
  "夏先生",
  "董女士",
  "郑先生",
  "姚女士",
  "陆先生",
  "丁先生",
  "方女士",
  "杨先生",
];
for (let [i, label] of names.entries())
  await run("新增账号", {
    label,
    login: "home" + i,
    kind: i < 2 ? "tech" : "customer",
    password: empPass,
    deposit: i === 0 ? 12 : 0,
  });
for (let [i, c] of [tech, other, one, two].entries())
  await c.login("home" + i, empPass, i < 2 ? "staff" : "customer");
await one.call("command", { op: "预约" }, 403, false);
await one.list("audit", {}, 403);
await tech.list("accounts", {}, 403);
await tech.list("orders", { export: true }, 403);
await cmd(one, "保存规则", {}, 403);
await run("保存片区", { area: "静安 · 江宁路", fee: 15, enabled: 1 });
await run("保存片区", { area: "普陀 · 长寿路", fee: 25, enabled: 1 });
const core = {
  title: "日常保洁",
  category: "家庭清洁",
  price: 120,
  deposit: 20,
  duration: 60,
  opening: "08:00",
  closing: "18:00",
  weekdays: "1234567",
  capacity: 2,
  weekend: 2,
  question: "清洁面积",
  mandatory: 1,
  charsmax: 40,
  instructions: "请提前收好贵重物品，备好清洁用水。",
  enabled: 1,
};
await run("保存项目", core);
await run("保存项目", {
  ...core,
  title: "油烟机深洗",
  category: "家电清洗",
  duration: 90,
  price: 180,
  deposit: 30,
  capacity: 1,
  question: "油烟机型号",
  instructions: "请提前清空灶台。",
});
let shift = {
  worker: 2,
  project: 1,
  zoneid: 1,
  weekdays: "1234567",
  opening: "08:00",
  closing: "18:00",
  enabled: 1,
};
await run("保存排班", shift);
await run("保存排班", { ...shift, opening: "09:00" }, 409);
await run("保存排班", { ...shift, worker: 3 });
await run("保存排班", { ...shift, project: 2 });
let entry = {
  id: 4,
  token: secret(),
  amount: 300,
  points: 500,
  passes: 3,
  scopeid: 1,
  memo: "线下入账",
};
await many(4, () => admin.cmd("入账", entry));
assert.equal((await one.list("ledger")).summary.total, 1);
await run("入账", { ...entry, amount: 50 }, 409);
await run("入账", { ...entry, id: 5, token: secret() });
const req = (extra = {}) => ({
  worker: 2,
  day: date(2),
  opening: "09:00",
  zoneid: 1,
  project: 1,
  deposit: 2000,
  total: 13500,
  address: "样例小区 8 号楼 202 室",
  contact: "样例客户",
  phone: "10000000000",
  memo: "两室，约 70 平方米",
  token: secret(),
  ...extra,
});
const book = (c, d = {}, status) => cmd(c, "预约", req(d), status);
await book(one, { login: "home3" }, 403);
await book(one, { zoneid: 2 }, 409);
await book(one, { total: 1 }, 409);
await book(one, { phone: "12" }, 400);
await book(one, { memo: "" }, 400);
await book(one, { day: date(30) }, 409);
let index = await race("同一技师 8 抢 1", 8, (i) =>
  (i % 2 ? two : one).cmd("预约", req(), [200, 409]),
);
let [a, b] = index % 2 ? [two, one] : [one, two],
  id = (await a.list("orders")).rows[0].id;
assert.equal((await b.list("orders")).summary.total, 0);
await cmd(b, "支付", { id, revision: 1, points: 0, usedpass: 0 }, 403);
await book(
  b,
  { project: 2, opening: "08:00", deposit: 3000, total: 19500 },
  409,
);
await cmd(b, "订阅", req());
await race("并发扣付", 3, () =>
  a.cmd("支付", { id, revision: 1, points: 100, usedpass: 0 }, [200, 409]),
);
assert.equal((await row(tech, id)).address, null);
assert.equal(await row(other, id), undefined);
await cmd(other, "接单", { id, revision: 2 }, 403);
await race("接单", 3, () => tech.cmd("接单", { id, revision: 2 }, [200, 409]));
assert.equal((await row(tech, id)).phone, "10000000000");
await race("并发退款", 4, () =>
  a.cmd("取消预约", { id, revision: 3 }, [200, 409]),
);
assert((await b.list("notices", { q: "已有空位" })).rows.length);
assert.equal((await row(tech, id)).phone, null);
assert.equal((await a.list("ledger")).summary.net, 30000);
let policy = (await admin.list("policy")).rows[0];
const rules = async (extra) => {
  await run("保存规则", { ...policy, deposit: 0, fixedback: 0, ...extra });
  policy = (await admin.list("policy")).rows[0];
};
await rules({ approval: 1, refund: 80 });
id = (await book(one)).id;
await act(one, "支付", id, { points: 0, usedpass: 1 });
await act(admin, "确认派单", id);
await act(admin, "改派", id, { worker: 3 });
await act(one, "改约", id, { day: date(3), opening: "11:00" });
assert.equal((await row(one, id)).technician, "俞师傅");
await act(one, "取消预约", id);
assert.equal((await one.list("ledger")).summary.passes, 3);
id = (
  await book(one, { project: 2, opening: "08:00", deposit: 3000, total: 19500 })
).id;
await act(one, "支付", id, { points: 0, usedpass: 1 }, 409);
await act(one, "支付", id, { points: 0, usedpass: 0 });
await act(one, "取消预约", id);
assert.equal((await row(one, id)).returned, 2400);
await rules({ approval: 0, minutes: 1, refund: 100 });
const pause = (
  await run("临时停约", {
    project: 0,
    worker: 2,
    day: date(2),
    opening: "09:00",
    closing: "10:30",
  })
).id;
await book(one, {}, 409);
await run("恢复时段", { id: pause });
id = (await book(one)).id;
sql("update booking set expires='2000-01-01 00:00:00' where id=" + id);
await act(one, "支付", id, { points: 0, usedpass: 0 }, 409);
await rules({ charge: "免定金", minutes: 15 });
let visit = (await book(two, { day: date(1), deposit: 0 })).id;
await act(tech, "接单", visit);
await act(tech, "出发", visit, {}, 409);
sql("update booking set day='" + today + "' where id=" + visit);
await act(tech, "出发", visit);
await act(tech, "到达", visit);
assert(!(await row(tech, visit)).code);
assert(!(await row(admin, visit)).code);
let code = (await row(two, visit)).code;
await act(tech, "验收结算", visit, { code: "wrong", cash: 135 }, 409);
await act(tech, "验收结算", visit, { code, cash: 1 }, 409);
await race("现场结算", 4, () =>
  tech.cmd("验收结算", { id: visit, revision: 4, code, cash: 135 }, [200, 409]),
);
assert.equal((await row(tech, visit)).phone, null);
assert.equal((await row(tech, visit)).tail, 0);
assert.equal((await two.list("ledger")).summary.cash, 13500);
await act(two, "评价", visit, {
  stars: 5,
  skill: 5,
  liked: 1,
  commentary: "准时到达，清洁细致。",
});
await run("回复", { id: 1, revision: 1, reply: "感谢反馈，期待下次服务。" });
let miss = (await book(two, { day: date(1), deposit: 0 })).id;
await act(tech, "接单", miss);
sql("update booking set day='" + date(-1) + "' where id=" + miss);
await act(tech, "爽约", miss);
await rules({ charge: "技师" });
let assigned = (await book(one, { deposit: 1200, day: date(1) })).id;
await act(one, "支付", assigned, { points: 100, usedpass: 0 });
await rules({ charge: "项目", minutes: 60 });
for (let k = 0; k < 12; k++)
  await book(admin, {
    worker: k % 2 ? 3 : 2,
    login: "home" + (k + 4),
    day: date(3 + (k % 3)),
    opening: (k % 2
      ? ["08:00", "10:00", "12:00", "14:00"]
      : ["08:00", "09:30", "11:00", "12:30"])[Math.floor(k / 3)],
    project: k % 2 ? 1 : 2,
    total: k % 2 ? 13500 : 19500,
  });
for (let k of [
  "orders",
  "shifts",
  "services",
  "zones",
  "accounts",
  "ledger",
  "policy",
  "pauses",
  "reviews",
  "stats",
  "notices",
  "rank",
  "audit",
])
  console.log(k, (await admin.list(k)).summary.total);
await wait(15500);
assert.equal((await row(one, id)).state, "已超时");
assert((await one.list("notices", { q: "明日上门" })).rows.length);
console.log(
  "自动释放、次日提醒、跨项目冲突、积分及次卡、退款与隐私通过",
  checks,
  "HTTP checks",
);
