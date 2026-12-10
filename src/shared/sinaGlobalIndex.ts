export type SinaGlobalIndexDetailType = 'global' | 'us';

export interface SinaGlobalIndexConfig {
  code: string;
  quoteCode: string;
  detailCode: string;
  detailType: SinaGlobalIndexDetailType;
  name: string;
  aliases: string[];
}

export interface SinaGlobalIndexQuote {
  name: string;
  price?: number;
  percent?: number;
  updown?: number;
  open?: number;
  yestclose?: number;
  high?: number;
  low?: number;
  volume?: number;
  time?: string;
}

export const SINA_GLOBAL_INDEXES: SinaGlobalIndexConfig[] = [
  globalIndex('DJIA', 'gb_dji', 'DJI', 'us', '道琼斯', ['DJI', 'DOW', 'DOWJONES']),
  globalIndex('IXIC', 'gb_ixic', 'IXIC', 'us', '纳斯达克综合指数', [
    'NASDAQ',
    'IXIC',
  ]),
  globalIndex('SPX', 'gb_inx', 'INX', 'us', '标普500', ['INX', 'SP500', 'GSPC']),
  globalIndex('NDX100', 'gb_ndx', 'NDX', 'us', '纳斯达克100', [
    'NDX',
    'NAS100',
    'NASDAQ100',
    '纳指100',
  ]),
  globalIndex('FTSE', 'znb_UKX', 'UKX', 'global', '英国富时100', [
    'UKX',
    'FTSE100',
  ]),
  globalIndex('GDAXI', 'znb_DAX', 'DAX', 'global', '德国DAX30', ['DAX', 'DAX30']),
  globalIndex('INDEXCF', 'znb_INDEXCF', 'INDEXCF', 'global', '俄罗斯MICEX指数', [
    'MOEX',
  ]),
  globalIndex('FCHI', 'znb_CAC', 'CAC', 'global', '法国CAC40', ['CAC', 'CAC40']),
  globalIndex('SWI20', 'znb_SWI20', 'SWI20', 'global', '瑞士股票指数', [
    'SMI',
    'SSMI',
  ]),
  globalIndex('FTSEMIB', 'znb_FTSEMIB', 'FTSEMIB', 'global', '富时意大利MIB指数', [
    'MIB',
  ]),
  globalIndex('AEX', 'znb_AEX', 'AEX', 'global', '荷兰AEX指数'),
  globalIndex('IBEX', 'znb_IBEX', 'IBEX', 'global', '西班牙IBEX指数', ['IBEX35']),
  globalIndex('SX5E', 'znb_SX5E', 'SX5E', 'global', '欧洲Stoxx50指数', [
    'STOXX50',
  ]),
  globalIndex('GSPTSE', 'znb_GSPTSE', 'GSPTSE', 'global', '加拿大S&P/TSX指数', [
    'TSX',
    'SPTSX',
  ]),
  globalIndex('MXX', 'znb_MXX', 'MXX', 'global', '墨西哥IPC指数', ['IPC', 'BOLSA']),
  globalIndex('BVSP', 'znb_IBOV', 'IBOV', 'global', '巴西BOVESPA指数', [
    'IBOV',
    'IBOVESPA',
  ]),
  globalIndex('TWII', 'znb_TWJQ', 'TWJQ', 'global', '中国台湾加权指数', ['TWJQ']),
  globalIndex('N225', 'znb_NKY', 'NKY', 'global', '日经225指数', [
    'NKY',
    'NIKKEI225',
  ]),
  globalIndex('STI', 'znb_STI', 'STI', 'global', '新加坡海峡时报指数', ['FSSTI']),
  globalIndex('KS11', 'znb_KOSPI', 'KOSPI', 'global', '韩国KOSPI指数', ['KOSPI']),
  globalIndex('JCI', 'znb_JCI', 'JCI', 'global', '印尼雅加达综合指数', ['JKSE']),
  globalIndex('SENSEX', 'znb_SENSEX', 'SENSEX', 'global', '印度孟买SENSEX指数'),
  globalIndex('AS51', 'znb_AS51', 'AS51', 'global', '澳大利亚S&P/ASX 200', [
    'ASX200',
  ]),
  globalIndex('NZ50', 'znb_NZ250', 'NZ250', 'global', '新西兰NZX 50', [
    'NZ250',
    'NZX50',
  ]),
  globalIndex('CASE', 'znb_CASE', 'CASE', 'global', '埃及CASE 30指数'),
  globalIndex('VN30', 'znb_VN30', 'VN30', 'global', '越南VN30指数'),
  globalIndex('VIX', 'znb_VIX', 'VIX', 'global', 'VIX恐慌指数'),
  globalIndex('N100', 'znb_N100', 'N100', 'global', '泛欧100指数', ['SXE100']),
  globalIndex('XAX', 'znb_XAX', 'XAX', 'global', '全美证券交易所综合指数'),
  globalIndex('BEL20', 'znb_BEL20', 'BEL20', 'global', '比利时BEL20指数'),
];

function globalIndex(
  code: string,
  quoteCode: string,
  detailCode: string,
  detailType: SinaGlobalIndexDetailType,
  name: string,
  aliases: string[] = []
): SinaGlobalIndexConfig {
  return { code, quoteCode, detailCode, detailType, name, aliases };
}

function normalizeIndexCode(code: string): string {
  return code
    .replace(/^(oi|usr|gb)_/i, '')
    .replace(/[^a-z0-9&]/gi, '')
    .toUpperCase();
}

export function resolveSinaGlobalIndex(code: string): SinaGlobalIndexConfig | undefined {
  const normalizedCode = normalizeIndexCode(code);
  return SINA_GLOBAL_INDEXES.find(
    (item) =>
      item.code === normalizedCode ||
      item.aliases.some((alias) => normalizeIndexCode(alias) === normalizedCode)
  );
}

export function searchSinaGlobalIndexes(searchText: string): SinaGlobalIndexConfig[] {
  const keyword = searchText.trim().toUpperCase();
  if (!keyword) return [];
  return SINA_GLOBAL_INDEXES.filter((item) => {
    const names = [item.code, item.name, ...item.aliases].map((value) =>
      value.toUpperCase()
    );
    return names.some((value) => value.includes(keyword));
  });
}

export function getSinaGlobalIndexDetailUrl(code: string): string {
  const config = resolveSinaGlobalIndex(code);
  if (!config) {
    return 'https://finance.sina.com.cn/money/globalindex/?wm=live';
  }
  if (config.detailType === 'us') {
    return `https://stock.finance.sina.com.cn/usstock/quotes/.${encodeURIComponent(
      config.detailCode
    )}.html`;
  }
  return `https://finance.sina.com.cn/stock/globalindex/quotes/${encodeURIComponent(
    config.detailCode
  )}`;
}

export function parseSinaGlobalIndexQuote(
  payload: string,
  quoteCode: string
): SinaGlobalIndexQuote | undefined {
  const marker = `var hq_str_${quoteCode}=`;
  const start = payload.indexOf(marker);
  if (start < 0) return undefined;
  const valueStart = payload.indexOf('"', start + marker.length);
  const valueEnd = valueStart < 0 ? -1 : payload.indexOf('"', valueStart + 1);
  if (valueStart < 0 || valueEnd < 0) return undefined;
  const fields = payload.slice(valueStart + 1, valueEnd).split(',');
  if (!fields[0]) return undefined;

  const isUsIndex = quoteCode.startsWith('gb_') || quoteCode.startsWith('usr_');
  if (isUsIndex) {
    return {
      name: fields[0],
      price: toNumber(fields[1]),
      percent: toNumber(fields[2]),
      time: fields[3] || undefined,
      updown: toNumber(fields[4]),
      open: toNumber(fields[5]),
      high: toNumber(fields[6]),
      low: toNumber(fields[7]),
      volume: toNumber(fields[10]),
      yestclose: toNumber(fields[26]),
    };
  }

  const price = toNumber(fields[1]);
  const updown = toNumber(fields[2]);
  const hasDetailedQuote = fields.length >= 13 && Boolean(fields[6]);
  const yestclose = hasDetailedQuote
    ? toNumber(fields[9])
    : price !== undefined && updown !== undefined
    ? price - updown
    : undefined;
  return {
    name: fields[0],
    price,
    updown,
    percent: toNumber(fields[3]),
    time: hasDetailedQuote
      ? [fields[6], fields[7]].filter(Boolean).join(' ')
      : fields[4] || undefined,
    open: hasDetailedQuote ? toNumber(fields[8]) : undefined,
    yestclose,
    high: hasDetailedQuote ? toNumber(fields[10]) : undefined,
    low: hasDetailedQuote ? toNumber(fields[11]) : undefined,
    volume: hasDetailedQuote ? toNumber(fields[12]) : undefined,
  };
}

function toNumber(value: string | undefined): number | undefined {
  if (!value || value === '--') return undefined;
  const numberValue = Number(value);
  return Number.isFinite(numberValue) ? numberValue : undefined;
}
