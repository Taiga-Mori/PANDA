# PANDA

**P**ose-based **A**nalysis for **N**onverbal Hand Gesture **D**etection and **A**nnotation

<p align="center">
  <img src="media/panda-readme-hero.png" width="520" alt="在霓虹竹林中进行姿态分析的 PANDA 吉祥物">
</p>

[English](../README.md) · [日本語](README.ja.md) · [한국어](README.ko.md) · [Español](README.es.md)

PANDA 是一个本地浏览器应用，用于查看同步视频、检测手部动作并导出标注区间。界面支持英语、日语、简体中文、韩语和西班牙语。

## 界面与演示

![包含视频、指标图和检测区间的 PANDA 界面](media/panda-workbench.png)

截图中的视频部分为插图。

## 启动

安装 Python 3.10 或更高版本后，在此文件夹中安装并运行 PANDA。运行 `panda` 会自动打开浏览器。若未安装 FFmpeg，将使用 `imageio-ffmpeg` 自带的版本：

```bash
python -m pip install .
panda
```

打开 [http://127.0.0.1:8765](http://127.0.0.1:8765)。默认模型文件在首次使用时下载。

在 Google Colab（Python 3.12，NVIDIA GPU）上，请改为在源码目录中安装为 Colab 固定版本的依赖，重启会话后用 `python app.py` 启动 PANDA：

```bash
pip install -r requirements-colab.txt
```

适用于 macOS（Apple 芯片）和 Windows 的应用附在每个 [GitHub release](https://github.com/Taiga-Mori/PANDA/releases) 中。macOS 请下载 `PANDA-macos-arm64.zip`，解压后打开 PANDA。Windows 有两个版本：

- `PANDA-windows-x64-cpu.zip` 使用 CPU 运行，任何电脑都能用。
- `PANDA-windows-x64-gpu.7z` 通过 CUDA 在 NVIDIA GPU 上进行姿态估计，只需要支持 CUDA 13 的 NVIDIA 驱动（580 或更高版本）。文件太大时会分卷（`.7z.001`、`.7z.002`……）：把所有分卷下载到同一文件夹，用 [7-Zip](https://www.7-zip.org/) 解压 `.7z.001` 即可合并。

在 Windows 上解压后运行 `PANDA\PANDA.exe`。请完整保留解压出的 `PANDA` 文件夹：`PANDA.exe` 需要旁边的 `_internal` 文件夹（里面是 Python 和所有库）。可以把整个文件夹移到任意位置；想从桌面或开始菜单启动时，请创建 `PANDA.exe` 的快捷方式（右键 → 显示更多选项 → 创建快捷方式），不要只移动 exe。

**首次启动时的警告**：PANDA 由个人开发，应用没有 Apple 或 Microsoft 的开发者签名，因此首次打开下载的应用时系统会显示警告。macOS：关闭提示后，打开 **系统设置 → 隐私与安全性**，在 PANDA 的提示旁点击 **仍要打开**（macOS 14 及更早版本也可右键点击 PANDA 并选择 **打开**）。Windows：在“Windows 已保护你的电脑”中点击 **更多信息 → 仍要运行**。开启了智能应用控制（Smart App Control）的 Windows 11 会直接阻止 PANDA；将其关闭（**Windows 安全中心 → 应用和浏览器控制 → 智能应用控制设置 → 关闭**）后即可启动，但关闭后包括恶意软件在内的不受信任应用都不会再被阻止，而且在许多 Windows 11 版本中，除非重置或重新安装 Windows，否则无法重新开启。由组织管理的电脑请先咨询 IT 部门。每个下载的副本只需操作一次。

## 使用方法

以下截图中的说明为英文。

### 1. 准备项目

![准备项目](media/panda-step1-en.png)

### 2. 打开视频并分析姿态

![打开视频并分析姿态](media/panda-step2-en.png)

### 3. 添加指标并设定阈值

![添加指标并设定阈值](media/panda-step3-en.png)

### 4. 组合检测公式

![组合检测公式](media/panda-step4-en.png)

### 5. 查看事件

![查看事件](media/panda-step5-en.png)

### 6. 比较并导出

![比较并导出](media/panda-step6-en.png)


1. 选择服务器上的项目文件夹。结果保存在 `<文件夹名>.panda/`，视频内容、模型、分析区间和采样率相同时可跨重启复用。
2. 打开一个或多个视频。所有视频均视为已同步并共用同一时间轴，声音使用第一个视频。选择身体姿态或身体与手指，然后分析并点击人物框。
3. 拖动视频下方的时间条，可在各图中突出同一时间范围。单击图表可跳转到该时刻。输入阈值或拖动琥珀色线；范围条件使用包含端点的上下限。
4. 启用用于定义目标手势的指标，并用 AND 或 OR 组合；可在组合前后合并短间隔。
5. 查看目标手势的检测时间轴和频率、时长及占比。打开参考 EAF，选择层和可选标签查看基于时间重叠的精确率和召回率。导出正例区间为 CSV 或 ELAN EAF。

## 添加和保存指标

新项目的指标列表为空。打开关键点图，点击单点可添加坐标、位移或速度，在两点之间拖动可添加距离或水平、垂直间距。可用菜单选择关键点；手指点需要选用身体与手指模式。

拖选示例时段（按住 Shift 拖动可添加时段，范围播放会依次播放各时段）后点击**自动**，应用会比较所选时段与各自前后相同长度的数据，添加最多四个带初始阈值的候选，并用当前检测设置尝试它们的所有 AND/OR 组合，建议与所选时段最吻合的公式。**公式**为空时直接填入，已有公式时以 OR 追加。选择多个示例比只选一个效果更好。使用前请检查指标和公式。**目标手势**用于 CSV 的 `tier` 列、EAF 层名称及输出文件名。指标、阈值和目标手势会自动保存到项目的 `.panda/signal-settings.json`。

姿态估计采用 YOLO26n Pose 和 ByteTrack，并使用位置、大小、速度和姿态点后处理 ID 断裂与交换。手指模式可计算手部张开度、单指伸展与弯曲、拇指与食指距离。

## 免责声明

PANDA 的输出（人物与关键点跟踪、指标、检测到的事件、统计以及 CSV 和 EAF 导出）由机器学习模型和基于规则的处理自动生成，可能包含错误。这些结果按“原样”提供，不附带任何保证。作者不对结果的准确性，或基于结果作出的结论、发表和决定承担责任。使用前请对照视频核对结果。
