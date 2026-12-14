import Axios from 'axios';
import Log from './log';
import { decode } from 'iconv-lite';

const searchUrl = 'https://proxy.finance.qq.com/ifzqgtimg/appstock/smartbox/search/get';
const stockDataUrl = 'https://qt.gtimg.cn/q=';

export function parseTencentAStockVolumeRatios(
  data: unknown,
  codes: string[]
): Record<string, string> {
  if (!data || typeof data !== 'object' || Array.isArray(data)) {
    throw new Error('Invalid Tencent stock quote response');
  }
  const quotes = new Map<string, unknown>(Object.entries(data));
  const ratios: Record<string, string> = {};
  for (const code of codes) {
    const quote = quotes.get(code);
    if (!Array.isArray(quote)) continue;
    const raw = quote[49];
    if (typeof raw !== 'string' || !raw.trim()) continue;
    const ratio = Number(raw);
    if (Number.isFinite(ratio) && ratio >= 0) ratios[code] = ratio.toFixed(2);
  }
  return ratios;
}

export async function getTencentAStockVolumeRatios(codes: string[]): Promise<Record<string, string>> {
  if (!codes.length) return {};
  const response = await Axios.get('https://qt.gtimg.cn/', {
    params: { q: codes.join(','), fmt: 'json' },
    responseType: 'arraybuffer',
    timeout: 8000,
    transformResponse: [(data) => JSON.parse(decode(data, 'GB18030'))],
  });
  const ratios = parseTencentAStockVolumeRatios(response.data, codes);
  const missing = codes.filter((code) => ratios[code] === undefined);
  if (missing.length) Log.info('Tencent volume ratio unavailable', missing.join(','));
  return ratios;
}

export const searchStockList = async (keyword: string) => {
  Log.info('searchStockList keyword: ', keyword);
  const stockResponse = await Axios.get(searchUrl, {
    params: {
      q: keyword,
    },
  });
  // Log.info('stockResponse: ', stockResponse.data);
  const stockListArray = stockResponse?.data?.data?.stock || [];
  // Log.info('stockListStr: ', stockListArray, keyword);
  const stockList = stockListArray.map((stockItemArr: string[]) => {
    return {
      code: stockItemArr[1].toLowerCase(),
      name: stockItemArr[2],
      market: stockItemArr[0],
      abbreviation: stockItemArr[3],
    };
  });
  Log.info('stockList: ', stockList, keyword);
  return stockList;
};

export const getTencentHKStockData = async (codes: string[]) => {
  // Log.info('before getStockData codes: ', codes);
  const stockDataResponse = await Axios.get(stockDataUrl, {
    responseType: 'arraybuffer',
    params: {
      q: codes.map((code) => `r_${code}`).join(','),
      fmt: 'json',
    },
    transformResponse: [
      (data) => {
        const body = decode(data, 'GBK');
        return JSON.parse(body);
      },
    ],
  });

  const stockDataList = codes.map((code: string) => {
    let codeConfiged = code;
    if (codeConfiged.startsWith('hk')) {
      codeConfiged = 'hk' + codeConfiged.substring(2).toLocaleLowerCase(); // 处理大小写，否则会造成删除不了
    } else {
      codeConfiged = codeConfiged.toLowerCase();
    }
    const rCode = `r_${code}`;
    const stockItemArr = stockDataResponse.data[rCode];
    if (!stockItemArr) {
      return {
        code: codeConfiged,
        name: 'NODATA',
      };
    }
    return {
      code: codeConfiged,
      name: stockItemArr[1],
      price: stockItemArr[3],
      yestclose: stockItemArr[4],
      open: stockItemArr[5],
      high: stockItemArr[33],
      low: stockItemArr[34],
      volume: stockItemArr[36],
      amount: stockItemArr[37],
      buy1: stockItemArr[9],
      sell1: stockItemArr[19],
      time: stockItemArr[30],
    };
  });
  // Log.info('stockDataList: ', stockDataList, codes);
  return stockDataList;
};
