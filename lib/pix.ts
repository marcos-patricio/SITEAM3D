export function generatePixPayload(key: string, name: string, city: string, amount: number, txid: string = '***') {
  // Helper to format TLV (Tag-Length-Value)
  const tlv = (id: string, value: string) => {
    const len = value.length.toString().padStart(2, '0');
    return `${id}${len}${value}`;
  };

  // Remove accents and special characters
  const cleanString = (str: string) => str.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-zA-Z0-9 ]/g, '');
  
  // Clean Pix Key: if it looks like a phone or CPF/CNPJ, keep only digits. If email, keep as is.
  const cleanKey = (k: string) => {
    const digits = k.replace(/\D/g, '');
    // If it's a phone (10 or 11 digits) or CPF/CNPJ (11 or 14 digits), use only digits
    if (digits.length >= 10 && !k.includes('@')) return digits;
    return k.trim();
  };

  const pixKey = cleanKey(key);
  const cleanName = (cleanString(name) || 'LOJA').substring(0, 25).toUpperCase();
  const cleanCity = (cleanString(city) || 'CIDADE').substring(0, 15).toUpperCase();

  const payload = [
    tlv('00', '01'), // Payload Format Indicator
    tlv('26', tlv('00', 'br.gov.bcb.pix') + tlv('01', pixKey)), // Merchant Account Information
    tlv('52', '0000'), // Merchant Category Code
    tlv('53', '986'), // Transaction Currency
    amount > 0 ? tlv('54', amount.toFixed(2)) : '', // Transaction Amount
    tlv('58', 'BR'), // Country Code
    tlv('59', cleanName), // Merchant Name
    tlv('60', cleanCity), // Merchant City
    tlv('62', tlv('05', txid || '***')), // Additional Data Field Template
  ].join('');

  const payloadWithCrcPrefix = payload + '6304';
  
  // CRC16-CCITT-FALSE algorithm
  let crc = 0xFFFF;
  for (let i = 0; i < payloadWithCrcPrefix.length; i++) {
    crc ^= payloadWithCrcPrefix.charCodeAt(i) << 8;
    for (let j = 0; j < 8; j++) {
      if ((crc & 0x8000) !== 0) {
        crc = (crc << 1) ^ 0x1021;
      } else {
        crc = crc << 1;
      }
    }
    crc &= 0xFFFF;
  }
  
  const crcHex = crc.toString(16).toUpperCase().padStart(4, '0');
  return payloadWithCrcPrefix + crcHex;
}
