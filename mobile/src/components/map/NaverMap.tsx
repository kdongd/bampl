import { useEffect, useMemo, useRef } from 'react';
import { StyleSheet } from 'react-native';
import { WebView, type WebViewMessageEvent } from 'react-native-webview';

import { naverMapScriptUrl, pinHtml, SEOUL_CENTER, type NaverMapProps } from './pin';

/**
 * 지도 페이지가 열리는 주소. 네이버 클라우드 콘솔의 "Web 서비스 URL"에 등록한 주소와 같아야 한다.
 */
const BASE_URL = process.env.EXPO_PUBLIC_NAVER_MAP_BASE_URL ?? 'http://localhost:8081';

/**
 * 웹뷰 안에서 도는 지도 페이지. 앱과는 글자 메시지로만 이야기한다.
 * 앱 → 페이지: window.setPins(핀 목록, 고른 번호) / 페이지 → 앱: "select:번호", "authFailure"
 */
function mapPage(clientId: string): string {
  return `<!DOCTYPE html>
<html>
<head>
<meta name="viewport" content="width=device-width, initial-scale=1, maximum-scale=1, user-scalable=no">
<style>html, body, #map { margin: 0; width: 100%; height: 100%; }</style>
<script>
  var send = function (message) { window.ReactNativeWebView.postMessage(message); };
  window.navermap_authFailure = function () { send('authFailure'); };
</script>
<script src="${naverMapScriptUrl(clientId)}" onerror="send('authFailure')"></script>
</head>
<body>
<div id="map"></div>
<script>
  var map, markers = [], fittedFor = '';
  window.setPins = function (pins, selectedId) {
    if (!window.naver) return;
    var maps = naver.maps;
    map = map || new maps.Map('map', { center: new maps.LatLng(${SEOUL_CENTER.latitude}, ${SEOUL_CENTER.longitude}), zoom: 12 });
    markers.forEach(function (marker) { marker.setMap(null); });
    markers = pins.map(function (pin) {
      var selected = pin.id === selectedId;
      var marker = new maps.Marker({
        map: map,
        position: new maps.LatLng(pin.latitude, pin.longitude),
        zIndex: selected ? 10 : 1,
        icon: { content: pin.html, anchor: selected ? new maps.Point(0, 0) : new maps.Point(8, 8) }
      });
      maps.Event.addListener(marker, 'click', function () { send('select:' + pin.id); });
      return marker;
    });
    var key = pins.map(function (pin) { return pin.id; }).join(',');
    if (key && key !== fittedFor) {
      fittedFor = key;
      if (pins.length === 1) {
        map.setCenter(new maps.LatLng(pins[0].latitude, pins[0].longitude));
      } else {
        var bounds = new maps.LatLngBounds();
        pins.forEach(function (pin) { bounds.extend(new maps.LatLng(pin.latitude, pin.longitude)); });
        map.fitBounds(bounds, { top: 60, right: 40, bottom: 60, left: 40 });
      }
    }
  };
  send('ready');
</script>
</body>
</html>`;
}

/** 네이버 지도 (앱). 웹뷰 안에 지도 페이지를 띄운다. */
export function NaverMap({ clientId, pins, selectedId, onSelect, onAuthFailure }: NaverMapProps) {
  const webView = useRef<WebView<object>>(null);
  const ready = useRef(false);
  const html = useMemo(() => mapPage(clientId), [clientId]);

  const payload = useMemo(
    () =>
      JSON.stringify(
        pins.map((pin) => ({
          id: pin.id,
          latitude: pin.latitude,
          longitude: pin.longitude,
          html: pinHtml(pin.name, pin.id === selectedId),
        })),
      ),
    [pins, selectedId],
  );

  const sendPins = () => {
    if (ready.current) webView.current?.injectJavaScript(`window.setPins(${payload}, ${selectedId ?? 'null'}); true;`);
  };

  // 핀이나 고른 매장이 바뀌면 지도에 다시 알려 준다
  useEffect(sendPins);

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
          sendPins();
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
