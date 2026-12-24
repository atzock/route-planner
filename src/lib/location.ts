/** Verständliche Meldung zu einem GeolocationPositionError. */
export function locationError(code: number, userAgent: string): string {
  if (code === 1) {
    return /iPhone|iPad|iPod|Macintosh.*Mobile/.test(userAgent)
      ? 'Der Standort ist blockiert. Auf dem iPhone: Einstellungen → Datenschutz & Sicherheit → Ortungsdienste einschalten, dort „Safari-Websites“ (oder deinen Browser) auf „Beim Verwenden“ stellen. Danach die Seite neu laden.'
      : 'Der Standort ist blockiert. Bitte im Browser für diese Seite erlauben und neu laden.';
  }
  if (code === 3) return 'Die Standortsuche hat zu lange gedauert. Bitte noch einmal versuchen.';
  return 'Der Standort lässt sich gerade nicht bestimmen. Bitte Ortungsdienste prüfen oder die Adresse eingeben.';
}
