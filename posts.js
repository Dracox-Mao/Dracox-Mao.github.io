/* GENERATED — 不要手改。
   源数据：posts.json + posts/*.md
   重新生成：python3 build.py
   为什么用脚本而不是 fetch：本地 file:// / minis:// 预览下 fetch 会被 CORS 拦掉。 */
window.POSTS = {
  "posts": [
    {
      "slug": "dracokn-aaros",
      "title": "DracoKN & AAROS：不用 C 语言的三语言裸机内核实验",
      "date": "2026-12-16",
      "readingTime": 3,
      "summary": "Ada × Assembly × Rust 三语言裸机内核、CLI 优先 UEFI 引导、Zero-JS HTML 桌面与双内核 dracOS 构想。",
      "tags": [
        "DracoKN",
        "AAROS",
        "OS"
      ],
      "body": "# DracoKN & AAROS：不用 C 语言的三语言裸机内核实验\n\n最近一直在折腾 [DracoKN](https://github.com/Dracox-Mao/DracoKN) 与 **AAROS**（*Ada × Assembly × Rust OS*）——一个尝试绕开传统 C 语言，用 **Ada × Assembly × Rust** 三门语言跑在同一条 i386 Multiboot 启动链上的实验性操作系统。\n\n## 为什么做这个\n\n写内核通常默认从 C 起步，但我们想试试把三门性格完全不同的语言拧在一起：\n\n- **Assembly**：负责 Multiboot 入口、保护模式/UEFI 跳板、端口 I/O 与底层显存拷贝；\n- **Ada**：负责硬件驱动与严谨的底层结构（目前已完成串口、PCI 枚举与 RTL8139 网卡驱动原型）；\n- **Rust (`no_std`)**：负责内核主控、输出、调度与上层接口。\n\n配套的用户态工具集 **Draco Star** 则提供了包管理器 `dra`、切用户 `ru`、单次提权 `ruto` 以及一套精简原生命令。\n\n## 最近的几个关键转向\n\n1. **CLI 优先的 UEFI 引导**：真机 UEFI 测试跑通后，明确了内核 CLI 主线永远优先，图形外壳失败不能阻塞启动。\n2. **先写网卡驱动，再做轻量桌面**：优先打通 PCI + RTL8139 网卡，为后续网页/本地轻量界面与内核通信铺路，同时在无专有显卡驱动时直接利用 UEFI GOP Framebuffer 由 CPU 软绘。\n3. **Zero-JS 的 HTML 桌面思路**：AAROS 预览版（ISO 体积严格控制在 1.5 GB 以内）计划以轻量 HTML/CSS 作为桌面皮肤，但由 **Rust 直接解析并绑定原生硬件回调**，避免引入重型 JS 引擎。\n4. **面向未来的 dracOS**：AAROS 负责验证轻量三语言内核与交互，而未来的正式发行版 **dracOS** 则规划让 DracoKN 与 Linux 内核并行处理，借助 Linux 生态托起完整的 GNOME 桌面。\n\n项目仍在持续迭代中，欢迎在 GitHub 关注或交流。\n"
    },
    {
      "slug": "hello",
      "title": "关于在院校里写代码，我能想到的几件事",
      "date": "2026-11-03",
      "readingTime": 3,
      "summary": "机电一体化专业、Linux 爱好者、一个普通的学员。这篇解释我为什么开这个页面。",
      "tags": [
        "随笔",
        "关于"
      ],
      "body": "Hello?\nThis is a test message.\nWelcome to **Dracox Mao**'s blog\n"
    }
  ]
};
