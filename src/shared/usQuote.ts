import momentTz = require('moment-timezone');

export const US_MARKET_TIMEZONE = 'America/New_York';
export const CME_INDEX_FUTURE_TIMEZONE = 'America/Chicago';

export type UsMarketSession =
  | 'overnight'
  | 'premarket'
  | 'regular'
  | 'afterhours'
  | 'maintenance'
  | 'closed';

export function resolveUsPremarketPreviousClose(
  regularMarketClose: string,
  premarketPreviousClose: string
): string {
  const premarketValue = Number(premarketPreviousClose);
  if (Number.isFinite(premarketValue) && premarketValue > 0) {
    return premarketPreviousClose;
  }
  return regularMarketClose;
}

export function resolveUsExtendedPrice(
  regularMarketPrice: string,
  extendedHoursPrice: string
): string {
  const extendedValue = Number(extendedHoursPrice);
  if (Number.isFinite(extendedValue) && extendedValue > 0) {
    return extendedHoursPrice;
  }
  return regularMarketPrice;
}

export function getUsMarketSession(time: momentTz.Moment): UsMarketSession {
  const easternTime = time.clone().tz(US_MARKET_TIMEZONE);
  const day = easternTime.day();
  const minutes = easternTime.hour() * 60 + easternTime.minute();

  if (day === 6 || (day === 0 && minutes < 21 * 60)) {
    return 'closed';
  }
  if (day === 5 && minutes >= 21 * 60) {
    return 'closed';
  }
  if (minutes < 4 * 60 || minutes >= 21 * 60) {
    return 'overnight';
  }
  if (minutes < 9 * 60 + 30) {
    return 'premarket';
  }
  if (minutes < 16 * 60) {
    return 'regular';
  }
  if (minutes < 20 * 60) {
    return 'afterhours';
  }
  return 'maintenance';
}

export function getUsMarketTradeDate(time: momentTz.Moment): momentTz.Moment {
  const easternTime = time.clone().tz(US_MARKET_TIMEZONE);
  if (easternTime.hour() >= 21) {
    easternTime.add(1, 'day');
  }
  return easternTime;
}

export function isUsMarketOpen(
  time: momentTz.Moment,
  isTradingDay: (tradeDate: momentTz.Moment) => boolean = () => true
): boolean {
  const session = getUsMarketSession(time);
  if (session === 'closed' || session === 'maintenance') {
    return false;
  }
  return isTradingDay(getUsMarketTradeDate(time));
}

export function isCmeIndexFutureOpen(time: momentTz.Moment): boolean {
  const centralTime = time.clone().tz(CME_INDEX_FUTURE_TIMEZONE);
  const day = centralTime.day();
  const minutes = centralTime.hour() * 60 + centralTime.minute();

  if (day === 6 || (day === 0 && minutes < 17 * 60)) {
    return false;
  }
  if (day === 0) {
    return minutes >= 17 * 60;
  }
  if (day === 5) {
    return minutes < 16 * 60;
  }
  return minutes < 16 * 60 || minutes >= 17 * 60;
}

export function getUsMarketSessionLabel(session: UsMarketSession): string {
  switch (session) {
    case 'overnight':
      return '夜盘行情';
    case 'premarket':
      return '盘前行情';
    case 'regular':
      return '盘中行情';
    case 'afterhours':
      return '盘后行情';
    case 'maintenance':
      return '维护时段';
    default:
      return '';
  }
}
