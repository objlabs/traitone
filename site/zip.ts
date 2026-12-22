/** Writes a ZIP without compression; the files are small text. */
const TABLE = Uint32Array.from({ length: 256 }, (_, n) => { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; return c; });
const crc = (data: Uint8Array) => { let c = 0xffffffff; for (const byte of data) c = TABLE[(c ^ byte) & 255]! ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0; };

export function zip(files: Record<string, string>, at = new Date()): Uint8Array<ArrayBuffer> {
  const text = new TextEncoder();
  const time = (at.getHours() << 11) | (at.getMinutes() << 5) | (at.getSeconds() >> 1);
  const date = ((at.getFullYear() - 1980) << 9) | ((at.getMonth() + 1) << 5) | at.getDate();
  const chunks: Uint8Array[] = [];
  const index: Uint8Array[] = [];
  let offset = 0;
  const fields = (sizes: [2 | 4, number][]) => {
    const view = new DataView(new ArrayBuffer(sizes.reduce((sum, [size]) => sum + size, 0)));
    let i = 0;
    for (const [size, value] of sizes) { if (size === 2) view.setUint16(i, value, true); else view.setUint32(i, value, true); i += size; }
    return new Uint8Array(view.buffer);
  };
  for (const [path, content] of Object.entries(files)) {
    const name = text.encode(path);
    const data = text.encode(content);
    // Version 2.0, UTF-8 names, stored.
    const shared: [2 | 4, number][] = [[2, 20], [2, 0x800], [2, 0], [2, time], [2, date], [4, crc(data)], [4, data.length], [4, data.length], [2, name.length], [2, 0]];
    const head = fields([[4, 0x04034b50], ...shared]);
    index.push(fields([[4, 0x02014b50], [2, 20], ...shared, [2, 0], [2, 0], [2, 0], [4, 0], [4, offset]]), name);
    chunks.push(head, name, data);
    offset += head.length + name.length + data.length;
  }
  const size = index.reduce((sum, part) => sum + part.length, 0);
  const count = Object.keys(files).length;
  const all = [...chunks, ...index, fields([[4, 0x06054b50], [2, 0], [2, 0], [2, count], [2, count], [4, size], [4, offset], [2, 0]])];
  const out = new Uint8Array(all.reduce((sum, part) => sum + part.length, 0));
  let i = 0;
  for (const part of all) { out.set(part, i); i += part.length; }
  return out;
}
