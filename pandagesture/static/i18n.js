// English source | Japanese | Simplified Chinese | Korean | Spanish
const messages = `
Language|言語|语言|언어|Idioma
Choose project folder|プロジェクトフォルダを選択|选择项目文件夹|프로젝트 폴더 선택|Elegir carpeta del proyecto
Choose where to save analysis results|解析結果の保存先を選択|选择分析结果保存位置|분석 결과를 저장할 위치 선택|Elegir dónde guardar los resultados
Exit|終了|退出|종료|Salir
Stop PANDA|PANDA を停止|停止 PANDA|PANDA 중지|Detener PANDA
Stop PANDA?|PANDA を終了しますか？|是否停止 PANDA？|PANDA를 종료할까요?|Detener PANDA?
PANDA stopped. You can close this tab.|PANDA を終了しました。このタブを閉じられます。|PANDA 已停止。可以关闭此标签页。|PANDA가 종료되었습니다. 이 탭을 닫아도 됩니다.|PANDA se ha detenido. Puedes cerrar esta pestaña.
Project folder|プロジェクトフォルダ|项目文件夹|프로젝트 폴더|Carpeta del proyecto
Close|閉じる|关闭|닫기|Cerrar
Choose a folder on the machine running this app. Analysis results are saved there.|アプリを実行しているマシン上のフォルダを選びます。解析結果はそこに保存されます。|请选择运行此应用的计算机上的文件夹。分析结果将保存到该文件夹。|앱을 실행하는 컴퓨터에서 폴더를 선택하세요. 분석 결과가 그곳에 저장됩니다.|Elige una carpeta del equipo que ejecuta la aplicación. Allí se guardan los resultados.
Folder path|フォルダのパス|文件夹路径|폴더 경로|Ruta de la carpeta
Go|移動|前往|이동|Ir
Use this folder|このフォルダを使う|使用此文件夹|이 폴더 사용|Usar esta carpeta
Parent folder|親フォルダ|上级文件夹|상위 폴더|Carpeta superior
Videos|動画|视频|동영상|Vídeos
Detections|検出結果|检测结果|검출 결과|Detecciones
Formula|式|公式|수식|Fórmula
Stop|中止|停止|중지|Detener
Stop the running analysis|実行中の解析を止める|停止正在运行的分析|실행 중인 분석 중지|Detener el análisis en curso
Stopped|中止しました|已停止|중지됨|Detenido
Analysis stopped.|解析を中止しました。|已停止分析。|분석을 중지했습니다.|Análisis detenido.
Finger analysis stopped.|指の解析を中止しました。人物を選び直すと再開します。|已停止手指分析。重新选择人物即可继续。|손가락 분석을 중지했습니다. 인물을 다시 선택하면 재개합니다.|Análisis de dedos detenido. Elige la persona otra vez para reanudarlo.
Pose model|姿勢推定モデル|姿态模型|자세 모델|Modelo de postura
Nano — fastest|Nano — 最速|Nano — 最快|Nano — 가장 빠름|Nano — el más rápido
Small — fast|Small — 速い|Small — 快|Small — 빠름|Small — rápido
Medium — balanced|Medium — 速さと精度のバランス|Medium — 速度与精度均衡|Medium — 속도와 정확도 균형|Medium — equilibrado
Large — accurate|Large — 高精度|Large — 高精度|Large — 정확함|Large — preciso
X-Large — most accurate, slowest|X-Large — 最高精度・最も遅い|X-Large — 最精确、最慢|X-Large — 가장 정확·가장 느림|X-Large — el más preciso y el más lento
Speed|速さ|速度|속도|Velocidad
Accuracy|精度|精度|정확도|Precisión
Fingers|指の解析|手指分析|손가락 분석|Dedos
Fingers ready · {name} #{id}|指の解析が完了 · {name} #{id}|手指分析完成 · {name} #{id}|손가락 분석 완료 · {name} #{id}|Dedos listos · {name} #{id}
Clear formula|式をクリア|清除公式|수식 지우기|Borrar fórmula
Set the time range and model, then analyze pose|解析範囲とモデルを決めて姿勢を解析|设置时间范围和模型后分析姿态|시간 범위와 모델을 정하고 자세 분석|Fija el rango y el modelo y analiza la postura
Person tracking, keypoint confidence and gap filling|人物の追跡、キーポイントの信頼度、欠損の補完|人物跟踪、关键点置信度和缺失补全|인물 추적, 키포인트 신뢰도, 결측 보간|Seguimiento de personas, confianza de puntos y relleno de huecos
Add video files|動画ファイルを追加|添加视频文件|동영상 파일 추가|Añadir archivos de vídeo
Zoom in on the area the selected person moves in|選択中の人物が動く範囲を拡大|放大所选人物的活动范围|선택한 인물이 움직이는 범위를 확대|Ampliar la zona por la que se mueve la persona elegida
Compare with annotations from an ELAN (EAF) file|ELAN（EAF）の注釈と比較|与 ELAN（EAF）标注比较|ELAN(EAF) 주석과 비교|Comparar con anotaciones de un archivo ELAN (EAF)
Save the detected events as CSV|検出したイベントを CSV で保存|将检测到的事件保存为 CSV|검출된 이벤트를 CSV로 저장|Guardar los eventos detectados como CSV
Save the detected events as an ELAN (EAF) file|検出したイベントを ELAN（EAF）で保存|将检测到的事件保存为 ELAN（EAF）文件|검출된 이벤트를 ELAN(EAF) 파일로 저장|Guardar los eventos detectados como archivo ELAN (EAF)
Remove all pieces from the formula|式のピースをすべて外す|移除公式中的所有拼块|수식의 조각을 모두 빼기|Quitar todas las piezas de la fórmula
AND: both sides must pass|AND：両方を満たすとき|AND：两边都满足|AND: 양쪽을 모두 만족|AND: deben cumplirse ambos lados
OR: either side passes|OR：どちらかを満たすとき|OR：任一边满足|OR: 어느 한쪽을 만족|OR: basta con un lado
Start a group|グループの始まり|分组开始|그룹 시작|Abrir grupo
End a group|グループの終わり|分组结束|그룹 끝|Cerrar grupo
Drop events shorter than this|これより短いイベントは除外|丢弃短于此值的事件|이보다 짧은 이벤트는 제외|Descartar eventos más cortos que esto
Merge events separated by a shorter gap|これより短い間隔で分かれたイベントをまとめる|合并间隔短于此值的事件|이보다 짧은 간격으로 나뉜 이벤트를 합치기|Unir eventos separados por un hueco más corto
Reset the zoom of all plots|すべてのグラフの拡大をリセット|重置所有图表的缩放|모든 그래프의 확대를 초기화|Restablecer el zoom de todos los gráficos
Choose keypoints and a metric to add a signal|キーポイントと指標の種類を選んで追加|选择关键点和指标类型来添加|키포인트와 지표를 골라 신호 추가|Elige puntos clave y una métrica para añadir una señal
Suggest signals that differ inside the selected time range|選択した時間範囲で差が出る指標を提案|推荐在所选时间范围内有差异的指标|선택한 시간 범위에서 차이가 나는 신호를 제안|Sugerir señales que cambian dentro del rango seleccionado
Load signals and thresholds from a JSON file|JSON ファイルから指標と閾値を読み込む|从 JSON 文件加载指标和阈值|JSON 파일에서 신호와 임계값 불러오기|Cargar señales y umbrales desde un archivo JSON
Save signals, thresholds and settings as JSON|指標・閾値・設定を JSON で保存|将指标、阈值和设置保存为 JSON|신호, 임계값, 설정을 JSON으로 저장|Guardar señales, umbrales y ajustes como JSON
Double-click the plot above the line for at or above, below it for at or below|グラフの線より上をダブルクリックで「以上」、下で「以下」|在图中线的上方双击为“不低于”，下方为“不高于”|그래프에서 선 위를 더블클릭하면 ‘이상’, 아래는 ‘이하’|Doble clic encima de la línea para «mayor o igual», debajo para «menor o igual»
Bridge short gaps in this signal before combining|組み合わせる前に、この指標の短い途切れをつなぐ|组合前合并该指标的短间隔|조합 전에 이 신호의 짧은 끊김을 잇기|Unir pausas cortas de esta señal antes de combinar
Jump to this event|このイベントへ移動|跳到此事件|이 이벤트로 이동|Ir a este evento
Label for this event (exported to CSV and EAF)|このイベントのラベル（CSV と EAF に出力）|此事件的标签（导出到 CSV 和 EAF）|이 이벤트의 라벨 (CSV와 EAF로 출력)|Etiqueta de este evento (se exporta a CSV y EAF)
Analyze pose…|姿勢を解析…|分析姿态…|자세 분석…|Analizar postura…
Reference EAF…|参照 EAF…|参考 EAF…|참조 EAF…|EAF de referencia…
Reference EAF|参照 EAF|参考 EAF|참조 EAF|EAF de referencia
Resize|サイズ変更|调整大小|크기 조정|Cambiar tamaño
Drag to resize · double-click to reset|ドラッグでサイズ変更 · ダブルクリックで元に戻す|拖动调整大小 · 双击恢复|드래그해 크기 조정 · 더블클릭으로 초기화|Arrastra para cambiar el tamaño · doble clic para restablecer
Gesture label|ジェスチャーのラベル|手势标签|제스처 라벨|Etiqueta del gesto
Formula pieces|式のピース|公式拼块|수식 조각|Piezas de la fórmula
Clear|クリア|清除|지우기|Borrar
Drag pieces here|ここにピースをドラッグ|将拼块拖到这里|여기로 조각을 끌어 오세요|Arrastra piezas aquí
A signal or ( is needed here|ここには指標の番号か ( が必要です|此处需要指标编号或 (|여기에는 신호 번호나 ( 가 필요합니다|Aquí falta una señal o (
AND or OR is needed here|ここには AND か OR が必要です|此处需要 AND 或 OR|여기에는 AND 또는 OR 가 필요합니다|Aquí falta AND u OR
This ( is not closed|この ( が閉じられていません|这个 ( 没有闭合|이 ( 가 닫히지 않았습니다|Este ( no está cerrado
This ) has no matching (|この ) に対応する ( がありません|这个 ) 没有对应的 (|이 ) 에 맞는 ( 가 없습니다|Este ) no tiene su (
This signal was removed|この指標は削除されています|该指标已被删除|이 신호는 삭제되었습니다|Esta señal se eliminó
Gesture|ジェスチャー|手势|제스처|Gesto
Help|ヘルプ|帮助|도움말|Ayuda
Gesture detections and reference timeline|ジェスチャー検出と参照のタイムライン|手势检测与参考时间轴|제스처 검출과 참조 타임라인|Detecciones del gesto y línea de referencia
Local video library|サーバー上の動画|本地视频库|로컬 동영상 목록|Biblioteca local de vídeos
Add|追加|添加|추가|Añadir
Open videos|動画を開く|打开视频|동영상 열기|Abrir vídeos
Open one or more videos to begin.|動画を1本以上開いてください。|请打开一个或多个视频。|동영상을 하나 이상 열어 주세요.|Abre uno o más vídeos para comenzar.
Play|再生|播放|재생|Reproducir
Pause|一時停止|暂停|일시 정지|Pausar
Play range|範囲再生|播放选定范围|구간 재생|Reproducir intervalo
Pause range|範囲を一時停止|暂停选定范围|구간 일시 정지|Pausar intervalo
Previous event|前のイベント|上一个事件|이전 이벤트|Evento anterior
Next event|次のイベント|下一个事件|다음 이벤트|Evento siguiente
Play event|イベントを再生|播放事件|이벤트 재생|Reproducir evento
Pause event|イベントを一時停止|暂停事件|이벤트 일시 정지|Pausar evento
Previous frame|1コマ戻る|上一帧|이전 프레임|Fotograma anterior
Next frame|1コマ進む|下一帧|다음 프레임|Fotograma siguiente
Play or pause (Space)|再生／一時停止（Space）|播放/暂停（空格键）|재생/일시 정지 (Space)|Reproducir o pausar (Espacio)
Play selected range (Command/Ctrl + Space)|選択範囲を再生（Command/Ctrl + Space）|播放选定范围（Command/Ctrl + 空格键）|선택 구간 재생 (Command/Ctrl + Space)|Reproducir intervalo (Command/Ctrl + Espacio)
Previous frame (Left arrow)|1コマ戻る（左矢印）|上一帧（左方向键）|이전 프레임 (왼쪽 화살표)|Fotograma anterior (Flecha izquierda)
Next frame (Right arrow)|1コマ進む（右矢印）|下一帧（右方向键）|다음 프레임 (오른쪽 화살표)|Fotograma siguiente (Flecha derecha)
Playback position|再生位置|播放位置|재생 위치|Posición de reproducción
Clear range|範囲を解除|清除范围|범위 지우기|Borrar intervalo
Clear range (Delete)|範囲を解除（Delete）|清除范围（Delete）|범위 지우기 (Delete)|Borrar intervalo (Suprimir)
Start (s)|開始（秒）|开始（秒）|시작 (초)|Inicio (s)
End (s)|終了（秒）|结束（秒）|종료 (초)|Fin (s)
Video end|動画末尾|视频结束|동영상 끝|Fin del vídeo
Samples/s|サンプル／秒|采样点/秒|샘플/초|Muestras/s
Model|モデル|模型|모델|Modelo
Body pose|身体姿勢|身体姿态|신체 자세|Postura corporal
Body + fingers|身体と指|身体与手指|신체와 손가락|Cuerpo y dedos
Analyze pose|姿勢を解析|分析姿态|자세 분석|Analizar postura
Signals|信号|信号|신호|Señales
Zoom in|拡大|放大|확대|Ampliar
Zoom out|縮小|缩小|축소|Reducir
Full view|全体表示|完整视图|전체 보기|Vista completa
Add signal|指標を追加|添加指标|신호 추가|Añadir señal
Load settings|設定を読み込む|加载设置|설정 불러오기|Cargar ajustes
Export settings|設定を書き出す|导出设置|설정 내보내기|Exportar ajustes
Click to seek. Drag to pan. Drag an amber line to set its threshold. Pinch horizontally to zoom time, vertically to zoom values, diagonally for both (trackpad: Shift = time only, Option = values only).|クリックで再生位置を移動、ドラッグで表示範囲を移動。黄色の線をドラッグして閾値を設定。横方向のピンチで時間軸、縦方向で値の軸、斜めで両軸を拡大・縮小（トラックパッド: Shiftで時間軸のみ、Optionで値の軸のみ）。|点击跳转播放位置，拖动平移视图。拖动琥珀色线设定阈值。横向捏合缩放时间轴，纵向缩放数值轴，斜向同时缩放两轴（触控板：Shift 仅时间轴，Option 仅数值轴）。|클릭하여 재생 위치를 이동하고, 드래그로 화면을 옮기고, 황색 선을 드래그하여 임계값을 설정하세요. 가로로 핀치하면 시간축, 세로로 핀치하면 값 축, 대각선이면 두 축을 확대·축소합니다(트랙패드: Shift는 시간축만, Option은 값 축만).|Haz clic para saltar. Arrastra el gráfico para desplazarlo. Arrastra la línea ámbar para ajustar el umbral. Pellizca en horizontal para el tiempo, en vertical para los valores y en diagonal para ambos (trackpad: Mayús = solo tiempo, Opción = solo valores).
Drop a signal settings JSON anywhere to reuse metrics and thresholds.|指標設定JSONを画面にドロップすると、指標と閾値を再利用できます。|将信号设置 JSON 拖到页面任意位置即可复用指标和阈值。|신호 설정 JSON을 화면에 놓으면 지표와 임계값을 재사용할 수 있습니다.|Suelta un JSON de ajustes de señales para reutilizar métricas y umbrales.
Drop signal settings JSON to load|指標設定JSONをドロップして読み込む|拖放信号设置 JSON 以加载|신호 설정 JSON을 놓아 불러오기|Suelta el JSON de ajustes para cargarlo
Target gesture detections|対象ジェスチャーの検出|目标手势检测|대상 제스처 검출|Detecciones del gesto objetivo
Export CSV|CSV を出力|导出 CSV|CSV 내보내기|Exportar CSV
Export EAF|EAF を出力|导出 EAF|EAF 내보내기|Exportar EAF
Match signals|指標の組み合わせ|指标匹配|신호 조건|Combinar señales
Any signal (OR)|いずれかの指標（OR）|任意指标（OR）|하나 이상 (OR)|Cualquier señal (OR)
All signals (AND)|すべての指標（AND）|所有指标（AND）|모든 신호 (AND)|Todas las señales (AND)
Min. duration (s)|最小継続（秒）|最短时长（秒）|최소 지속 시간 (초)|Duración mínima (s)
Join gaps up to (s)|結合する間隔の上限（秒）|最大合并间隔（秒）|합칠 최대 간격 (초)|Unir pausas de hasta (s)
Target gesture detections and reference timeline|対象ジェスチャー検出と参照のタイムライン|目标手势检测与参考时间轴|대상 제스처 검출 및 참조 타임라인|Cronología del gesto objetivo y referencia
Target gesture|対象ジェスチャー|目标手势|대상 제스처|Gesto objetivo
Reference|参照|参考|참조|Referencia
Detect|検出|检测|검출|Detec.
Ref|参照|参考|참조|Ref.
Open reference EAF|参照 EAF を開く|打开参考 EAF|참조 EAF 열기|Abrir EAF de referencia
Reference tier|参照ティア|参考层|참조 계층|Nivel de referencia
Choose a tier|ティアを選択|选择层|계층 선택|Elegir un nivel
Reference label|参照ラベル|参考标签|참조 라벨|Etiqueta de referencia
All labels|すべてのラベル|所有标签|모든 라벨|Todas las etiquetas
Offset (s)|補正（秒）|偏移（秒）|오프셋 (초)|Desfase (s)
Time detected|検出時間の割合|检测时间占比|검출 시간 비율|Proporción detectada
Events/min|件／分|事件/分钟|건/분|Eventos/min
Count|件数|数量|건수|Cantidad
Events|イベント|事件|이벤트|Eventos
Detected time|検出時間|检测时长|검출 시간|Tiempo detectado
Stats appear after analysis.|解析後に統計が表示されます。|分析后显示统计信息。|분석 후 통계가 표시됩니다.|Las estadísticas aparecen tras el análisis.
Stats appear in the analyzed time range.|解析済み範囲の統計が表示されます。|统计仅显示已分析时段。|분석된 시간 범위의 통계를 표시합니다.|Las estadísticas se muestran en el intervalo analizado.
Stats for visible analyzed time · {range}|表示・解析範囲の統計 · {range}|可见分析时段统计 · {range}|화면에 보이는 분석 구간의 통계 · {range}|Estadísticas del intervalo analizado visible · {range}
Time overlap · Precision {precision} · Recall {recall}|時間の重なり · 適合率 {precision} · 再現率 {recall}|时间重叠 · 精确率 {precision} · 召回率 {recall}|시간 겹침 · 정밀도 {precision} · 재현율 {recall}|Solapamiento temporal · Precisión {precision} · Sensibilidad {recall}
Detected intervals|検出区間|检测区间|검출 구간|Intervalos detectados
Remove|削除|移除|제거|Quitar
Select a person|対象人物を選択|选择人物|인물 선택|Seleccionar persona
Person|対象人物|人物|인물|Persona
Choose a person|人物を選択|选择人物|인물 선택|Elegir persona
Person #{id} ({count} samples)|人物 #{id}（{count} サンプル）|人物 #{id}（{count} 个样本）|인물 #{id} (샘플 {count}개)|Persona #{id} ({count} muestras)
Possible ID switches: {count}|ID入れ替わりの疑い: {count}件|疑似 ID 切换：{count} 处|ID 전환 의심: {count}건|Posibles cambios de ID: {count}
No sudden jumps or size changes|急な移動・サイズ変化なし|未发现突然移动或尺寸变化|급격한 이동·크기 변화 없음|Sin saltos ni cambios bruscos de tamaño
Previous possible ID switch|前のID入れ替わりの疑い|上一个疑似 ID 切换|이전 ID 전환 의심|Posible cambio de ID anterior
Next possible ID switch|次のID入れ替わりの疑い|下一个疑似 ID 切换|다음 ID 전환 의심|Siguiente posible cambio de ID
Possible ID switch at {time} · {reason}|{time} にID入れ替わりの疑い · {reason}|{time} 疑似 ID 切换 · {reason}|{time} ID 전환 의심 · {reason}|Posible cambio de ID en {time} · {reason}
sudden torso movement|胴体の急な移動|躯干突然移动|몸통의 급격한 이동|movimiento brusco del torso
sudden box size change|枠サイズの急変|框尺寸突变|박스 크기 급변|cambio brusco del tamaño del recuadro
ID switch?|ID入替?|ID 切换?|ID 전환?|¿Cambio de ID?
Sync offset (s)|同期補正（秒）|同步偏移（秒）|동기화 오프셋 (초)|Desfase de sincronía (s)
Click a person box after analysis|解析後に人物の枠をクリック|分析后点击人物框|분석 후 인물 상자를 클릭하세요.|Haz clic en el recuadro tras el análisis.
Cannot play this file. Try an H.264 MP4.|再生できません。H.264 の MP4 をお試しください。|无法播放该文件。请使用 H.264 MP4。|재생할 수 없습니다. H.264 MP4를 사용해 보세요.|No se puede reproducir. Prueba con un MP4 H.264.
Check the time range and sample rate.|解析範囲とサンプル頻度を確認してください。|请检查时间范围和采样频率。|시간 범위와 샘플링 속도를 확인하세요.|Revisa el intervalo y la frecuencia de muestreo.
No person tracks in this range.|この範囲に追跡された人物がいません。|此范围内没有人物轨迹。|이 범위에 추적된 인물이 없습니다.|No hay personas rastreadas en este intervalo.
Select a person · pose {device}|人物を選択 · 姿勢 {device}|选择人物 · 姿态 {device}|인물 선택 · 자세 {device}|Elige una persona · postura {device}
Hands {device}|手 {device}|手部 {device}|손 {device}|Manos {device}
{count} video analyses failed.|{count} 件の動画解析に失敗しました。|{count} 个视频分析失败。|동영상 {count}개 분석 실패.|Falló el análisis de {count} vídeos.
Analysis complete|解析完了|分析完成|분석 완료|Análisis completado
{count} loaded from project cache|{count} 件をプロジェクトから読み込み|从项目缓存加载了 {count} 项|프로젝트 캐시에서 {count}개 불러옴|{count} cargados de la caché del proyecto
{count} body analyses reused|身体姿勢の結果 {count} 件を再利用|复用了 {count} 项身体分析|신체 분석 {count}개 재사용|{count} análisis corporales reutilizados
Queued|待機中|排队中|대기 중|En cola
Pose|姿勢|姿态|자세|Postura
Tracking|人物IDの再判定|重新判定人物 ID|인물 ID 재판정|Reasignación de ID
Person #{id}: not detected in {missing} of samples · {filled} samples filled · {removed} of body keypoints missing or below confidence · {switches} possible ID switches|人物 #{id}: 未検出 {missing} · 補完 {filled} サンプル · 欠損・低信頼度の体のキーポイント {removed} · ID入れ替わりの疑い {switches} 件|人物 #{id}：未检测 {missing} · 补全 {filled} 个样本 · 缺失或低置信度的身体关键点 {removed} · 疑似 ID 切换 {switches} 处|인물 #{id}: 미검출 {missing} · 보간 {filled}개 샘플 · 결측·저신뢰 몸 키포인트 {removed} · ID 전환 의심 {switches}건|Persona #{id}: no detectada en {missing} de muestras · {filled} rellenadas · {removed} de puntos del cuerpo ausentes o con baja confianza · {switches} posibles cambios de ID
Reprocessed {count} videos · the selected person was matched to the new person numbers|{count} 本の動画を再処理しました · 選択中の人物は新しい人物番号に合わせて選び直しました|已重新处理 {count} 个视频 · 已按新的人物编号重新匹配所选人物|동영상 {count}개를 재처리했습니다 · 선택한 인물을 새 인물 번호에 맞춰 다시 선택했습니다|{count} vídeos reprocesados · la persona elegida se ha emparejado con los nuevos números
Processing settings|処理設定|处理设置|처리 설정|Ajustes de procesamiento
Person ID post-processing|人物IDの後処理|人物 ID 后处理|인물 ID 후처리|Posprocesado de ID de personas
Applied with Reprocess. Saved pose results are reused, so pose estimation is not rerun.|「再処理」で反映します。保存済みの姿勢推定結果を使うため、姿勢推定はやり直しません。|点击“重新处理”后生效。复用已保存的姿态结果，不会重新进行姿态估计。|'재처리'로 반영됩니다. 저장된 자세 추정 결과를 사용하므로 자세 추정은 다시 실행하지 않습니다.|Se aplica con Reprocesar. Se reutilizan los resultados de pose guardados, sin volver a estimar la pose.
Max speed (box diagonals/s)|移動速度の上限（枠の対角線/秒）|最大速度（框对角线/秒）|최대 속도 (박스 대각선/초)|Velocidad máxima (diagonales/s)
Allowed jitter (box diagonals)|許容する揺れ（枠の対角線）|允许抖动（框对角线）|허용 흔들림 (박스 대각선)|Temblor permitido (diagonales)
Max box area change (×)|枠面積の変化の上限（倍）|框面积变化上限（倍）|박스 면적 변화 상한 (배)|Cambio máximo de área (×)
Max time a person can be lost (s)|見失っても同一人物とする時間（秒）|丢失后仍视为同一人物的时间（秒）|놓쳐도 같은 인물로 볼 시간 (초)|Tiempo máximo perdido (s)
Keypoints|キーポイント|关键点|키포인트|Puntos clave
Applied to signals immediately.|指標にすぐ反映します。|立即应用到指标。|지표에 바로 반영됩니다.|Se aplica de inmediato a las señales.
Min keypoint confidence|キーポイント信頼度の閾値|关键点置信度阈值|키포인트 신뢰도 임계값|Confianza mínima del punto
Fill gaps up to (s)|補完する欠損の最大長（秒）|补全缺失的最大时长（秒）|보간할 결측 최대 길이 (초)|Rellenar huecos de hasta (s)
Restore defaults|既定値に戻す|恢复默认值|기본값으로|Restablecer valores
Reprocess|再処理|重新处理|재처리|Reprocesar
{people} person IDs · {repairs} ID repairs|人物ID {people} 個 · ID修正 {repairs} 件|人物 ID {people} 个 · ID 修正 {repairs} 处|인물 ID {people}개 · ID 수정 {repairs}건|{people} ID de personas · {repairs} ID corregidos
Tracking settings changed · press Reprocess to apply|後処理の設定が変更されています · 「再処理」で反映|后处理设置已更改 · 点击“重新处理”生效|후처리 설정이 변경됨 · '재처리'로 반영|Ajustes cambiados · pulsa Reprocesar para aplicarlos
Analyze a video to see the processing results.|動画を解析すると処理結果が表示されます。|分析视频后将显示处理结果。|동영상을 분석하면 처리 결과가 표시됩니다.|Analiza un vídeo para ver los resultados.
Hands|手|手部|손|Manos
Video|動画|视频|동영상|Vídeo
Joint|部位|部位|관절|Articulación
Metric|指標|指标|측정값|Métrica
Pass when|通過条件|通过条件|통과 조건|Aceptar cuando
At or above|以上|大于或等于|이상|Igual o superior
At or below|以下|小于或等于|이하|Igual o inferior
Between (two lines)|範囲内（2本線）|范围内（两条线）|범위 내 (두 선)|Entre dos límites
Threshold|閾値|阈值|임계값|Umbral
Lower bound|下限|下限|하한|Límite inferior
Upper bound|上限|上限|상한|Límite superior
Join gaps (s)|短い間隔を結合（秒）|合并短间隔（秒）|짧은 간격 합치기 (초)|Unir pausas (s)
Remove signal|指標を削除|移除指标|신호 제거|Quitar señal
Remove video|動画を削除|移除视频|동영상 제거|Quitar vídeo
Close-up|クローズアップ|特写|클로즈업|Primer plano
Drag to reorder (Option+↑/↓)|ドラッグで並べ替え（Option+↑/↓）|拖动以调整顺序（Option+↑/↓）|드래그해 순서 변경 (Option+↑/↓)|Arrastra para reordenar (Opción+↑/↓)
Choose a video|動画を選択|选择视频|동영상 선택|Elegir vídeo
No detected events|検出区間がありません|没有检测事件|검출된 이벤트 없음|No hay eventos detectados
No valid samples here|この範囲に有効なサンプルがありません|此范围内没有有效样本|이 범위에 유효한 샘플이 없습니다.|No hay muestras válidas aquí
Analyze a video and choose a person|動画を解析して人物を選択|分析视频并选择人物|동영상을 분석하고 인물을 선택하세요.|Analiza un vídeo y elige una persona
Importing {name}…|{name} を読み込み中…|正在导入 {name}…|{name} 가져오는 중…|Importando {name}…
Choose a time range, then analyze pose.|時間範囲を決めて姿勢を解析してください。|选择时间范围后分析姿态。|시간 범위를 선택한 뒤 자세를 분석하세요.|Elige un intervalo y analiza la postura.
Choose a video to begin.|動画を選択してください。|请选择视频。|동영상을 선택하세요.|Elige un vídeo para comenzar.
Could not read this EAF file.|EAF を読み込めません。|无法读取此 EAF 文件。|이 EAF 파일을 읽을 수 없습니다.|No se pudo leer este archivo EAF.
Could not read this signal settings JSON.|この指標設定JSONを読み込めません。|无法读取此信号设置 JSON。|이 신호 설정 JSON을 읽을 수 없습니다.|No se pudo leer este JSON de ajustes de señales.
Choose one PANDA signal settings JSON file.|PANDAの指標設定JSONを1ファイル選んでください。|请选择一个 PANDA 信号设置 JSON 文件。|PANDA 신호 설정 JSON 파일 하나를 선택하세요.|Elige un archivo JSON de ajustes de señales de PANDA.
Loaded {count} signals from {name}.|{name} から指標を {count} 件読み込みました。|已从 {name} 加载 {count} 个信号。|{name}에서 신호 {count}개를 불러왔습니다.|Se cargaron {count} señales desde {name}.
Choose a supported video (up to 20 GB).|対応する動画形式を選んでください（最大 20 GB）。|请选择支持的视频（最多 20 GB）。|지원되는 동영상을 선택하세요 (최대 20 GB).|Elige un vídeo compatible de hasta 20 GB.
Video upload interrupted.|動画の転送が中断されました。|视频上传已中断。|동영상 업로드가 중단되었습니다.|Se interrumpió la carga del vídeo.
Choose an existing project folder.|既存のプロジェクトフォルダを選択してください。|请选择现有项目文件夹。|기존 프로젝트 폴더를 선택하세요.|Elige una carpeta de proyecto existente.
Could not read video metadata.|動画情報を読み込めません。|无法读取视频元数据。|동영상 정보를 읽을 수 없습니다.|No se pudieron leer los datos del vídeo.
The analysis range is outside the video.|解析範囲が動画の外にあります。|分析范围超出视频范围。|분석 범위가 동영상 범위를 벗어났습니다.|El intervalo de análisis queda fuera del vídeo.
No frames in this range.|この範囲にフレームがありません。|此范围内没有视频帧。|이 범위에 프레임이 없습니다.|No hay fotogramas en este intervalo.
Install FFmpeg and make it available on PATH.|FFmpeg をインストールし、PATH に追加してください。|请安装 FFmpeg 并将其加入 PATH。|FFmpeg를 설치하고 PATH에 추가하세요.|Instala FFmpeg y añádelo a la variable PATH.
Left|左|左|왼쪽|Izq.
Right|右|右|오른쪽|Der.
Left shoulder|左肩|左肩|왼쪽 어깨|Hombro izquierdo
Right shoulder|右肩|右肩|오른쪽 어깨|Hombro derecho
Left elbow|左肘|左肘|왼쪽 팔꿈치|Codo izquierdo
Right elbow|右肘|右肘|오른쪽 팔꿈치|Codo derecho
Left wrist|左手首|左腕|왼쪽 손목|Muñeca izquierda
Right wrist|右手首|右腕|오른쪽 손목|Muñeca derecha
Nose|鼻|鼻|코|Nariz
Hand wrist|手モデルの手首|手部腕点|손 모델 손목|Muñeca del modelo de mano
Thumb base|親指付け根|拇指根部|엄지 밑동|Base del pulgar
Thumb MCP|親指 MCP|拇指 MCP|엄지 MCP|Pulgar MCP
Thumb IP|親指 IP|拇指 IP|엄지 IP|Pulgar IP
Thumb tip|親指先端|拇指尖|엄지 끝|Punta del pulgar
Index|人差し指|食指|검지|Índice
Middle|中指|中指|중지|Medio
Ring|薬指|无名指|약지|Anular
Pinky|小指|小指|새끼손가락|Meñique
tip|先端|指尖|끝|punta
X (frame fraction)|X（画面比）|X（画面比例）|X (화면 비율)|X (fracción del cuadro)
Y (frame fraction)|Y（画面比）|Y（画面比例）|Y (화면 비율)|Y (fracción del cuadro)
Body-relative X|X（身体基準）|身体相对 X|신체 기준 X|X relativo al cuerpo
Body-relative height|高さ（身体基準）|身体相对高度|신체 기준 높이|Altura relativa al cuerpo
Distance (px)|移動量（px）|位移（px）|이동 거리 (px)|Distancia (px)
X velocity (px/s)|X 速度（px/s）|X 速度（px/s）|X 속도 (px/s)|Velocidad X (px/s)
Y velocity (px/s)|Y 速度（px/s）|Y 速度（px/s）|Y 속도 (px/s)|Velocidad Y (px/s)
Speed (px/s)|速さ（px/s）|速率（px/s）|이동 속력 (px/s)|Rapidez (px/s)
Body-relative speed (shoulder widths/s)|身体基準の速さ（肩幅／秒）|身体相对速率（肩宽/秒）|신체 기준 속력 (어깨너비/초)|Rapidez relativa (anchos de hombros/s)
Distance to nose (shoulder widths)|鼻までの距離（肩幅）|到鼻子的距离（肩宽）|코까지의 거리 (어깨너비)|Distancia a la nariz (anchos de hombros)
Pose keypoint confidence|姿勢点の信頼度|姿态点置信度|자세 키포인트 신뢰도|Confianza del punto corporal
Hand openness (palm lengths)|手の開き（手のひら長）|手部张开度（掌长）|손 펼침 (손바닥 길이)|Apertura de la mano (largos de palma)
Thumb–index distance (palm lengths)|親指と人差し指の距離（手のひら長）|拇指与食指的距离（掌长）|엄지–검지 거리 (손바닥 길이)|Distancia pulgar–índice (largos de palma)
Finger extension (palm lengths)|指の伸び（手のひら長）|手指伸展（掌长）|손가락 펴짐 (손바닥 길이)|Extensión del dedo (largos de palma)
Finger bend (degrees)|指の曲がり（度）|手指弯曲（度）|손가락 굽힘 (도)|Flexión del dedo (grados)
e.g. right_gesture|例：right_gesture|例如 right_gesture|예: right_gesture|p. ej. right_gesture
Choose keypoints|キーポイントを選択|选择关键点|키포인트 선택|Elegir puntos clave
Choose keypoints to add your first signal.|キーポイントを選んで指標を追加してください。|选择关键点以添加第一个指标。|키포인트를 선택하여 첫 신호를 추가하세요.|Elige puntos clave para añadir la primera señal.
Click one point or drag between two points.|1点をクリックするか、2点間をドラッグします。|点击一个点，或在两点之间拖动。|한 점을 클릭하거나 두 점 사이를 드래그하세요.|Haz clic en un punto o arrastra entre dos puntos.
Second point|2つ目の点|第二个点|두 번째 점|Segundo punto
Choose a point|点を選択|选择一个点|점 선택|Elegir un punto
One point|1点のみ|仅一个点|한 점|Un punto
Body|身体|身体|신체|Cuerpo
Left hand|左手|左手|왼손|Mano izquierda
Right hand|右手|右手|오른손|Mano derecha
Auto|自動|自动|자동|Auto
Use in detection|検出に使う|用于检测|검출에 사용|Usar para detectar
Added {count} signal suggestions.|指標候補を{count}件追加しました。|已添加 {count} 个候选指标。|신호 후보 {count}개를 추가했습니다.|Se añadieron {count} sugerencias.
No new signals with enough contrast and samples.|十分な変化とサンプル数のある新しい指標はありません。|没有变化明显且样本充足的新指标。|차이가 뚜렷하고 샘플이 충분한 새 신호가 없습니다.|No hay señales nuevas con suficiente contraste y muestras.
Formula set from the suggestion.|提案された組み合わせを式に設定しました。|已将建议的组合设为公式。|제안된 조합을 수식으로 설정했습니다.|Se estableció la fórmula sugerida.
Suggested formula added with OR.|提案された組み合わせを既存の式に OR で追加しました。|已用 OR 将建议的组合加入现有公式。|제안된 조합을 기존 수식에 OR로 추가했습니다.|Se añadió la fórmula sugerida con OR.
{count} ranges|{count} 区間|{count} 个区间|{count}개 구간|{count} intervalos
Drag to highlight a time range. Shift+drag adds another.|ドラッグで区間を選択。Shift+ドラッグで区間を追加。|拖动以选择时间区间。按住 Shift 拖动可添加区间。|드래그하여 구간을 선택합니다. Shift+드래그로 구간을 추가합니다.|Arrastra para marcar un intervalo. Mayús+arrastrar añade otro.
Distance between points (px)|2点間の距離（px）|两点间距离（px）|두 점 사이 거리 (px)|Distancia entre puntos (px)
Distance between points (shoulder widths)|2点間の距離（肩幅）|两点间距离（肩宽）|두 점 사이 거리 (어깨너비)|Distancia entre puntos (anchos de hombros)
Horizontal separation (px)|2点間の横方向差（px）|水平间距（px）|가로 차이 (px)|Separación horizontal (px)
Vertical separation (px)|2点間の縦方向差（px）|垂直间距（px）|세로 차이 (px)|Separación vertical (px)
`.trim().split('\n');
const dictionary = new Map(messages.map(line => {
  const [source, ...translations] = line.split('|');
  return [source, translations];
}));
const languages = ['ja', 'zh', 'ko', 'es'];
let language = localStorage.getItem('panda-language') || 'en';
if (!languages.includes(language)) language = 'en';
const sources = new WeakMap();
const text = node => node.nodeValue?.trim();

export const getLanguage = () => language;

export function tr(source, parameters = {}) {
  const translated = dictionary.get(source)?.[languages.indexOf(language)] || source;
  return translated.replace(/\{(\w+)\}/g, (token, name) => parameters[name] ?? token);
}

export function jointLabel(source) {
  if (dictionary.has(source)) return tr(source);
  const [side, ...parts] = source.split(' ');
  const rest = parts.join(' ');
  if (dictionary.has(rest)) return tr(side) + ' ' + tr(rest);
  return [tr(side), ...parts.map(part => tr(part))].join(' ');
}

export function localize(root) {
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
  let node;
  while ((node = walker.nextNode())) {
    const current = text(node);
    const source = sources.get(node) || current;
    if (!dictionary.has(source)) continue;
    sources.set(node, source);
    node.nodeValue = node.nodeValue.replace(current, tr(source));
  }
  for (const element of root.querySelectorAll('[aria-label],[placeholder],[title]')) {
    const stored = sources.get(element) || {};
    for (const attribute of ['aria-label', 'placeholder', 'title']) {
      const source = stored[attribute] || element.getAttribute(attribute);
      if (!dictionary.has(source)) continue;
      stored[attribute] = source;
      element.setAttribute(attribute, tr(source));
    }
    sources.set(element, stored);
  }
}

export function setLanguage(value) {
  language = languages.includes(value) ? value : 'en';
  document.documentElement.lang = language === 'zh' ? 'zh-Hans' : language;
  localStorage.setItem('panda-language', language);
  localize(document.body);
}
