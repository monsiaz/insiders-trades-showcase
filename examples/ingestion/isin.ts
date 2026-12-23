export function isValidIsin(isin: string): boolean {
  if (!/^[A-Z]{2}[A-Z0-9]{9}[0-9]$/.test(isin)) return false;

  const digits = [...isin].flatMap((char) => [...parseInt(char, 36).toString()].map(Number));
  const luhnSum = digits.reverse().reduce((sum, digit, position) => {
    if (position % 2 === 0) return sum + digit;
    const doubled = digit * 2;
    return sum + (doubled > 9 ? doubled - 9 : doubled);
  }, 0);

  return luhnSum % 10 === 0;
}
