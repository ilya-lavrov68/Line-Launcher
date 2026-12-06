import {
  AnimatePresence,
  LazyMotion,
  MotionConfig,
  domAnimation,
  m,
} from "framer-motion";
import { ShieldCheck } from "@/components/ui/icons";
import { useCallback, useEffect, useRef, useState } from "react";
import { cn } from "@/lib/utils";
import { brand } from "@/brand/generated";
import { TooltipProvider } from "@/components/ui/tooltip";
import { errorMessage, lineApi } from "@/lib/line/api";
import { isNewerGameStatus } from "@/types/line";
import type {
  AuthMode,
  AuthSessionInfo,
  ConfigSnapshot,
  InstallProgress as ProgressData,
  McInstallProgress,
  InstallReceipt,
  LineServer,
  GameStatus,
  ReleaseHistory,
  TelemetryOutcome,
  TelemetryStage,
} from "@/types/line";
import Attribution from "./Attribution";
import ConfigUrlInput from "./ConfigUrlInput";
import ConnectingScreen from "./ConnectingScreen";
import { bakedProvider } from "@/brand/provider.generated";
import { connectionMode, isAllowedCachedUrl } from "@/lib/line/provider-flow";
import AnimatedBackdrop from "./AnimatedBackdrop";
import SignInScreen from "./SignInScreen";
import QuarantineDialog from "./QuarantineDialog";
import ServerDetail from "./ServerDetail";
import HomeScreen from "./HomeScreen";
import DownloadWidget from "./DownloadWidget";
import { lazyScreen } from "./lazy-screen";
import ServerList from "./ServerList";
import SideNav, { type LineSection } from "./SideNav";
import TitleBar from "./TitleBar";
import WelcomeScreen from "./WelcomeScreen";
import FirstRunSetup from "./FirstRunSetup";
import LauncherTour from "./LauncherTour";
import {
  closeWindow,
  hideWindow,
  minimizeWindow,
  restoreWindow,
} from "@/lib/line/window";
import {
  toLineError,
  type LauncherSettings,
  type SettingsSnapshot,
} from "@/types/line";
import { initialLanguage, setLanguage, useT } from "@/lib/line/i18n";
import { displayVersion, isPrerelease } from "@/lib/line/version";
import {
  SkeletonProfile,
  SkeletonServerGrid,
  SkeletonSettings,
  SkeletonWardrobe,
} from "@/components/line/Skeleton";

/**
 * Screens whose code is not in the startup bundle.
 *
 * The catalogue, the sign-in page and the shell itself stay eager — they are
 * what the window opens on. Everything below is a destination the player has to
 * ask for, and each one arrives as its own chunk on the first visit: the
 * wardrobe alone drags `skinview3d` (half a megabyte) in, and charging every
 * launch for it was most of what "the launcher takes ages to open" was.
 *
 * `lazyScreen` keeps the panel geometry while the chunk loads, so this is not
 * visible as a blank frame.
 */
const SettingsScreen = lazyScreen(
  () => import("./SettingsScreen"),
  <SkeletonSettings />,
);
const WardrobeScreen = lazyScreen(
  () => import("./WardrobeScreen"),
  <SkeletonWardrobe />,
);
const ProfileScreen = lazyScreen(
  () => import("./ProfileScreen"),
  <SkeletonProfile />,
);
const AboutDialog = lazyScreen(() => import("./AboutDialog"));

type Screen = "config" | "account" | "servers" | "detail";

/**
 * Injected by Vite from `version.json` (see `define` in vite.config.ts). It is
 * checked once, when the module loads, rather than trusted: a build that lost
 * the define would otherwise render the string "undefined" in the footer and
 * «О программе» instead of failing loudly.
 */
const LAUNCHER_VERSION: string =
  typeof __LAUNCHER_VERSION__ === "string" ? __LAUNCHER_VERSION__ : "0.0.0";

const RECENT_SERVER_STORAGE_PREFIX = "line-launcher:last-server:";

function recentServerStorageKey(providerId: string): string {
  return `${RECENT_SERVER_STORAGE_PREFIX}${providerId}`;
}

function readRecentServerId(providerId: string): string | null {
  try {
    return window.localStorage.getItem(recentServerStorageKey(providerId));
  } catch {
    return null;
  }
}

function saveRecentServerId(providerId: string, serverId: string): void {
  try {
    window.localStorage.setItem(recentServerStorageKey(providerId), serverId);
  } catch {
    // The dashboard still works when browser storage is unavailable.
  }
}

export default function LineLauncher() {
  const [screen, setScreen] = useState<Screen>("config");
  /**
   * The prologue. `intro` is the drawn greeting, `ready` is everything after it.
   * The greeting is not skippable and not tied to the network: it runs once per
   * launch, for a fixed length, so the window always opens the same way.
   */
  const [introDone, setIntroDone] = useState(false);
  /**
   * One provider per build. A configured build connects to its baked address and
   * never shows an address field; only an unconfigured template under `npm run
   * dev` lets a developer type one.
   */
  const mode = connectionMode(bakedProvider, import.meta.env.DEV);
  const t = useT();
  const [section, setSection] = useState<LineSection>(
    mode === "auto" ? "home" : "servers",
  );
  const [settings, setSettings] = useState<SettingsSnapshot | null>(null);
  const [tourOpen, setTourOpen] = useState(false);
  const [aboutOpen, setAboutOpen] = useState(false);
  const [snapshot, setSnapshot] = useState<ConfigSnapshot | null>(null);
  const [selected, setSelected] = useState<LineServer | null>(null);
  const [recentServerId, setRecentServerId] = useState<string | null>(null);
  const [recentServerUnavailable, setRecentServerUnavailable] = useState(false);
  const [session, setSession] = useState<AuthSessionInfo | null>(null);
  const [receipt, setReceipt] = useState<InstallReceipt | null>(null);
  const [installedIds, setInstalledIds] = useState<Set<string>>(new Set());
  const [loading, setLoading] = useState(false);
  const [authLoading, setAuthLoading] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string>();
  const [authError, setAuthError] = useState<string>();
  const [installError, setInstallError] = useState<string>();
  const [progress, setProgress] = useState<ProgressData | null>(null);
  const operation = useRef<string | null>(null);
  const mounted = useRef(true);
  const requestGeneration = useRef(0);
  const detailGeneration = useRef(0);
  const [installing, setInstalling] = useState(false);
  const [gameStatus, setGameStatus] = useState<GameStatus | null>(null);
  const [launching, setLaunching] = useState(false);
  const [minecraftBusy, setMinecraftBusy] = useState(false);
  const [minecraftProgress, setMinecraftProgress] =
    useState<McInstallProgress | null>(null);
  const [minecraftFeedback, setMinecraftFeedback] = useState<string | null>(
    null,
  );
  const [backgrounded, setBackgrounded] = useState(false);
  const [launchError, setLaunchError] = useState<string>();
  // Files the last refusal named, and whether the decision dialog is open. Both
  // reset whenever the launch error clears, so a stale list cannot outlive the
  // refusal it described.
  const [unprovedMods, setUnprovedMods] = useState<string[]>([]);
  const [quarantineOpen, setQuarantineOpen] = useState(false);
  const [historyOpen, setHistoryOpen] = useState(false);
  const [history, setHistory] = useState<ReleaseHistory | null>(null);
  const [historyLoading, setHistoryLoading] = useState(false);
  const [historyError, setHistoryError] = useState<string>();
  const gameActive =
    gameStatus?.phase === "starting" || gameStatus?.phase === "running";
  const actionsBusy =
    installing || authLoading || launching || gameActive || minecraftBusy;

  /**
   * The rail's width is a number two components need — the rail itself and the
   * brand lockup above it — so it is computed once, here. Deriving it in both
   * places is how the two got out of step before: the lockup kept a fixed
   * indent while the rail animated, so the logo slid across the rail's edge
   * during the toggle and the name appeared somewhere it had not been.
   */
  const railCollapsed = settings?.settings.sidebarCollapsed ?? true;

  /**
   * The workspace finish, written onto <html>.
   *
   * The main shell panes and sign-in plate read it from `:root`, so the
   * attribute has to sit above the component tree. The backdrop is untouched.
   * An effect rather than a static attribute because the answer arrives with
   * settings, and the attribute is removed while that answer is unknown — so a
   * player who chose glass does not watch the window start solid and then change.
   */
  useEffect(() => {
    const root = document.documentElement;
    const finish = settings?.settings.workspace;
    if (finish === "glass") {
      root.setAttribute("data-line-workspace", "glass");
    } else if (finish === "solid") {
      root.setAttribute("data-line-workspace", "solid");
    } else {
      root.removeAttribute("data-line-workspace");
    }
    return () => root.removeAttribute("data-line-workspace");
  }, [settings?.settings.workspace]);

  const loadConfig = useCallback(async (url: string, force = false) => {
    const generation = ++requestGeneration.current;
    setLoading(true);
    setError(undefined);
    try {
      const next = await lineApi.fetchConfig(url, force);
      if (!mounted.current || generation !== requestGeneration.current) return;
      detailGeneration.current += 1;
      setSnapshot(next);
      setSelected(null);
      const rememberedId = readRecentServerId(next.config.provider.id);
      const rememberedExists = next.config.servers.some(
        (server) => server.id === rememberedId,
      );
      setRecentServerId(rememberedExists ? rememberedId : null);
      setRecentServerUnavailable(Boolean(rememberedId && !rememberedExists));
      setInstalledIds(new Set());
      // The account belongs to the project, so a config refresh keeps it unless
      // Rust dropped it (provider/auth change). Ask the backend, not the UI.
      const current = await lineApi.session().catch(() => null);
      if (!mounted.current || generation !== requestGeneration.current) return;
      setSession(current);
      if (current) setSection("home");
      // The screen is only what the shell is pointed at once the gate lifts;
      // being signed out is what raises the gate, so this settles the landing
      // page rather than deciding whether the player gets in.
      setScreen(current ? "servers" : "account");
      const builds = await Promise.all(
        next.config.servers.map(async (server) => {
          try {
            return (await lineApi.installedBuild(server.id))?.serverId;
          } catch {
            return undefined;
          }
        }),
      );
      if (mounted.current && generation === requestGeneration.current) {
        setInstalledIds(
          new Set(builds.filter((id): id is string => Boolean(id))),
        );
      }
    } catch (cause) {
      if (mounted.current && generation === requestGeneration.current) {
        setError(errorMessage(cause));
        // A failed fetch used to leave whatever screen the caller had set
        // before asking — on a cached startup that was "servers", so a launcher
        // with no config and no session still drew an interactive catalogue.
        // The honest state is the one that offers a retry: the cached snapshot
        // (if there is one) stays visible with its stale badge, but nothing
        // beyond it is reachable until a fetch succeeds.
        setScreen("config");
      }
    } finally {
      if (mounted.current && generation === requestGeneration.current)
        setLoading(false);
    }
  }, []);

  useEffect(() => {
    let cancelled = false;
    void lineApi
      .settings()
      .then((value) => {
        if (cancelled) return;
        // The stored language wins; with no stored choice the system language
        // decides, and Russian is the floor. Applied before the first paint of
        // any translated screen — the intro is still running at this point.
        setLanguage(initialLanguage(value.settings.language));
        setSettings(value);
      })
      .catch(() => undefined);
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    mounted.current = true;
    // Per-run guard, not the shared `mounted` ref: StrictMode mounts, cleans up
    // and mounts again, which sets `mounted` back to true. The first run's
    // promise would then pass that check and connect a second time.
    let cancelled = false;
    lineApi
      .cachedConfig()
      .then(async (cached) => {
        if (cancelled) return;
        if (cached) {
          // A universal build's cache must not carry over into a locked branded
          // build: only a baked address is trusted there.
          if (!isAllowedCachedUrl(bakedProvider, cached.sourceUrl)) {
            void connectBakedDefault();
            return;
          }
          setSnapshot(cached);
          // A cached config says what the provider is, not who the player is.
          // Naming "servers" here used to open the catalogue before the session
          // had been asked about at all: the session lives in Rust memory and is
          // always empty on a fresh process, so every launch after the first
          // showed the shell, unlocked, until `loadConfig` got around to
          // answering. When that fetch failed, nothing ever corrected the screen
          // and the launcher stayed signed out but interactive, with the only way
          // out being "Переподключиться" — which is exactly the wrong place to
          // put a player's escape hatch. Ask first, name the screen second.
          const current = await lineApi.session().catch(() => null);
          if (cancelled) return;
          setSession(current);
          if (current) setSection("home");
          setScreen(current ? "servers" : "account");
          // Stale-while-revalidate: cached cards are visible immediately; a fresh
          // successful fetch replaces them and clears the offline/stale badge.
          // Its own failure no longer strands anyone: the screen above is already
          // the honest one, and a weak fetch only leaves the stale badge up.
          void loadConfig(cached.sourceUrl);
        } else {
          void connectBakedDefault();
        }
      })
      .catch((cause) => {
        if (!cancelled) setError(errorMessage(cause));
      });
    return () => {
      cancelled = true;
      mounted.current = false;
      requestGeneration.current += 1;
    };
  }, [loadConfig]);

  /** The build names exactly one provider, so startup connects straight to it. */
  async function connectBakedDefault() {
    if (mode === "auto") await loadConfig(bakedProvider.configUrl);
  }

  async function refresh() {
    if (!snapshot || actionsBusy || refreshing) return;
    setRefreshing(true);
    setError(undefined);
    try {
      const next = await lineApi.fetchConfig(snapshot.sourceUrl, true);
      if (!mounted.current) return;
      setSnapshot(next);
      const rememberedId = readRecentServerId(next.config.provider.id);
      const rememberedExists = next.config.servers.some(
        (server) => server.id === rememberedId,
      );
      setRecentServerId(rememberedExists ? rememberedId : null);
      setRecentServerUnavailable(Boolean(rememberedId && !rememberedExists));
      // Only a provider/auth change drops the account; Rust decides that.
      const current = await lineApi.session().catch(() => null);
      if (!mounted.current) return;
      setSession(current);
      if (!current) {
        detailGeneration.current += 1;
        setReceipt(null);
        setScreen("account");
        setSelected(null);
      } else if (screen === "detail" && selected) {
        const updated = next.config.servers.find(
          (server) => server.id === selected.id,
        );
        if (updated) {
          setSelected(updated);
        } else {
          detailGeneration.current += 1;
          setReceipt(null);
          setScreen("servers");
          setSelected(null);
        }
      }
    } catch (cause) {
      if (mounted.current) setError(errorMessage(cause));
    } finally {
      if (mounted.current) setRefreshing(false);
    }
  }

  async function selectServer(server: LineServer) {
    if (snapshot?.stale) {
      setError(t("detail.refreshFirst"));
      return;
    }
    const generation = ++detailGeneration.current;
    setSection("servers");
    setSelected(server);
    setRecentServerId(server.id);
    setRecentServerUnavailable(false);
    if (snapshot?.config.provider.id)
      saveRecentServerId(snapshot.config.provider.id, server.id);
    setBackgrounded(false);
    setMinecraftProgress(null);
    setMinecraftFeedback(null);
    setScreen("detail");
    setReceipt(null);
    setProgress(null);
    setAuthError(undefined);
    setInstallError(undefined);
    setLaunchError(undefined);
    setGameStatus(null);
    setHistory(null);
    try {
      const [installed, status] = await Promise.all([
        lineApi.installedBuild(server.id),
        lineApi.gameStatus(server.id),
      ]);
      if (mounted.current && generation === detailGeneration.current) {
        setReceipt(installed);
        setGameStatus((previous) =>
          isNewerGameStatus(previous, status) ? status : previous,
        );
      }
    } catch (cause) {
      if (mounted.current && generation === detailGeneration.current) {
        // The error is shown first and withdrawn if it turns out to be a dead
        // session: `authExpired` now has to confirm the session is gone before
        // it ends it, and that is a round trip.
        setInstallError(errorMessage(cause));
        if (await authExpired(cause)) {
          if (mounted.current && generation === detailGeneration.current)
            setInstallError(undefined);
        }
      }
    }
  }

  /**
   * The backend refuses launch, install and wardrobe work against a provider
   * config older than its own `cache_ttl_seconds` — five minutes by default.
   * A launcher window is routinely open longer than that, so the first press
   * after a pause used to fail with an auth error the player could do nothing
   * about on that screen. Refresh before the action instead of reporting it.
   * A failed refresh is not fatal: the action itself then reports the real
   * reason, which is more useful than "refresh failed".
   */
  async function refreshConfigIfStale() {
    const refreshed = await lineApi.ensureFreshConfig().catch(() => null);
    if (refreshed && mounted.current) setSnapshot(refreshed);
  }

  /** Minecraft actions and the pack check require a genuinely fresh snapshot. */
  async function refreshConfigForMinecraft() {
    const refreshed = await lineApi.ensureFreshConfig();
    if (refreshed && mounted.current) setSnapshot(refreshed);
    if (refreshed?.stale) throw new Error(t("mc.refreshFailed"));
  }

  /** One sign-in for the whole project: no server id is involved. */
  async function authenticate(
    mode: AuthMode,
    username: string,
    password: string,
    shareTelemetry = false,
  ) {
    if (authLoading) return;
    setAuthLoading(true);
    setAuthError(undefined);
    const startedAt = performance.now();
    const telemetryConfigured = Boolean(
      snapshot?.config.provider.telemetry_url &&
      snapshot.config.provider.privacy_url,
    );
    const consentSave =
      telemetryConfigured && settings
        ? lineApi
            .saveSettings({
              ...settings.settings,
              telemetryConsent: shareTelemetry,
            })
            .then((saved) => {
              if (mounted.current) setSettings(saved);
              return saved.settings.telemetryConsent;
            })
            .catch(() => false)
        : Promise.resolve(false);
    try {
      // Sign-in is the third action with the same prerequisite, and the one
      // where an expired config used to surface as a message the player could
      // not act on from that screen.
      await refreshConfigIfStale();
      if (!mounted.current) return;
      const next = await lineApi.authenticate(mode, { username, password });
      const consented = await consentSave;
      if (!mounted.current) return;
      setSession(next);
      if (settings?.settings.launcherTourCompleted !== true) setTourOpen(true);
      if (telemetryConfigured && shareTelemetry && consented) {
        void lineApi.sendTelemetry({
          stage: mode,
          durationMs: Math.round(performance.now() - startedAt),
          outcome: "success",
        });
      }
      setScreen("servers");
      setSection("home");
      // A different account must not inherit the previous player's uploaded
      // skin marker; the wardrobe re-syncs itself for this account.
      void lineApi.forgetSyncedSkin().catch(() => undefined);
    } catch (cause) {
      if (mounted.current) setAuthError(errorMessage(cause));
      void consentSave.then((consented) => {
        if (telemetryConfigured && shareTelemetry && consented) {
          void lineApi.sendTelemetry({
            stage: mode,
            durationMs: Math.round(performance.now() - startedAt),
            outcome: "failure",
          });
        }
      });
    } finally {
      if (mounted.current) setAuthLoading(false);
    }
  }

  /**
   * The backend is the source of truth about the session: when it says the
   * account is gone, go back to the single sign-in screen instead of leaving
   * the player on a button that cannot work.
   *
   * `AUTH_REQUIRED` is a claim, not proof. Several unrelated failures used to
   * be reported with it — a stale provider config, a launch ticket that the
   * mod never asked for, a closed IPC socket — and every one of them logged
   * the player out with «Сессия истекла» while their session still had hours
   * left. Those have been given their own error codes in the backend, but a
   * false positive here is expensive enough that the session is confirmed
   * gone before it is thrown away: the token is only discarded when the
   * backend no longer holds an unexpired one.
   */
  async function authExpired(cause: unknown): Promise<boolean> {
    if (toLineError(cause).code !== "AUTH_REQUIRED") return false;
    const stillThere = await lineApi.session().catch(() => null);
    if (!mounted.current) return true;
    if (stillThere && stillThere.expiresAt > Date.now()) {
      // The provider rejected one request, but the session itself is alive.
      // Report the failure where it happened; do not end the session.
      setSession(
        (previous) =>
          previous ?? {
            username: stillThere.username,
            expiresAt: stillThere.expiresAt,
          },
      );
      return false;
    }
    endSession(t("status.authExpired"));
    return true;
  }

  /** Drop the session and land on the single sign-in screen. */
  function endSession(message: string) {
    setSession(null);
    setSelected(null);
    setScreen("account");
    setSection("servers");
    setAuthError(message);
    void lineApi.forgetSyncedSkin().catch(() => undefined);
  }

  async function install() {
    if (!selected || !session || operation.current || gameActive) return;
    if (session.expiresAt <= Date.now()) {
      setSession(null);
      setScreen("account");
      setAuthError(t("status.authExpired"));
      return;
    }
    const startedAt = performance.now();
    const id = crypto.randomUUID();
    operation.current = id;
    setInstalling(true);
    setInstallError(undefined);
    setProgress(null);
    await refreshConfigIfStale();
    let unlisten: (() => void) | undefined;
    try {
      unlisten = await lineApi.onProgress(id, (next) => {
        if (mounted.current) setProgress(next);
      });
      const result = await lineApi.install(selected.id, id);
      trackTelemetry(
        "install",
        "success",
        startedAt,
        selected.distribution.size_bytes,
      );
      if (!mounted.current) return;
      setReceipt(result);
      setInstalledIds((previous) => new Set(previous).add(result.serverId));
      setProgress(
        (previous) =>
          previous ?? {
            operationId: id,
            serverId: selected.id,
            phase: "completed",
            percent: 100,
            // A provider who did not pin sizes leaves these unknown; the
            // finished state carries whatever the receipt measured, and `0`
            // means "not stated" to the progress bar rather than a false total.
            receivedBytes: selected.distribution.size_bytes ?? 0,
            totalBytes: selected.distribution.size_bytes ?? 0,
            extractedBytes: selected.distribution.unpacked_size_bytes ?? 0,
            unpackedBytes: selected.distribution.unpacked_size_bytes ?? 0,
          },
      );
    } catch (cause) {
      trackTelemetry(
        "install",
        toLineError(cause).code === "CANCELLED" ? "cancelled" : "failure",
        startedAt,
        selected.distribution.size_bytes,
      );
      if (!mounted.current) return;
      const message = errorMessage(cause);
      // An install can fail because the session died mid-download; it can also
      // fail for a dozen reasons that have nothing to do with the account.
      // Show the reason, and let `authExpired` decide whether the session is
      // actually gone before anything is thrown away.
      const expired = await authExpired(cause);
      if (!mounted.current) return;
      setInstallError(expired ? undefined : message);
      setProgress((previous) =>
        previous
          ? { ...previous, phase: "failed" }
          : {
              operationId: id,
              serverId: selected.id,
              phase: "failed",
              percent: 0,
              receivedBytes: 0,
              totalBytes: selected.distribution.size_bytes ?? 0,
              extractedBytes: 0,
              unpackedBytes: selected.distribution.unpacked_size_bytes ?? 0,
            },
      );
    } finally {
      unlisten?.();
      operation.current = null;
      if (mounted.current) setInstalling(false);
    }
  }

  async function cancel() {
    if (!operation.current) return;
    try {
      await lineApi.cancel(operation.current);
    } catch (cause) {
      if (mounted.current) setInstallError(errorMessage(cause));
    }
  }

  /** Signing out is account-wide: it closes access to every server at once. */
  async function logout() {
    if (actionsBusy) return;
    try {
      await lineApi.logout();
      setSession(null);
      setAuthError(undefined);
      setSelected(null);
      setScreen("account");
      setSection("servers");
      void lineApi.forgetSyncedSkin().catch(() => undefined);
    } catch (cause) {
      setError(errorMessage(cause));
    }
  }

  /**
   * Keep the selected server's game status live for the detail screen, even
   * while the player temporarily navigates to another launcher destination.
   * The handler is id-filtered by `onGame`.
   */
  useEffect(() => {
    if (!selected) return;
    let unlisten: (() => void) | undefined;
    let cancelled = false;
    lineApi
      .onGame(selected.id, (status) => {
        if (!mounted.current || cancelled) return;
        setGameStatus((previous) =>
          isNewerGameStatus(previous, status) ? status : previous,
        );
        // The other half of "Лаунчер при запуске": whatever the window did
        // when the game started (hidden to the tray, minimised, left alone),
        // a player who just quit the game should be looking at the launcher
        // again. Doing it here rather than in the launch promise means it also
        // fires when the game exits minutes later, or when the player closed
        // it from the game's own menu.
        if (status.phase === "exited" || status.phase === "failed")
          void restoreWindow();
      })
      .then((fn) => {
        if (cancelled) fn();
        else unlisten = fn;
      })
      .catch(() => undefined);
    return () => {
      cancelled = true;
      unlisten?.();
    };
  }, [selected]);

  async function launch() {
    if (!selected || !session || actionsBusy) return;
    const startedAt = performance.now();
    const generation = detailGeneration.current;
    setLaunching(true);
    setLaunchError(undefined);
    try {
      await refreshConfigIfStale();
      const status = await lineApi.launch(selected.id);
      trackTelemetry(
        "launch",
        status.phase === "starting" || status.phase === "running"
          ? "success"
          : "failure",
        startedAt,
      );
      if (mounted.current && generation === detailGeneration.current)
        setGameStatus((previous) =>
          isNewerGameStatus(previous, status) ? status : previous,
        );
      if (
        mounted.current &&
        generation === detailGeneration.current &&
        (status.phase === "starting" || status.phase === "running")
      ) {
        const behaviour = settings?.settings.afterLaunch ?? "keep";
        if (behaviour === "tray") void hideWindow();
        else if (behaviour === "minimize") void minimizeWindow();
        else if (behaviour === "close") void closeWindow();
      }
    } catch (cause) {
      trackTelemetry("launch", "failure", startedAt);
      if (mounted.current && generation === detailGeneration.current) {
        setLaunchError(errorMessage(cause));
        // A refusal may have been about unproved mods, and the message cannot
        // carry a reliable list (it is one sentence for a log line). Ask the
        // same check the panel uses — it reports the exact paths, and it is
        // the only source the dialog is allowed to show.
        void lineApi
          .checkPacks(selected.id)
          .then((check) => {
            if (mounted.current && generation === detailGeneration.current)
              setUnprovedMods(check.unproved);
          })
          .catch(() => {
            // No list is a valid outcome: the refusal was about something else
            // (a keyword, a missing file), and the dialog stays closed.
          });
        if (await authExpired(cause)) {
          if (mounted.current && generation === detailGeneration.current) {
            setLaunchError(undefined);
            setUnprovedMods([]);
          }
        }
      }
    } finally {
      if (mounted.current && generation === detailGeneration.current)
        setLaunching(false);
    }
  }

  async function stopGame() {
    if (!selected || !gameActive) return;
    try {
      await lineApi.stopGame(selected.id);
    } catch (cause) {
      setLaunchError(errorMessage(cause));
    }
  }

  /**
   * A child screen reporting `AUTH_REQUIRED` asks the shell to sign the player
   * out — but only the shell can confirm that the session is actually gone.
   * The child only knows its own request failed; that is not the same thing,
   * and acting on it directly is how pressing a button on a server page could
   * log the player out over a failure that had nothing to do with their
   * account. Confirm before ending the session.
   */
  const requireAuth = () => {
    void confirmSignOut();
  };

  async function confirmSignOut() {
    const stillThere = await lineApi.session().catch(() => null);
    if (!mounted.current) return;
    if (stillThere && stillThere.expiresAt > Date.now()) {
      setSession(
        (previous) =>
          previous ?? {
            username: stillThere.username,
            expiresAt: stillThere.expiresAt,
          },
      );
      return;
    }
    endSession(t("status.authExpired"));
  }

  async function openHistory(open: boolean) {
    setHistoryOpen(open);
    if (!open || !selected || actionsBusy) return;
    const generation = detailGeneration.current;
    setHistoryLoading(true);
    setHistoryError(undefined);
    try {
      const next = await lineApi.history(selected.id);
      if (mounted.current && generation === detailGeneration.current)
        setHistory(next);
    } catch (cause) {
      if (mounted.current && generation === detailGeneration.current)
        setHistoryError(errorMessage(cause));
    } finally {
      if (mounted.current && generation === detailGeneration.current)
        setHistoryLoading(false);
    }
  }

  async function rollback(target: InstallReceipt) {
    if (!selected || actionsBusy || historyLoading) return;
    const generation = detailGeneration.current;
    setHistoryLoading(true);
    setHistoryError(undefined);
    try {
      const result = await lineApi.rollback(selected.id, target.sha256);
      if (!mounted.current || generation !== detailGeneration.current) return;
      setReceipt(result.receipt);
      setHistory(await lineApi.history(selected.id));
      setHistoryOpen(false);
    } catch (cause) {
      if (mounted.current && generation === detailGeneration.current)
        setHistoryError(errorMessage(cause));
    } finally {
      if (mounted.current && generation === detailGeneration.current)
        setHistoryLoading(false);
    }
  }

  /**
   * Local-first: the history itself is local. The automatic upload needs the
   * project account and the project's wardrobe endpoints — not a selected server.
   */
  const canSyncSkin = Boolean(session && snapshot?.config.provider.wardrobe);

  const titleContext =
    section === "home"
      ? t("nav.home")
      : section === "settings"
        ? t("nav.settings")
        : section === "wardrobe"
          ? t("nav.wardrobe")
          : section === "account"
            ? t("nav.account")
            : screen === "detail" && selected
              ? selected.name
              : (snapshot?.config.provider.name ?? t("window.connecting"));

  function navigate(next: LineSection) {
    if ((minecraftBusy || installing) && next !== "servers")
      setBackgrounded(true);
    if (next === "servers" && screen === "detail") setBackgrounded(false);
    setSection(next);
    setError(undefined);
  }

  async function toggleSidebar() {
    if (!settings) return;
    const next = {
      ...settings.settings,
      sidebarCollapsed: !settings.settings.sidebarCollapsed,
    };
    // Optimistic: collapsing must feel instant. A failed write reverts it.
    setSettings({ ...settings, settings: next });
    try {
      setSettings(await lineApi.saveSettings(next));
    } catch {
      setSettings(settings);
    }
  }

  /**
   * Signing in is a page, not a panel.
   *
   * It covers the whole window — no rail, no title bar of ours, no catalogue
   * behind it — and it is shown until the provider has accepted the account.
   *
   * What raises it is the absence of a session, not the name of a screen. Naming
   * a screen was the whole of the previous rule, and it left one door open: a
   * failed config fetch sets `screen` to "config" — correctly, that screen can
   * retry — but the shell underneath was only hidden for "account". So a player
   * whose provider was unreachable got the rail, the wardrobe, the account entry
   * and a "No connection" panel with no sign-in anywhere, and the account entry
   * answered "You are not signed in." with nothing to do about it. That is the
   * same dead end the cached-startup bug produced, through a different door.
   *
   * The one state that legitimately has no session *and* no sign-in page is a
   * build with no provider at all: there is nothing to authenticate against.
   * A dev-url build must also expose its configuration form until a provider
   * exists; otherwise an inert form sits behind a sign-in page that cannot work.
   */
  const setupRequired =
    introDone && settings?.settings.onboardingCompleted !== true;
  const signedOut =
    introDone &&
    !setupRequired &&
    !session &&
    mode !== "unconfigured" &&
    !(mode === "dev-url" && !snapshot);
  /** The shell and account gate remain closed until setup and first-run welcome finish. */
  const shellLocked = signedOut || !introDone || setupRequired;

  async function completeFirstRun(nextSettings: LauncherSettings) {
    const saved = await lineApi.saveSettings(nextSettings);
    setSettings(saved);
    setLanguage(initialLanguage(saved.settings.language));
  }

  const finishTour = useCallback(async () => {
    setTourOpen(false);
    if (!settings) return;
    try {
      const saved = await lineApi.saveSettings({
        ...settings.settings,
        launcherTourCompleted: true,
      });
      if (mounted.current) setSettings(saved);
    } catch {
      // The tour is still dismissible if local settings storage is unavailable.
    }
  }, [settings]);

  function trackTelemetry(
    stage: TelemetryStage,
    outcome: TelemetryOutcome,
    startedAt: number,
    dataBytes?: number,
  ) {
    if (!settings?.settings.telemetryConsent) return;
    void lineApi.sendTelemetry({
      stage,
      outcome,
      durationMs: Math.max(0, Math.round(performance.now() - startedAt)),
      ...(dataBytes && dataBytes > 0 ? { dataBytes } : {}),
    });
  }

  return (
    <LazyMotion features={domAnimation} strict>
      <MotionConfig reducedMotion="user">
        <TooltipProvider>
          {/* The workspace finish is an attribute on <html> (set by an effect
              below), not a prop threaded through six surfaces: the colour
              field, both shell pans, the sign-in plate and the two backdrop
              layers all paint from it, and one attribute is what the CSS keys
              off. It has to live on the root element rather than this div
              because the page background is painted by `:root`. */}
          <div className="bg-background text-foreground relative flex h-dvh min-h-0 w-full flex-col overflow-hidden font-sans">
            {/* The haze is the only colour field in the design; every surface
                above it is glass. It is decoration and nothing depends on it:
                without WebGL2 it keeps the CSS colour field; reduced motion
                stops animation without removing the field. */}
            <AnimatedBackdrop
              imageUrl={selected?.banner_url}
              themeId={settings?.settings.backdrop ?? undefined}
              motion={
                settings?.settings.backdropMotion === "static"
                  ? "static"
                  : "live"
              }
              className="line-backdrop-saturation"
            />
            {/* The gate sits on the same backdrop as the app. It is painted
                after the shell in DOM order and given its own stacking context,
                so it covers the rail and the panels rather than sitting beside
                them in the layout. */}
            <AnimatePresence mode="wait" initial={false}>
              {signedOut ? (
                <m.div
                  key="signin"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
                  className="fixed inset-0 z-40"
                >
                  <SignInScreen
                    providerName={
                      snapshot?.config.provider.name ?? t("common.project")
                    }
                    serverCount={snapshot?.config.servers.length ?? 0}
                    registrationAvailable={Boolean(
                      snapshot?.config.provider.auth.register_url,
                    )}
                    loading={authLoading}
                    error={authError}
                    telemetryPrivacyUrl={
                      snapshot?.config.provider.telemetry_url &&
                      snapshot.config.provider.privacy_url
                        ? snapshot.config.provider.privacy_url
                        : undefined
                    }
                    telemetryConsent={
                      settings?.settings.telemetryConsent ?? false
                    }
                    onSubmit={(mode, username, password, telemetryConsent) =>
                      void authenticate(
                        mode,
                        username,
                        password,
                        telemetryConsent,
                      )
                    }
                  />
                </m.div>
              ) : null}
            </AnimatePresence>
            <AnimatePresence>
              {!introDone && (
                <WelcomeScreen
                  key="welcome"
                  onDone={() => setIntroDone(true)}
                />
              )}
            </AnimatePresence>
            <AnimatePresence>
              {setupRequired && (
                <m.div
                  key="first-run-setup"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  transition={{ duration: 0.16 }}
                  className="bg-background/90 fixed inset-0 z-40 flex flex-col"
                >
                  <div className="shrink-0 px-1.5 pt-1.5">
                    <TitleBar />
                  </div>
                  {settings ? (
                    <FirstRunSetup
                      snapshot={settings}
                      onComplete={completeFirstRun}
                    />
                  ) : (
                    <div
                      role="status"
                      className="text-muted-foreground flex flex-1 items-center justify-center text-sm"
                    >
                      {t("common.loading")}
                    </div>
                  )}
                </m.div>
              )}
            </AnimatePresence>
            {/* Floating frame: one 6px inset around the whole window, and the
                header shares it instead of being banded off by a hairline.
                Hidden, not unmounted, while the gate is up: the sign-in page is
                the whole window, and a rail sliding under it read as a modal.
                Keeping it mounted means the catalogue behind it is already
                loaded when the player signs in.

                It fades rather than being cut. `invisible` took the whole shell
                out of paint in a single frame, while the gate above it spent
                300ms fading in — so for a third of a second the window showed
                nothing but backdrop, and the brighter field left behind read as
                a flash. It was worst on the left, where the rail and the account
                card are the only large surfaces: they vanished first and left
                the widest empty strip. Both sides now run the same 300ms on the
                same curve, so the two layers cross and no bare frame is shown.

                The fade is a plain CSS transition, not motion: it still runs
                with reduced motion (where it is the only thing that hides the
                shell), and `inert` drops input and focus on the first frame,
                before the fade finishes. */}
            <div
              aria-hidden={shellLocked ? true : undefined}
              inert={shellLocked ? true : undefined}
              className={cn(
                "relative z-10 flex min-h-0 w-full flex-1 flex-col gap-1.5 overflow-hidden p-1.5",
                "transition-opacity duration-300 ease-[var(--ease-line)]",
                shellLocked && "pointer-events-none opacity-0",
              )}
            >
              <TitleBar
                context={titleContext}
                onReplayGuidebook={
                  session ? () => setTourOpen(true) : undefined
                }
              />
              <div className="flex min-h-0 w-full flex-1 gap-1.5 overflow-hidden">
                <SideNav
                  section={section}
                  collapsed={railCollapsed}
                  navigationDisabled={!session}
                  onNavigate={navigate}
                  onToggleCollapsed={() => void toggleSidebar()}
                  onAbout={() => setAboutOpen(true)}
                />
                <div
                  data-testid="main-pane"
                  data-main-pane
                  className="relative flex min-h-0 min-w-0 flex-1 flex-col overflow-hidden"
                >
                  <main
                    data-line-glass="main"
                    data-server-detail-layout={
                      section === "servers" && screen === "detail"
                        ? "true"
                        : undefined
                    }
                    className="border-border/50 relative z-10 flex min-h-0 flex-1 flex-col overflow-y-auto rounded-[var(--radius-item)] border p-4 sm:p-5 lg:p-6"
                  >
                    {/* A stretched column all the way down. Pages that pin a
                      control to the bottom edge (the server dock) need the
                      scroll box's real height; a plain block wrapper collapses
                      to its content and the dock floats upwards. */}
                    {error &&
                      !(section === "servers" && screen === "config") &&
                      session && (
                        <p
                          role="alert"
                          className="text-destructive bg-destructive/10 mb-5 rounded-[var(--radius-control)] p-3 text-xs"
                        >
                          {error}
                        </p>
                      )}
                    <div className="main-content-wrapper mx-auto flex w-full max-w-5xl flex-1 flex-col">
                      {/* Signing out closes every server at once, and the
                        request that carried it can fail on the way back. That
                        failure is not something the player can act on: they are
                        already out, and the gate is coming up over this panel.
                        Reporting it put a red line on screen for the frame
                        before the gate mounted — the same flash as the retry
                        card, in a smaller box. */}
                      <AnimatePresence mode="wait" initial={false}>
                        <m.div
                          key={
                            section === "servers"
                              ? screen === "detail"
                                ? `detail-${selected?.id}`
                                : screen
                              : section
                          }
                          initial={{ opacity: 0, y: 8 }}
                          animate={{ opacity: 1, y: 0 }}
                          exit={{ opacity: 0, y: -6 }}
                          transition={{ duration: 0.18 }}
                          data-server-detail-list={
                            section === "servers" && screen === "detail"
                              ? "true"
                              : undefined
                          }
                          className={cn(
                            "flex min-h-full flex-1 flex-col",
                            section === "servers" &&
                              screen === "detail" &&
                              "server-detail-list-pane",
                          )}
                        >
                          {/* The snapshot arrives a moment after the shell does.
                            Until it does, the page shows its own geometry instead
                            of an empty panel — the row of sections is the shape
                            a player learns on first visit. */}
                          {section === "home" && snapshot && session && (
                            <HomeScreen
                              snapshot={snapshot}
                              recentServerId={recentServerId}
                              recentServerUnavailable={recentServerUnavailable}
                              onOpenServer={(server) =>
                                void selectServer(server)
                              }
                              onBrowseServers={() => navigate("servers")}
                            />
                          )}
                          {section === "home" && !snapshot && loading && (
                            <SkeletonServerGrid />
                          )}
                          {section === "settings" && !settings && (
                            <SkeletonSettings />
                          )}
                          {section === "settings" && settings && (
                            <SettingsScreen
                              snapshot={settings}
                              onChange={setSettings}
                              disabled={actionsBusy}
                              providerEmail={
                                snapshot?.config.provider.support_email
                              }
                              telemetryAvailable={Boolean(
                                snapshot?.config.provider.telemetry_url &&
                                snapshot.config.provider.privacy_url,
                              )}
                              telemetryPrivacyUrl={
                                snapshot?.config.provider.telemetry_url &&
                                snapshot.config.provider.privacy_url
                                  ? snapshot.config.provider.privacy_url
                                  : undefined
                              }
                            />
                          )}
                          {section === "account" && session && (
                            <ProfileScreen
                              session={session}
                              providerName={
                                snapshot?.config.provider.name ??
                                t("common.project")
                              }
                              canSync={canSyncSkin}
                              onLogout={() => void logout()}
                              onOpenWardrobe={() => navigate("wardrobe")}
                              disabled={actionsBusy}
                              servers={snapshot?.config.servers ?? []}
                              recentServerId={recentServerId ?? selected?.id}
                            />
                          )}
                          {section === "account" && !session && (
                            // Signing out while this page is open must not leave a
                            // blank panel; the sign-in screen is the honest state.
                            <div className="text-muted-foreground mx-auto flex w-full max-w-3xl flex-col items-start gap-2 py-10 text-xs">
                              <p>{t("status.noSession")}</p>
                            </div>
                          )}
                          {section === "wardrobe" && (
                            <WardrobeScreen
                              username={session?.username}
                              canSync={canSyncSkin}
                              accountKey={session?.username ?? "signed-out"}
                              onAuthRequired={requireAuth}
                              disabled={actionsBusy}
                            />
                          )}
                          {section === "servers" && screen === "config" && (
                            <div className="flex min-h-full items-center justify-center py-4">
                              {mode === "dev-url" ? (
                                <ConfigUrlInput
                                  initialUrl={snapshot?.sourceUrl}
                                  loading={loading}
                                  error={error}
                                  onSubmit={(url) => void loadConfig(url)}
                                />
                              ) : (
                                <ConnectingScreen
                                  loading={loading}
                                  error={error}
                                  unconfigured={mode === "unconfigured"}
                                  onRetry={() =>
                                    void loadConfig(
                                      bakedProvider.configUrl,
                                      true,
                                    )
                                  }
                                />
                              )}
                            </div>
                          )}
                          {section === "servers" &&
                            screen === "account" &&
                            // Not unreachable, and it used to be wrong. Signing in
                            // is a page of its own (see `signedOut`), but this branch
                            // still paints for the frame in which a session ends:
                            // the gate is an `AnimatePresence` child and mounts a
                            // render later, so the shell is drawn once with no
                            // session first. It showed "Нет соединения" with a
                            // retry button — a full-opacity lie, measured at five
                            // frames — because a signed-out launcher was wired to
                            // the same state as a failed fetch.
                            //
                            // There is nothing to report here and nothing to
                            // retry: the gate covers the window. It stays only for
                            // a dev template with no provider at all, where it is
                            // the honest state and the gate never comes.
                            (mode === "unconfigured" ? (
                              <div className="flex min-h-full items-center justify-center py-4">
                                <ConnectingScreen
                                  loading={false}
                                  unconfigured
                                  onRetry={() =>
                                    void loadConfig(
                                      bakedProvider.configUrl,
                                      true,
                                    )
                                  }
                                />
                              </div>
                            ) : null)}
                          {section === "servers" &&
                            screen === "servers" &&
                            !snapshot &&
                            loading && <SkeletonServerGrid />}
                          {section === "servers" &&
                            screen === "servers" &&
                            snapshot && (
                              <ServerList
                                providerName={snapshot.config.provider.name}
                                statusFor={(server) =>
                                  installedIds.has(server.id)
                                    ? t("servers.ready")
                                    : undefined
                                }
                                servers={snapshot.config.servers}
                                installedIds={installedIds}
                                stale={snapshot.stale}
                                refreshing={refreshing}
                                actionsDisabled={actionsBusy}
                                onSelect={(server) => void selectServer(server)}
                                onRefresh={() => void refresh()}
                              />
                            )}
                          {section === "servers" &&
                            screen === "detail" &&
                            snapshot && (
                              <ServerList
                                layout="list-detail"
                                providerName={snapshot.config.provider.name}
                                statusFor={(server) =>
                                  installedIds.has(server.id)
                                    ? t("servers.ready")
                                    : undefined
                                }
                                servers={snapshot.config.servers}
                                installedIds={installedIds}
                                stale={snapshot.stale}
                                refreshing={refreshing}
                                actionsDisabled={actionsBusy}
                                onSelect={(server) => void selectServer(server)}
                                onRefresh={() => void refresh()}
                              />
                            )}
                        </m.div>
                      </AnimatePresence>
                      {selected && session && (
                        <div
                          data-server-detail-pane
                          hidden={section !== "servers" || screen !== "detail"}
                          className="server-detail-pane"
                        >
                          <ServerDetail
                            key={selected.id}
                            active={
                              section === "servers" && screen === "detail"
                            }
                            onCheckPacks={async () => {
                              await refreshConfigForMinecraft();
                              const check = await lineApi.checkPacks(
                                selected.id,
                              );
                              setUnprovedMods(check.unproved);
                              return check;
                            }}
                            onReportPacks={
                              snapshot?.config.provider.support_email
                                ? () =>
                                    lineApi.mailDiagnostics(
                                      snapshot.config.provider.support_email!,
                                    )
                                : undefined
                            }
                            server={selected}
                            providerName={snapshot?.config.provider.name}
                            hasSession={Boolean(session)}
                            receipt={receipt}
                            progress={progress}
                            status={gameStatus}
                            installing={installing}
                            launching={launching}
                            actionsBusy={actionsBusy}
                            installError={installError}
                            launchError={launchError}
                            unprovedMods={unprovedMods}
                            onUnprovedModsChange={setUnprovedMods}
                            onQuarantine={() => setQuarantineOpen(true)}
                            availability={
                              selected.launch_mode === "offline" ||
                              selected.launch_mode === "minecraft" ||
                              Boolean(
                                selected.auth?.launch_ticket_url &&
                                selected.auth?.session_exchange_url,
                              )
                                ? "ready"
                                : "unconfigured"
                            }
                            onBack={() => {
                              if (installing || minecraftBusy)
                                setBackgrounded(true);
                              setScreen("servers");
                            }}
                            onInstall={() => void install()}
                            onCancel={() => void cancel()}
                            onLaunch={() => void launch()}
                            onStop={() => void stopGame()}
                            onHistory={(open) => void openHistory(open)}
                            onRollback={(target) => void rollback(target)}
                            username={session?.username}
                            onRefreshConfig={refreshConfigForMinecraft}
                            onMinecraftBusyChange={setMinecraftBusy}
                            onMinecraftProgressChange={setMinecraftProgress}
                            onMinecraftFeedbackChange={setMinecraftFeedback}
                            allowBackground={installing || minecraftBusy}
                            onAuthRequired={requireAuth}
                            historyOpen={historyOpen}
                            history={history}
                            historyLoading={historyLoading}
                            historyError={historyError}
                          />
                        </div>
                      )}
                    </div>
                  </main>
                  {backgrounded &&
                    selected &&
                    session &&
                    !(section === "servers" && screen === "detail") && (
                      <DownloadWidget
                        serverName={selected.name}
                        active={minecraftBusy || installing}
                        minecraft={
                          selected.launch_mode === "minecraft"
                            ? minecraftProgress
                            : null
                        }
                        progress={
                          selected.launch_mode === "minecraft" ? null : progress
                        }
                        error={
                          selected.launch_mode === "minecraft"
                            ? minecraftFeedback
                            : (installError ?? null)
                        }
                        onOpen={() => {
                          setSection("servers");
                          setScreen("detail");
                          setBackgrounded(false);
                        }}
                        onDismiss={() => setBackgrounded(false)}
                        onCancel={installing ? () => void cancel() : undefined}
                      />
                    )}
                </div>
              </div>
              <AboutDialog
                version={LAUNCHER_VERSION}
                open={aboutOpen}
                onOpenChange={setAboutOpen}
              />
              {tourOpen && session && (
                <LauncherTour onFinish={() => void finishTour()} />
              )}
              {/* Only mounted with a real list and a real server: the dialog
                  acts on exact paths, so it must never open on a guess. */}
              {selected && unprovedMods.length > 0 && (
                <QuarantineDialog
                  open={quarantineOpen}
                  onOpenChange={setQuarantineOpen}
                  serverId={selected.id}
                  paths={unprovedMods}
                  onChanged={(moved) => {
                    setUnprovedMods((previous) =>
                      previous.filter((path) => !moved.includes(path)),
                    );
                    // The refusal it answered no longer holds in full: clear a
                    // message that named files which have now been set aside.
                    if (moved.length === unprovedMods.length)
                      setLaunchError(undefined);
                  }}
                />
              )}
            </div>
            {/* Persistent rail: the last opened server stays one click away from
                the catalogue, the wardrobe and settings. */}
            <footer className="text-muted-foreground/70 relative z-10 flex shrink-0 flex-wrap items-center justify-between gap-2 px-2 pb-1.5 text-[12px]">
              <span className="flex min-w-0 flex-wrap items-center gap-x-2 gap-y-0.5">
                <span>
                  {brand.shortName} | {displayVersion(LAUNCHER_VERSION)}
                </span>
                {/* A pre-1.0 build says so where a player already looks for the
                    version, so a screenshot of a bug can be matched to the
                    build it came from. */}
                {isPrerelease(LAUNCHER_VERSION) && (
                  <span
                    className="text-muted-foreground/80 text-[10px] leading-normal uppercase"
                    title={t("about.channelPreview")}
                  >
                    {t("about.channelPreviewShort")}
                  </span>
                )}
                {brand.attribution.placement === "footer" && <Attribution />}
              </span>
              <span className="flex items-center gap-1.5">
                <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
                {t("status.projectAccount")}
              </span>
            </footer>
          </div>
        </TooltipProvider>
      </MotionConfig>
    </LazyMotion>
  );
}
