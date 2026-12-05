import { useEffect, useMemo, useRef } from 'react';
import { StyleSheet } from 'react-native';
import { WebView, type WebViewMessageEvent } from 'react-native-webview';

import {
  LABEL_ZOOM,
  MY_LOCATION_ANCHOR,
  MY_LOCATION_HTML,
  MY_LOCATION_SIZE,
  naverMapScriptUrl,
  PIN_CSS,
  pinHtml,
  pinSize,
  startView,
  type NaverMapProps,
} from './pin';

/**
 * 지도 페이지가 열리는 주소. 네이버 클라우드 콘솔의 "Web 서비스 URL"에 등록한 주소와 같아야 한다.
 */
const BASE_URL = process.env.EXPO_PUBLIC_NAVER_MAP_BASE_URL ?? 'http://localhost:8081';

/**
 * 웹뷰 안에서 도는 지도 페이지. 앱과는 글자 메시지로만 이야기한다.
 * 앱 → 페이지: window.update(상태), window.setHeading(방향) / 페이지 → 앱: "ready", "select:번호", "authFailure"
 * 상태: 핀 목록, 처음 화면(view)과 그 열쇠(viewKey), 고른 번호, 내 위치
 */
function mapPage(clientId: string): string {
  return `<!DOCTYPE html>
<html>
<head>
<meta name="viewport" content="width=device-width, initial-scale=1, maximum-scale=1, user-scalable=no">
<style>html, body, #map { margin: 0; width: 100%; height: 100%; }${PIN_CSS}</style>
<script>
  var send = function (message) { window.ReactNativeWebView.postMessage(message); };
  window.navermap_authFailure = function () { send('authFailure'); };
</script>
<script src="${naverMapScriptUrl(clientId)}" onerror="send('authFailure')"></script>
</head>
<body>
<div id="map"></div>
<script>
  var map, markers = [], me = null, viewKey = null, pannedTo = null, rotation = null;
  // 내 위치 점의 빛을 폰 방향으로 돌린다. 359° → 1° 는 한 바퀴 돌지 않고 가까운 쪽으로 2°만 돈다 (pin.ts nextRotation과 같은 계산)
  var applyHeading = function () {
    var beam = document.querySelector('.bp-me-beam');
    if (!beam || rotation === null) return;
    beam.style.display = 'block';
    beam.style.transform = 'rotate(' + rotation + 'deg)';
  };
  window.setHeading = function (value) {
    rotation = rotation === null ? value : rotation + ((((value - rotation) % 360) + 540) % 360) - 180;
    applyHeading();
  };
  window.update = function (state) {
    if (!window.naver) return;
    var maps = naver.maps;
    var latLng = function (point) { return new maps.LatLng(point.latitude, point.longitude); };
    var element = document.getElementById('map');

    if (!map) {
      map = new maps.Map(element, { center: latLng(state.view.center), zoom: state.view.zoom });
      var toggleLabels = function () { element.classList.toggle('bp-far', map.getZoom() < ${LABEL_ZOOM}); };
      maps.Event.addListener(map, 'zoom_changed', toggleLabels);
      toggleLabels();
    }
    if (state.viewKey !== viewKey) {
      viewKey = state.viewKey;
      map.setCenter(latLng(state.view.center));
      map.setZoom(state.view.zoom);
    }

    markers.forEach(function (marker) { marker.setMap(null); });
    markers = state.pins.map(function (pin) {
      var marker = new maps.Marker({
        map: map,
        position: latLng(pin),
        zIndex: pin.selected ? 100 : 1,
        icon: { content: pin.html, anchor: new maps.Point(pin.anchorX, pin.anchorY) }
      });
      maps.Event.addListener(marker, 'click', function () { send('select:' + pin.id); });
      return marker;
    });

    // 내 위치 점은 한 번만 만들고 옮기기만 한다 (다시 만들면 깜빡이고 빛 방향도 처음부터 다시 돈다)
    if (state.me && !me) {
      me = new maps.Marker({ map: map, position: latLng(state.me), zIndex: 50, clickable: false,
        icon: { content: '${MY_LOCATION_HTML}', size: new maps.Size(${MY_LOCATION_SIZE}, ${MY_LOCATION_SIZE}),
          anchor: new maps.Point(${MY_LOCATION_ANCHOR}, ${MY_LOCATION_ANCHOR}) } });
      setTimeout(applyHeading, 0);
    } else if (state.me) {
      me.setPosition(latLng(state.me));
    } else if (me) {
      me.setMap(null);
      me = null;
    }

    var selected = state.pins.filter(function (pin) { return pin.selected; })[0];
    if (selected && pannedTo !== selected.id) map.panTo(latLng(selected));
    pannedTo = selected ? selected.id : null;
  };
  send('ready');
</script>
</body>
</html>`;
}

/** 네이버 지도 (앱). 웹뷰 안에 지도 페이지를 띄운다. */
export function NaverMap({ clientId, pins, selectedId, myLocation, heading, recenter, onSelect, onAuthFailure }: NaverMapProps) {
  const webView = useRef<WebView<object>>(null);
  const ready = useRef(false);
  const html = useMemo(() => mapPage(clientId), [clientId]);

  const state = useMemo(
    () =>
      JSON.stringify({
        view: startView(pins, myLocation),
        // 매장 목록 · 내 위치가 바뀌거나 내 위치 버튼을 누르면 처음 화면을 다시 잡는다 (핀을 고를 때는 그대로)
        viewKey: `${pins.map((pin) => pin.id).join(',')}|${myLocation ? 'me' : ''}|${recenter}`,
        me: myLocation,
        pins: pins.map((pin) => {
          const selected = pin.id === selectedId;
          return {
            id: pin.id,
            latitude: pin.latitude,
            longitude: pin.longitude,
            selected,
            html: pinHtml(pin, selected),
            ...pinSize(selected),
          };
        }),
      }),
    [pins, selectedId, myLocation, recenter],
  );

  const sendState = () => {
    if (ready.current) webView.current?.injectJavaScript(`window.update(${state}); true;`);
  };

  // 핀 · 고른 매장 · 내 위치가 바뀌면 지도에 다시 알려 준다
  useEffect(sendState);

  // 폰 방향은 자주 바뀌므로 핀을 다시 그리지 않고 빛만 돌린다
  const sendHeading = () => {
    if (ready.current && heading !== null) webView.current?.injectJavaScript(`window.setHeading(${heading}); true;`);
  };
  useEffect(sendHeading, [heading]);

  return (
    <WebView<object>
      ref={webView}
      originWhitelist={['*']}
      source={{ html, baseUrl: BASE_URL }}
      style={styles.map}
      onMessage={(event: WebViewMessageEvent) => {
        const message = event.nativeEvent.data;
        if (message === 'ready') {
          ready.current = true;
          sendState();
          sendHeading();
        } else if (message === 'authFailure') {
          onAuthFailure();
        } else if (message.startsWith('select:')) {
          onSelect(Number(message.slice('select:'.length)));
        }
      }}
    />
  );
}

const styles = StyleSheet.create({
  map: { flex: 1 },
});
