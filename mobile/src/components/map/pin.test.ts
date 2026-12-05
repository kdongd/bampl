import { distanceMeters, isNearSeoul, nextRotation, pinHtml, SEOUL_CENTER, START_ZOOM, startView, type MapPin } from './pin';

const pin = (id: number, latitude: number, longitude: number): MapPin => ({
  id,
  name: `매장 ${id}`,
  category: 'BAR',
  latitude,
  longitude,
});

describe('startView', () => {
  it('내 위치를 알면 내 위치를 크게 보여 준다', () => {
    const me = { latitude: 37.5, longitude: 127.0 };
    expect(startView([pin(1, 37.56, 126.92)], me)).toEqual({ center: me, zoom: START_ZOOM });
  });

  it('매장이 없으면 서울 한가운데를 멀리 보여 준다', () => {
    expect(startView([], null)).toEqual({ center: SEOUL_CENTER, zoom: 12 });
  });

  it('매장이 가장 많이 모인 동네의 가운데를 보여 준다', () => {
    // 성수 근처 두 곳, 연남 한 곳
    const view = startView([pin(1, 37.562, 126.924), pin(2, 37.5445, 127.0557), pin(3, 37.5455, 127.0567)], null);
    expect(view.zoom).toBe(START_ZOOM);
    expect(view.center.latitude).toBeCloseTo(37.545, 3);
    expect(view.center.longitude).toBeCloseTo(127.0562, 3);
  });
});

describe('distanceMeters', () => {
  it('위도 0.01도는 약 1.1km', () => {
    expect(distanceMeters({ latitude: 37.5, longitude: 127 }, { latitude: 37.51, longitude: 127 })).toBeCloseTo(1113, -1);
  });
});

describe('pinHtml', () => {
  it('매장 이름의 특수 문자를 글자로 바꾼다', () => {
    expect(pinHtml({ name: '<바>', category: 'CLUB' }, false)).toContain('&lt;바&gt;');
  });
});

describe('isNearSeoul', () => {
  it('성수는 서울, 부산은 서울 밖', () => {
    expect(isNearSeoul({ latitude: 37.5445, longitude: 127.056 })).toBe(true);
    expect(isNearSeoul({ latitude: 35.1796, longitude: 129.0756 })).toBe(false);
  });
});

describe('nextRotation', () => {
  it('북쪽을 넘을 때 한 바퀴 돌지 않고 가까운 쪽으로 돈다', () => {
    expect(nextRotation(null, 350)).toBe(350);
    expect(nextRotation(359, 1)).toBe(361);
    expect(nextRotation(361, 355)).toBe(355);
    expect(nextRotation(10, 200)).toBe(-160);
    expect(nextRotation(90, 120)).toBe(120);
  });
});
