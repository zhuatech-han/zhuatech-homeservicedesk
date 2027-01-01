<script setup>
import { ref, computed, nextTick, onMounted } from "vue";
import QRCode from "qrcode";
import RecordDrawer from "./RecordDrawer.vue";
import StatusText from "./StatusText.vue";
import {
  titles,
  columns,
  labels,
  money,
  yuan,
  number,
  filters,
  name,
  show,
  fields,
  choices,
  types,
} from "./model";
import { download } from "./excel";
const self = location.pathname != "/admin.html",
  user = ref(),
  loading = ref(true),
  busy = ref(false),
  error = ref(""),
  issue = ref(""),
  message = ref(""),
  mobile = ref(false);
const creds = ref({ login: "", password: "" }),
  kind = ref(self ? "menu" : "orders"),
  date = ref(""),
  today = ref(""),
  menu = ref(),
  data = ref(),
  page = ref(1),
  draft = ref({}),
  query = ref({}),
  detail = ref(),
  dialog = ref(),
  form = ref({}),
  op = ref(""),
  target = ref({}),
  qr = ref();
const admin = computed(() => user.value?.kind === "admin");
const nav = computed(() =>
  admin.value
    ? [
        "orders",
        "menu",
        "services",
        "zones",
        "shifts",
        "pauses",
        "accounts",
        "policy",
        "ledger",
        "reviews",
        "stats",
        "rank",
        "notices",
        "audit",
      ]
    : self
      ? ["menu", "orders", "ledger", "reviews", "notices"]
      : ["orders", "shifts", "notices", "reviews"],
);
const title = computed(() =>
  kind.value === "menu" && !self ? "代客预约" : titles[kind.value],
);
const cols = computed(() =>
  kind.value === "stats" && query.value.period === "时段"
    ? ["title", "technician", "opening", "orders", "done", "missed", "revenue"]
    : columns[kind.value]?.split(" ") || [],
);
const hasDay = computed(() =>
  [
    "orders",
    "pauses",
    "stats",
    "rank",
    "ledger",
    "reviews",
    "audit",
    "notices",
  ].includes(kind.value),
);
const fieldList = computed(() => [
  ...(!self && op.value === "预约" ? ["login"] : []),
  ...(fields[op.value]?.split(" ") || []),
]);
const editable = computed(() =>
  admin.value
    ? {
        services: "保存项目",
        zones: "保存片区",
        shifts: "保存排班",
        policy: "保存规则",
        accounts: "修改档案",
      }[kind.value]
    : null,
);
const additions = {
  services: "新增项目",
  zones: "新增片区",
  shifts: "新增排班",
  accounts: "新增账号",
  pauses: "临时停约",
};
const pick = ref({ worker: 0 }),
  selected = ref("");
const current = computed(() =>
  menu.value?.services.find((j) => j.id === pick.value.project),
);
const zone = computed(() =>
  menu.value?.zones.find((z) => z.id === pick.value.zoneid),
);
const slot = computed(() =>
  menu.value?.slots?.find((v) => v.opening === selected.value),
);
function switchTeam() {
  pick.value.worker = 0;
  load();
}
function dayPlus(day, n) {
  let x = new Date(day + "T00:00:00Z");
  x.setUTCDate(x.getUTCDate() + n);
  return x.toISOString().slice(0, 10);
}
function options(k) {
  const values = {
    worker: menu.value?.staff,
    project: menu.value?.services,
    scopeid: menu.value?.services,
    zoneid: menu.value?.zones,
  }[k];
  if (!values) return choices[k];
  return Object.fromEntries([
    ...(op.value === "临时停约" || k === "scopeid" ? [[0, "全部"]] : []),
    ...values.map((a) => [a.id, a.title || a.label || a.area]),
  ]);
}
let epoch = 0;
function signout() {
  epoch++;
  user.value = null;
  loading.value = false;
  dialog.value?.close();
  detail.value = null;
  form.value = {};
  data.value = null;
  menu.value = null;
  pick.value = { worker: 0 };
  target.value = {};
  draft.value = {};
  query.value = {};
  mobile.value = false;
  message.value = "";
  error.value = "";
  issue.value = "";
  op.value = "";
  creds.value = { login: "", password: "" };
}
async function api(path, body) {
  const version = epoch;
  const r = await fetch("/api/" + path, {
    method: body ? "POST" : "GET",
    headers: {
      "Content-Type": "application/json",
      "X-HomeServiceDesk": "1",
      ...(user.value ? { "X-Account": user.value.login } : {}),
    },
    body: body ? JSON.stringify(body) : null,
  }).catch(() => {
    throw Error(body ? "未收到结果，请先核对记录" : "网络不可用");
  });
  const x = await r.json().catch(() => ({}));
  if (version !== epoch) throw Error("请求已过期");
  if (!r.ok) {
    if (r.status === 401 && user.value) signout();
    throw Error(
      x.message ||
        (r.status === 429 ? "请求频繁，请稍后重试" : "请求失败 " + r.status),
    );
  }
  return x;
}
async function session(login = false) {
  busy.value = true;
  error.value = "";
  try {
    if (login)
      await api("login", { ...creds.value, mode: self ? "customer" : "staff" });
    const x = await api("session");
    if ((x.user.kind === "customer") !== self) throw Error("请切换登录入口");
    user.value = x.user;
    today.value = x.today;
    date.value = x.today;
    creds.value.password = "";
    await go(nav.value[0]);
  } catch (e) {
    if (login || e.message !== "请重新登录") error.value = e.message;
  } finally {
    busy.value = false;
    loading.value = false;
  }
}
onMounted(() => session());
async function logout() {
  try {
    await api("logout", {});
    signout();
  } catch (e) {
    error.value = e.message;
  }
}
function go(k) {
  kind.value = k;
  detail.value = null;
  mobile.value = false;
  message.value = "";
  window.scrollTo(0, 0);
  return reset();
}
function reset() {
  draft.value = ["stats", "rank"].includes(kind.value)
    ? { period: "月", day: today.value }
    : {};
  return search();
}
function search() {
  query.value = Object.fromEntries(
    Object.entries(draft.value).filter(([, v]) => v != null),
  );
  return load(1);
}
function url() {
  return (
    "page?" +
    new URLSearchParams({ ...query.value, kind: kind.value, page: page.value })
  );
}
async function load(pg = page.value) {
  const version = ++epoch;
  loading.value = true;
  error.value = "";
  page.value = pg;
  try {
    if (kind.value === "menu") {
      const x = await api(
        "menu?" + new URLSearchParams({ ...pick.value, day: date.value }),
      );
      menu.value = x;
      today.value = x.today;
      pick.value.project = x.project;
      pick.value.zoneid = x.zoneid;
      selected.value =
        x.slots?.find((s) => s.remain)?.opening ||
        x.slots?.find((s) => s.state === "已满")?.opening;
    } else {
      if (
        admin.value &&
        ["orders", "accounts", "shifts", "pauses"].includes(kind.value)
      )
        menu.value = await api("menu?day=" + today.value);
      const x = await api(url());
      data.value = x;
      page.value = x.page;
    }
  } catch (e) {
    if (version === epoch) error.value = e.message;
  } finally {
    if (version === epoch) loading.value = false;
  }
}
async function exportFile() {
  busy.value = true;
  try {
    download(kind.value, title.value, await api(url() + "&export=true"));
  } catch (e) {
    message.value = e.message;
  } finally {
    busy.value = false;
  }
}
async function view(row) {
  detail.value = row;
  await nextTick();
  if (row.code && qr.value)
    await QRCode.toCanvas(qr.value, row.code, { width: 196, margin: 3 });
}
function actions(r) {
  if (kind.value === "orders") {
    let a = [],
      st = r.state;
    if (self && st === "待支付") a.push("支付");
    if (admin.value && st === "待确认") a.push("确认派单");
    if (
      (self || admin.value) &&
      ["待支付", "待确认", "待接单", "已接单"].includes(st)
    )
      a.push(...(admin.value ? ["改派"] : []), "改约", "取消预约");
    if (!admin.value && !self) {
      let step = {
        待接单: "接单",
        已接单: "出发",
        已出发: "到达",
        服务中: "验收结算",
      }[st];
      if (step) a.push(step);
    }
    if (!self && ["已接单", "已出发", "服务中"].includes(st)) a.push("爽约");
    if (self && st === "已完成" && !r.reviewed) a.push("评价");
    return a;
  }
  if (kind.value === "accounts")
    return ["修改档案", ...(r.kind === "customer" ? ["入账"] : []), "重置密码"];
  if (kind.value === "pauses") return ["恢复时段"];
  if (kind.value === "reviews" && admin.value) return ["回复", "删除点评"];

  return editable.value ? [editable.value] : [];
}
function edit(action, r = {}) {
  issue.value = "";
  op.value = action;
  target.value = r;
  const defaults = {
    category: "家庭保洁",
    weekdays: "1234567",
    opening: "08:00",
    closing: "18:00",
    duration: 60,
    capacity: 2,
    weekend: 1,
    question: "服务面积",
    mandatory: 1,
    charsmax: 80,
    enabled: 1,
    deposit: "0",
    kind: "customer",
    worker: 0,
    project: 0,
    day: today.value,
    points: 0,
    passes: 0,
    amount: 0,
    scopeid: 0,
    usedpass: 0,
    stars: 5,
    skill: 5,
    liked: 1,
    cash: yuan(r.tail).slice(1),
  };
  const d = { op: action };
  for (const key of fieldList.value)
    d[key] =
      r[key] != null
        ? money.includes(key)
          ? (r[key] / 100).toFixed(2)
          : r[key]
        : (defaults[key] ?? "");
  if (r.id) d.id = r.id;
  if (r.revision) d.revision = r.revision;
  if (action === "入账") Object.assign(d, { points: 0, passes: 0, amount: 0 });
  if (action === "预约" || action === "入账") d.token = crypto.randomUUID();
  if (["预约", "订阅", "退订"].includes(action))
    Object.assign(d, pick.value, {
      day: date.value,
      opening: slot.value.opening,
      total: menu.value.total,
      deposit: slot.value.deposit,
    });
  form.value = d;
  dialog.value.showModal();
}
async function submit() {
  if (busy.value) return;
  busy.value = true;
  issue.value = "";
  try {
    const result = await api("command", form.value);
    dialog.value.close();
    detail.value = null;
    form.value = {};
    if (op.value === "改密") {
      signout();
      return;
    }
    if (op.value === "预约") await go("orders");
    else await load();
    message.value = op.value + "成功 · #" + result.id;
  } catch (e) {
    if (user.value) issue.value = e.message;
    else error.value = e.message;
  } finally {
    busy.value = false;
  }
}
const description = computed(() => {
  const r = target.value;
  if (["预约", "订阅", "退订"].includes(op.value))
    return (
      current.value.title +
      " · " +
      zone.value.area +
      " · " +
      date.value +
      " " +
      slot.value.opening +
      " · 合计 " +
      yuan(menu.value.total)
    );
  return (
    {
      支付: "应付定金 " + yuan(r.deposit) + "，100 积分抵 1 元。次卡抵整笔定金",
      验收结算: "请核对现场实收 " + yuan(r.tail) + "，再输入客户验收码",
      取消预约:
        "取消后释放档期，预计退还 " +
        (r.usedpass
          ? "1 次"
          : yuan(
              admin.value
                ? r.paid
                : Math.min(
                    r.paid,
                    r.fixedback || Math.floor((r.paid * r.refund + 50) / 100),
                  ),
            )),
      爽约: "登记后结束工单，保留定金",
      改约: "保留技师及原价，重新校验档期",
      删除点评: "删除后不再展示该条评价",
      临时停约: "已预约工单保留",
      修改档案: "保存后该账号需重新登录",
    }[op.value] || ""
  );
});
function caption(k) {
  return k === "memo" && op.value === "预约" ? current.value.question : name(k);
}
function printReceipt() {
  window.print();
}
</script>
<template>
  <header class="topbar">
    <button
      v-if="user"
      class="menu-toggle"
      aria-label="菜单"
      @click="mobile = !mobile"
    >
      <i class="next-icon next-icon-menu next-medium"></i></button
    ><a href="https://www.zhuatech.cn/" class="brand"
      >知华科技<span>上门服务预约</span></a
    >
    <div class="spacer"></div>
    <template v-if="user"
      ><small>{{ user.label }}</small
      ><button class="link" @click="edit('改密')">改密</button
      ><button class="link" @click="logout">退出</button></template
    >
  </header>
  <main v-if="!user" class="login-page">
    <form v-if="!loading" class="login-content" @submit.prevent="session(true)">
      <h1>{{ self ? "预约上门" : "上门调度" }}</h1>
      <label
        >账号<input v-model.trim="creds.login" autocomplete="username" required
      /></label>
      <label
        >密码<input
          v-model="creds.password"
          type="password"
          autocomplete="current-password"
          required
      /></label>
      <p v-if="error" role="alert">{{ error }}</p>
      <button class="primary" :disabled="busy">登录</button
      ><a :href="self ? '/admin.html' : '/'">{{
        self ? "上门调度入口" : "预约上门入口"
      }}</a>
    </form>
  </main>
  <template v-else>
    <div v-if="mobile" class="shade" @click="mobile = false"></div>
    <nav :class="['sidebar', { open: mobile }]">
      <h2>{{ self ? "客户预约" : "上门调度" }}</h2>
      <button
        v-for="k in nav"
        :key="k"
        :class="{ active: kind === k }"
        :disabled="busy"
        @click="go(k)"
      >
        {{ k === "menu" && !self ? "代客预约" : titles[k] }}
      </button>
    </nav>
    <main class="workspace">
      <div class="breadcrumb">
        <button class="link" @click="go(nav[0])">工作台</button> / {{ title }}
      </div>
      <div class="heading">
        <h1>{{ title }}</h1>
        <div class="row-actions">
          <button
            v-if="admin && additions[kind]"
            class="primary"
            @click="
              edit(
                ['accounts', 'pauses'].includes(kind)
                  ? additions[kind]
                  : editable,
              )
            "
          >
            {{ additions[kind] }}
          </button>
          <button
            v-if="kind === 'orders' && (self || admin)"
            class="primary"
            @click="go('menu')"
          >
            {{ self ? "预约上门" : "代客预约" }}</button
          ><button
            v-if="kind === 'menu'"
            @click="
              pick = { worker: 0 };
              load();
            "
          >
            刷新余量
          </button>
        </div>
      </div>
      <p v-if="message" role="status">{{ message }}</p>
      <div v-if="loading" class="empty">正在加载…</div>
      <div v-else-if="error" role="alert">
        {{ error }} <button @click="load()">重试</button>
      </div>
      <section v-else-if="kind === 'menu' && menu" class="order">
        <template v-if="current && zone">
          <div class="selectors">
            <label
              >服务项目<select v-model="pick.project" @change="switchTeam">
                <option v-for="j in menu.services" :key="j.id" :value="j.id">
                  {{ j.category }} · {{ j.title }}
                </option>
              </select></label
            >
            <label
              >上门片区<select v-model="pick.zoneid" @change="switchTeam">
                <option v-for="z in menu.zones" :key="z.id" :value="z.id">
                  {{ z.area }}
                </option>
              </select></label
            >
            <label
              >服务技师<select v-model="pick.worker" @change="load()">
                <option :value="0">系统派单</option>
                <option v-for="a in menu.team" :key="a.id" :value="a.id">
                  {{ a.label }}
                </option>
              </select></label
            >
          </div>
          <div class="quote">
            <span
              >{{ current.duration }} 分钟 · 项目 {{ yuan(current.price) }} ＋
              上门费 {{ yuan(zone.fee) }}</span
            ><span class="spacer"></span><strong>{{ yuan(menu.total) }}</strong>
          </div>
          <p class="terms">{{ current.instructions }}</p>
          <div class="bar">
            <label
              >上门日期
              <input
                v-model="date"
                type="date"
                :min="today"
                :max="dayPlus(today, menu.days)"
                @change="load()" /></label
            ><span class="spacer"></span
            ><span v-if="self"
              >储值 {{ yuan(menu.wallet.balance) }} · 次卡
              {{ menu.wallet.passes }} 次 · {{ menu.wallet.points }} 积分</span
            >
          </div>
          <div class="dates">
            <button
              v-for="n in Math.min(menu.days + 1, 7)"
              :key="n"
              :class="{ chosen: date === dayPlus(today, n - 1) }"
              @click="
                date = dayPlus(today, n - 1);
                load();
              "
            >
              {{
                n === 1
                  ? "今天"
                  : "周" +
                    "日一二三四五六"[
                      new Date(dayPlus(today, n - 1)).getUTCDay()
                    ]
              }}<strong>{{ dayPlus(today, n - 1).slice(5) }}</strong>
            </button>
          </div>
          <div v-if="menu.slots.length" class="slots">
            <button
              v-for="v in menu.slots"
              :key="v.opening"
              :disabled="!v.remain && (!self || v.state === '停约')"
              :class="{ chosen: selected === v.opening }"
              @click="selected = v.opening"
            >
              <strong>{{ v.opening }}–{{ v.closing }}</strong
              >{{
                v.remain
                  ? "可约 " + v.remain + " 位"
                  : v.watching
                    ? "已订阅"
                    : v.state
              }}
            </button>
          </div>
          <p v-else class="empty">暂无可约时段，请更换日期或技师</p>
          <div v-if="slot" class="quote checkout">
            <span
              >{{ slot.opening }} ·
              {{
                slot.remain
                  ? self
                    ? "定金 " + yuan(slot.deposit)
                    : "客户本人支付"
                  : "已满"
              }}</span
            ><span class="spacer"></span>
            <button v-if="slot.remain" class="primary" @click="edit('预约')">
              填写上门信息
            </button>
            <button
              v-else-if="self && slot.state === '已满'"
              @click="edit(slot.watching ? '退订' : '订阅')"
            >
              {{ slot.watching ? "取消订阅" : "订阅空位" }}
            </button>
          </div>
        </template>
        <p v-else class="empty">暂无开放的项目或片区</p>
      </section>
      <section v-else-if="data" class="results">
        <form v-if="kind !== 'policy'" class="filters" @submit.prevent="search">
          <input
            v-model.trim="draft.q"
            aria-label="关键词"
            :placeholder="
              kind === 'orders' ? '项目、单号、片区或技师' : '关键词'
            "
          />
          <select v-if="filters[kind]" v-model="draft.state" aria-label="状态">
            <option :value="undefined">全部状态</option>
            <option v-for="st in filters[kind]" :key="st">{{ st }}</option>
          </select>
          <input
            v-if="hasDay"
            v-model="draft.day"
            aria-label="日期"
            type="date"
          />
          <template v-if="['rank', 'stats'].includes(kind)"
            ><select v-model="draft.period" aria-label="周期">
              <option
                v-for="x in kind === 'rank'
                  ? ['年', '月', '日']
                  : ['年', '月', '日', '时段']"
                :key="x"
                :value="x"
              >
                按{{ x }}
              </option></select
            ><input
              v-if="kind === 'rank'"
              v-model="draft.max"
              type="number"
              min="0"
              placeholder="最多预约次数"
          /></template>
          <button class="primary">查询</button
          ><button type="button" @click="reset">重置</button>
          <button
            v-if="admin && ['orders', 'ledger', 'stats', 'rank'].includes(kind)"
            type="button"
            class="setup"
            :disabled="busy"
            @click="exportFile"
          >
            导出 Excel
          </button>
        </form>
        <div v-if="kind === 'ledger'" class="metrics">
          <div v-for="k in ['net', 'cash', 'points', 'passes']" :key="k">
            {{ k === "net" ? "储值净变动" : name(k)
            }}<strong>{{
              ["net", "cash"].includes(k)
                ? yuan(data.summary[k])
                : data.summary[k] || 0
            }}</strong>
          </div>
        </div>
        <div v-if="!data.rows.length" class="empty">
          暂无记录 <button class="link" @click="reset">重置条件</button>
        </div>
        <template v-else>
          <div class="desktop-record-table">
            <table>
              <thead>
                <tr>
                  <th v-for="k in cols" :key="k" :class="{ number: number(k) }">
                    {{ name(k, kind) }}
                  </th>
                  <th>操作</th>
                </tr>
              </thead>
              <tbody>
                <tr v-for="r in data.rows" :key="r.id">
                  <td
                    v-for="(k, j) in cols"
                    :key="k"
                    :class="{ number: number(k) }"
                  >
                    <template v-if="!j"
                      ><button class="link name" @click="view(r)">
                        {{ show(r, k) }}</button
                      ><span
                        v-if="
                          r.login || kind === 'orders' || kind === 'services'
                        "
                        class="code-line"
                        >{{ r.login }}
                        {{
                          ["orders", "services"].includes(kind)
                            ? " #" + r.id
                            : ""
                        }}</span
                      ></template
                    >
                    <StatusText
                      v-else-if="k === 'state'"
                      :text="r.state"
                    /><template v-else>{{ show(r, k) }}</template>
                  </td>
                  <td>
                    <div class="row-actions">
                      <button class="link" @click="view(r)">详情</button
                      ><button
                        v-for="a in actions(r).slice(
                          0,
                          kind === 'accounts' ? 2 : 1,
                        )"
                        :key="a"
                        class="link"
                        @click="edit(a, r)"
                      >
                        {{ a === editable ? "编辑" : a }}
                      </button>
                    </div>
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
          <div class="mobile-record-list">
            <article v-for="r in data.rows" :key="r.id">
              <div class="mobile-record-heading">
                <button class="link name" @click="view(r)">
                  {{ show(r, cols[0]) }} {{ r.login }}
                  {{ kind === "orders" ? "#" + r.id : "" }}</button
                ><StatusText v-if="r.state" :text="r.state" />
              </div>
              <p>
                {{
                  cols
                    .slice(1)
                    .filter((k) => k !== "state")
                    .map((k) =>
                      k === "weekdays"
                        ? "每周 " +
                          [...r.weekdays]
                            .map((d) => " 一二三四五六日"[Number(d)])
                            .join("、")
                        : k === "duration"
                          ? r.duration + " 分钟"
                          : (["area", "day", "title", "category"].includes(k)
                              ? ""
                              : name(k, kind) + " ") + show(r, k),
                    )
                    .join(" · ")
                }}
              </p>
              <div class="row-actions">
                <button class="link" @click="view(r)">详情</button
                ><button
                  v-for="a in actions(r).slice(0, 2)"
                  :key="a"
                  class="link"
                  @click="edit(a, r)"
                >
                  {{ a === editable ? "编辑" : a }}
                </button>
              </div>
            </article>
          </div>
        </template>
        <div class="pager">
          共 {{ data.summary.total }} 条<button
            :disabled="page <= 1"
            @click="load(page - 1)"
          >
            上一页</button
          >{{ page }} / {{ Math.max(1, Math.ceil(data.summary.total / 10))
          }}<button
            :disabled="page * 10 >= data.summary.total"
            @click="load(page + 1)"
          >
            下一页
          </button>
        </div>
      </section>
      <footer class="app-footer">
        上海如静知华信息科技有限公司 ·
        <a href="https://www.zhuatech.cn/">知华科技</a>
      </footer>
    </main>
    <RecordDrawer
      v-if="detail"
      :title="title + ' · ' + show(detail, cols[0])"
      @close="detail = null"
    >
      <div class="detail-context">
        #{{ detail.id }} {{ detail.login
        }}<StatusText v-if="detail.state" :text="detail.state" />
      </div>
      <div v-if="detail.code" class="ticket">
        <canvas ref="qr"></canvas><strong>{{ detail.code }}</strong>
        <p>
          {{ detail.day }} · {{ detail.area }} · {{ detail.opening }}–{{
            detail.closing
          }}
        </p>
      </div>
      <div class="action-bar">
        <button
          v-if="kind === 'orders' && detail.state === '已完成'"
          @click="printReceipt"
        >
          打印凭证
        </button>
        <button v-for="a in actions(detail)" :key="a" @click="edit(a, detail)">
          {{ a }}
        </button>
      </div>
      <div class="details-grid">
        <template
          v-for="k in Object.keys(detail).filter(
            (k) =>
              labels[k] &&
              !(
                kind === 'orders' &&
                ['worker', 'opening', 'closing'].includes(k)
              ) &&
              !(
                kind === 'shifts' && ['worker', 'zoneid', 'project'].includes(k)
              ) &&
              !['code', 'id', 'revision', 'state', 'enabled'].includes(k),
          )"
          :key="k"
          ><div>{{ name(k, kind) }}</div>
          <div>{{ show(detail, k) }}</div></template
        >
      </div>
    </RecordDrawer>
    <dialog
      ref="dialog"
      class="editor"
      @cancel="busy && $event.preventDefault()"
    >
      <form @submit.prevent="submit">
        <h2>
          {{ op }} {{ target.label || target.title || "" }}
          {{ target.id ? "#" + target.id : "" }}
        </h2>
        <div class="editor-body">
          <p v-if="description" class="context">{{ description }}</p>
          <label v-for="k in fieldList" :key="k"
            ><span>{{ caption(k) }}</span>
            <select v-if="options(k)" v-model="form[k]" required>
              <option v-for="(v, val) in options(k)" :key="val" :value="val">
                {{ v }}
              </option>
            </select>
            <input
              v-else
              v-model="form[k]"
              :type="types(k)"
              :minlength="types(k) === 'password' ? 10 : undefined"
              :required="k !== 'memo' || op !== '预约' || !!current.mandatory"
              :maxlength="
                types(k) === 'password'
                  ? 72
                  : k === 'memo' && op === '预约'
                    ? current.charsmax
                    : 200
              "
              :placeholder="types(k) === 'password' ? '至少 10 个字符' : ''"
          /></label>
          <p v-if="issue" role="alert">{{ issue }}</p>
        </div>
        <div class="bar">
          <button type="button" :disabled="busy" @click="dialog.close()">
            返回</button
          ><button class="primary" :disabled="busy">确认提交</button>
        </div>
      </form>
    </dialog>
  </template>
</template>
