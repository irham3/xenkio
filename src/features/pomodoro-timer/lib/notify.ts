export type NotifyPermission = NotificationPermission | 'unsupported';

export async function requestNotificationPermission(): Promise<NotifyPermission> {
    if (typeof Notification === 'undefined') return 'unsupported';
    return Notification.requestPermission();
}

export async function showNotification(title: string, body: string): Promise<void> {
    // iOS Safari tabs have no Notification at all.
    if (typeof Notification === 'undefined' || Notification.permission !== 'granted') return;
    const options = { body, icon: '/icon-192.png', tag: 'xenkio-pomodoro' };
    try {
        // Android Chrome only allows notifications through the service worker.
        const registration = await navigator.serviceWorker?.getRegistration();
        if (registration) await registration.showNotification(title, options);
        else new Notification(title, options);
    } catch {
        // The toast and chime still announce the change.
    }
}
