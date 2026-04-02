export type PaymentFlowMode = 'mercadopago' | 'demo' | 'none';

export function resolvePaymentFlowMode(params: { mpConnected?: boolean | null; demoPaymentsEnabled?: boolean | null }): PaymentFlowMode {
  if (params.mpConnected) return 'mercadopago';
  if (params.demoPaymentsEnabled) return 'demo';
  return 'none';
}

export function isStoredDemoPaymentMode(paymentMode?: string | null): boolean {
  return String(paymentMode ?? '').trim().toLowerCase() === 'demo';
}

export function isStoredMercadoPagoPaymentMode(paymentMode?: string | null): boolean {
  return String(paymentMode ?? '').trim().toLowerCase() === 'mercadopago';
}
