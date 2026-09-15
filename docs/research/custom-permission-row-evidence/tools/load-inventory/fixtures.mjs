export function command(code, text, minimum = 24) {
  const bytes = Buffer.from(text + '\0');
  const result = Buffer.alloc(Math.ceil((minimum + bytes.length) / 8) * 8);
  result.writeUInt32LE(code, 0); result.writeUInt32LE(result.length, 4);
  result.writeUInt32LE(minimum, 8); bytes.copy(result, minimum); return result;
}
export function executable(commands) {
  const header = Buffer.alloc(32);
  header.writeUInt32LE(0xfeedfacf); header.writeUInt32LE(0x0100000c, 4);
  header.writeUInt32LE(2, 12); header.writeUInt32LE(commands.length, 16);
  header.writeUInt32LE(commands.reduce((n, c) => n + c.length, 0), 20);
  return Buffer.concat([header, ...commands]);
}
