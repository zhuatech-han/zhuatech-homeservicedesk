[中文](README.md) | [English](README.en.md)

# HomeServiceDesk · 知华上门服务预约系统

客户按服务片区选择项目、技师和上门时段，确认上门费和定金。调度处理代约、派单和改约。技师接单后才能看门牌与电话，服务结束凭客户验收码结算。

[知华科技（上海如静知华信息科技有限公司）](https://www.zhuatech.cn/) · v1.0.0 · [部署与操作手册](docs/operations.md) · [非商用许可](LICENSE)

**商业授权与定制开发**　微信 zhuatech、zhuatech2 · [双微信二维码](#授权与联系) · [han@zhuatech.cn](mailto:han@zhuatech.cn)

![调度工单](docs/images/orders-1440.png)

## 快速部署

Node.js 24.19+ · Docker Compose v2 · Java 21 · Spring Boot 4.0.7 · Vue 3 · MySQL 8.4

```sh
node scripts/init-env.js
docker compose up -d --build --wait --wait-timeout 240
```

[调度与技师](http://127.0.0.1:4410/admin.html) · [客户预约](http://127.0.0.1:4410/)

使用 admin 和 .env 内随机生成的 ADMIN_PASSWORD 登录并改密。先建客户与技师，再开放片区、项目和排班。全新安装不含示例业务数据。升级前先按手册备份并在空库演练恢复。

单团队独立部署。项目容量与个人档期同时检查，跨项目防重。支持平日与周末容量、停约、订阅、自动或人工确认、次卡与积分、储值扣退、现场尾款、爽约、评价、审计及 XLSX。服务范围按片区人工核对。消息仅在站内显示。未接入微信、短信、外部支付、定位、摄像头扫码或蓝牙打印。下图均为模拟业务的真实浏览器截图。

## 客户预约与费用

![桌面预约](docs/images/menu-1440.png)

<img src="docs/images/menu-390.png" width="280" alt="手机预约">

<img src="docs/images/menu-360.png" width="280" alt="窄屏时段">

<img src="docs/images/editor-390.png" width="280" alt="上门表单">

<img src="docs/images/address.png" width="280" alt="客户地址">

<img src="docs/images/myorders.png" width="280" alt="我的工单">

<img src="docs/images/pay.png" width="280" alt="支付定金">

<img src="docs/images/customer-ticket.png" width="280" alt="改约入口">

<img src="docs/images/cancel.png" width="280" alt="取消退款">

<img src="docs/images/wallet.png" width="280" alt="个人收支">

<img src="docs/images/messages.png" width="280" alt="预约提醒">

## 技师履约

<img src="docs/images/tech.png" width="280" alt="技师接单">

<img src="docs/images/accepted.png" width="280" alt="接单详情">

<img src="docs/images/calendar.png" width="280" alt="个人排班">

## 调度与排班

![工单列表](docs/images/orders-1366.png)

<img src="docs/images/orders-390.png" width="280" alt="手机工单">

<img src="docs/images/detail-390.png" width="280" alt="手机详情">

![工单详情](docs/images/detail-1440.png)

![服务项目](docs/images/services.png)

![项目编辑](docs/images/service-form.png)

![片区费用](docs/images/zones.png)

![技师排班](docs/images/shifts.png)

![新增班次](docs/images/roster.png)

## 会员、对账和统计

![会员管理](docs/images/accounts.png)

![规则配置](docs/images/policy.png)

![收支流水](docs/images/ledger.png)

![履约汇总](docs/images/stats.png)

![客户频次](docs/images/rank.png)

![服务评价](docs/images/reviews.png)

![站内通知](docs/images/notices.png)

![操作日志](docs/images/audit.png)

## 授权与联系

[问题反馈](https://github.com/zhuatech-han/zhuatech-homeservicedesk/issues)请附版本、复现步骤和脱敏截图。贡献代码请附回归测试。安全问题请私下联系 [han@zhuatech.cn](mailto:han@zhuatech.cn)。

源码公开、非商业使用。软件按现状提供，使用条件及免责声明见 [LICENSE](LICENSE)，第三方版权与许可见 [Wind 资源说明](vendor/README.md)。界面设计流程参考 [unslop](https://github.com/heydamir/unslop)，Damir Sokolovsky（@heydamir），[CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)。

本系统由知华科技（上海如静知华信息科技有限公司）提供公开源码学习版本，主要用于个人学习、技术研究与非商业交流。未经书面授权不得商用。企业信息化建设、中小企业数字化转型、中小企业 AI 转型、私有化部署、软件外包、软件项目外包、软件实施、FDE 外包、OPC 技术支持及深度定制开发，请访问知华科技官网 <https://www.zhuatech.cn/>，或添加微信 zhuatech、zhuatech2 咨询。

**商业授权或深度定制开发请联系知华科技**

| 微信 zhuatech | 微信 zhuatech2 |
| --- | --- |
| <img src="public/brand/wechat-zhuatech.png" width="180" alt="微信 zhuatech"> | <img src="public/brand/wechat-zhuatech2.png" width="180" alt="微信 zhuatech2"> |
