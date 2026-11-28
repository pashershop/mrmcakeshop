import { BRAND_CONFIG } from '@/src/config/brand';

export function formatBDT(amount: number): string {
  return `${BRAND_CONFIG.currency.symbol}${amount.toLocaleString('en-BD')}`;
}

export function generateDemoOrderId(): string {
  const num = Math.floor(1000 + Math.random() * 9000);
  return `MC-DEMO-${num}`;
}

export function validateBangladeshPhone(phone: string): boolean {
  const cleaned = phone.replace(/[\s-]/g, '');
  return /^(\+?88)?01[3-9]\d{8}$/.test(cleaned);
}
