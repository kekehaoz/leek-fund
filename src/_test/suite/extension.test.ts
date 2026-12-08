import * as assert from 'assert';

// You can import and use all API from the 'vscode' module
// as well as import your extension to test it
import * as vscode from 'vscode';
import {
	calculateEma,
	calculateZhiXingTrendLines,
} from '../../shared/trendLines';
import {
	getUsMarketSession,
	getUsMarketTradeDate,
	getSinaUsStockDetailUrl,
	isUsMarketOpen,
	resolveUsExtendedPrice,
	resolveUsPremarketPreviousClose,
} from '../../shared/usQuote';
import momentTz = require('moment-timezone');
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

	test('routes US stock details to SINA extended-hours quotes', () => {
		assert.equal(
			getSinaUsStockDetailUrl('usr_aapl'),
			'https://gu.sina.cn/quotes/us/aapl'
		);
		assert.equal(
			getSinaUsStockDetailUrl('gb_brk$b'),
			'https://gu.sina.cn/quotes/us/brk.b'
		);
		assert.equal(getSinaUsStockDetailUrl('sh600000'), '');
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
});
