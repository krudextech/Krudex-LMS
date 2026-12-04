/**
 * Length in seconds of an MP4 file, read from its movie header box ("mvhd"). Returns null when the box is missing.
 * Used by the seed so a sample video's lesson shows the clip's real length.
 */
export function mp4DurationSec(buf: Uint8Array): number | null {
  const view = new DataView(buf.buffer, buf.byteOffset, buf.byteLength);
  for (let i = 4; i + 4 <= buf.length; i++) {
    // "mvhd" box type; the version byte follows the 4-byte type.
    if (buf[i] !== 0x6d || buf[i + 1] !== 0x76 || buf[i + 2] !== 0x68 || buf[i + 3] !== 0x64) continue;
    const version = buf[i + 4];
    const timescale = version === 1 ? view.getUint32(i + 24) : view.getUint32(i + 16);
    const duration = version === 1 ? Number(view.getBigUint64(i + 28)) : view.getUint32(i + 20);
    return timescale > 0 ? duration / timescale : null;
  }
  return null;
}
