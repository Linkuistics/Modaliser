// Synthetic byte fixtures only; these are not runnable or valid signed executables.
export function executable(tail = 16) {
  const bytes = Buffer.alloc(256 + tail);
  bytes.writeUInt32LE(0xfeedfacf, 0);
  bytes.writeUInt32LE(0x0100000c, 4); // arm64
  bytes.writeUInt32LE(2, 12); // MH_EXECUTE
  bytes.writeUInt32LE(3, 16);
  bytes.writeUInt32LE(160, 20);
  bytes.writeUInt32LE(25, 32); bytes.writeUInt32LE(72, 36);
  bytes.write('__TEXT', 40); bytes.writeBigUInt64LE(224n, 80);
  bytes.writeUInt32LE(25, 104); bytes.writeUInt32LE(72, 108);
  bytes.write('__LINKEDIT', 112); bytes.writeBigUInt64LE(224n, 144);
  bytes.writeBigUInt64LE(BigInt(32 + tail), 152);
  bytes.writeUInt32LE(29, 176); bytes.writeUInt32LE(16, 180);
  bytes.writeUInt32LE(256, 184); bytes.writeUInt32LE(tail, 188);
  bytes.fill(0x5a, 192, 256); bytes.fill(0xa5, 256);
  return bytes;
}
