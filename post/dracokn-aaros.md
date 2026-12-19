# DracoKN & AAROS：不用 C 语言的三语言裸机内核实验

最近一直在折腾 [DracoKN](https://github.com/Dracox-Mao/DracoKN) 与 **AAROS**（*Ada × Assembly × Rust OS*）——一个尝试绕开传统 C 语言，用 **Ada × Assembly × Rust** 三门语言跑在同一条 i386 Multiboot 启动链上的实验性操作系统。

## 为什么做这个

写内核通常默认从 C 起步，但我们想试试把三门性格完全不同的语言拧在一起：

- **Assembly**：负责 Multiboot 入口、保护模式/UEFI 跳板、端口 I/O 与底层显存拷贝；
- **Rust (`no_std`)** 驱动层：已完成网卡驱动（PCI 扫描 e1000/RTL8139/NE2000，e1000 读 MAC）与 PS/2 键盘驱动（Ctrl+Space 中英切换、GBK 中文布局）；
- **Ada**：负责串口与严谨的底层结构；
- **Rust (`no_std`)**：负责内核主控、输出、调度与上层接口。

配套的用户态工具集 **Draco Star** 则提供了包管理器 `dra`、切用户 `ru`、单次提权 `ruto` 以及一套精简原生命令。

## 最近的几个关键转向

1. **CLI 优先的 UEFI 引导**：真机 UEFI 测试跑通后，明确了内核 CLI 主线永远优先，图形外壳失败不能阻塞启动。
2. **先写网卡驱动，再做轻量桌面**：2026-12-19 已落地 PCI 扫描 + e1000/RTL8139/NE2000 网卡驱动与 PS/2 键盘驱动，UEFI KIOSK 渲染器解析 HTML 后直接画到 GOP Framebuffer（1280×800 文本骨架）。
3. **Zero-JS 的 HTML 桌面思路**：AAROS 预览版（ISO 体积严格控制在 1.5 GB 以内）计划以轻量 HTML/CSS 作为桌面皮肤，但由 **Rust 直接解析并绑定原生硬件回调**，避免引入重型 JS 引擎。
4. **面向未来的 dracOS**：AAROS 负责验证轻量三语言内核与交互，而未来的正式发行版 **dracOS** 则规划让 DracoKN 与 Linux 内核并行处理，借助 Linux 生态托起完整的 GNOME 桌面。

项目仍在持续迭代中，欢迎在 GitHub 关注或交流。
