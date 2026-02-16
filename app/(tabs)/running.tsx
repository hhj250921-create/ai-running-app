// app/(tabs)/running.tsx
import AsyncStorage from "@react-native-async-storage/async-storage";
import * as Location from "expo-location";
import { router, useLocalSearchParams } from "expo-router";
import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  Alert,
  Animated,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import MapView, { Marker, Polyline, Region } from "react-native-maps";

import { applyRunToMissions } from "../../storage/missionStorage";
import { addXP, getProgress, updateStreakOnRun } from "../../storage/progressStorage";
import { saveRun } from "../../storage/runStorage";
import { getXpBoostMultiplier } from "../../storage/xpBoostStorage"; // ✅ 추가 (2배 XP)
import { showInterstitialAdOnce } from "../../utils/ads"; // ✅ 추가 (전면광고)
import { hapticLight, hapticMedium, hapticSuccess, hapticWarning } from "../../utils/haptics";
import { isProCached } from "../../utils/purchases"; // ✅ 추가 (무료/Pro 판별)
import { playSound } from "../../utils/sound";
import { calcRunXP, calcStreakBonusXP } from "../../utils/xp";

type LatLng = { latitude: number; longitude: number };

const BATTLE_STORAGE_KEY = "BATTLE_ACTIVE_V1";

type BattleActive = {
  type: "battle_invite";
  battleId: string;
  mode: "distance" | "time";
  target?: { distanceKm: number | null; timeSec: number | null };
  host?: {
    userId?: string | null;
    nickname?: string | null;
    badgeId?: string | null;
    distanceKm: number;
    timeSec: number;
    pace: string;
  } | null;
  role?: "join" | "host";
  acceptedAt?: string;
  createdAt?: string;
};

function clamp(n: number, min: number, max: number) {
  return Math.max(min, Math.min(max, n));
}

export default function RunningScreen() {
  const params = useLocalSearchParams();

  // ✅ Map ref (플로팅 버튼용)
  const mapRef = useRef<MapView | null>(null);

  // =========================
  // ✅ Battle state (params OR AsyncStorage)
  // =========================
  const [battleStored, setBattleStored] = useState<BattleActive | null>(null);

  useEffect(() => {
    (async () => {
      try {
        const raw = await AsyncStorage.getItem(BATTLE_STORAGE_KEY);
        if (!raw) return;
        const parsed = JSON.parse(raw) as BattleActive;
        if (!parsed?.battleId || parsed.type !== "battle_invite") return;
        setBattleStored(parsed);
      } catch {}
    })();
  }, []);

  const battleIdFromParams = typeof params.battleId === "string" ? params.battleId : undefined;
  const battleModeFromParams = typeof params.battleMode === "string" ? params.battleMode : undefined;
  const targetDistanceKmFromParams =
    typeof params.targetDistanceKm === "string" ? Number(params.targetDistanceKm) : undefined;
  const targetTimeSecFromParams =
    typeof params.targetTimeSec === "string" ? Number(params.targetTimeSec) : undefined;

  const roleFromParams = typeof params.role === "string" ? params.role : undefined;
  const hostDistanceKmFromParams =
    typeof params.hostDistanceKm === "string" ? Number(params.hostDistanceKm) : 0;
  const hostTimeSecFromParams = typeof params.hostTimeSec === "string" ? Number(params.hostTimeSec) : 0;
  const hostPaceFromParams = typeof params.hostPace === "string" ? String(params.hostPace) : "0.00";

  const hostNicknameFromParams = typeof params.hostNickname === "string" ? params.hostNickname : undefined;
  const hostBadgeIdFromParams = typeof params.hostBadgeId === "string" ? params.hostBadgeId : undefined;

  const battleId = battleIdFromParams ?? battleStored?.battleId;
  const battleMode = (battleModeFromParams as any) ?? (battleStored?.mode as any);
  const targetDistanceKm =
    Number.isFinite(targetDistanceKmFromParams)
      ? targetDistanceKmFromParams
      : battleStored?.target?.distanceKm ?? undefined;
  const targetTimeSec =
    Number.isFinite(targetTimeSecFromParams)
      ? targetTimeSecFromParams
      : battleStored?.target?.timeSec ?? undefined;

  const role = (roleFromParams as any) ?? (battleStored?.role as any) ?? "join";

  const hostDistanceKm =
    hostDistanceKmFromParams > 0 ? hostDistanceKmFromParams : Number(battleStored?.host?.distanceKm ?? 0);
  const hostTimeSec =
    hostTimeSecFromParams > 0 ? hostTimeSecFromParams : Number(battleStored?.host?.timeSec ?? 0);
  const hostPace = hostPaceFromParams !== "0.00" ? hostPaceFromParams : String(battleStored?.host?.pace ?? "0.00");

  const hostNickname = hostNicknameFromParams ?? battleStored?.host?.nickname ?? "호스트";
  const hostBadgeId = hostBadgeIdFromParams ?? battleStored?.host?.badgeId ?? "";

  const opponent = hostNickname;

  const battleActive = !!battleId && (battleMode === "distance" || battleMode === "time");

  // =========================
  // ✅ Streak UI state
  // =========================
  const [streakDays, setStreakDays] = useState(0);
  useEffect(() => {
    (async () => {
      const p = await getProgress();
      setStreakDays((p as any).streakDays || 0);
    })().catch(() => {});
  }, []);

  // =========================
  // ✅ Location + map freeze
  // =========================
  const [location, setLocation] = useState<Location.LocationObject | null>(null);

  const lastAcceptedRef = useRef<Location.LocationObject | null>(null);
  const lastAcceptedAtRef = useRef<number | null>(null);

  const [coordsList, setCoordsList] = useState<LatLng[]>([]);
  const [distance, setDistance] = useState(0);
  const [time, setTime] = useState(0);
  const [pace, setPace] = useState("0.00");
  const [speed, setSpeed] = useState("0.0");
  const [cal, setCal] = useState("0");

  const [isRunning, setIsRunning] = useState(false);
  const [countdown, setCountdown] = useState<number | null>(null);

  const [goalKm, setGoalKm] = useState<number | null>(null);
  const [customGoal, setCustomGoal] = useState("");

  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const watchRef = useRef<Location.LocationSubscription | null>(null);

  const goalReachedRef = useRef(false);
  const stoppingRef = useRef(false);

  const [gpsAccM, setGpsAccM] = useState<number | null>(null);
  const [mapRegion, setMapRegion] = useState<Region | null>(null);

  // =========================
  // ✅ HUD 숨김/표시 애니메이션 + 2초 지연 자동 숨김
  // =========================
  const [hudHidden, setHudHidden] = useState(false);
  const hudAnim = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    Animated.timing(hudAnim, {
      toValue: hudHidden ? 0 : 1,
      duration: 220,
      useNativeDriver: true,
    }).start();
  }, [hudHidden, hudAnim]);

  useEffect(() => {
    if (!isRunning) return;
    const t = setTimeout(() => setHudHidden(true), 2000); // ✅ 2초 후 자동 숨김
    return () => clearTimeout(t);
  }, [isRunning]);

  // =========================
  // ✅ Battle mode가 있으면 goalKm 자동 세팅 + 잠금
  // =========================
  useEffect(() => {
    if (!battleActive) return;
    if (isRunning || time > 0) return;

    if (battleMode === "distance" && Number.isFinite(targetDistanceKm) && (targetDistanceKm as number) > 0) {
      setGoalKm(Number(targetDistanceKm));
      setCustomGoal("");
    }
  }, [battleActive, battleMode, targetDistanceKm, isRunning, time]);

  const getDistanceKm = (lat1: number, lon1: number, lat2: number, lon2: number) => {
    const R = 6371;
    const dLat = ((lat2 - lat1) * Math.PI) / 180;
    const dLon = ((lat2 - lon1) * Math.PI) / 180;
    const a =
      Math.sin(dLat / 2) ** 2 +
      Math.cos((lat1 * Math.PI) / 180) *
        Math.cos((lat2 * Math.PI) / 180) *
        Math.sin(dLon / 2) ** 2;
    return R * (2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a)));
  };

  useEffect(() => {
    (async () => {
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== "granted") {
        Alert.alert("권한 필요", "위치 권한을 허용해주세요.");
        return;
      }

      const current = await Location.getCurrentPositionAsync({});
      setLocation(current);

      lastAcceptedRef.current = current;
      lastAcceptedAtRef.current = Date.now();

      setGpsAccM(typeof current.coords.accuracy === "number" ? current.coords.accuracy : null);

      const initRegion: Region = {
        latitude: current.coords.latitude,
        longitude: current.coords.longitude,
        latitudeDelta: 0.005,
        longitudeDelta: 0.005,
      };
      setMapRegion(initRegion);

      setCoordsList([{ latitude: current.coords.latitude, longitude: current.coords.longitude }]);
    })();
  }, []);

  useEffect(() => {
    if (isRunning && countdown === null) {
      timerRef.current = setInterval(() => setTime((t) => t + 1), 1000);
    } else {
      if (timerRef.current) clearInterval(timerRef.current);
      timerRef.current = null;
    }

    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, [isRunning, countdown]);

  useEffect(() => {
    if (countdown === null) return;

    if (countdown > 0) {
      playSound("countdown_beep", 0.7).catch(() => {});
      hapticLight().catch(() => {});
    }

    if (countdown === 0) {
      setCountdown(null);
      setIsRunning(true);
      hapticMedium().catch(() => {});
      return;
    }

    const t = setTimeout(() => setCountdown((c) => (c !== null ? c - 1 : null)), 1000);
    return () => clearTimeout(t);
  }, [countdown]);

  useEffect(() => {
    if (!isRunning || countdown !== null) return;

    (async () => {
      watchRef.current = await Location.watchPositionAsync(
        {
          accuracy: Location.Accuracy.High,
          timeInterval: 2000,
          distanceInterval: 5,
        },
        (newLoc) => {
          const prev = lastAcceptedRef.current;
          const prevAt = lastAcceptedAtRef.current;

          const acc = typeof newLoc.coords.accuracy === "number" ? newLoc.coords.accuracy : null;
          setGpsAccM(acc);

          if (!prev) {
            lastAcceptedRef.current = newLoc;
            lastAcceptedAtRef.current = Date.now();
            setLocation(newLoc);
            return;
          }

          if (acc !== null && acc > 50) {
            setLocation(newLoc);
            return;
          }

          const dKm = getDistanceKm(
            prev.coords.latitude,
            prev.coords.longitude,
            newLoc.coords.latitude,
            newLoc.coords.longitude
          );

          const baseMinM = 6;
          const accMinM = acc !== null ? acc * 0.75 : 0;
          const minM = Math.max(baseMinM, accMinM);
          const minKm = minM / 1000;

          const now = Date.now();
          const dtSec = prevAt ? (now - prevAt) / 1000 : 2;
          const instSpeedKmh = dtSec > 0 ? (dKm / dtSec) * 3600 : 0;

          if (instSpeedKmh > 35) {
            setLocation(newLoc);
            return;
          }

          if (dKm < minKm) {
            setLocation(newLoc);
            return;
          }

          lastAcceptedRef.current = newLoc;
          lastAcceptedAtRef.current = now;

          setLocation(newLoc);

          setMapRegion((r) => {
            if (!r) {
              return {
                latitude: newLoc.coords.latitude,
                longitude: newLoc.coords.longitude,
                latitudeDelta: 0.005,
                longitudeDelta: 0.005,
              };
            }
            return { ...r, latitude: newLoc.coords.latitude, longitude: newLoc.coords.longitude };
          });

          setCoordsList((list) => [...list, { latitude: newLoc.coords.latitude, longitude: newLoc.coords.longitude }]);

          setDistance((prevDist) => {
            const nextDist = prevDist + dKm;

            const hours = (time + 1) / 3600;
            const paceCalc = nextDist > 0 && hours > 0 ? (hours * 60) / nextDist : 0;

            setSpeed(hours > 0 ? (nextDist / hours).toFixed(1) : "0.0");
            setCal((nextDist * 60).toFixed(0));
            setPace(paceCalc > 0 ? paceCalc.toFixed(2) : "0.00");

            return nextDist;
          });
        }
      );
    })();

    return () => {
      watchRef.current?.remove();
      watchRef.current = null;
    };
  }, [isRunning, countdown, time]);

  useEffect(() => {
    if (!battleActive) return;
    if (battleMode !== "time") return;
    if (!Number.isFinite(targetTimeSec) || (targetTimeSec as number) <= 0) return;
    if (!isRunning) return;
    if (countdown !== null) return;

    if (time >= (targetTimeSec as number)) {
      handleStop(true);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [time, battleActive, battleMode, targetTimeSec, isRunning, countdown]);

  useEffect(() => {
    if (!isRunning) return;
    if (!goalKm) return;
    if (goalReachedRef.current) return;

    if (distance >= goalKm) {
      goalReachedRef.current = true;

      playSound("goal_reached", 0.9).catch(() => {});
      hapticSuccess().catch(() => {});

      if (battleActive && battleMode === "distance") {
        Alert.alert("🏁 대결 목표 도달!", `${goalKm}km 완료! 지금 종료하고 결과를 확정할까?`, [
          { text: "계속 달리기" },
          { text: "종료하기", style: "destructive", onPress: () => handleStop(true) },
        ]);
        return;
      }

      Alert.alert("🎯 목표 달성!", `${goalKm}km 목표를 달성했어!`, [
        { text: "계속 달리기" },
        { text: "종료하기", style: "destructive", onPress: () => handleStop() },
      ]);
    }
  }, [distance, isRunning, goalKm, battleActive, battleMode]);

  const timeText = useMemo(() => {
    const mm = Math.floor(time / 60);
    const ss = (time % 60).toString().padStart(2, "0");
    return `${mm}:${ss}`;
  }, [time]);

  const battleTargetLabel = useMemo(() => {
    if (!battleActive) return null;
    if (battleMode === "distance" && Number.isFinite(targetDistanceKm) && (targetDistanceKm as number) > 0) {
      return `${Number(targetDistanceKm).toFixed(2)}km`;
    }
    if (battleMode === "time" && Number.isFinite(targetTimeSec) && (targetTimeSec as number) > 0) {
      const mm = Math.floor((targetTimeSec as number) / 60);
      const ss = String((targetTimeSec as number) % 60).padStart(2, "0");
      return `${mm}:${ss}`;
    }
    return null;
  }, [battleActive, battleMode, targetDistanceKm, targetTimeSec]);

  const battleProgressText = useMemo(() => {
    if (!battleActive) return null;

    if (battleMode === "distance" && Number.isFinite(targetDistanceKm) && (targetDistanceKm as number) > 0) {
      const remain = Math.max(0, (targetDistanceKm as number) - distance);
      return `남은 거리 ${remain.toFixed(2)}km`;
    }

    if (battleMode === "time" && Number.isFinite(targetTimeSec) && (targetTimeSec as number) > 0) {
      const remain = Math.max(0, (targetTimeSec as number) - time);
      const mm = Math.floor(remain / 60);
      const ss = String(remain % 60).padStart(2, "0");
      return `남은 시간 ${mm}:${ss}`;
    }

    return null;
  }, [battleActive, battleMode, targetDistanceKm, targetTimeSec, distance, time]);

  const canStart = useMemo(() => {
    if (battleActive) return true;
    if (time === 0 && !isRunning) return goalKm !== null && goalKm > 0;
    return true;
  }, [goalKm, isRunning, time, battleActive]);

  const resetRunState = () => {
    setDistance(0);
    setTime(0);
    setPace("0.00");
    setSpeed("0.0");
    setCal("0");
    setCoordsList([]);

    setIsRunning(false);
    setCountdown(null);

    goalReachedRef.current = false;
    stoppingRef.current = false;

    if (location) {
      lastAcceptedRef.current = location;
      lastAcceptedAtRef.current = Date.now();
      setCoordsList([{ latitude: location.coords.latitude, longitude: location.coords.longitude }]);
      setMapRegion((r) =>
        r
          ? { ...r, latitude: location.coords.latitude, longitude: location.coords.longitude }
          : {
              latitude: location.coords.latitude,
              longitude: location.coords.longitude,
              latitudeDelta: 0.005,
              longitudeDelta: 0.005,
            }
      );
    } else {
      lastAcceptedRef.current = null;
      lastAcceptedAtRef.current = null;
    }
  };

  const handleStop = async (battleRedirect?: boolean) => {
    if (stoppingRef.current) return;
    stoppingRef.current = true;

    try {
      if (time < 10 || distance < 0.02) {
        stoppingRef.current = false;
        hapticWarning().catch(() => {});
        Alert.alert("기록 없음", "조금 더 뛴 뒤 종료해봐요! (10초/0.02km 이상)");
        return;
      }

      playSound("stop", 0.8).catch(() => {});
      hapticMedium().catch(() => {});

      setIsRunning(false);
      watchRef.current?.remove();
      watchRef.current = null;

      const distanceKmFixed = Number(distance.toFixed(2));
      const timeSec = time;
      const paceMinPerKm = pace;

      const run = {
        id: Date.now().toString(),
        date: new Date().toISOString(),
        distance: distanceKmFixed,
        time: timeSec,
        pace: paceMinPerKm,
      };

      await saveRun(run);
      await applyRunToMissions(distanceKmFixed, 1);

      let streakDaysNext = streakDays;
      let streakBonus = 0;

      const streakRes = await updateStreakOnRun();
      streakDaysNext = streakRes.streakDays;
      setStreakDays(streakRes.streakDays);
      streakBonus = calcStreakBonusXP(streakRes.streakDays);

      const paceNumber = Number(paceMinPerKm);
      const baseXP = calcRunXP({
        distanceKm: distanceKmFixed,
        timeSec,
        paceMinPerKm: Number.isFinite(paceNumber) ? paceNumber : undefined,
        goalReached: goalKm ? distanceKmFixed >= goalKm : false,
      });

      // ✅ 2배 XP 이벤트(켜져있으면 multiplier=2)
      const mult = await getXpBoostMultiplier(); // 1 | 2
      const earnedXP = (baseXP + streakBonus) * mult;
      await addXP(earnedXP);

      // ✅ 러닝 종료 후 25% 확률 전면광고 (무료만)
      if (!isProCached() && Math.random() < 0.25) {
        await showInterstitialAdOnce().catch(() => {});
      }

      if (battleActive && (battleRedirect ?? true)) {
        const myPace = paceMinPerKm;
        resetRunState();

        router.replace({
          pathname: "/(tabs)/battle/run",
          params: {
            role: role ?? "join",
            battleId: battleId!,

            battleMode: battleMode!,
            targetDistanceKm: battleMode === "distance" ? String(targetDistanceKm ?? 0) : undefined,
            targetTimeSec: battleMode === "time" ? String(targetTimeSec ?? 0) : undefined,

            hostNickname: String(hostNickname ?? "호스트"),
            hostBadgeId: hostBadgeId ? String(hostBadgeId) : "",

            hostDistanceKm: String(hostDistanceKm ?? 0),
            hostTimeSec: String(hostTimeSec ?? 0),
            hostPace: String(hostPace ?? "0.00"),

            myDistanceKm: String(distanceKmFixed),
            myTimeSec: String(timeSec),
            myPace: String(myPace),
          },
        });

        return;
      }

      resetRunState();

      router.replace({
        pathname: "/(tabs)/run-summary",
        params: {
          distanceKm: String(distanceKmFixed),
          timeSec: String(timeSec),
          pace: String(paceMinPerKm),
          streakDays: String(streakDaysNext),
        },
      });
    } catch (e) {
      console.error("Stop/Save Error:", e);
      stoppingRef.current = false;
      Alert.alert("오류", "저장 중 문제가 발생했어요.");
    }
  };

  const startOrToggle = () => {
    if (!canStart) {
      Alert.alert("목표거리 설정", "러닝 시작 전에 목표거리를 먼저 선택해줘!");
      return;
    }

    if (!isRunning && time === 0) {
      goalReachedRef.current = false;
      stoppingRef.current = false;
      setCountdown(3);
      return;
    }

    setIsRunning((v) => {
      const next = !v;
      if (next) {
        playSound("resume", 0.6).catch(() => {});
        hapticLight().catch(() => {});
      } else {
        playSound("pause", 0.6).catch(() => {});
        hapticLight().catch(() => {});
      }
      return next;
    });
  };

  const goalUiLocked = useMemo(() => {
    if (battleActive) return true;
    return isRunning || time > 0;
  }, [battleActive, isRunning, time]);

  const setPresetGoal = (km: number) => {
    if (goalUiLocked) return;
    setGoalKm(km);
    setCustomGoal("");
  };

  const applyCustomGoal = () => {
    if (goalUiLocked) return;
    const v = Number(customGoal);
    if (!v || v <= 0) {
      Alert.alert("입력 오류", "목표거리를 숫자로 입력해줘 (예: 2.5)");
      return;
    }
    setGoalKm(v);
  };

  const onCancelBattle = () => {
    Alert.alert("대결 취소", "대결 진행 상태(BATTLE_ACTIVE)를 지울까?", [
      { text: "아니", style: "cancel" },
      {
        text: "지우기",
        style: "destructive",
        onPress: async () => {
          await AsyncStorage.removeItem(BATTLE_STORAGE_KEY);
          setBattleStored(null);
          router.replace("/(tabs)/running");
        },
      },
    ]);
  };

  if (!location || !mapRegion) {
    return (
      <View style={styles.center}>
        <Text style={{ color: "#fff" }}>위치 불러오는 중...</Text>
      </View>
    );
  }

  const showNativeUser = isRunning;
  const markerCoord = lastAcceptedRef.current
    ? {
        latitude: lastAcceptedRef.current.coords.latitude,
        longitude: lastAcceptedRef.current.coords.longitude,
      }
    : { latitude: location.coords.latitude, longitude: location.coords.longitude };

  // =========================
  // ✅ 플로팅 컨트롤: 줌/리센터
  // =========================
  const zoomBy = (factor: number) => {
    setMapRegion((r) => {
      if (!r) return r;
      const next: Region = {
        ...r,
        latitudeDelta: clamp(r.latitudeDelta * factor, 0.0015, 0.2),
        longitudeDelta: clamp(r.longitudeDelta * factor, 0.0015, 0.2),
      };
      mapRef.current?.animateToRegion(next, 180);
      return next;
    });
  };

  const recenter = () => {
    const base = lastAcceptedRef.current?.coords ?? location.coords;

    const next: Region = {
      latitude: base.latitude,
      longitude: base.longitude,
      latitudeDelta: mapRegion.latitudeDelta,
      longitudeDelta: mapRegion.longitudeDelta,
    };
    setMapRegion(next);
    mapRef.current?.animateToRegion(next, 200);
  };

  return (
    <View style={{ flex: 1, backgroundColor: "#000" }}>
      <MapView
        ref={(r) => (mapRef.current = r)}
        style={styles.map}
        region={mapRegion}
        showsUserLocation={showNativeUser}
        onPress={() => {
          if (isRunning || time > 0 || countdown !== null) setHudHidden((v) => !v);
        }}
      >
        <Polyline coordinates={coordsList} strokeWidth={4} />
        {!showNativeUser && <Marker coordinate={markerCoord} />}
      </MapView>

      {/* ✅ 플로팅 버튼 */}
      <View style={styles.fabWrap}>
        <TouchableOpacity style={styles.fab} onPress={() => zoomBy(0.8)}>
          <Text style={styles.fabText}>＋</Text>
        </TouchableOpacity>
        <TouchableOpacity style={styles.fab} onPress={() => zoomBy(1.25)}>
          <Text style={styles.fabText}>－</Text>
        </TouchableOpacity>
        <TouchableOpacity style={styles.fab} onPress={recenter}>
          <Text style={styles.fabText}>◎</Text>
        </TouchableOpacity>
      </View>

      {/* ✅ 상단 HUD 오버레이 */}
      <Animated.View
        pointerEvents={hudHidden ? "none" : "auto"}
        style={[
          styles.hudOverlay,
          {
            opacity: hudAnim,
            transform: [
              {
                translateY: hudAnim.interpolate({
                  inputRange: [0, 1],
                  outputRange: [-120, 0],
                }),
              },
            ],
          },
        ]}
      >
        <View style={styles.topBarOverlay}>
          <View style={{ flex: 1 }}>
            <Text style={styles.streakText}>🔥 연속 러닝 {streakDays}일</Text>
            {!isRunning && <Text style={styles.streakSub}>하루 1회만 인정 · 30일이면 뱃지!</Text>}
          </View>

          <View style={styles.gpsBadge}>
            <Text style={styles.gpsBadgeTitle}>GPS</Text>
            <Text style={styles.gpsBadgeValue}>{gpsAccM == null ? "-" : `${Math.round(gpsAccM)}m`}</Text>
          </View>
        </View>

        {battleActive && (
          <View style={styles.battleBannerOverlay}>
            <View style={{ flex: 1 }}>
              <Text style={styles.battleTitle}>🔥 대결 진행중</Text>
              <Text style={styles.battleSub}>
                {battleMode === "distance" ? "같은 거리 누가 더 빠름" : "정해진 시간 누가 더 멀리"}
                {battleTargetLabel ? ` · 목표 ${battleTargetLabel}` : ""}
              </Text>
              <Text style={styles.battleSub2}>
                상대: {hostNickname} {battleProgressText ? ` · ${battleProgressText}` : ""}
              </Text>
            </View>

            <TouchableOpacity style={styles.battleBtn} onPress={onCancelBattle}>
              <Text style={styles.battleBtnText}>대결 지우기</Text>
            </TouchableOpacity>
          </View>
        )}
      </Animated.View>

      {/* ✅ HUD 숨김 상태 손잡이 */}
      {(isRunning || time > 0 || countdown !== null) && hudHidden && (
        <Pressable onPress={() => setHudHidden(false)} style={styles.hudHandle}>
          <View style={styles.hudHandleBar} />
        </Pressable>
      )}

      {/* ✅ 목표거리 UI */}
      <View style={styles.goalBox}>
        <Text style={styles.goalTitle}>
          목표거리{" "}
          {battleActive ? <Text style={{ color: "#00ff88", fontWeight: "900" }}>(대결 모드)</Text> : null}
        </Text>

        <View style={styles.goalRow}>
          <TouchableOpacity
            style={[styles.goalBtn, goalKm === 1 && styles.goalBtnActive, goalUiLocked && styles.disabled]}
            onPress={() => setPresetGoal(1)}
            disabled={goalUiLocked}
          >
            <Text style={[styles.goalBtnText, goalKm === 1 && styles.goalBtnTextActive]}>1km</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.goalBtn, goalKm === 3 && styles.goalBtnActive, goalUiLocked && styles.disabled]}
            onPress={() => setPresetGoal(3)}
            disabled={goalUiLocked}
          >
            <Text style={[styles.goalBtnText, goalKm === 3 && styles.goalBtnTextActive]}>3km</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.goalBtn, goalKm === 5 && styles.goalBtnActive, goalUiLocked && styles.disabled]}
            onPress={() => setPresetGoal(5)}
            disabled={goalUiLocked}
          >
            <Text style={[styles.goalBtnText, goalKm === 5 && styles.goalBtnTextActive]}>5km</Text>
          </TouchableOpacity>
        </View>

        <View style={styles.customRow}>
          <TextInput
            value={customGoal}
            onChangeText={setCustomGoal}
            placeholder="직접입력 (예: 2.5)"
            placeholderTextColor="#666"
            keyboardType="decimal-pad"
            style={[styles.customInput, goalUiLocked && styles.disabledInput]}
            editable={!goalUiLocked}
          />
          <TouchableOpacity
            style={[styles.customApply, goalUiLocked && styles.disabled]}
            onPress={applyCustomGoal}
            disabled={goalUiLocked}
          >
            <Text style={styles.customApplyText}>적용</Text>
          </TouchableOpacity>
        </View>

        <Text style={styles.goalHint}>
          선택된 목표: {goalKm ? `${goalKm}km` : "없음"} {goalKm ? `· 남은 거리 ${(Math.max(0, goalKm - distance)).toFixed(2)}km` : ""}
        </Text>
      </View>

      {/* ✅ 지표 */}
      <View style={styles.metricsGrid}>
        <View style={styles.metricCard}>
          <Text style={styles.metricLabel}>TIME</Text>
          <Text style={styles.metricValue}>{timeText}</Text>
        </View>
        <View style={styles.metricCard}>
          <Text style={styles.metricLabel}>DIST</Text>
          <Text style={styles.metricValue}>{distance.toFixed(2)} km</Text>
        </View>
        <View style={styles.metricCard}>
          <Text style={styles.metricLabel}>PACE</Text>
          <Text style={styles.metricValue}>{pace} min/km</Text>
        </View>
        <View style={styles.metricCard}>
          <Text style={styles.metricLabel}>SPEED</Text>
          <Text style={styles.metricValue}>{speed} km/h</Text>
        </View>
        <View style={styles.metricCardWide}>
          <Text style={styles.metricLabel}>CAL</Text>
          <Text style={styles.metricValue}>{cal} kcal</Text>
        </View>
      </View>

      {countdown !== null && (
        <View style={styles.countdownBox}>
          <Text style={styles.countdownText}>{countdown}</Text>
        </View>
      )}

      {/* 버튼 */}
      <View style={styles.bottomButtons}>
        <TouchableOpacity
          style={[
            styles.startButton,
            countdown !== null && { opacity: 0.5 },
            !canStart && time === 0 && !isRunning && { opacity: 0.5 },
          ]}
          disabled={countdown !== null}
          onPress={startOrToggle}
        >
          <Text style={styles.buttonText}>{isRunning ? "일시정지" : time === 0 ? "시작" : "재개"}</Text>
        </TouchableOpacity>

        <TouchableOpacity style={styles.stopButton} onPress={() => handleStop(true)}>
          <Text style={styles.buttonText}>종료</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  center: { flex: 1, justifyContent: "center", alignItems: "center" },
  map: { flex: 1 },

  streakText: { color: "#fff", fontWeight: "900", fontSize: 15 },
  streakSub: { marginTop: 4, color: "#777", fontWeight: "800", fontSize: 12 },

  gpsBadge: {
    minWidth: 76,
    paddingVertical: 8,
    paddingHorizontal: 10,
    borderRadius: 12,
    backgroundColor: "#111",
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.10)",
    alignItems: "center",
  },
  gpsBadgeTitle: { color: "#aaa", fontWeight: "900", fontSize: 11 },
  gpsBadgeValue: { marginTop: 2, color: "#00ff88", fontWeight: "900", fontSize: 14 },

  battleTitle: { color: "#00ff88", fontWeight: "900", fontSize: 16 },
  battleSub: { color: "#b7c4bd", fontWeight: "800", marginTop: 2 },
  battleSub2: { color: "#7e8b84", fontWeight: "800", marginTop: 4, fontSize: 12 },
  battleBtn: {
    backgroundColor: "#111",
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.10)",
    paddingVertical: 10,
    paddingHorizontal: 12,
    borderRadius: 12,
  },
  battleBtnText: { color: "#fff", fontWeight: "900", fontSize: 12 },

  goalBox: {
    backgroundColor: "#0c0c0c",
    paddingHorizontal: 14,
    paddingTop: 12,
    paddingBottom: 10,
    borderTopWidth: 1,
    borderTopColor: "rgba(255,255,255,0.06)",
  },
  goalTitle: { color: "#fff", fontSize: 16, fontWeight: "900", marginBottom: 8 },
  goalRow: { flexDirection: "row", gap: 10, marginBottom: 10 },
  goalBtn: {
    flex: 1,
    backgroundColor: "#111",
    paddingVertical: 12,
    borderRadius: 14,
    alignItems: "center",
    borderWidth: 1,
    borderColor: "#111",
  },
  goalBtnActive: { borderColor: "rgba(0,255,136,0.40)", backgroundColor: "rgba(0,255,136,0.10)" },
  goalBtnText: { color: "#aaa", fontWeight: "900" },
  goalBtnTextActive: { color: "#00ff88" },

  customRow: { flexDirection: "row", gap: 10, alignItems: "center" },
  customInput: {
    flex: 1,
    backgroundColor: "#111",
    color: "#fff",
    paddingVertical: 12,
    paddingHorizontal: 12,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: "#111",
  },
  customApply: {
    backgroundColor: "#00ff88",
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderRadius: 14,
  },
  customApplyText: { color: "#000", fontWeight: "900" },

  goalHint: { marginTop: 10, color: "#777", fontWeight: "700" },

  metricsGrid: {
    padding: 14,
    backgroundColor: "#111",
    borderTopWidth: 1,
    borderTopColor: "rgba(255,255,255,0.06)",
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 10,
  },
  metricCard: {
    width: "48%",
    backgroundColor: "#0c0c0c",
    borderRadius: 14,
    paddingVertical: 12,
    paddingHorizontal: 12,
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.07)",
  },
  metricCardWide: {
    width: "100%",
    backgroundColor: "#0c0c0c",
    borderRadius: 14,
    paddingVertical: 12,
    paddingHorizontal: 12,
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.07)",
  },
  metricLabel: { color: "#999", fontSize: 11, fontWeight: "900" },
  metricValue: { marginTop: 6, color: "#fff", fontSize: 18, fontWeight: "900" },

  bottomButtons: {
    flexDirection: "row",
    justifyContent: "space-around",
    padding: 18,
    backgroundColor: "#000",
  },
  startButton: { backgroundColor: "#333", paddingVertical: 14, paddingHorizontal: 44, borderRadius: 30 },
  stopButton: { backgroundColor: "#e63946", paddingVertical: 14, paddingHorizontal: 44, borderRadius: 30 },
  buttonText: { color: "#fff", fontSize: 17, fontWeight: "600" },

  countdownBox: {
    position: "absolute",
    top: "42%",
    alignSelf: "center",
    backgroundColor: "rgba(0,0,0,0.6)",
    paddingHorizontal: 30,
    paddingVertical: 10,
    borderRadius: 20,
  },
  countdownText: {
    fontSize: 56,
    fontWeight: "bold",
    textAlign: "center",
    color: "#00ff88",
  },

  disabled: { opacity: 0.5 },
  disabledInput: { opacity: 0.6 },

  // HUD overlay
  hudOverlay: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    paddingTop: 10,
    paddingHorizontal: 12,
    gap: 8,
  },
  topBarOverlay: {
    backgroundColor: "rgba(12,12,12,0.92)",
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.10)",
    borderRadius: 16,
    paddingHorizontal: 14,
    paddingVertical: 10,
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },
  battleBannerOverlay: {
    backgroundColor: "rgba(11,20,16,0.92)",
    borderWidth: 1,
    borderColor: "rgba(0,255,136,0.18)",
    borderRadius: 16,
    paddingHorizontal: 14,
    paddingVertical: 12,
    flexDirection: "row",
    gap: 12,
    alignItems: "center",
  },

  hudHandle: {
    position: "absolute",
    top: 8,
    left: 0,
    right: 0,
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 8,
  },
  hudHandleBar: {
    width: 54,
    height: 5,
    borderRadius: 999,
    backgroundColor: "rgba(255,255,255,0.35)",
  },

  // Floating buttons
  fabWrap: {
    position: "absolute",
    right: 12,
    top: 110,
    gap: 10,
  },
  fab: {
    width: 44,
    height: 44,
    borderRadius: 16,
    backgroundColor: "rgba(17,17,17,0.92)",
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.12)",
    alignItems: "center",
    justifyContent: "center",
  },
  fabText: {
    color: "#fff",
    fontWeight: "900",
    fontSize: 18,
  },
});
