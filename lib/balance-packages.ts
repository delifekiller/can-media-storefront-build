export const balancePackages = [
  { amount: 300, description: '300 TL tutarında dijital bakiye yüklemesi.' },
  { amount: 500, description: '500 TL tutarında dijital bakiye yüklemesi.' },
  { amount: 700, description: '700 TL tutarında dijital bakiye yüklemesi.' },
  { amount: 1_000, description: '1.000 TL tutarında dijital bakiye yüklemesi. Ödeme onayından sonra hesabına otomatik aktarılır.' },
] as const

export function isBalancePackageAmount(amount: string) {
  return balancePackages.some((balancePackage) => balancePackage.amount.toFixed(2) === amount)
}
