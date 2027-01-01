[中文](README.md) | [English](README.en.md)

# HomeServiceDesk · Home service booking and dispatch

Customers choose a service area, technician and time, then review the call-out fee and deposit. Dispatchers can book on behalf of customers and reassign visits. Technicians see private contact details only for accepted visits in progress. A customer code closes each job.

[ZhuaTech · 上海如静知华信息科技有限公司](https://www.zhuatech.cn/) · v1.0.0 · [Operator guide in Chinese](docs/operations.md) · [Non-commercial license](LICENSE)

**Commercial licensing and custom development** · WeChat zhuatech / zhuatech2 · [QR codes](#support-and-terms) · [han@zhuatech.cn](mailto:han@zhuatech.cn)

![Dispatch](docs/images/orders-1440.png)

## Run locally

Node.js 24.19+ · Docker Compose v2 · Java 21 · Spring Boot 4.0.7 · Vue 3 · MySQL 8.4

```sh
node scripts/init-env.js
docker compose up -d --build --wait --wait-timeout 240
```

[Dispatch and technicians](http://127.0.0.1:4410/admin.html) · [Customer booking](http://127.0.0.1:4410/)

Sign in as admin with the random ADMIN_PASSWORD from .env. Change it, create customer and technician accounts, then add zones, services and shifts. A new database contains no demo customers or jobs. Back up and rehearse a restore to an empty database before upgrading.

Single-team deployment with service capacity and cross-service technician conflict checks. Includes weekday and weekend limits, closures, vacancy alerts, manual or automatic approval, prepaid credit, points, passes, refunds, cash balance recording, no-shows, reviews, audit and XLSX export. Staff verify the customer-selected zone manually. Notifications are in-app only. No WeChat, SMS, external payment, geolocation, camera scanning or Bluetooth printing integration. Browser screenshots use synthetic data.

## Booking and payment

![Booking](docs/images/menu-1440.png)

<img src="docs/images/menu-390.png" width="280" alt="Slots">

<img src="docs/images/menu-360.png" width="280" alt="Compact">

<img src="docs/images/editor-390.png" width="280" alt="Form">

<img src="docs/images/address.png" width="280" alt="Address">

<img src="docs/images/myorders.png" width="280" alt="Visits">

<img src="docs/images/pay.png" width="280" alt="Deposit">

<img src="docs/images/customer-ticket.png" width="280" alt="Reschedule">

<img src="docs/images/cancel.png" width="280" alt="Cancellation">

<img src="docs/images/wallet.png" width="280" alt="Wallet">

<img src="docs/images/messages.png" width="280" alt="Reminders">

## Field service

<img src="docs/images/tech.png" width="280" alt="Technician">

<img src="docs/images/accepted.png" width="280" alt="Accepted">

<img src="docs/images/calendar.png" width="280" alt="Calendar">

## Dispatch and scheduling

![Orders](docs/images/orders-1366.png)

<img src="docs/images/orders-390.png" width="280" alt="Mobile">

<img src="docs/images/detail-390.png" width="280" alt="Details">

![Drawer](docs/images/detail-1440.png)

![Services](docs/images/services.png)

![Editor](docs/images/service-form.png)

![Zones](docs/images/zones.png)

![Roster](docs/images/shifts.png)

![Shift](docs/images/roster.png)

## Accounts and reporting

![Accounts](docs/images/accounts.png)

![Policy](docs/images/policy.png)

![Transactions](docs/images/ledger.png)

![Performance](docs/images/stats.png)

![Frequency](docs/images/rank.png)

![Reviews](docs/images/reviews.png)

![Inbox](docs/images/notices.png)

![Audit](docs/images/audit.png)

## Support and terms

Include versions, steps and sanitized screenshots in [issues](https://github.com/zhuatech-han/zhuatech-homeservicedesk/issues). Include regression tests with contributions. Report security concerns privately to [han@zhuatech.cn](mailto:han@zhuatech.cn).

The source is available for personal study, technical research and non-commercial exchange. Commercial use, enterprise deployment and custom development require prior written authorization. Provided as is without warranty under the [ZhuaTech Non-Commercial Source License](LICENSE). [Third-party terms](vendor/README.md) remain in effect. Design process adapted from [unslop](https://github.com/heydamir/unslop) by Damir Sokolovsky (@heydamir), [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/).


| WeChat zhuatech | WeChat zhuatech2 |
| --- | --- |
| <img src="public/brand/wechat-zhuatech.png" width="180" alt="WeChat zhuatech"> | <img src="public/brand/wechat-zhuatech2.png" width="180" alt="WeChat zhuatech2"> |
