**脚本会自动完成以下操作**

表格

| 页面 | 优化内容 |
| --- | --- |
| ryuugames 文章页 | 隐藏横幅、通知条、侧栏、页脚与广告链接；自动通过 18+ 年龄确认；右上角出现「⚡ 跳过助手」→「▶ 一键开始（SERVER3・Mediafire）」 |
| `/processing/` | 隐藏页头、VIP 广告、FAQ、右侧警示栏、社交按钮；自动点击 **Continue to Download** |
| `/processing/download/` | 隐藏 2 个伪装成下载按钮的广告；不等 9 秒，直接调用 `data-api-url` 接口拿到跳转地址 |
| srnky 验证码页 | 隐藏广告、菜单与无关文章，保留 Cloudflare 验证框和 Continue；验证通过后自动高亮 Continue，并拦截广告弹窗 |
| loanbixby 中转页 | 隐藏所有文章、侧栏和广告，只留卡片；把 15 秒等待加速到 1 秒内，自动点 Continue → Get Link，连续多层自动通过 |
| srnky 倒计时页 | 把 15 秒倒计时加速到 1 秒内，隐藏全部广告；高亮 **Get Link**，并额外在浮窗里给出「备用直达链接」 |

**你只需要手动两步**

1. 在 srnky 验证码页勾选 Cloudflare「请验证您是真人」，再点高亮的 **Continue**（脚本不绕过人机验证）。
2. 回到 srnky 倒计时页后点高亮的 **Get Link**，即可到达 MediaFire 页面；中间的 loanbixby 多层页面全自动。

**安装方法**

1. 浏览器安装 Tampermonkey（油猴）扩展。
2. 把 `ryuugames-skip.user.js` 拖入 Tampermonkey 扩展页（或新建脚本粘贴内容）并安装。
3. 打开 ryuugames 下载文章页，点右上角「▶ 一键开始」即可。
