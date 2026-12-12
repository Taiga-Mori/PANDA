// Help shown by the "?" buttons: one topic for the whole app and one per panel.
// Each topic has a title and HTML body per language (en, ja, zh, ko, es).

const topics = {
  overview: {
    title: {en: 'How to use PANDA', ja: 'PANDA の使い方', zh: 'PANDA 使用方法', ko: 'PANDA 사용법', es: 'Cómo usar PANDA'},
    body: {
      en: `<h3>Workflow</h3><ol>
<li><b>Choose project folder</b> (top right). Analysis results and signal settings are saved there.</li>
<li><b>Videos</b>: open videos, then press <b>Analyze pose…</b> at the top to set the range, sample rate and model and run the analysis. Choose the person to follow in each video.</li>
<li><b>Signals</b>: add signals (keypoints + metric) and drag the amber line to set each threshold.</li>
<li><b>Detections</b>: check the detected gesture intervals, compare them with a reference EAF, and export CSV or EAF.</li></ol>
<h3>Keyboard</h3><ul>
<li><kbd>Space</kbd> play / pause · <kbd>⌘/Ctrl</kbd>+<kbd>Space</kbd> play the selected range</li>
<li><kbd>←</kbd> <kbd>→</kbd> previous / next frame · <kbd>Delete</kbd> clear the selected ranges</li></ul>
<h3>Settings</h3><ul>
<li>Signals and detection settings are saved to the project automatically. <b>Export settings</b> / <b>Load settings</b> move them between projects; you can also drop a settings JSON anywhere on the page.</li>
<li><b>Processing settings</b> (top bar) tune person ID tracking, keypoint confidence and gap filling.</li>
<li>The gesture name at the top is used as the tier and label in exports.</li>
<li><b>Exit</b> stops PANDA.</li>
<li>Most buttons show an icon; hover over one to see its name and what it does. The help refers to buttons by these names.</li>
<li>Drag the borders between the four areas to resize them (double-click a border to reset). Each area scrolls on its own.</li></ul>`,
      ja: `<h3>作業の流れ</h3><ol>
<li>右上の<b>プロジェクトフォルダ</b>を選びます。解析結果と指標の設定はここに保存されます。</li>
<li><b>動画</b>パネルで動画を開き、上部の<b>姿勢を解析…</b>で解析範囲・サンプリングレート・モデルを決めて解析します。各動画で追跡する人物を選びます。</li>
<li><b>信号</b>パネルで指標（キーポイント＋指標の種類）を追加し、黄色の線をドラッグして閾値を決めます。</li>
<li><b>検出結果</b>パネルで検出されたジェスチャー区間を確認し、参照EAFと比べたり、CSV・EAFに書き出したりします。</li></ol>
<h3>キーボード</h3><ul>
<li><kbd>Space</kbd> 再生／一時停止 · <kbd>⌘/Ctrl</kbd>+<kbd>Space</kbd> 選択範囲を再生</li>
<li><kbd>←</kbd> <kbd>→</kbd> 前／次のフレーム · <kbd>Delete</kbd> 選択範囲をすべて解除</li></ul>
<h3>設定</h3><ul>
<li>指標と検出の設定はプロジェクトに自動保存されます。<b>設定を書き出す</b>／<b>設定を読み込む</b>で他のプロジェクトに移せます。設定JSONを画面のどこかにドロップしても読み込めます。</li>
<li>上部の<b>処理設定</b>で、人物IDの追跡、キーポイントの信頼度、欠損の補完を調整できます。</li>
<li>上部のジェスチャー名は、書き出し時のティア名・ラベルに使われます。</li>
<li><b>終了</b>で PANDA を停止します。</li>
<li>ほとんどのボタンはアイコンで表示されます。カーソルを置くと名前と働きが出ます。このヘルプではその名前で説明しています。</li>
<li>4つの領域の境界をドラッグすると大きさを変えられます（境界をダブルクリックで元に戻す）。各領域はそれぞれスクロールします。</li></ul>`,
      zh: `<h3>流程</h3><ol>
<li>在右上角<b>选择项目文件夹</b>。分析结果和指标设置都保存在这里。</li>
<li><b>视频</b>面板：打开视频，然后在顶部点击<b>分析姿态…</b>，设置范围、采样率和模型并开始分析。在每个视频中选择要跟踪的人物。</li>
<li><b>信号</b>面板：添加指标（关键点 + 指标类型），拖动琥珀色线设定阈值。</li>
<li><b>检测结果</b>面板：查看检测到的手势区间，与参考 EAF 比较，并导出 CSV 或 EAF。</li></ol>
<h3>键盘</h3><ul>
<li><kbd>Space</kbd> 播放／暂停 · <kbd>⌘/Ctrl</kbd>+<kbd>Space</kbd> 播放所选范围</li>
<li><kbd>←</kbd> <kbd>→</kbd> 上一帧／下一帧 · <kbd>Delete</kbd> 清除所有所选范围</li></ul>
<h3>设置</h3><ul>
<li>指标和检测设置会自动保存到项目。用<b>导出设置</b>／<b>加载设置</b>在项目间迁移，也可以把设置 JSON 拖到页面任意位置。</li>
<li>顶部的<b>处理设置</b>可调整人物 ID 跟踪、关键点置信度和缺失补全。</li>
<li>顶部的手势名称会用作导出时的层名和标签。</li>
<li><b>退出</b>会停止 PANDA。</li>
<li>大多数按钮以图标显示，将鼠标悬停其上可查看名称和作用。本帮助使用这些名称说明按钮。</li>
<li>拖动四个区域之间的边界可调整大小（双击边界恢复）。每个区域可单独滚动。</li></ul>`,
      ko: `<h3>작업 순서</h3><ol>
<li>오른쪽 위에서 <b>프로젝트 폴더</b>를 선택합니다. 분석 결과와 신호 설정이 여기에 저장됩니다.</li>
<li><b>동영상</b> 패널: 동영상을 열고 위쪽의 <b>자세 분석…</b>에서 범위·샘플링 속도·모델을 정하고 분석합니다. 각 동영상에서 추적할 인물을 선택합니다.</li>
<li><b>신호</b> 패널: 신호(키포인트 + 지표)를 추가하고 황색 선을 드래그해 임계값을 정합니다.</li>
<li><b>검출 결과</b> 패널: 검출된 제스처 구간을 확인하고 참조 EAF와 비교하거나 CSV·EAF로 내보냅니다.</li></ol>
<h3>키보드</h3><ul>
<li><kbd>Space</kbd> 재생／일시정지 · <kbd>⌘/Ctrl</kbd>+<kbd>Space</kbd> 선택 범위 재생</li>
<li><kbd>←</kbd> <kbd>→</kbd> 이전／다음 프레임 · <kbd>Delete</kbd> 선택 범위 모두 해제</li></ul>
<h3>설정</h3><ul>
<li>신호와 검출 설정은 프로젝트에 자동 저장됩니다. <b>설정 내보내기</b>／<b>설정 불러오기</b>로 다른 프로젝트에 옮길 수 있고, 설정 JSON을 화면 아무 곳에나 놓아도 됩니다.</li>
<li>위쪽의 <b>처리 설정</b>에서 인물 ID 추적, 키포인트 신뢰도, 결측 보간을 조정합니다.</li>
<li>위쪽의 제스처 이름은 내보낼 때 티어 이름과 라벨로 쓰입니다.</li>
<li><b>종료</b>를 누르면 PANDA가 멈춥니다.</li>
<li>대부분의 버튼은 아이콘으로 표시됩니다. 마우스를 올리면 이름과 기능이 보입니다. 이 도움말은 그 이름으로 버튼을 설명합니다.</li>
<li>네 영역 사이의 경계를 드래그하면 크기를 바꿀 수 있습니다(경계를 더블클릭하면 초기화). 각 영역은 따로 스크롤됩니다.</li></ul>`,
      es: `<h3>Flujo de trabajo</h3><ol>
<li><b>Elegir carpeta del proyecto</b> (arriba a la derecha). Ahí se guardan los análisis y los ajustes de señales.</li>
<li><b>Vídeos</b>: abre los vídeos, y pulsa <b>Analizar postura…</b> arriba para fijar el rango, la frecuencia y el modelo y analizar. Elige la persona a seguir en cada vídeo.</li>
<li><b>Señales</b>: añade señales (puntos clave + métrica) y arrastra la línea ámbar para fijar cada umbral.</li>
<li><b>Detecciones</b>: revisa los intervalos de gesto detectados, compáralos con un EAF de referencia y exporta CSV o EAF.</li></ol>
<h3>Teclado</h3><ul>
<li><kbd>Espacio</kbd> reproducir / pausar · <kbd>⌘/Ctrl</kbd>+<kbd>Espacio</kbd> reproducir el rango</li>
<li><kbd>←</kbd> <kbd>→</kbd> fotograma anterior / siguiente · <kbd>Supr</kbd> borrar los rangos</li></ul>
<h3>Ajustes</h3><ul>
<li>Las señales y los ajustes de detección se guardan solos en el proyecto. <b>Exportar ajustes</b> / <b>Cargar ajustes</b> los llevan a otros proyectos; también puedes soltar un JSON de ajustes en la página.</li>
<li><b>Ajustes de procesamiento</b> (barra superior) ajustan el seguimiento de personas, la confianza de puntos y el relleno de huecos.</li>
<li>El nombre del gesto de arriba se usa como capa y etiqueta al exportar.</li>
<li><b>Salir</b> detiene PANDA.</li>
<li>La mayoría de los botones muestran un icono; pasa el ratón por encima para ver su nombre y su función. Esta ayuda usa esos nombres.</li>
<li>Arrastra los bordes entre las cuatro áreas para cambiar su tamaño (doble clic en un borde para restablecer). Cada área se desplaza por separado.</li></ul>`,
    },
  },
  videos: {
    title: {en: 'Videos', ja: '動画パネル', zh: '视频面板', ko: '동영상 패널', es: 'Panel Vídeos'},
    body: {
      en: `<h3>Open and sync</h3><ul>
<li><b>Open videos</b> to add one or more videos (several camera angles can be used together). <b>×</b> removes a video.</li>
<li><b>Close-up</b> zooms the video onto the whole area the selected person moves in; press it again to show the full frame.</li>
<li>All videos are assumed to be synchronized; the first one provides the sound.</li></ul>
<h3>Analyze</h3><ul>
<li>In <b>Analyze pose…</b> (top bar), set <b>Start</b>, <b>End</b> (empty = video end), <b>Samples/s</b>, the <b>Keypoints</b> (body, or body + fingers) and the <b>Pose model</b>, then press <b>Analyze pose</b>. Larger pose models are more accurate but slower (the Speed and Accuracy meters show the trade-off). Results are cached in the project, so analyzing again is instant.</li>
<li>With <b>Body + fingers</b>, fingers are analysed for the person you select, right after you select them.</li>
<li>Choose the person to follow from the list, or click a person box on the video.</li>
<li><b>Processing settings</b>: limits for joining person IDs (reprocessed without rerunning pose estimation), the keypoint confidence threshold and how long gaps are filled.</li></ul>
<h3>On the video</h3><ul>
<li>Green box: the selected person. Magenta circles: keypoints of the active signal.</li>
<li>Red dashed box “ID switch?”: the person suddenly jumped or changed size, so the tracker may have switched people. <b>◀ ▶</b> beside the count jump between these moments.</li>
<li>The video glows green while a detected event is playing.</li></ul>
<h3>Playback</h3><ul>
<li><b>▶</b> play / pause, <b>[▶]</b> play the selected range, <b>|◀ ▶|</b> step one frame, and the seek bar. Hover a button to see its name and shortcut.</li>
<li>Drag on the strip under the seek bar to select a time range; <kbd>Shift</kbd>+drag adds another. <b>[▶]</b> plays the ranges one after another; <b>Clear range</b> removes them all.</li></ul>`,
      ja: `<h3>開く・同期する</h3><ul>
<li><b>動画を開く</b>で動画を追加します（複数のカメラアングルを一緒に使えます）。<b>×</b>で動画を外します。</li>
<li><b>クローズアップ</b>を押すと、選択中の人物が動く範囲全体に合わせて動画を拡大します。もう一度押すと全体表示に戻ります。</li>
<li>すべての動画は同期済みとして扱います。音声は最初の動画のものを使います。</li></ul>
<h3>解析</h3><ul>
<li>上部の<b>姿勢を解析…</b>で、<b>開始</b>、<b>終了</b>（空欄＝動画の最後）、<b>サンプル／秒</b>、<b>キーポイント</b>（身体姿勢／身体と指）、<b>姿勢推定モデル</b>を決めて<b>姿勢を解析</b>を押します。大きいモデルほど精度が高く、時間がかかります（「速さ」「精度」の目盛りで比べられます）。結果はプロジェクトに保存されるので、2回目以降はすぐ読み込まれます。</li>
<li><b>身体と指</b>を選んだときは、人物を選んだ時点でその人の指を解析します。</li>
<li>追跡する人物をリストから選ぶか、動画上の人物の枠をクリックします。</li>
<li><b>処理設定</b>：人物IDをつなぐ条件（姿勢推定をやり直さずに再処理）、キーポイントの信頼度の閾値、欠損を補完する長さを調整します。</li></ul>
<h3>動画上の表示</h3><ul>
<li>緑の枠：選択中の人物。マゼンタの丸：操作中の指標のキーポイント。</li>
<li>赤い点線の枠「ID入替?」：人物が急に移動したり大きさが変わったりした箇所で、追跡が別人に入れ替わった可能性があります。件数の横の<b>◀ ▶</b>で前後の箇所に移動します。</li>
<li>検出された区間の再生中は、動画が緑に光ります。</li></ul>
<h3>再生</h3><ul>
<li><b>▶</b> 再生／一時停止、<b>[▶]</b> 選択範囲を再生、<b>|◀ ▶|</b> 1コマ移動、シークバー。ボタンにマウスを重ねると名前とショートカットが出ます。</li>
<li>シークバー下の帯をドラッグすると時間範囲を選択できます。<kbd>Shift</kbd>+ドラッグで範囲を追加できます。<b>[▶]</b>で各範囲を順に再生し、<b>範囲を解除</b>ですべて消せます。</li></ul>`,
      zh: `<h3>打开与同步</h3><ul>
<li>点击<b>打开视频</b>添加一个或多个视频（可同时使用多个机位）。<b>×</b>移除视频。</li>
<li><b>特写</b>会把视频放大到所选人物的整个活动范围；再按一次恢复全画面。</li>
<li>所有视频均视为已同步，声音使用第一个视频。</li></ul>
<h3>分析</h3><ul>
<li>在顶部的<b>分析姿态…</b>中设置<b>开始</b>、<b>结束</b>（留空＝视频结尾）、<b>采样点/秒</b>、<b>关键点</b>（身体／身体与手指）和<b>姿态模型</b>，然后点击<b>分析姿态</b>。模型越大越精确，但越慢（可用“速度”“精度”刻度比较）。结果缓存在项目中，再次分析会立即加载。</li>
<li>选择<b>身体与手指</b>时，会在选中人物后立即分析该人物的手指。</li>
<li>从列表中选择要跟踪的人物，或点击视频中的人物框。</li>
<li><b>处理设置</b>：人物 ID 连接条件（无需重新姿态估计即可重新处理）、关键点置信度阈值和补全缺失的时长。</li></ul>
<h3>视频上的显示</h3><ul>
<li>绿色框：所选人物。洋红色圆圈：当前指标的关键点。</li>
<li>红色虚线框“ID 切换?”：人物突然移动或尺寸突变，跟踪可能换成了别人。计数旁的<b>◀ ▶</b>可在这些位置间跳转。</li>
<li>播放检测到的事件时，视频会发出绿光。</li></ul>
<h3>播放</h3><ul>
<li><b>▶</b> 播放／暂停，<b>[▶]</b> 播放所选范围，<b>|◀ ▶|</b> 逐帧移动，以及进度条。将鼠标悬停在按钮上可查看名称和快捷键。</li>
<li>在进度条下方的条带上拖动可选择时间范围，按住 <kbd>Shift</kbd> 拖动可添加范围。<b>[▶]</b> 依次播放各范围，<b>清除范围</b>可全部取消。</li></ul>`,
      ko: `<h3>열기·동기화</h3><ul>
<li><b>동영상 열기</b>로 동영상을 추가합니다(여러 카메라 각도를 함께 쓸 수 있습니다). <b>×</b>로 동영상을 뺍니다.</li>
<li><b>클로즈업</b>을 누르면 선택한 인물이 움직이는 범위 전체에 맞춰 동영상을 확대합니다. 다시 누르면 전체 화면으로 돌아갑니다.</li>
<li>모든 동영상은 동기화된 것으로 처리하며, 소리는 첫 번째 동영상을 사용합니다.</li></ul>
<h3>분석</h3><ul>
<li>위쪽 <b>자세 분석…</b>에서 <b>시작</b>, <b>종료</b>(비우면 동영상 끝), <b>샘플/초</b>, <b>키포인트</b>(신체／신체와 손가락), <b>자세 모델</b>을 정하고 <b>자세 분석</b>을 누릅니다. 큰 모델일수록 정확하지만 느립니다(‘속도’와 ‘정확도’ 눈금으로 비교). 결과는 프로젝트에 저장되어 다시 분석하면 바로 불러옵니다.</li>
<li><b>신체와 손가락</b>을 고르면 인물을 선택하는 즉시 그 인물의 손가락을 분석합니다.</li>
<li>추적할 인물을 목록에서 고르거나 동영상의 인물 박스를 클릭합니다.</li>
<li><b>처리 설정</b>: 인물 ID 연결 조건(자세 추정 없이 재처리), 키포인트 신뢰도 임계값, 결측 보간 길이를 조정합니다.</li></ul>
<h3>동영상 위 표시</h3><ul>
<li>초록 박스: 선택한 인물. 마젠타 원: 현재 신호의 키포인트.</li>
<li>빨간 점선 박스 “ID 전환?”: 인물이 갑자기 이동하거나 크기가 바뀐 곳으로, 추적이 다른 사람으로 바뀌었을 수 있습니다. 개수 옆의 <b>◀ ▶</b>로 이동합니다.</li>
<li>검출된 이벤트를 재생하는 동안 동영상이 초록색으로 빛납니다.</li></ul>
<h3>재생</h3><ul>
<li><b>▶</b> 재생／일시정지, <b>[▶]</b> 선택 범위 재생, <b>|◀ ▶|</b> 한 프레임 이동, 탐색 막대. 버튼에 마우스를 올리면 이름과 단축키가 보입니다.</li>
<li>탐색 막대 아래 띠를 드래그하면 시간 범위를 선택하고, <kbd>Shift</kbd>+드래그로 범위를 추가합니다. <b>[▶]</b>는 각 범위를 차례로 재생하고, <b>범위 지우기</b>는 모두 지웁니다.</li></ul>`,
      es: `<h3>Abrir y sincronizar</h3><ul>
<li>Pulsa <b>Abrir vídeos</b> para añadir uno o varios vídeos (puedes usar varios ángulos de cámara a la vez). <b>×</b> quita un vídeo.</li>
<li><b>Primer plano</b> amplía el vídeo a toda la zona por la que se mueve la persona elegida; púlsalo otra vez para ver el fotograma completo.</li>
<li>Todos los vídeos se consideran sincronizados; el sonido es el del primero.</li></ul>
<h3>Analizar</h3><ul>
<li>En <b>Analizar postura…</b> (barra superior), fija <b>Inicio</b>, <b>Fin</b> (vacío = final del vídeo), <b>Muestras/s</b>, los <b>Puntos clave</b> (cuerpo, o cuerpo + dedos) y el <b>Modelo de postura</b>, y pulsa <b>Analizar postura</b>. Los modelos grandes son más precisos pero más lentos (los indicadores de Velocidad y Precisión muestran el equilibrio). Los resultados se guardan en el proyecto, así que repetir el análisis es instantáneo.</li>
<li>Con <b>Cuerpo y dedos</b>, los dedos se analizan para la persona que elijas, justo al elegirla.</li>
<li>Elige la persona a seguir en la lista o haz clic en su recuadro en el vídeo.</li>
<li><b>Ajustes de procesamiento</b>: límites para unir ID de personas (se reprocesa sin repetir la estimación de pose), umbral de confianza de los puntos y duración de los huecos a rellenar.</li></ul>
<h3>Sobre el vídeo</h3><ul>
<li>Recuadro verde: la persona elegida. Círculos magenta: puntos de la señal activa.</li>
<li>Recuadro rojo discontinuo «¿Cambio de ID?»: la persona saltó o cambió de tamaño de golpe y el seguimiento pudo cambiar de persona. <b>◀ ▶</b> junto al recuento saltan entre esos momentos.</li>
<li>El vídeo brilla en verde mientras se reproduce un evento detectado.</li></ul>
<h3>Reproducción</h3><ul>
<li><b>▶</b> reproducir / pausar, <b>[▶]</b> reproducir el rango seleccionado, <b>|◀ ▶|</b> avanzar o retroceder un fotograma, y la barra de posición. Pasa el ratón por un botón para ver su nombre y atajo.</li>
<li>Arrastra en la franja bajo la barra para seleccionar un rango; <kbd>Mayús</kbd>+arrastrar añade otro. <b>[▶]</b> reproduce los rangos uno tras otro; <b>Borrar intervalo</b> los quita todos.</li></ul>`,
    },
  },
  signals: {
    title: {en: 'Signals', ja: '信号パネル', zh: '信号面板', ko: '신호 패널', es: 'Panel Señales'},
    body: {
      en: `<h3>Signals</h3><ul>
<li><b>Add signal</b>: click one keypoint, or drag between two keypoints for a distance or offset, then choose the metric. <b>Auto</b> suggests signals from the selected ranges, compared with the same length around each, and how to combine them: an empty formula takes the suggestion, an existing one gains it with OR.</li>
<li>Each card shows its number, video, keypoints and metric; to use different ones, add a new signal (choose the video in the Add signal dialog when there are several). On the card you set the threshold and <b>Join gaps</b>; <b>×</b> removes it.</li>
<li>Each signal has one threshold. <b>Double-click above the line</b> to pass at or above it, <b>below the line</b> to pass at or below it. For a range, add the same signal twice (one above, one below) and combine them with AND in the formula.</li>
<li>Drag a card's header up or down to reorder, or press <kbd>Option</kbd>+<kbd>↑</kbd>/<kbd>↓</kbd> on the selected card.</li>
<li>Which signals are used, and how they combine, is set by the <b>Formula</b> in the Detections panel using these numbers. A new signal is added to an empty formula automatically.</li>
<li>Clicking a card makes it active and highlights its keypoints on the video.</li></ul>
<h3>Reading the plot</h3><ul>
<li>Blue line: the metric. Amber line(s): the threshold. Green shading: where the signal passes. Red bands: possible person ID switches.</li>
<li>For vertical position metrics the value axis is flipped so that up on the plot is up in the video.</li></ul>
<h3>Plot controls</h3><ul>
<li>Click: seek. Drag: pan. Drag an amber line: change the threshold.</li>
<li>Pinch horizontally to zoom time, vertically to zoom values, diagonally for both. On a trackpad, hold <kbd>Shift</kbd> for time only or <kbd>Option</kbd> for values only.</li>
<li><b>Full view</b> resets the zoom.</li></ul>
<h3>Settings files</h3><ul>
<li><b>Export settings</b> saves signals, thresholds and detection/processing settings as JSON. <b>Load settings</b> or drop the JSON anywhere to reuse it.</li></ul>`,
      ja: `<h3>指標</h3><ul>
<li><b>指標を追加</b>：キーポイントを1つクリックするか、2点間をドラッグして（距離や位置の差）、指標の種類を選びます。<b>自動</b>は、選択した範囲とその前後（同じ長さ）を比べて指標の候補と組み合わせ方を提案します。式が空ならその式が入り、既に式があれば OR で追加されます。</li>
<li>各カードには番号・動画・キーポイント・指標の種類が表示されます。別のものを使うときは新しく指標を追加します（動画が複数あるときは追加画面で動画を選びます）。カードでは閾値と<b>短い間隔を結合</b>を設定し、<b>×</b>で削除します。</li>
<li>閾値は1本です。グラフで<b>線より上をダブルクリック</b>すると「以上」、<b>下をダブルクリック</b>すると「以下」で判定します。範囲で判定したいときは、同じ指標を2枚（以上と以下）追加して、式で AND にします。</li>
<li>カードの見出しを上下にドラッグするか、選択中のカードで <kbd>Option</kbd>+<kbd>↑</kbd>/<kbd>↓</kbd> を押すと並べ替えられます。</li>
<li>どの指標をどう組み合わせて検出するかは、この番号を使って検出結果パネルの<b>式</b>で決めます。式が空のときに追加した指標は、自動で式に入ります。</li>
<li>カードをクリックするとアクティブになり、そのキーポイントが動画上で強調表示されます。</li></ul>
<h3>グラフの見方</h3><ul>
<li>青い線：指標の値。黄色の線：閾値。緑の塗り：条件を満たす範囲。赤い帯：人物IDの入れ替わりの疑い。</li>
<li>縦方向の位置の指標は、グラフの上が動画の上になるよう縦軸を反転しています。</li></ul>
<h3>グラフの操作</h3><ul>
<li>クリック：再生位置を移動。ドラッグ：表示範囲を移動。黄色の線をドラッグ：閾値を変更。</li>
<li>横方向のピンチで時間軸、縦方向で値の軸、斜めで両方を拡大・縮小します。トラックパッドでは<kbd>Shift</kbd>で時間軸のみ、<kbd>Option</kbd>で値の軸のみ。</li>
<li><b>全体表示</b>で拡大をリセットします。</li></ul>
<h3>設定ファイル</h3><ul>
<li><b>設定を書き出す</b>で、指標・閾値・検出と処理の設定をJSONに保存します。<b>設定を読み込む</b>か、JSONを画面にドロップすると再利用できます。</li></ul>`,
      zh: `<h3>指标</h3><ul>
<li><b>添加指标</b>：点击一个关键点，或在两个关键点之间拖动（距离或位置差），然后选择指标类型。<b>自动</b>会比较所选范围与其前后（相同长度）的数据，推荐指标及其组合：公式为空时直接填入，已有公式时以 OR 追加。</li>
<li>每张卡片显示编号、视频、关键点和指标类型；要使用其他组合请新增指标（有多个视频时在添加窗口中选择视频）。卡片上可设置阈值和<b>合并短间隔</b>，<b>×</b>删除卡片。</li>
<li>每个指标只有一个阈值。在图上<b>线的上方双击</b>表示“不低于”，<b>下方双击</b>表示“不高于”。若要判断范围，可添加同一指标两次（一个不低于、一个不高于），在公式中用 AND 组合。</li>
<li>上下拖动卡片标题可调整顺序，或在选中的卡片上按 <kbd>Option</kbd>+<kbd>↑</kbd>/<kbd>↓</kbd>。</li>
<li>使用哪些指标、如何组合，由检测结果面板中的<b>公式</b>用这些编号决定。公式为空时新增的指标会自动加入公式。</li>
<li>点击卡片使其成为当前指标，其关键点会在视频上高亮。</li></ul>
<h3>读图</h3><ul>
<li>蓝线：指标值。琥珀色线：阈值。绿色阴影：满足条件的范围。红色带：疑似人物 ID 切换。</li>
<li>纵向位置类指标的数值轴已翻转，图上方对应视频上方。</li></ul>
<h3>图表操作</h3><ul>
<li>点击：跳转播放位置。拖动：平移。拖动琥珀色线：修改阈值。</li>
<li>横向捏合缩放时间轴，纵向缩放数值轴，斜向同时缩放。触控板上按住 <kbd>Shift</kbd> 仅缩放时间，按住 <kbd>Option</kbd> 仅缩放数值。</li>
<li><b>完整视图</b>重置缩放。</li></ul>
<h3>设置文件</h3><ul>
<li><b>导出设置</b>将指标、阈值以及检测和处理设置保存为 JSON。用<b>加载设置</b>或把 JSON 拖到页面即可复用。</li></ul>`,
      ko: `<h3>신호</h3><ul>
<li><b>신호 추가</b>: 키포인트 하나를 클릭하거나 두 키포인트 사이를 드래그(거리·위치 차)한 뒤 지표를 고릅니다. <b>자동</b>은 선택한 범위와 그 앞뒤(같은 길이)를 비교해 신호와 조합을 제안합니다. 수식이 비어 있으면 그 조합이 들어가고, 수식이 있으면 OR로 추가됩니다.</li>
<li>각 카드에는 번호, 동영상, 키포인트, 지표가 표시됩니다. 다른 조합을 쓰려면 신호를 새로 추가합니다(동영상이 여러 개면 추가 창에서 동영상을 고릅니다). 카드에서는 임계값과 <b>짧은 간격 합치기</b>를 정하고, <b>×</b>로 삭제합니다.</li>
<li>임계값은 하나입니다. 그래프에서 <b>선 위를 더블클릭</b>하면 ‘이상’, <b>아래를 더블클릭</b>하면 ‘이하’로 판정합니다. 범위로 판정하려면 같은 신호를 두 번(이상, 이하) 추가하고 수식에서 AND로 묶습니다.</li>
<li>카드 머리글을 위아래로 드래그하거나 선택한 카드에서 <kbd>Option</kbd>+<kbd>↑</kbd>/<kbd>↓</kbd>를 누르면 순서가 바뀝니다.</li>
<li>어떤 신호를 어떻게 조합해 검출할지는 이 번호로 검출 결과 패널의 <b>수식</b>에서 정합니다. 수식이 비어 있을 때 추가한 신호는 자동으로 수식에 들어갑니다.</li>
<li>카드를 클릭하면 활성화되어 해당 키포인트가 동영상에 강조됩니다.</li></ul>
<h3>그래프 보기</h3><ul>
<li>파란 선: 지표 값. 황색 선: 임계값. 초록 음영: 조건을 만족하는 범위. 빨간 띠: 인물 ID 전환 의심.</li>
<li>세로 위치 지표는 그래프 위쪽이 동영상 위쪽이 되도록 값 축을 뒤집었습니다.</li></ul>
<h3>그래프 조작</h3><ul>
<li>클릭: 재생 위치 이동. 드래그: 화면 이동. 황색 선 드래그: 임계값 변경.</li>
<li>가로 핀치는 시간축, 세로 핀치는 값 축, 대각선은 둘 다 확대·축소합니다. 트랙패드에서는 <kbd>Shift</kbd>로 시간축만, <kbd>Option</kbd>으로 값 축만.</li>
<li><b>전체 보기</b>로 확대를 초기화합니다.</li></ul>
<h3>설정 파일</h3><ul>
<li><b>설정 내보내기</b>는 신호, 임계값, 검출·처리 설정을 JSON으로 저장합니다. <b>설정 불러오기</b>나 JSON을 화면에 놓으면 다시 쓸 수 있습니다.</li></ul>`,
      es: `<h3>Señales</h3><ul>
<li><b>Añadir señal</b>: haz clic en un punto clave o arrastra entre dos (distancia o desplazamiento) y elige la métrica. <b>Auto</b> sugiere señales comparando los rangos seleccionados con la misma duración alrededor de cada uno, y cómo combinarlas: una fórmula vacía toma la sugerencia y una existente la añade con OR.</li>
<li>Cada tarjeta muestra su número, vídeo, puntos clave y métrica; para usar otros, añade una señal nueva (elige el vídeo en el diálogo de añadir si hay varios). En la tarjeta fijas el umbral y <b>Unir pausas</b>; <b>×</b> la elimina.</li>
<li>Cada señal tiene un solo umbral. <b>Haz doble clic encima de la línea</b> para cumplir por encima o igual, <b>debajo</b> para por debajo o igual. Para un rango, añade la misma señal dos veces (una encima, otra debajo) y combínalas con AND en la fórmula.</li>
<li>Arrastra la cabecera de una tarjeta hacia arriba o abajo para reordenarla, o pulsa <kbd>Opción</kbd>+<kbd>↑</kbd>/<kbd>↓</kbd> en la tarjeta seleccionada.</li>
<li>Qué señales se usan y cómo se combinan se define con la <b>Fórmula</b> del panel Detecciones usando esos números. Una señal nueva se añade sola si la fórmula está vacía.</li>
<li>Al hacer clic en una tarjeta se activa y sus puntos se resaltan en el vídeo.</li></ul>
<h3>Cómo leer el gráfico</h3><ul>
<li>Línea azul: la métrica. Línea(s) ámbar: el umbral. Sombra verde: donde la señal se cumple. Bandas rojas: posibles cambios de ID de persona.</li>
<li>En las métricas de posición vertical el eje se invierte para que arriba en el gráfico sea arriba en el vídeo.</li></ul>
<h3>Controles del gráfico</h3><ul>
<li>Clic: saltar a ese instante. Arrastrar: desplazar. Arrastrar una línea ámbar: cambiar el umbral.</li>
<li>Pellizca en horizontal para el tiempo, en vertical para los valores y en diagonal para ambos. En un trackpad, mantén <kbd>Mayús</kbd> para solo tiempo u <kbd>Opción</kbd> para solo valores.</li>
<li><b>Vista completa</b> restablece el zoom.</li></ul>
<h3>Archivos de ajustes</h3><ul>
<li><b>Exportar ajustes</b> guarda señales, umbrales y ajustes de detección y procesamiento en JSON. Usa <b>Cargar ajustes</b> o suelta el JSON en la página para reutilizarlo.</li></ul>`,
    },
  },
  detections: {
    title: {en: 'Detections', ja: '検出結果パネル', zh: '检测结果面板', ko: '검출 결과 패널', es: 'Panel Detecciones'},
    body: {
      en: `<h3>Timeline</h3><ul>
<li><b>Detect</b> row: gesture intervals detected from the signals. <b>Ref</b> row: intervals from a reference EAF.</li>
<li>Click or drag on it like a signal plot to seek, pan and zoom.</li></ul>
<h3>Detection settings</h3><ul>
<li><b>Formula</b>: drag pieces (signal numbers, AND, OR, parentheses) from the row above into the formula box, or click a piece to add it at the end. Pieces can be used any number of times. Drag a piece within the formula to move it, or out of the box to remove it (or focus it and press Delete). AND is applied before OR, as in arithmetic: <code>1 AND 2 OR 3</code> means <code>(1 AND 2) OR 3</code>. Only signals in the formula are used. A red mark shows where the formula is incomplete.</li>
<li><b>Min. duration</b>: shorter intervals are dropped. <b>Join gaps up to</b>: intervals separated by a shorter gap are merged.</li></ul>
<h3>Events</h3><ul>
<li><b>◀ Previous event</b>, <b>Play event</b>, <b>Next event ▶</b>, or click an interval's time in the list to jump to it. The list follows playback: the event under the playhead is highlighted and kept in the middle, and between events a red line marks the current position.</li>
<li>Type a <b>label</b> next to each event (for example the gesture type). Labels are saved with the project and stay with an event when thresholds change slightly.</li>
<li>Stats are for the analyzed time visible in the plots: share of time detected, events per minute, number of events and detected time.</li></ul>
<h3>Reference and export</h3><ul>
<li><b>Reference EAF…</b>: open a reference EAF, choose a tier and label, and set the offset if the annotation is shifted. Precision and recall of time overlap are shown.</li>
<li><b>Export CSV</b> / <b>Export EAF</b> save the detected intervals. The CSV has a <code>label</code> column; in the EAF each event's label is the annotation value (the gesture name at the top is used when the label is empty, and as the tier name).</li></ul>`,
      ja: `<h3>タイムライン</h3><ul>
<li><b>検出</b>の行：指標から検出したジェスチャーの区間。<b>参照</b>の行：参照EAFの区間。</li>
<li>信号のグラフと同じように、クリック・ドラッグ・ピンチで移動や拡大ができます。</li></ul>
<h3>検出の設定</h3><ul>
<li><b>式</b>：上の列のピース（指標の番号、AND、OR、括弧）を式の欄へドラッグするか、クリックして末尾に追加します。同じピースは何度でも使えます。式の中のピースはドラッグで並べ替え、欄の外へドラッグすると外せます（選んで Delete キーでも可）。数式と同じく AND が OR より先に結び付きます（<code>1 AND 2 OR 3</code> は <code>(1 AND 2) OR 3</code>）。式に入っている指標だけが検出に使われます。式が不完全な箇所は赤く表示されます。</li>
<li><b>最小継続</b>：これより短い区間は除外します。<b>結合する間隔の上限</b>：これより短い隙間で分かれた区間を1つにまとめます。</li></ul>
<h3>イベント</h3><ul>
<li><b>◀ 前のイベント</b>、<b>イベントを再生</b>、<b>次のイベント ▶</b>、または一覧の時刻をクリックして移動します。一覧は再生位置に合わせて動き、再生中のイベントが強調されて中央に表示されます。イベントの間にいるときは、現在位置を赤い線で示します。</li>
<li>各イベントの横に<b>ラベル</b>（ジェスチャーの種類など）を入力できます。ラベルはプロジェクトに保存され、閾値を少し変えても同じイベントに残ります。</li>
<li>統計は、グラフに表示中の解析済み時間についての値です（検出時間の割合、1分あたりの回数、回数、検出時間）。</li></ul>
<h3>参照と書き出し</h3><ul>
<li><b>参照 EAF…</b>で参照 EAF を開き、ティアとラベルを選び、注釈がずれていればオフセットを設定します。時間の重なりによる適合率と再現率が表示されます。</li>
<li><b>CSV を出力</b>／<b>EAF を出力</b>で検出区間を保存します。CSV には <code>label</code> 列が入り、EAF では各イベントのラベルが注釈の値になります（ラベルが空のときは上部のジェスチャー名。ティア名にもジェスチャー名を使います）。</li></ul>`,
      zh: `<h3>时间轴</h3><ul>
<li><b>检测</b>行：根据指标检测到的手势区间。<b>参考</b>行：参考 EAF 中的区间。</li>
<li>可以像信号图一样点击、拖动和捏合来跳转、平移和缩放。</li></ul>
<h3>检测设置</h3><ul>
<li><b>公式</b>：把上方一行中的拼块（指标编号、AND、OR、括号）拖到公式框中，或点击拼块添加到末尾。同一拼块可重复使用。在公式内拖动可调整位置，拖出框外即可移除（或选中后按 Delete）。与算术相同，AND 优先于 OR：<code>1 AND 2 OR 3</code> 表示 <code>(1 AND 2) OR 3</code>。只有公式中的指标会用于检测。公式不完整的位置会以红色标出。</li>
<li><b>最短时长</b>：更短的区间会被丢弃。<b>最大合并间隔</b>：间隔更短的区间会被合并。</li></ul>
<h3>事件</h3><ul>
<li><b>◀ 上一个事件</b>、<b>播放事件</b>、<b>下一个事件 ▶</b>，或点击列表中的时间跳转。列表跟随播放：当前事件高亮并保持在中间，处于事件之间时用红线标出当前位置。</li>
<li>可在每个事件旁输入<b>标签</b>（例如手势类型）。标签随项目保存，阈值略有变化时仍保留在同一事件上。</li>
<li>统计针对图中可见的已分析时间：检测时间占比、每分钟事件数、事件数和检测时长。</li></ul>
<h3>参考与导出</h3><ul>
<li>在<b>参考 EAF…</b>中打开参考 EAF，选择层和标签；若标注有偏移可设置偏移量。会显示基于时间重叠的精确率和召回率。</li>
<li><b>导出 CSV</b>／<b>导出 EAF</b> 保存检测区间。CSV 含 <code>label</code> 列；EAF 中每个事件的标签作为注释值（标签为空时使用顶部的手势名称，层名也使用手势名称）。</li></ul>`,
      ko: `<h3>타임라인</h3><ul>
<li><b>검출</b> 행: 신호로 검출한 제스처 구간. <b>참조</b> 행: 참조 EAF의 구간.</li>
<li>신호 그래프처럼 클릭·드래그·핀치로 이동하고 확대할 수 있습니다.</li></ul>
<h3>검출 설정</h3><ul>
<li><b>수식</b>: 위 줄의 조각(신호 번호, AND, OR, 괄호)을 수식 칸으로 드래그하거나 클릭해 끝에 추가합니다. 같은 조각은 몇 번이든 쓸 수 있습니다. 수식 안에서 드래그하면 위치가 바뀌고, 칸 밖으로 끌어내면 빠집니다(선택 후 Delete 키도 가능). 산술과 같이 AND가 OR보다 먼저 적용됩니다(<code>1 AND 2 OR 3</code> = <code>(1 AND 2) OR 3</code>). 수식에 들어 있는 신호만 검출에 쓰입니다. 수식이 불완전한 곳은 빨갛게 표시됩니다.</li>
<li><b>최소 지속 시간</b>: 더 짧은 구간은 버립니다. <b>합칠 최대 간격</b>: 더 짧은 틈으로 나뉜 구간을 합칩니다.</li></ul>
<h3>이벤트</h3><ul>
<li><b>◀ 이전 이벤트</b>, <b>이벤트 재생</b>, <b>다음 이벤트 ▶</b>, 또는 목록의 시각을 클릭해 이동합니다. 목록은 재생을 따라가며 재생 중인 이벤트를 강조해 가운데에 둡니다. 이벤트 사이에서는 현재 위치를 빨간 선으로 표시합니다.</li>
<li>각 이벤트 옆에 <b>라벨</b>(제스처 종류 등)을 입력할 수 있습니다. 라벨은 프로젝트에 저장되며 임계값을 조금 바꿔도 같은 이벤트에 남습니다.</li>
<li>통계는 그래프에 보이는 분석된 시간 기준입니다: 검출 시간 비율, 분당 이벤트 수, 이벤트 수, 검출 시간.</li></ul>
<h3>참조와 내보내기</h3><ul>
<li><b>참조 EAF…</b>에서 참조 EAF를 열고 티어와 라벨을 고르고, 주석이 어긋나 있으면 오프셋을 설정합니다. 시간 겹침 기준 정밀도와 재현율이 표시됩니다.</li>
<li><b>CSV 내보내기</b>／<b>EAF 내보내기</b>로 검출 구간을 저장합니다. CSV에는 <code>label</code> 열이 들어가고, EAF에서는 각 이벤트의 라벨이 주석 값이 됩니다(라벨이 비어 있으면 위쪽 제스처 이름. 티어 이름도 제스처 이름입니다).</li></ul>`,
      es: `<h3>Línea de tiempo</h3><ul>
<li>Fila <b>Detec.</b>: intervalos del gesto detectados con las señales. Fila <b>Ref.</b>: intervalos de un EAF de referencia.</li>
<li>Haz clic, arrastra o pellizca como en los gráficos de señales para saltar, desplazar y ampliar.</li></ul>
<h3>Ajustes de detección</h3><ul>
<li><b>Fórmula</b>: arrastra piezas (números de señal, AND, OR, paréntesis) de la fila superior al cuadro de la fórmula, o haz clic en una pieza para añadirla al final. Cada pieza se puede usar tantas veces como quieras. Arrastra una pieza dentro de la fórmula para moverla o fuera del cuadro para quitarla (o selecciónala y pulsa Supr). AND se aplica antes que OR, como en aritmética: <code>1 AND 2 OR 3</code> significa <code>(1 AND 2) OR 3</code>. Solo se usan las señales de la fórmula. Una marca roja indica dónde la fórmula está incompleta.</li>
<li><b>Duración mínima</b>: se descartan los intervalos más cortos. <b>Unir pausas de hasta</b>: se unen los intervalos separados por huecos más cortos.</li></ul>
<h3>Eventos</h3><ul>
<li><b>◀ Evento anterior</b>, <b>Reproducir evento</b>, <b>Evento siguiente ▶</b>, o haz clic en la hora de un intervalo de la lista. La lista sigue la reproducción: el evento actual se resalta y queda en el centro, y entre eventos una línea roja marca la posición actual.</li>
<li>Escribe una <b>etiqueta</b> junto a cada evento (por ejemplo, el tipo de gesto). Las etiquetas se guardan con el proyecto y siguen al evento si los umbrales cambian un poco.</li>
<li>Las estadísticas se refieren al tiempo analizado visible en los gráficos: proporción detectada, eventos por minuto, número de eventos y tiempo detectado.</li></ul>
<h3>Referencia y exportación</h3><ul>
<li><b>EAF de referencia…</b>: abre un EAF de referencia, elige capa y etiqueta y ajusta el desfase si la anotación está desplazada. Se muestran la precisión y la exhaustividad por solapamiento temporal.</li>
<li><b>Exportar CSV</b> / <b>Exportar EAF</b> guardan los intervalos detectados. El CSV tiene una columna <code>label</code>; en el EAF la etiqueta de cada evento es el valor de la anotación (si está vacía se usa el nombre del gesto de arriba, que también es el nombre de la capa).</li></ul>`,
    },
  },
};

const languages = ['en', 'ja', 'zh', 'ko', 'es'];

export function showHelp(dialog, topic, language) {
  const entry = topics[topic];
  if (!entry) return;
  const lang = languages.includes(language) ? language : 'en';
  dialog.querySelector('#helpTitle').textContent = entry.title[lang];
  // Static, trusted help text bundled with the app.
  dialog.querySelector('#helpBody').innerHTML = entry.body[lang];
  dialog.dataset.topic = topic;
  if (!dialog.open) dialog.showModal();
}
