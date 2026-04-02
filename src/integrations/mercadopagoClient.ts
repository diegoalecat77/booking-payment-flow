function sanitizeStatementDescriptor(name: string): string | undefined {
  const noDiacritics = name.normalize('NFD').replace(/[\u0300-\u036f]/g, '');
  const upper = noDiacritics.toUpperCase();
  const cleaned = upper.replace(/[^A-Z0-9 ]/g, ' ').replace(/\s+/g, ' ').trim();
  const sliced = cleaned.slice(0, 16).trim();
  return sliced || undefined;
}

export function buildMpPreferenceRequest(params: {
  baseUrl: string;
  appointmentId: string;
  businessName: string;
  verificationCode: string;
  amount: number;
  paymentExpiresAt: Date;
}) {
  const baseUrl = params.baseUrl.replace(/\/$/, '');
  const publicPayUrl = `${baseUrl}/pagar/${encodeURIComponent(params.verificationCode)}`;
  const successUrl = `${baseUrl}/mp/return/success/${encodeURIComponent(params.verificationCode)}`;
  const pendingUrl = `${baseUrl}/mp/return/pending/${encodeURIComponent(params.verificationCode)}`;
  const failureUrl = `${baseUrl}/mp/return/failure/${encodeURIComponent(params.verificationCode)}`;
  const webhookUrl = `${baseUrl}/api/mp/webhook?appointment_id=${encodeURIComponent(params.appointmentId)}`;
  const statementDescriptor = sanitizeStatementDescriptor(params.businessName);

  return {
    external_reference: params.appointmentId,
    items: [{
      title: `Seña - ${params.businessName}`,
      quantity: 1,
      currency_id: 'ARS',
      unit_price: Number(params.amount),
    }],
    back_urls: { success: successUrl, pending: pendingUrl, failure: failureUrl },
    auto_return: 'approved',
    binary_mode: true,
    metadata: {
      appointment_id: params.appointmentId,
      verification_code: params.verificationCode,
      pay_url: publicPayUrl,
    },
    notification_url: webhookUrl,
    expires: true,
    expiration_date_to: params.paymentExpiresAt.toISOString(),
    ...(statementDescriptor ? { statement_descriptor: statementDescriptor } : {}),
  };
}

export { sanitizeStatementDescriptor };
