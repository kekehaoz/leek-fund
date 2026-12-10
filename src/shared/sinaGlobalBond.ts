export interface SinaGlobalBondConfig {
  code: string;
  quoteCode: string;
  detailCode: string;
  name: string;
}

export interface SinaGlobalBondQuote {
  name: string;
  open?: number;
  yestclose?: number;
  price?: number;
  high?: number;
  low?: number;
  percent?: number;
  updown?: number;
  volume?: number;
  bondPrice?: number;
  time?: string;
}

export const SINA_GLOBAL_BONDS: SinaGlobalBondConfig[] = [
  bond('US1M', 'globalbd_us1mt', 'us1mt', '美国1月期国债收益率'),
  bond('US3M', 'globalbd_us3mt', 'us3mt', '美国3月期国债收益率'),
  bond('US6M', 'globalbd_us6mt', 'us6mt', '美国6月期国债收益率'),
  bond('US1Y', 'globalbd_us1yt', 'us1yt', '美国1年期国债收益率'),
  bond('US2Y', 'globalbd_us2yt', 'us2yt', '美国2年期国债收益率'),
  bond('US3Y', 'globalbd_us3yt', 'us3yt', '美国3年期国债收益率'),
  bond('US5Y', 'globalbd_us5yt', 'us5yt', '美国5年期国债收益率'),
  bond('US7Y', 'globalbd_us7yt', 'us7yt', '美国7年期国债收益率'),
  bond('US10Y', 'globalbd_us10yt', 'us10yt', '美国10年期国债收益率'),
  bond('US20Y', 'globalbd_us20yt', 'us20yt', '美国20年期国债收益率'),
  bond('US30Y', 'globalbd_us30yt', 'us30yt', '美国30年期国债收益率'),
];

function bond(
  code: string,
  quoteCode: string,
  detailCode: string,
  name: string
): SinaGlobalBondConfig {
  return { code, quoteCode, detailCode, name };
}

export function resolveSinaGlobalBond(code: string): SinaGlobalBondConfig | undefined {
  const normalizedCode = code.replace(/^bond_/i, '').toUpperCase();
  return SINA_GLOBAL_BONDS.find((item) => item.code === normalizedCode);
}

export function searchSinaGlobalBonds(searchText: string): SinaGlobalBondConfig[] {
  const keyword = searchText.trim().toLowerCase();
  if (!keyword) return SINA_GLOBAL_BONDS;
  return SINA_GLOBAL_BONDS.filter((item) => {
    const text = `${item.code} ${item.name} ${item.code.replace('US', '')}`.toLowerCase();
    return (
      text.includes(keyword) ||
      ['美债', '国债', '收益率', 'bond', 'treasury'].some((alias) =>
        keyword.includes(alias)
      ) ||
      /10\s*年/.test(searchText)
    );
  });
}

export function getSinaGlobalBondDetailUrl(code: string): string {
  const config = resolveSinaGlobalBond(code);
  if (!config) {
    return 'https://stock.finance.sina.com.cn/forex/globalbd/';
  }
  return `https://stock.finance.sina.com.cn/forex/globalbd/${encodeURIComponent(
    config.detailCode
  )}.html`;
}

export function parseSinaGlobalBondQuote(
  payload: string,
  quoteCode: string
): SinaGlobalBondQuote | undefined {
  const marker = `var hq_str_${quoteCode}=`;
  const start = payload.indexOf(marker);
  if (start < 0) return undefined;
  const valueStart = payload.indexOf('"', start + marker.length);
  const valueEnd = valueStart < 0 ? -1 : payload.indexOf('"', valueStart + 1);
  if (valueStart < 0 || valueEnd < 0) return undefined;
  const fields = payload.slice(valueStart + 1, valueEnd).split(',');
  if (!fields[0] || fields[3] === undefined) return undefined;
  return {
    name: fields[0],
    open: toNumber(fields[1]),
    yestclose: toNumber(fields[2]),
    price: toNumber(fields[3]),
    high: toNumber(fields[4]),
    low: toNumber(fields[5]),
    volume: toNumber(fields[6]),
    percent: toNumber(fields[7]),
    updown: toNumber(fields[8]),
    time: [fields[12], fields[13]].filter(Boolean).join(' '),
    bondPrice: toNumber(fields[17]),
  };
}

function toNumber(value: string | undefined): number | undefined {
  if (!value || value === '--') return undefined;
  const numberValue = Number(value);
  return Number.isFinite(numberValue) ? numberValue : undefined;
}
