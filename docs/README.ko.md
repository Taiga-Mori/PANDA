# PANDA

**P**ose-based **A**nalysis for **N**onverbal Hand Gesture **D**etection and **A**nnotation

[English](../README.md) · [日本語](README.ja.md) · [简体中文](README.zh.md) · [Español](README.es.md)

PANDA는 동기화된 동영상을 보면서 손동작을 검출하고 구간을 내보내는 로컬 브라우저 앱입니다. 영어, 일본어, 중국어 간체, 한국어, 스페인어를 지원합니다.

## 실행

Python 3.10 이상과 FFmpeg를 설치한 뒤 실행합니다.

```bash
python -m pip install -r requirements.txt
python app.py
```

[http://127.0.0.1:8765](http://127.0.0.1:8765)를 엽니다. 서버에 있는 동영상을 목록에 표시하려면 `--videos /path/to/videos`를 사용합니다. 기본 모델 파일은 처음 사용할 때 내려받습니다.

## 사용 방법

1. 서버의 프로젝트 폴더를 선택합니다. 분석 결과는 `.gesture-cache/`에 저장됩니다. 동영상 내용, 모델, 분석 범위, 샘플링 속도가 같으면 다시 실행한 뒤에도 재사용합니다.
2. 동영상을 하나 이상 엽니다. 첫 번째 동영상이 시간과 소리의 기준이 됩니다. 나머지 동영상의 동기화 오프셋을 설정합니다. 신체 자세 또는 손가락 포함 모드를 선택한 뒤 분석하고, 각 영상에서 인물을 선택합니다.
3. 동영상 아래의 막대를 드래그해 모든 차트에서 같은 시간 범위를 강조합니다. 차트를 클릭하면 해당 시간으로 이동합니다. 임계값은 숫자로 입력하거나 황색 선을 드래그하여 설정합니다. 범위 조건은 두 경계를 모두 포함합니다.
4. 각 신호에 제스처, 자기 접촉 또는 기본 위치 라벨을 지정합니다. 신호별로 짧은 간격을 합칠 수 있으며, 같은 라벨의 조건은 AND 또는 OR로 결합합니다.
5. 결합 타임라인과 검출 비율, 빈도, 시간을 확인합니다. 참조 EAF의 계층과 라벨을 선택하면 시간 기준 정밀도와 재현율을 확인할 수 있습니다. 결과는 CSV 또는 ELAN EAF로 내보냅니다.

자세 분석에는 YOLO26n Pose와 ByteTrack을 사용하며 CUDA, Apple MPS, CPU 순으로 선택합니다. 손가락 모드에서는 MediaPipe Hand Landmarker로 손마다 21개 점을 찾고 위치, 속도, 펴짐, 굽힘, 엄지–검지 거리를 계산할 수 있습니다.

데이터 경로, 동기화 값과 Chiba3Party 평가 결과는 [영어 예제](../README.md#chiba3party-example)를 참조하세요.
