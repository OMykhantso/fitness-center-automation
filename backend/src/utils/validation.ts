export const validateQRCode = (qrCode: string): { valid: boolean; error?: string } => {
  if (!qrCode || typeof qrCode !== 'string') {
    return { valid: false, error: 'QR code is required' };
  }

  if (qrCode.trim().length === 0) {
    return { valid: false, error: 'QR code cannot be empty' };
  }

  if (qrCode.length > 255) {
    return { valid: false, error: 'QR code is too long' };
  }

  return { valid: true };
};

export const validateDateRange = (
  startDate?: string,
  endDate?: string
): { valid: boolean; error?: string } => {
  if (startDate) {
    const start = new Date(startDate);
    if (isNaN(start.getTime())) {
      return { valid: false, error: 'Invalid start date format' };
    }
  }

  if (endDate) {
    const end = new Date(endDate);
    if (isNaN(end.getTime())) {
      return { valid: false, error: 'Invalid end date format' };
    }
  }

  if (startDate && endDate) {
    const start = new Date(startDate);
    const end = new Date(endDate);
    if (start > end) {
      return { valid: false, error: 'Start date must be before end date' };
    }
  }

  return { valid: true };
};

export const sanitizeQRCode = (qrCode: string): string => {
  return qrCode.trim().replace(/[^\w\-]/g, '');
};
