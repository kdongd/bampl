/**
 * 앱 전체 색. 화면에서는 색 값을 직접 쓰지 않고 여기서 가져온다.
 * 브랜드 포인트 색이 정해지면 accent 한 줄만 바꾸면 된다.
 */
export const colors = {
  background: '#FFFFFF',
  panel: '#F5F4F3',
  /** 불러오는 동안 보이는 회색 뼈대 */
  skeleton: '#ECEAE8',
  ink: '#1C1C1C',
  muted: '#666361',
  line: '#DFDDDB',
  accent: '#1C1C1C',
  onAccent: '#FFFFFF',
  /** 검은 바탕 위 보조 글자 */
  onAccentMuted: 'rgba(255, 255, 255, 0.7)',
  /** 사진 위 작은 알약 (예: 1 / 3) 바탕 */
  onPhotoPill: 'rgba(255, 255, 255, 0.22)',
  /** 사진 위 흰 동그라미 버튼 (세이브) */
  onPhotoButton: 'rgba(255, 255, 255, 0.92)',
  /** 지도의 내 위치 (점 · 버튼) */
  myLocation: '#2F80ED',

  icon: '#222222',
  placeholder: '#BDBDBD',
  outline: '#DEDEDE',
  tabIcon: '#151515',
  tabLabel: '#6C6C6C',
  tabLabelActive: '#525252',
  tabActiveBackground: '#EFEEEC',
  /** 아래 탭을 꾹 눌렀을 때 떠오르는 물방울 (반투명 흰색 + 옅은 테두리) */
  tabDroplet: 'rgba(255, 255, 255, 0.72)',
  tabDropletEdge: 'rgba(0, 0, 0, 0.08)',
  shade: 'rgba(0, 0, 0, 0.35)',
  /** 입력 오류 · 실패 안내 글자 */
  danger: '#9A331C',
} as const;

/** 검색창 · 버튼 묶음 바탕에 아주 옅게 까는 세로 그라데이션 */
export const headerGradient = ['#FFFFFF', '#F8F8F9', '#FDFDFD', '#FFFFFF'] as const;

/** 사진 위 글자가 잘 보이게 사진 아래쪽을 어둡게 까는 그라데이션 */
export const photoShade = ['rgba(0, 0, 0, 0)', 'rgba(0, 0, 0, 0.78)'] as const;
