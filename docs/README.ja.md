# PANDA

**P**ose-based **A**nalysis for **N**onverbal Hand Gesture **D**etection and **A**nnotation

[English](../README.md) · [简体中文](README.zh.md) · [한국어](README.ko.md) · [Español](README.es.md)

ブラウザで同期動画を見ながら、手・指の時系列に条件を設定して区間を切り出すローカルアプリです。画面上部で英語・日本語・簡体字中国語・韓国語・スペイン語を切り替えられます。

## 起動

Python 3.10 以上と FFmpeg を用意し、ワークスペースで実行します。

```bash
python -m pip install -r requirements.txt
python app.py
```

[http://127.0.0.1:8765](http://127.0.0.1:8765) を開きます。サーバーが別のマシンで動いている場合は、SSH のポート転送でブラウザを接続できます。

- **Body pose** は YOLO26n Pose と ByteTrack を使います。CUDA、Apple MPS、CPU の順で自動選択し、アクセラレーターではバッチ処理と半精度を使います。 `--device cpu` などで指定できます。
- **Body + fingers** では、さらに MediaPipe Hand Landmarker が各手の21点を検出します。利用可能な Linux GPU デリゲートまたは CPU を使います。指の解析には、姿勢で検出した手首周辺を利用します。
- 公式のモデル重みは初回利用時に取得します。手元のモデルを使う場合は `--model /path/to/yolo26x-pose.pt` または `--hands-model /path/to/hand_landmarker.task` を指定できます。

## 操作

1. **Choose project folder** でサーバー側の既存フォルダを選択します。結果はそのフォルダの `.gesture-cache/` に保存されます。同じ動画の内容・モデル・解析範囲・サンプル頻度なら、サーバーの再起動後も結果を再利用します。Body pose の結果が保存済みなら Body + fingers に切り替えたときは手の解析だけ追加します。未選択時はアプリ内の `.work/cache/` を使用します。
2. **Open videos** で動画を開きます。サーバーに動画がある場合は `--videos /path/to/MP4` で一覧に表示できます。最初に追加した動画が共通タイムラインと音声の基準です。追加の動画の **Sync offset (s)** が正なら、その動画の開始位置は共通タイムライン上で後ろにずれます。
3. 範囲、サンプル頻度、モデルを指定して **Analyze pose**。動画上の人物枠をクリックするか **Person** から追跡 ID を選びます。各アングルで同じ対象者を選びます。
4. 動画の下の時間バーをドラッグすると、その区間が各グラフでハイライトされます。**Signals** の各カードで動画・部位・指標を指定します。閾値は数値で入力するか、グラフ上のアンバー色の線をドラッグします。**At or above** と **At or below** は1本線、**Between (two lines)** は上下限の2本線です。上下限を含む判定で、通過範囲に色が付きます。グラフの空いている場所をクリックすると再生位置が移動します。
5. 各カードの **Join gaps (s)** は、同じ指標で条件を満たす区間同士を合成前に結びます。比較に必要なデータが欠けた箇所は通常は保持されます。短い欠損も結ぶには Include missing samples を選びます。下段の **Join gaps up to (s)** はラベルごとの合成後に適用します。
6. カードの **Label** で Gesture、Self-touch、Home position を割り当てます。ラベル内で AND／OR を選べます。ラベルが重なった時間帯では Self-touch、Gesture、Home position の順に採用します。どの条件にも入らない時間は空白です。
7. 下段でラベル付き検出区間、検出時間の割合、頻度、件数を確認できます。統計は表示中かつ各条件で解析済みの共通範囲で計算します。**Open reference EAF** でティアとラベルを選ぶと、参照区間と時間ベースの適合率・再現率を表示します。**Export CSV / Export EAF** は全検出区間を出力します。EAF を別のマシンに移動した場合は ELAN でメディアを再リンクできます。

画面座標は右・下が正です。身体基準では両肩の中点を原点に、見かけの肩幅を1として右・上を正とします。手首と鼻の距離、座標差分と速度、指の座標・速度・伸び・曲がり、親指と人差し指の距離を選べます。手の距離は画像上の長さで、手首から中指の付け根までを1とした単位に正規化しています。

## Chiba3Party で試す

```bash
/home/mori/miniconda3/envs/EAGLE/bin/python app.py \
  --videos /n/work6/mori/Data/Chiba3Party/MP4
```

1. `chiba0132.mp4` を先に、`0132A.mp4` を次に追加します。個別映像に音声照合で得た `+0.0335` 秒の Sync offset を設定します。
2. 190〜220 秒を 10 Samples/s で解析し、`0132A.mp4` の人物を選択します。
3. `/n/work6/mori/Data/Chiba3Party/makino-san/0132.eaf` を開き、`A_LH_status` を選びます。この抜粋には home-position、199.690〜203.780 秒の gesture、213.550〜217.530 秒の self-touch があります。各ラベルを選ぶと対応する検出と比較できます。
4. `0132A.mp4` の **Left wrist** を使います。身体基準の高さや速度でホームポジションと動作を分け、鼻までの距離でセルフタッチを絞れます。手がフレーム外に出たり身体に隠れたりした場合は、グラフ上で欠損として確認できます。

190〜220 秒で閾値を試し、同一人物・別区間の 265〜300 秒で照合しました。時間ベースの適合率／再現率はホームポジション 57.7%／97.0%、セルフタッチ 90.2%／82.9%、ジェスチャー 56.3%／7.1% でした。ホーム以外をまとめると 92.5%／34.1% です。指モデルで左手が得られたのは調整区間の 300 点中 14 点でした。試した閾値は [英語版の検証手順](../README.md#chiba3party-example) に記載しています。
