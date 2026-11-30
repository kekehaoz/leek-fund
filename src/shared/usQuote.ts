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
