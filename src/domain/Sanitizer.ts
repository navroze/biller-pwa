/**
 * Input and export sanitization helpers.
 */
export class InputSanitizer {
  static sanitizeColor(value: unknown): string {
    return typeof value === 'string' && /^#[0-9a-fA-F]{6}$/.test(value)
      ? value
      : '#0A84FF';
  }

  static sanitizeIcon(value: unknown): string {
    const str = typeof value === 'string' ? value.trim() : '';
    if (!str) return '💳';
    return Array.from(str).slice(0, 8).join('');
  }

  static sanitizeText(value: unknown, fallback: string, maxLen: number): string {
    const str = String(value ?? '')
      .replace(/[\u0000-\u001F\u007F]/g, ' ')
      .trim()
      .slice(0, maxLen);
    return str || fallback;
  }

  /**
   * Neutralise spreadsheet formula injection before quoting CSV cells.
   */
  static csvCell(value: unknown): string {
    let str = String(value ?? '');
    if (/^[=+\-@\t\r]/.test(str)) {
      str = "'" + str;
    }
    return `"${str.replace(/"/g, '""')}"`;
  }

  static escapeICS(value: unknown): string {
    return String(value ?? '')
      .replace(/\\/g, '\\\\')
      .replace(/;/g, '\\;')
      .replace(/,/g, '\\,')
      .replace(/\r\n|\r|\n/g, '\\n');
  }
}
