# 🍄 毒蘑菇性能测试 · Volume Shader BM (Mirror Extreme Edition)

基于 `cznull@bilibili` 经典 **Volume Shader BM (`volumeshader_bm`)** 1000 步黄金分割体积着色器打造的开源 WebGL GPU 极限压力测试网页。

本版本在 100% 还原原版 **1000 步三维 Mandelbulb 分形体积求根内核** 的基础上，新增了 **地面黑曜石波纹反射镜面（双反射光线步进）** 与 **模型表面二次自反射**，单像素最高执行 **3,000 步** 分形体积计算，打开网页即刻以 **2048 × 2048（极限档）** 全速运行。

- **在线体验（Live Demo）**：[https://gput.1145.lol](https://gput.1145.lol)
- **开源仓库**：[https://github.com/mpmp666/mushroom-benchmark](https://github.com/mpmp666/mushroom-benchmark)

---

## ✨ 核心特性

1. **打开即刻播放，默认「极限」负载**
   - 移除确认弹窗门禁，进入页面立即开始 WebGL 实时渲染。
   - 默认运行于 **`2048 × 2048`（极限，原版像素量的 4 倍）**，并提供 **`3072 × 3072`（炼狱，原版像素量的 9 倍）** 档位。
2. **原版 1,000 步黄金分割体积着色器 + 地面镜面多重反射**
   - **第 1 遍（主光线）**：固定步长 `step = 0.002` 执行 `for (int k = 2; k < 1002; k++)`（最高 1,000 步），配合 8 次黄金分割极值搜索（`MAXR = 8`）与 8 次二分法求根（`SOLVER = 8`），**绝不因地面提前截断主光线**。
   - **第 2 & 3 遍（地面镜面双反射）**：在 `y = -1.08` 处放置带微涟漪与透视格线的黑曜石镜面，落入镜面的像素向上发射 **2 条独立的 1,000 步反射光线**（锐利主反射 + 柔光微散射反射）直穿上方旋转的 3D 毒蘑菇，单像素最高执行 **3,000 步** `kernal(vec3 ver)`。
   - **表面二次自反射**：主光线命中 3D 模型表面时，沿法线反射方向追加 **1 条 1,000 步二次反射光线**，映射相邻分形褶皱与下方镜面，单像素最高执行 **2,000 步**。
3. **内置三大分形体积预设 + 在线 GLSL Kernel 热编译**
   - **毒蘑菇（`mushroom`）**：5 阶 8 次幂三维 Mandelbulb 球坐标迭代（`atan` / `acos` / `pow(b, 8.0)` / `sin` / `cos`）。
   - **余弦场（`cosine`）**：三维高频余弦体积场 `cos(1.0 / (v*v + 0.06))`。
   - **Julia（`julia`）**：20 阶复平面 Julia 分形体积场。
   - 支持在「设置」抽屉中直接修改 `float kernal(vec3 ver)` GLSL 源码并一键实时编译生效。
4. **完整的实时监控与成绩报告导出**
   - 底部实时显示 **实时 / 最大 / 最小 / 平均 FPS**、**帧率稳定性评分** 与 **帧时间波形图**。
   - 支持一键复制纯文本测试报告或下载 `.txt` 成绩单。
5. **零外部依赖单文件架构**
   - [`public/index.html`](public/index.html) 内联了全部 HTML、CSS、GLSL 着色器与原生 JS，无任何第三方框架、广告或统计脚本，可直接托管于任意静态服务。

---

## 📊 分辨率档位对比

| 档位 | 内部渲染分辨率 | 总像素数 | 单帧最高分形步进次数（含镜面反射） | 说明 |
| --- | --- | --- | --- | --- |
| 流畅 | `512 × 512` | 26.2 万 | ~7.8 亿步 | 供移动端/核显恢复交互体验 |
| 均衡 | `1024 × 1024` | 104.8 万 | ~31.4 亿步 | `cznull` 原版基准分辨率 |
| 高 | `1536 × 1536` | 235.9 万 | ~70.7 亿步 | 高负载压力测试 |
| **极限（默认）** | **`2048 × 2048`** | **419.4 万** | **~125.8 亿步** | **默认开启，4× 原版像素量 + 镜面多重反射** |
| **炼狱** | **`3072 × 3072`** | **943.7 万** | **~283.1 亿步** | **9× 原版像素量，桌面旗舰独显极限烤机** |

---

## 🎮 交互与快捷键

| 操作 / 按键 | 功能 |
| --- | --- |
| **鼠标左键拖拽 / 单指滑动** | 旋转 3D 视角（松手后自动恢复旋转） |
| **鼠标右键拖拽 / 双指拖动** | 平移相机中心 |
| **鼠标滚轮 / 双指捏合** | 缩放相机距离 |
| **`Space`（空格）** | 暂停 / 继续渲染 |
| **`Q`** | 循环切换画质档位（极限 → 炼狱 → 流畅 → 均衡 → 高） |
| **`F`** | 切换全屏模式 |
| **`H`** | 隐藏 / 显示 HUD 面板 |
| **`R`** | 重置相机视角与帧率统计 |

---

## 🚀 部署指南

### 1. 部署到 Cloudflare Pages（推荐）

#### 方式 A：连接当前 GitHub 仓库自动部署
1. 登录 [Cloudflare Dashboard](https://dash.cloudflare.com/) → **Workers & Pages** → **Create** → **Pages** → **Connect to Git**。
2. 选择本仓库 `mushroom-benchmark`。
3. 构建设置（Build settings）：
   - **Framework preset**：`None`
   - **Build command**：留空
   - **Build output directory**：`public`
4. 点击 **Save and Deploy** 即可上线。

#### 方式 B：直接上传压缩包（Direct Upload）
仓库内已附带打包好的 [`cf-pages-deploy.zip`](cf-pages-deploy.zip)（根目录直接为 `index.html`）：
1. 在 Cloudflare Pages 选择 **Upload assets**。
2. 直接拖入 `cf-pages-deploy.zip` 或 `public` 目录，点击 **Deploy site**。

### 2. 本地运行

```bash
git clone https://github.com/mpmp666/mushroom-benchmark.git
cd mushroom-benchmark
./start.sh              # 默认监听 0.0.0.0:32981
PORT=8080 ./start.sh    # 自定义端口
```

---

## 📁 目录结构与校验

```text
mushroom-benchmark/
├── public/
│   └── index.html          # 零依赖单文件完整网页（HTML + CSS + GLSL + JS）
├── shader.vert             # 独立顶点着色器源码 (GLSL ES 1.00)
├── shader.frag             # 独立片元着色器源码 (1000-step Volume + 地面双反射镜面)
├── cf-pages-deploy.zip     # Cloudflare Pages 直接上传部署包
├── tests/
│   └── boot-smoke.js       # 无头 Node VM 冒烟测试脚本
├── start.sh                # 本地静态 HTTP 服务启动脚本
└── README.md               # 项目说明文档
```

运行无头冒烟测试：

```bash
node tests/boot-smoke.js
```

---

## 📜 致谢与说明

- 原始体积着色器与分形内核算法来自 **cznull@bilibili**（`volumeshader_bm`）。
- 本项目在此基础上整理为纯静态零依赖单页，增加了地面波纹反射镜面、模型二次自反射、多档超高清分辨率预设与即开即播体验。
