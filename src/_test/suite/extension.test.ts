import * as assert from 'assert';

// You can import and use all API from the 'vscode' module
// as well as import your extension to test it
import * as vscode from 'vscode';
import Axios from 'axios';
import {
	calculateEma,
	calculateZhiXingTrendLines,
} from '../../shared/trendLines';
import { getTencentAStockVolumeRatios, parseTencentAStockVolumeRatios } from '../../shared/tencentStock';
import globalState from '../../globalState';
import { DEFAULT_LABEL_FORMAT } from '../../shared/constant';
import { LeekTreeItem } from '../../shared/leekTreeItem';
import {
	getUsMarketSession,
	getUsMarketTradeDate,
	isCmeIndexFutureOpen,
	isUsMarketOpen,
	resolveUsExtendedPrice,
	resolveUsPremarketPreviousClose,
} from '../../shared/usQuote';
import momentTz = require('moment-timezone');
import { getStockMarketCategory } from '../../shared/utils';
import { StockCategory } from '../../shared/typed';
import {
	getSinaGlobalIndexDetailUrl,
	parseSinaGlobalIndexQuote,
	resolveSinaGlobalIndex,
	searchSinaGlobalIndexes,
} from '../../shared/sinaGlobalIndex';
import {
	getSinaGlobalBondDetailUrl,
	parseSinaGlobalBondQuote,
	resolveSinaGlobalBond,
	searchSinaGlobalBonds,
} from '../../shared/sinaGlobalBond';
// import * as myExtension from '../../extension';

suite('Extension Test Suite', () => {
	vscode.window.showInformationMessage('Start all tests.');

	test('Sample test', () => {
		assert.equal(-1, [1, 2, 3].indexOf(5));
		assert.equal(-1, [1, 2, 3].indexOf(0));
	});

	test('calculates the ZhiXing white line with double EMA10', () => {
		const values = Array.from({ length: 120 }, (_, index) => index + 1);
		const firstEma = calculateEma(values, 10);
		const expected = calculateEma(firstEma, 10).pop();
		assert.equal(calculateZhiXingTrendLines(values).whiteLine, expected);
	});

	test('calculates the yellow line from 14/28/57/114 day SMAs', () => {
		const values = Array.from({ length: 114 }, (_, index) => index + 1);
		const expected = ((107.5 + 100.5 + 86 + 57.5) / 4);
		assert.equal(calculateZhiXingTrendLines(values).yellowLine, expected);
	});

	test('does not publish a yellow line without 114 closes', () => {
		assert.equal(calculateZhiXingTrendLines(Array(113).fill(10)).yellowLine, null);
	});

	test('reads Tencent volume ratios and rejects unavailable values', () => {
		const quote = (ratio: string) => {
			const fields = Array(50).fill('');
			fields[49] = ratio;
			return fields;
		};
		const ratios = parseTencentAStockVolumeRatios({
			sh688025: quote('0.73'),
			sh688143: quote('1.17'),
			sz000001: quote('0'),
			bj430047: quote('-1'),
			sh600000: quote(''),
			sh600001: quote('invalid'),
		}, ['sh688025', 'sh688143', 'sz000001', 'bj430047', 'sh600000', 'sh600001', 'sh600002']);
		assert.deepStrictEqual(ratios, { sh688025: '0.73', sh688143: '1.17', sz000001: '0.00' });
		assert.throws(() => parseTencentAStockVolumeRatios(null, ['sh688025']));
	});

	test('requests A-share ratios in one Tencent quote batch', async () => {
		const previousAdapter = Axios.defaults.adapter;
		try {
			Axios.defaults.adapter = async (config) => {
				assert.equal(config.url, 'https://qt.gtimg.cn/');
				assert.deepStrictEqual(config.params, { q: 'sh688025,sh688143', fmt: 'json' });
				const quote = Array(50).fill('');
				quote[49] = '0.73';
				return {
					config, status: 200, statusText: 'OK', headers: {},
					data: Buffer.from(JSON.stringify({ sh688025: quote })),
				};
			};
			assert.deepStrictEqual(await getTencentAStockVolumeRatios(['sh688025', 'sh688143']), {
				sh688025: '0.73',
			});
		} finally {
			Axios.defaults.adapter = previousAdapter;
		}
	});

	test('shows A-share volume ratio before MA5 with default and simple custom labels', () => {
		const previousFormat = globalState.labelFormat;
		const previousMaLineValueShow = globalState.stockMaLineValueShow;
		try {
			globalState.stockMaLineValueShow = true;
			for (const sidebarStockLabelFormat of [
				DEFAULT_LABEL_FORMAT.sidebarStockLabelFormat,
				'${name}',
				'${name} ${volumeRatio5}',
			]) {
				globalState.labelFormat = { ...previousFormat, sidebarStockLabelFormat };
				const info = {
					code: 'sh600000', name: 'Test', percent: '1', price: '10',
					showLabel: true, isStock: true, volumeRatio5: '1.23', ma5: '77.77',
				};
				const label = new LeekTreeItem(info, undefined).label as string;
				assert.equal((label.match(/1\.23/g) || []).length, 1);
				assert.ok(label.indexOf('77.77') > label.indexOf('1.23'));
				assert.ok(label.indexOf('⚪') > label.indexOf('77.77'));
				assert.ok(!String(new LeekTreeItem({ ...info, code: 'usr_test' }, undefined).label).includes('1.23'));
			}
		} finally {
			globalState.labelFormat = previousFormat;
			globalState.stockMaLineValueShow = previousMaLineValueShow;
		}
	});

	test('uses the regular close when SINA premarket previous close is zero', () => {
		assert.equal(resolveUsPremarketPreviousClose('85.3600', '0.0000'), '85.3600');
	});

	test('prefers SINA premarket previous close when available', () => {
		assert.equal(resolveUsPremarketPreviousClose('292.1100', '292.1100'), '292.1100');
	});

	test('uses extended prices during the new US overnight session', () => {
		assert.equal(resolveUsExtendedPrice('349.4600', '348.5600'), '348.5600');
		assert.equal(resolveUsExtendedPrice('23826.0357', '0.0000'), '23826.0357');
	});

	test('classifies the US 23/5 sessions and maintenance window', () => {
		const at = (value: string) => momentTz.tz(value, 'America/New_York');
		assert.equal(getUsMarketSession(at('2026-12-06 20:59')), 'closed');
		assert.equal(getUsMarketSession(at('2026-12-06 21:00')), 'overnight');
		assert.equal(getUsMarketSession(at('2026-12-07 03:59')), 'overnight');
		assert.equal(getUsMarketSession(at('2026-12-07 04:00')), 'premarket');
		assert.equal(getUsMarketSession(at('2026-12-07 20:00')), 'maintenance');
		assert.equal(getUsMarketSession(at('2026-12-07 21:00')), 'overnight');
		assert.equal(getUsMarketSession(at('2026-12-11 21:00')), 'closed');
	});

	test('assigns US overnight quotes to the next trade date', () => {
		const time = momentTz.tz('2026-12-07 22:30', 'America/New_York');
		assert.equal(getUsMarketTradeDate(time).format('YYYY-MM-DD'), '2026-12-08');
		assert.equal(
			getUsMarketTradeDate(momentTz.tz('2026-12-08 03:30', 'America/New_York')).format(
				'YYYY-MM-DD'
			),
			'2026-12-08'
		);
	});

	test('checks the overnight session against its next trade date', () => {
		const sundayTime = momentTz.tz('2026-12-06 21:00', 'America/New_York');
		assert.equal(isUsMarketOpen(sundayTime), true);
		assert.equal(
			isUsMarketOpen(sundayTime, (tradeDate) => tradeDate.format('YYYY-MM-DD') !== '2026-12-07'),
			false
		);
		assert.equal(
			isUsMarketOpen(momentTz.tz('2026-12-07 20:30', 'America/New_York')),
			false
		);
	});

	test('uses the US market calendar for Nasdaq 100 and other US symbols', () => {
		assert.equal(getStockMarketCategory('oi_NDX100'), StockCategory.US);
		assert.equal(getStockMarketCategory('oi_ndx'), StockCategory.US);
		assert.equal(getStockMarketCategory('usr_qqq'), StockCategory.US);
	});

	test('keeps Asian overseas indices on their regional calendar', () => {
		assert.equal(getStockMarketCategory('oi_N225'), StockCategory.OverseaIndex);
		assert.equal(getStockMarketCategory('oi_KS11'), StockCategory.OverseaIndex);
	});

	test('uses a 23-hour calendar for Nasdaq 100 futures', () => {
		const at = (value: string) => momentTz.tz(value, 'America/Chicago');
		assert.equal(getStockMarketCategory('hf_NQ'), StockCategory.USIndexFuture);
		assert.equal(isCmeIndexFutureOpen(at('2026-12-06 16:59')), false);
		assert.equal(isCmeIndexFutureOpen(at('2026-12-06 17:00')), true);
		assert.equal(isCmeIndexFutureOpen(at('2026-12-07 15:59')), true);
		assert.equal(isCmeIndexFutureOpen(at('2026-12-07 16:00')), false);
		assert.equal(isCmeIndexFutureOpen(at('2026-12-07 17:00')), true);
		assert.equal(isCmeIndexFutureOpen(at('2026-12-11 16:00')), false);
		assert.equal(isCmeIndexFutureOpen(at('2026-12-12 12:00')), false);
	});

	test('maps overseas index codes to Sina quotes and preview pages', () => {
		assert.equal(resolveSinaGlobalIndex('oi_NDX100')?.quoteCode, 'gb_ndx');
		assert.equal(resolveSinaGlobalIndex('oi_N225')?.quoteCode, 'znb_NKY');
		assert.equal(resolveSinaGlobalIndex('oi_KS11')?.detailCode, 'KOSPI');
		assert.equal(
			getSinaGlobalIndexDetailUrl('oi_N225'),
			'https://finance.sina.com.cn/stock/globalindex/quotes/NKY'
		);
		assert.equal(
			getSinaGlobalIndexDetailUrl('oi_NDX100'),
			'https://stock.finance.sina.com.cn/usstock/quotes/.NDX.html'
		);
		assert.equal(
			getSinaGlobalIndexDetailUrl('usr_inx'),
			'https://stock.finance.sina.com.cn/usstock/quotes/.INX.html'
		);
		assert.ok(searchSinaGlobalIndexes('纳斯达克100').some((item) => item.code === 'NDX100'));
	});

	test('parses Sina US and global index quote formats', () => {
		const usQuote = parseSinaGlobalIndexQuote(
			'var hq_str_gb_ndx="纳斯达克100,26852.4388,0.60,2026-12-10 09:16:51,161.0620,26573.7129,26914.2632,26352.2650,31361.3691,22841.4180,1496154156,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,26691.3768";',
			'gb_ndx'
		);
		assert.equal(usQuote?.price, 26852.4388);
		assert.equal(usQuote?.yestclose, 26691.3768);
		assert.equal(usQuote?.high, 26914.2632);

		const globalQuote = parseSinaGlobalIndexQuote(
			'var hq_str_znb_NKY="日经225,59813.82,458.83,0.77,2:12 AM,1759126320,2026-12-10,14:30:01,59722.32,59354.99,60446.61,59214.55,0";',
			'znb_NKY'
		);
		assert.equal(globalQuote?.price, 59813.82);
		assert.equal(globalQuote?.yestclose, 59354.99);
		assert.equal(globalQuote?.time, '2026-12-10 14:30:01');
	});

	test('maps US Treasury yields to Sina quotes and preview pages', () => {
		assert.equal(resolveSinaGlobalBond('bond_US10Y')?.quoteCode, 'globalbd_us10yt');
		assert.equal(
			getSinaGlobalBondDetailUrl('bond_US10Y'),
			'https://stock.finance.sina.com.cn/forex/globalbd/us10yt.html'
		);
		assert.ok(searchSinaGlobalBonds('10年').some((item) => item.code === 'US10Y'));
	});

	test('parses Sina US Treasury yield quotes', () => {
		const quote = parseSinaGlobalBondQuote(
			'var hq_str_globalbd_us10yt="美国10年期国债,4.965,4.963,4.958,4.967,4.925,0,-0.0970,-0.0048,0,0,1796908800,2026-12-10,08:20:00,2036-11-15,5.000,1年2次,100.324,美国";',
			'globalbd_us10yt'
		);
		assert.equal(quote?.price, 4.958);
		assert.equal(quote?.open, 4.965);
		assert.equal(quote?.yestclose, 4.963);
		assert.equal(quote?.updown, -0.0048);
		assert.equal(quote?.time, '2026-12-10 08:20:00');
	});
});
