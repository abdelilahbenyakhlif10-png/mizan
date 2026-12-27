import { Capacitor } from '@capacitor/core';
import { LocalNotifications } from '@capacitor/local-notifications';
import { Haptics, NotificationType } from '@capacitor/haptics';

const REST_CHANNEL_ID = 'mizan-rest-timer';
const REST_NOTIFICATION_ID = 41001;

export interface NotificationPermissionStatus {
  platform: 'ios' | 'android' | 'web';
  display: 'granted' | 'denied' | 'prompt';
  exactAlarm: 'granted' | 'denied' | 'not_required';
}

export async function getNotificationPermissionStatus(): Promise<NotificationPermissionStatus> {
  const platform = Capacitor.getPlatform() as 'ios' | 'android' | 'web';

  if (!Capacitor.isNativePlatform()) {
    if (typeof Notification === 'undefined') {
      return { platform: 'web', display: 'denied', exactAlarm: 'not_required' };
    }
    const display =
      Notification.permission === 'granted'
        ? 'granted'
        : Notification.permission === 'denied'
          ? 'denied'
          : 'prompt';
    return { platform: 'web', display, exactAlarm: 'not_required' };
  }

  const perm = await LocalNotifications.checkPermissions();
  const display =
    perm.display === 'granted'
      ? 'granted'
      : perm.display === 'denied'
        ? 'denied'
        : 'prompt';

  let exactAlarm: NotificationPermissionStatus['exactAlarm'] = 'not_required';
  if (platform === 'android') {
    try {
      const exact = await LocalNotifications.checkExactNotificationSetting();
      exactAlarm = exact.exact_alarm === 'granted' ? 'granted' : 'denied';
    } catch {
      exactAlarm = 'not_required';
    }
  }

  return { platform, display, exactAlarm };
}

export async function requestNotificationPermission(): Promise<NotificationPermissionStatus> {
  const platform = Capacitor.getPlatform() as 'ios' | 'android' | 'web';

  if (!Capacitor.isNativePlatform()) {
    if (typeof Notification !== 'undefined' && Notification.permission === 'default') {
      await Notification.requestPermission();
    }
    return getNotificationPermissionStatus();
  }

  await LocalNotifications.requestPermissions();

  if (platform === 'android') {
    await ensureAndroidRestChannel();
  }

  return getNotificationPermissionStatus();
}

export async function openAndroidExactAlarmSettings(): Promise<void> {
  if (Capacitor.getPlatform() === 'android') {
    await LocalNotifications.changeExactNotificationSetting();
  }
}

export async function ensureAndroidRestChannel(): Promise<void> {
  if (Capacitor.getPlatform() !== 'android') return;
  try {
    await LocalNotifications.createChannel({
      id: REST_CHANNEL_ID,
      name: 'Chronomètre de repos',
      description: 'Alerte sonore et vibration à la fin du temps de repos',
      importance: 5, // MAX importance for heads-up + sound + vibration
      visibility: 1, // Public (show on lock screen)
      sound: 'default',
      vibration: true,
    });
  } catch {
    // Channel may already exist or not be supported on older webviews
  }
}

/**
 * Cancels any pending rest timer local notification.
 */
export async function cancelRestNotification(): Promise<void> {
  if (!Capacitor.isNativePlatform()) return;
  try {
    await LocalNotifications.cancel({
      notifications: [{ id: REST_NOTIFICATION_ID }],
    });
  } catch {
    // Ignore if none pending
  }
}

/**
 * Schedules a local notification at the exact targetEndAt timestamp.
 * Cancels any previous rest notification first so pause/skip/duration changes never double-fire.
 */
export async function scheduleRestNotification(
  targetEndAtMs: number,
  exerciseName?: string
): Promise<number | null> {
  await cancelRestNotification();

  if (targetEndAtMs <= Date.now() + 500) {
    return null;
  }

  if (!Capacitor.isNativePlatform()) {
    return null;
  }

  const status = await getNotificationPermissionStatus();
  if (status.display !== 'granted') {
    return null;
  }

  const platform = Capacitor.getPlatform();
  if (platform === 'android') {
    await ensureAndroidRestChannel();
  }

  try {
    await LocalNotifications.schedule({
      notifications: [
        {
          id: REST_NOTIFICATION_ID,
          title: 'Repos terminé !',
          body: exerciseName
            ? `Prêt pour la série suivante : ${exerciseName}`
            : 'C’est reparti pour votre prochaine série.',
          channelId: platform === 'android' ? REST_CHANNEL_ID : undefined,
          sound: platform === 'ios' ? 'default' : undefined,
          schedule: {
            at: new Date(targetEndAtMs),
            allowWhileIdle: true,
          },
          extra: { type: 'rest_timer' },
        },
      ],
    });
    return REST_NOTIFICATION_ID;
  } catch {
    return null;
  }
}

/**
 * Plays a crisp original chime using Web Audio API when the timer ends in the foreground,
 * plus native haptic feedback on iOS/Android.
 */
export async function triggerForegroundRestChime(): Promise<void> {
  if (Capacitor.isNativePlatform()) {
    try {
      await Haptics.notification({ type: NotificationType.Success });
    } catch {
      // ignore
    }
  }

  try {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const notes = [587.33, 880]; // D5 -> A5 calm chime
    notes.forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, ctx.currentTime + i * 0.16);
      gain.gain.setValueAtTime(0.0001, ctx.currentTime + i * 0.16);
      gain.gain.exponentialRampToValueAtTime(0.22, ctx.currentTime + i * 0.16 + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + i * 0.16 + 0.35);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(ctx.currentTime + i * 0.16);
      osc.stop(ctx.currentTime + i * 0.16 + 0.36);
    });
  } catch {
    // Web Audio may be blocked if user hasn't interacted yet
  }
}
