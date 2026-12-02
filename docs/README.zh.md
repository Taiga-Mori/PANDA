# PANDA

**P**ose-based **A**nalysis for **N**onverbal Hand Gesture **D**etection and **A**nnotation

<p align="center">
  <img src="media/panda-readme-hero.png" width="520" alt="在霓虹竹林中进行姿态分析的 PANDA 吉祥物">
</p>

[English](../README.md) · [日本語](README.ja.md) · [한국어](README.ko.md) · [Español](README.es.md)

PANDA 是一个本地浏览器应用，用于查看同步视频、检测手部动作并导出标注区间。界面支持英语、日语、简体中文、韩语和西班牙语。

## 界面与演示

![包含视频、指标图和检测区间的 PANDA 界面](media/panda-workbench.png)

<details>
<summary>选择关键点和时间范围后添加候选指标</summary>

![选择关键点和时间范围后添加候选指标](media/panda-workflow.gif)

</details>

演示使用合成视频和关键点。

## 启动

安装 Python 3.10 或更高版本和 FFmpeg，然后运行：

```bash
python -m pip install -r requirements.txt
python app.py
```

打开 [http://127.0.0.1:8765](http://127.0.0.1:8765)。使用 `--videos /path/to/videos` 可列出服务器已有的视频。默认模型文件在首次使用时下载。

## 使用方法

1. 选择服务器上的项目文件夹。结果保存在 `.gesture-cache/`，视频内容、模型、分析区间和采样率相同时可跨重启复用。
2. 打开一个或多个视频。第一个视频提供公共时钟和声音。对其他视频填写同步偏移。选择身体姿态或身体与手指，然后分析并点击人物框。
3. 拖动视频下方的时间条，可在各图中突出同一时间范围。单击图表可跳转到该时刻。输入阈值或拖动琥珀色线；范围条件使用包含端点的上下限。
4. 启用用于定义目标手势的指标，并用 AND 或 OR 组合；可在组合前后合并短间隔。
5. 查看目标手势的检测时间轴和频率、时长及占比。打开参考 EAF，选择层和可选标签查看基于时间重叠的精确率和召回率。导出正例区间为 CSV 或 ELAN EAF。

## 添加和保存指标

新项目的指标列表为空。打开关键点图，点击单点可添加坐标、位移或速度，在两点之间拖动可添加距离或水平、垂直间距。可用菜单选择关键点；手指点需要选用身体与手指模式。

拖选示例时段后点击**自动**，应用会比较该时段与前后的数据，添加最多四个带初始阈值的候选。勾选**用于检测**以启用候选。**目标手势**用于 CSV 的 `tier` 列、EAF 层名称及输出文件名。指标、阈值和目标手势会自动保存到项目的 `.gesture-cache/signal-settings.json`。

姿态估计采用 YOLO26n Pose 和 ByteTrack，并使用位置、大小、速度和姿态点后处理 ID 断裂与交换。手指模式可计算手部张开度、单指伸展与弯曲、拇指与食指距离。
