import Feather from '@expo/vector-icons/Feather';
import { useQuery } from '@tanstack/react-query';
import * as Clipboard from 'expo-clipboard';
import * as Linking from 'expo-linking';
import { router, useLocalSearchParams } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useEffect, useRef, useState, type ComponentRef } from 'react';
import {
  Platform,
  ScrollView,
  Share,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
  type NativeScrollEvent,
  type NativeSyntheticEvent,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { ApiError } from '@/api/client';
import { getVenue, getVenueReviews, type VenueDetail } from '@/api/venues';
import { BackHeader } from '@/components/Headers';
import { DetailSkeleton } from '@/components/Skeleton';
import { EmptyView, ErrorView, LoadingView } from '@/components/StateView';
import { Touchable } from '@/components/Touchable';
import { MenuRow } from '@/components/venue/detail/MenuRow';
import { PhotoGallery } from '@/components/venue/detail/PhotoGallery';
import { PhotoViewer } from '@/components/venue/detail/PhotoViewer';
import { ReviewSummary } from '@/components/venue/detail/ReviewSummary';
import { TodayHours } from '@/components/venue/detail/TodayHours';
import { VenuePhoto } from '@/components/venue/VenuePhoto';
import { ratingText } from '@/format/venue';
import { useVenueSave } from '@/hooks/useVenueSave';
import { text, useLanguage, useText, type Language } from '@/i18n';
import { useAuth } from '@/state/Auth';
import { addRecentVenue } from '@/state/recentVenues';
import { colors, screenPadding, typography } from '@/theme';

const TABS = ['home', 'menu', 'photos', 'reviews'] as const;

type TabKey = (typeof TABS)[number];

/** 홈 탭에 보여 줄 대표 메뉴 수. 나머지는 메뉴 탭에서 */
const MAIN_MENU_COUNT = 3;

/** 소개가 이보다 길면 3줄만 보여 주고 더보기 */
const LONG_INTRO = 80;

/** 위에 붙는 머리(뒤로 · 이름) 높이. 탭은 그 아래에 붙는다 */
const BAR_HEIGHT = 48;
const TAB_HEIGHT = 44;

/** 매장 상세: 꽉 찬 사진 · 이름과 영업시간 · 바로가기 버튼 · 홈 / 메뉴 / 사진 / 리뷰 탭 */
/** 맨 위 사진 높이: 화면 너비의 80% (웹에서 너무 커지지 않게 600 기준) */
function detailPhotoHeight(width: number) {
  return Math.round(Math.min(width, 600) * 0.8);
}

export default function VenueDetailScreen() {
  const { venueId } = useLocalSearchParams<{ venueId: string }>();
  const id = Number(venueId);
  const t = useText().venue;
  const { signedIn } = useAuth();
  // 로그인 상태가 바뀌면 내 세이브 여부가 달라지므로 다시 받는다
  const venue = useQuery({
    queryKey: ['venues', 'detail', id, signedIn],
    queryFn: () => getVenue(id),
    enabled: Number.isInteger(id),
  });

  const { width } = useWindowDimensions();
  const notFound = !Number.isInteger(id) || (venue.error instanceof ApiError && venue.error.status === 404);

  if (venue.data) return <Detail venue={venue.data} />;
  return (
    <View style={styles.screen}>
      <BackHeader title={t.title} />
      {notFound ? (
        <EmptyView message={t.notAvailable} />
      ) : venue.isError ? (
        <ErrorView message={t.loadError} onRetry={() => venue.refetch()} />
      ) : (
        <DetailSkeleton photoHeight={detailPhotoHeight(width)} />
      )}
    </View>
  );
}

function Detail({ venue }: { venue: VenueDetail }) {
  const t = useText().venue;
  const language = useLanguage();
  const { width, height } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const scroll = useRef<ComponentRef<typeof ScrollView>>(null);
  const [tab, setTab] = useState<TabKey>('home');
  const [tabsY, setTabsY] = useState(0);
  const [stuck, setStuck] = useState(false);
  const [viewer, setViewer] = useState<number | null>(null);
  const { notice, show } = useNotice();
  const { saved, toggleSave } = useVenueSave(venue);
  const reviews = useQuery({ queryKey: ['venues', 'reviews', venue.id], queryFn: () => getVenueReviews(venue.id) });

  // 최근 본 매장으로 이 기기에 남긴다 (MY)
  useEffect(() => {
    addRecentVenue({
      id: venue.id,
      name: venue.name,
      categoryLabel: venue.categoryLabel,
      neighborhood: venue.neighborhood,
      thumbnailUrl: venue.photoUrls[0] ?? null,
    });
  }, [venue.id, venue.name, venue.categoryLabel, venue.neighborhood, venue.photoUrls]);

  const photoHeight = detailPhotoHeight(width);
  /** 탭이 위 머리 바로 아래에 닿는 스크롤 위치 */
  // 이 화면은 앱 전체 틀이 이미 상태바 아래에서 시작하므로 위쪽 여백(insets.top)을 다시 빼지 않는다
  const stickAt = tabsY - BAR_HEIGHT;

  const onScroll = (event: NativeSyntheticEvent<NativeScrollEvent>) => {
    const next = tabsY > 0 && event.nativeEvent.contentOffset.y >= stickAt;
    if (next !== stuck) setStuck(next);
  };

  // 탭을 바꾸면 내용 첫머리가 보이게 올린다 (이미 탭이 위에 붙어 있을 때만)
  const changeTab = (key: TabKey) => {
    setTab(key);
    if (stuck) scroll.current?.scrollTo({ y: stickAt, animated: false });
  };

  const copyAddress = async () => {
    await Clipboard.setStringAsync(venue.address);
    show(t.detail.addressCopied);
  };

  const share = async () => {
    const message = await shareVenue(venue);
    if (message) show(message);
  };

  const actions: ActionItem[] = [
    { key: 'directions', icon: 'navigation', label: t.actions.directions, onPress: () => openDirections(venue) },
    ...(venue.phone
      ? [{ key: 'call', icon: 'phone', label: t.actions.call, onPress: () => void Linking.openURL(`tel:${venue.phone}`) } as const]
      : []),
    ...(venue.bookingUrl
      ? [
          {
            key: 'booking',
            icon: venue.category === 'CLUB' ? 'credit-card' : 'calendar',
            label: venue.category === 'CLUB' ? t.actions.tickets : t.actions.booking,
            onPress: () => void Linking.openURL(venue.bookingUrl!),
          } as const,
        ]
      : []),
    ...(venue.contactUrl
      ? [{ key: 'contact', icon: 'message-circle', label: t.actions.contact, onPress: () => void Linking.openURL(venue.contactUrl!) } as const]
      : []),
    { key: 'save', icon: 'bookmark', label: saved ? t.actions.saved : t.actions.save, active: saved, onPress: toggleSave },
    { key: 'share', icon: 'share', label: t.actions.share, onPress: () => void share() },
  ];

  const tabBar = <TabBar tab={tab} onChange={changeTab} />;

  return (
    <View style={styles.screen}>
      <StatusBar style={stuck ? 'dark' : 'light'} />
      <ScrollView ref={scroll} scrollEventThrottle={16} onScroll={onScroll} contentContainerStyle={styles.content}>
        <PhotoGallery
          urls={venue.photoUrls}
          width={width}
          height={photoHeight}
          onOpen={setViewer}
          overlay={
            <View style={styles.photoButtons}>
              <RoundButton icon="chevron-left" label={t.detail.back} onPress={goBack} />
              <View style={styles.photoButtonsRight}>
                <RoundButton icon="bookmark" label={saved ? t.detail.unsave : t.detail.save} active={saved} onPress={toggleSave} />
                <RoundButton icon="share" label={t.detail.share} onPress={() => void share()} />
              </View>
            </View>
          }
        />

        <View style={styles.info}>
          <View style={styles.titleRow}>
            <View style={styles.titleText}>
              <Text style={styles.meta}>
                {venue.neighborhood.name} · {venue.categoryLabel}
              </Text>
              <Text accessibilityRole="header" style={styles.name}>
                {venue.name}
              </Text>
              {ratingText(t.format, venue.rating) && (
                <Touchable label={t.detail.showReviews} onPress={() => changeTab('reviews')} style={styles.ratingRow}>
                  <Feather name="star" size={14} color={colors.ink} />
                  <Text style={styles.rating}>{ratingText(t.format, venue.rating)}</Text>
                </Touchable>
              )}
            </View>
            {topTags(reviews.data).length > 0 && (
              <View style={styles.topTags}>
                {topTags(reviews.data).map((tag) => (
                  <Touchable
                    key={tag.value}
                    label={t.detail.tagShowReviews(tag.label, tag.count)}
                    onPress={() => changeTab('reviews')}
                    style={styles.topTag}>
                    <Text style={styles.topTagText}>{shortTagLabel(tag.label, language)}</Text>
                    <Text style={styles.topTagCount}>{tag.count}</Text>
                  </Touchable>
                ))}
              </View>
            )}
          </View>

          <View style={styles.addressRow}>
            <Feather name="map-pin" size={15} color={colors.muted} />
            <Text style={styles.address}>{venue.address}</Text>
            <Touchable label={t.detail.copyAddress} onPress={() => void copyAddress()} style={styles.copy}>
              <Feather name="copy" size={15} color={colors.muted} />
            </Touchable>
          </View>
          <TodayHours venue={venue} />

          <View style={styles.actions}>
            {actions.map(({ key, ...action }) => (
              <Action key={key} {...action} />
            ))}
          </View>
        </View>

        <View style={styles.band} />
        <View onLayout={(event) => setTabsY(event.nativeEvent.layout.y)}>{tabBar}</View>

        {/* 내용이 짧아도 탭이 위에 붙을 만큼은 내려가게 한 화면 높이를 둔다 */}
        <View style={[styles.tabContent, { minHeight: height - insets.top - BAR_HEIGHT - TAB_HEIGHT }]}>
          {tab === 'home' && (
            <HomeTab venue={venue} onShowMenu={() => changeTab('menu')} onShowReviews={() => changeTab('reviews')} reviews={reviews.data} />
          )}
          {tab === 'menu' &&
            (venue.prices.length ? (
              venue.prices.map((price, index) => <MenuRow key={index} price={price} />)
            ) : (
              <Text style={styles.none}>{t.detail.noMenu}</Text>
            ))}
          {tab === 'photos' && <PhotoGrid urls={venue.photoUrls} onOpen={setViewer} />}
          {tab === 'reviews' &&
            (reviews.data ? (
              <ReviewSummary reviews={reviews.data} onWrite={() => router.push(`/review/${venue.id}`)} />
            ) : reviews.isError ? (
              <ErrorView message={t.detail.reviewsError} onRetry={() => reviews.refetch()} />
            ) : (
              <LoadingView />
            ))}
        </View>
      </ScrollView>

      {stuck && (
        <View style={styles.stuck}>
          <View style={styles.stuckBar}>
            <Touchable label={t.detail.back} onPress={goBack} style={styles.stuckButton}>
              <Feather name="chevron-left" size={25} color={colors.ink} />
            </Touchable>
            <Text numberOfLines={1} style={styles.stuckTitle}>
              {venue.name}
            </Text>
            <Touchable label={saved ? t.detail.unsave : t.detail.save} onPress={toggleSave} style={styles.stuckButton}>
              <View style={[styles.stuckSave, saved && styles.actionCircleActive]}>
                <Feather name="bookmark" size={17} color={saved ? colors.onAccent : colors.icon} />
              </View>
            </Touchable>
          </View>
          {tabBar}
        </View>
      )}

      {notice && (
        <View pointerEvents="none" style={[styles.toast, { bottom: insets.bottom + 24 }]}>
          <Text style={styles.toastText}>{notice}</Text>
        </View>
      )}

      <PhotoViewer urls={venue.photoUrls} start={viewer} onClose={() => setViewer(null)} />
    </View>
  );
}

/** 이름 옆에 보여 줄 리뷰 태그 수 */
const TOP_TAG_COUNT = 3;
/** 이름 옆 리뷰 태그는 이 글자 수까지만 보여 주고 나머지는 … (영어는 한 글자가 좁아서 더 길게) */
const TOP_TAG_LENGTH: Record<Language, number> = { ko: 6, en: 14 };

/** 리뷰에서 많이 고른 태그 (많은 순, 고른 사람이 있는 것만). 리뷰가 없으면 빈 목록 */
/** 긴 태그 이름 줄이기: "인테리어가 멋져요" → "인테리어가…" */
function shortTagLabel(label: string, language: Language) {
  const max = TOP_TAG_LENGTH[language];
  return label.length > max ? `${label.slice(0, max).trimEnd()}…` : label;
}

function topTags(reviews: Awaited<ReturnType<typeof getVenueReviews>> | undefined) {
  return (reviews?.tags ?? []).filter((tag) => tag.count > 0).slice(0, TOP_TAG_COUNT);
}

function HomeTab({
  venue,
  reviews,
  onShowMenu,
  onShowReviews,
}: {
  venue: VenueDetail;
  reviews: Awaited<ReturnType<typeof getVenueReviews>> | undefined;
  onShowMenu: () => void;
  onShowReviews: () => void;
}) {
  const t = useText().venue;
  const [introOpen, setIntroOpen] = useState(false);
  const longIntro = (venue.description?.length ?? 0) > LONG_INTRO;
  const features = reviews?.tags.filter((tag) => tag.feature) ?? [];

  if (!venue.description && venue.prices.length === 0 && features.length === 0) {
    return <Text style={styles.none}>{t.detail.noIntro}</Text>;
  }

  return (
    <View style={styles.home}>
      {venue.description && (
        <View>
          <Text accessibilityRole="header" style={styles.section}>
            {t.detail.intro}
          </Text>
          <Text numberOfLines={longIntro && !introOpen ? 3 : undefined} style={styles.intro}>
            {venue.description}
          </Text>
          {longIntro && (
            <Touchable label={introOpen ? t.detail.introLess : t.detail.introMore} onPress={() => setIntroOpen((v) => !v)} style={styles.more}>
              <Text style={styles.moreText}>{introOpen ? t.detail.less : t.detail.more}</Text>
            </Touchable>
          )}
        </View>
      )}

      {venue.prices.length > 0 && (
        <View>
          <SectionHead title={t.detail.mainMenu} onMore={venue.prices.length > MAIN_MENU_COUNT ? onShowMenu : undefined} />
          {venue.prices.slice(0, MAIN_MENU_COUNT).map((price, index) => (
            <MenuRow key={index} price={price} />
          ))}
        </View>
      )}

      {features.length > 0 && (
        <View>
          <SectionHead title={t.detail.liked} onMore={onShowReviews} />
          <View style={styles.features}>
            {features.map((tag) => (
              <View key={tag.value} style={styles.feature}>
                <Text style={styles.featureText}>{tag.label}</Text>
              </View>
            ))}
          </View>
        </View>
      )}
    </View>
  );
}

function SectionHead({ title, onMore }: { title: string; onMore?: () => void }) {
  const t = useText().venue;
  return (
    <View style={styles.sectionHead}>
      <Text accessibilityRole="header" style={styles.section}>
        {title}
      </Text>
      {onMore && (
        <Touchable label={t.detail.seeAllOf(title)} onPress={onMore} style={styles.more}>
          <Text style={styles.moreText}>{t.detail.seeAll}</Text>
        </Touchable>
      )}
    </View>
  );
}

/** 사진 탭: 세 줄 바둑판. 누르면 크게 보기 */
function PhotoGrid({ urls, onOpen }: { urls: string[]; onOpen: (index: number) => void }) {
  const t = useText().venue;
  const { width } = useWindowDimensions();
  if (urls.length === 0) return <Text style={styles.none}>{t.detail.noPhotos}</Text>;
  const size = Math.floor((Math.min(width, 600) - screenPadding * 2 - 4) / 3);
  return (
    <View style={styles.grid}>
      {urls.map((url, index) => (
        <Touchable key={`${index}-${url}`} label={t.detail.openPhoto(index + 1)} onPress={() => onOpen(index)}>
          <VenuePhoto uri={url} style={{ width: size, height: size }} />
        </Touchable>
      ))}
    </View>
  );
}

/** 홈 화면 추천 · 랭킹 탭과 같은 모양의 탭 */
function TabBar({ tab, onChange }: { tab: TabKey; onChange: (key: TabKey) => void }) {
  const t = useText().venue;
  return (
    <View accessibilityRole="tablist" style={styles.tabs}>
      {TABS.map((key) => {
        const selected = key === tab;
        const title = t.detail.tabs[key];
        return (
          <Touchable key={key} label={title} role="tab" selected={selected} onPress={() => onChange(key)} style={styles.tab}>
            <Text style={[typography.tabLabel, { color: selected ? colors.ink : colors.muted }]}>{title}</Text>
            {selected && <View style={styles.indicator} />}
          </Touchable>
        );
      })}
    </View>
  );
}

type ActionItem = {
  key: string;
  icon: keyof typeof Feather.glyphMap;
  label: string;
  active?: boolean;
  onPress: () => void;
};

/** 바로가기 버튼: 작은 회색 동그라미 + 아래 글자 */
function Action({ icon, label, active, onPress }: Omit<ActionItem, 'key'>) {
  return (
    <Touchable label={label} onPress={onPress} style={styles.action}>
      <View style={[styles.actionCircle, active && styles.actionCircleActive]}>
        <Feather name={icon} size={18} color={active ? colors.onAccent : colors.ink} />
      </View>
      <Text numberOfLines={1} style={styles.actionText}>
        {label}
      </Text>
    </Touchable>
  );
}

/** 사진 위 흰 동그라미 버튼 */
function RoundButton({
  icon,
  label,
  active,
  onPress,
}: {
  icon: keyof typeof Feather.glyphMap;
  label: string;
  active?: boolean;
  onPress: () => void;
}) {
  return (
    <Touchable label={label} onPress={onPress} style={[styles.round, active && styles.roundActive]}>
      <Feather name={icon} size={icon === 'chevron-left' ? 24 : 18} color={active ? colors.onAccent : colors.ink} />
    </Touchable>
  );
}

/** 화면 아래 잠깐 뜨는 한 줄 알림 */
function useNotice() {
  const [notice, setNotice] = useState<string | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => () => {
    if (timer.current) clearTimeout(timer.current);
  }, []);
  const show = (message: string) => {
    if (timer.current) clearTimeout(timer.current);
    setNotice(message);
    timer.current = setTimeout(() => setNotice(null), 2000);
  };
  return { notice, show };
}

function goBack() {
  if (router.canGoBack()) router.back();
  else router.replace('/');
}

/** 네이버 지도에서 매장 위치를 연다 */
function openDirections(venue: VenueDetail) {
  const query = encodeURIComponent(`${venue.name} ${venue.address}`);
  void Linking.openURL(`https://map.naver.com/p/search/${query}`);
}

/** 공유: 앱은 공유 창, 웹은 브라우저 공유 기능이 있으면 그것을, 없으면 링크 복사. 보여 줄 알림을 돌려준다 */
async function shareVenue(venue: VenueDetail): Promise<string | null> {
  const url = Linking.createURL(`/venues/${venue.id}`);
  if (Platform.OS !== 'web') {
    await Share.share({ message: `${venue.name} · ${venue.neighborhood.name}\n${url}` });
    return null;
  }
  if (typeof navigator !== 'undefined' && navigator.share) {
    try {
      await navigator.share({ title: venue.name, url });
    } catch {
      // 공유 창을 닫은 경우
    }
    return null;
  }
  await Clipboard.setStringAsync(url);
  return text().venue.detail.linkCopied;
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },
  content: { paddingBottom: 48 },
  photoButtons: { flexDirection: 'row', justifyContent: 'space-between', paddingHorizontal: 12, paddingTop: 12 },
  photoButtonsRight: { flexDirection: 'row', gap: 8 },
  round: {
    width: 38,
    height: 38,
    borderRadius: 19,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(255, 255, 255, 0.94)',
    shadowColor: '#000',
    shadowOpacity: 0.15,
    shadowRadius: 4,
    shadowOffset: { width: 0, height: 1 },
    elevation: 2,
  },
  roundActive: { backgroundColor: colors.ink },
  info: { paddingHorizontal: screenPadding, paddingTop: 18 },
  meta: { fontSize: 14, color: colors.muted },
  /** 왼쪽은 동네 · 이름 · 별점, 오른쪽 끝에는 많이 고른 리뷰 태그를 왼쪽 줄 맞춰 세로로 작게 (긴 이름은 …) */
  titleRow: { flexDirection: 'row', alignItems: 'flex-start', gap: 12 },
  titleText: { flex: 1 },
  name: { marginTop: 4, fontSize: 28, fontWeight: '800', letterSpacing: -0.8, color: colors.ink },
  topTags: { alignItems: 'flex-start', gap: 4, paddingTop: 2 },
  topTag: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    height: 22,
    paddingHorizontal: 8,
    borderRadius: 11,
    backgroundColor: colors.panel,
  },
  topTagText: { fontSize: 11, fontWeight: '600', color: colors.ink },
  topTagCount: { fontSize: 11, color: colors.muted },
  ratingRow: { alignSelf: 'flex-start', flexDirection: 'row', alignItems: 'center', gap: 4, marginTop: 6 },
  rating: { fontSize: 14, fontWeight: '600', color: colors.ink },
  addressRow: { marginTop: 12, minHeight: 36, flexDirection: 'row', alignItems: 'center', gap: 6 },
  address: { flexShrink: 1, fontSize: 14, color: colors.ink },
  copy: { width: 32, height: 32, alignItems: 'center', justifyContent: 'center' },
  actions: { flexDirection: 'row', justifyContent: 'space-around', marginTop: 16, marginBottom: 18 },
  action: { minWidth: 52, alignItems: 'center', gap: 6 },
  actionCircle: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.panel,
  },
  actionCircleActive: { backgroundColor: colors.ink },
  actionText: { fontSize: 12, color: colors.ink },
  band: { height: 8, backgroundColor: colors.panel },
  tabs: {
    flexDirection: 'row',
    gap: 12,
    paddingHorizontal: screenPadding,
    backgroundColor: colors.background,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderColor: colors.line,
  },
  tab: { minHeight: TAB_HEIGHT, justifyContent: 'center', paddingHorizontal: 4 },
  indicator: { position: 'absolute', left: 0, right: 0, bottom: 0, height: 2, backgroundColor: colors.ink },
  tabContent: { paddingHorizontal: screenPadding, paddingTop: 16 },
  none: { paddingVertical: 24, fontSize: 14, color: colors.muted, textAlign: 'center' },
  home: { gap: 28 },
  sectionHead: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  section: { marginBottom: 8, fontSize: 18, fontWeight: '700', color: colors.ink },
  intro: { fontSize: 15, lineHeight: 23, color: colors.ink },
  more: { alignSelf: 'flex-start', minHeight: 32, justifyContent: 'center' },
  moreText: { fontSize: 14, color: colors.muted },
  features: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  feature: { paddingHorizontal: 12, paddingVertical: 8, borderRadius: 18, backgroundColor: colors.panel },
  featureText: { fontSize: 14, color: colors.ink },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 2 },
  stuck: { position: 'absolute', left: 0, right: 0, top: 0, backgroundColor: colors.background },
  stuckBar: { height: BAR_HEIGHT, flexDirection: 'row', alignItems: 'center', paddingHorizontal: 6 },
  stuckButton: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
  stuckTitle: { flex: 1, fontSize: 17, fontWeight: '700', color: colors.ink, textAlign: 'center' },
  stuckSave: { width: 32, height: 32, borderRadius: 16, alignItems: 'center', justifyContent: 'center' },
  toast: {
    position: 'absolute',
    alignSelf: 'center',
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 20,
    backgroundColor: 'rgba(28, 28, 28, 0.9)',
  },
  toastText: { fontSize: 14, color: '#FFFFFF' },
});
