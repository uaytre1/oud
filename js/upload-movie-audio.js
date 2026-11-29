// Repack the first audio track of a regular QuickTime/MP4 movie. The edit list stays in
// place so the chart's clock is still the original movie's clock. Only audio chunks are read.
const tagAt = (view, offset) => String.fromCharCode(
  view.getUint8(offset), view.getUint8(offset + 1), view.getUint8(offset + 2), view.getUint8(offset + 3),
);
const badMovie = () => new Error('The movie does not have a supported audio track.');

function header(view, start, bound) {
  const size = view.getUint32(start), type = tagAt(view, start + 4);
  const extended = size === 1;
  const width = extended ? 16 : 8;
  const length = extended ? Number(view.getBigUint64(start + 8)) : size || bound - start;
  if (!Number.isSafeInteger(length) || length < width || length > bound - start) throw badMovie();
  return { type, start, body: start + width, end: start + length };
}

function children(view, parent) {
  const result = [];
  for (let at = parent.body; at < parent.end;) {
    if (parent.end - at < 8) throw badMovie();
    const child = header(view, at, parent.end);
    result.push(child);
    at = child.end;
  }
  return result;
}
const child = (view, parent, type) => parent && children(view, parent).find(box => box.type === type);

function boxHeader(type, length) {
  const bytes = new Uint8Array(8);
  new DataView(bytes.buffer).setUint32(0, length);
  for (let i = 0; i < 4; i++) bytes[4 + i] = type.charCodeAt(i);
  return bytes;
}

export async function movieAudio(file) {
  let metadata, fileType;
  const data = [];
  for (let at = 0; at + 8 <= file.size;) {
    const view = new DataView(await file.slice(at, at + 16).arrayBuffer());
    const box = header(view, 0, file.size - at);
    if (box.type === 'moov') metadata = file.slice(at, at + box.end);
    if (box.type === 'ftyp') fileType = file.slice(at, at + box.end);
    if (box.type === 'mdat') data.push({ start: at + box.body, end: at + box.end });
    at += box.end;
  }
  if (!metadata || !data.length || metadata.size > 32 * 1024 * 1024) throw badMovie();
  const bytes = new Uint8Array(await metadata.arrayBuffer()), view = new DataView(bytes.buffer);
  const moov = header(view, 0, bytes.length);
  const movieHeader = child(view, moov, 'mvhd');
  const track = children(view, moov).find(box => {
    if (box.type !== 'trak') return false;
    const handler = child(view, child(view, box, 'mdia'), 'hdlr');
    return handler && handler.body + 12 <= handler.end && tagAt(view, handler.body + 8) === 'soun';
  });
  const samples = child(view, child(view, child(view, track, 'mdia'), 'minf'), 'stbl');
  const desc = child(view, samples, 'stsd');
  const sizes = child(view, samples, 'stsz');
  const mapping = child(view, samples, 'stsc');
  const offsets = child(view, samples, 'stco') || child(view, samples, 'co64');
  if (!movieHeader || !desc || !sizes || !mapping || !offsets ||
      desc.body + 16 > desc.end || sizes.body + 12 > sizes.end ||
      mapping.body + 8 > mapping.end || offsets.body + 8 > offsets.end) throw badMovie();
  const wide = offsets.type === 'co64', offsetWidth = wide ? 8 : 4;
  const fixedSize = view.getUint32(sizes.body + 4), sampleCount = view.getUint32(sizes.body + 8);
  const chunkCount = view.getUint32(offsets.body + 4), runCount = view.getUint32(mapping.body + 4);
  if (!chunkCount || !runCount || offsets.body + 8 + chunkCount * offsetWidth > offsets.end ||
      mapping.body + 8 + runCount * 12 > mapping.end ||
      (!fixedSize && sizes.body + 12 + sampleCount * 4 > sizes.end)) throw badMovie();

  const codec = tagAt(view, desc.body + 12);
  const m4a = new Uint8Array(24), encoder = new TextEncoder();
  m4a.set(boxHeader('ftyp', m4a.length));
  m4a.set(encoder.encode('M4A '), 8);
  m4a.set(encoder.encode('M4A isom'), 16);
  const brand = codec === 'mp4a' ? m4a : fileType;
  if (!brand) throw badMovie();
  const headerSize = movieHeader.end - movieHeader.start + track.end - track.start + 8;
  const audioStart = (brand.size ?? brand.byteLength) + headerSize + 8;
  const payload = [];
  let sample = 0, run = 0, total = 0;
  for (let i = 0; i < chunkCount; i++) {
    const index = offsets.body + 8 + i * offsetWidth;
    const source = wide ? Number(view.getBigUint64(index)) : view.getUint32(index);
    while (run + 1 < runCount && view.getUint32(mapping.body + 8 + (run + 1) * 12) === i + 1) run++;
    const row = mapping.body + 8 + run * 12;
    const count = view.getUint32(row + 4);
    if (!count || view.getUint32(row) > i + 1 || sample + count > sampleCount) throw badMovie();
    let size = fixedSize * count;
    if (!fixedSize) for (let j = 0; j < count; j++) size += view.getUint32(sizes.body + 12 + (sample + j) * 4);
    if (!Number.isSafeInteger(source) || !data.some(m => source >= m.start && source + size <= m.end) ||
        audioStart + total + size > 0xffffffff) throw badMovie();
    if (wide) view.setBigUint64(index, BigInt(audioStart + total));
    else view.setUint32(index, audioStart + total);
    payload.push(file.slice(source, source + size));
    sample += count;
    total += size;
  }
  if (sample !== sampleCount || !total) throw badMovie();
  return new Blob([brand, boxHeader('moov', headerSize), bytes.subarray(movieHeader.start, movieHeader.end),
    bytes.subarray(track.start, track.end), boxHeader('mdat', total + 8), ...payload],
  { type: codec === 'mp4a' ? 'audio/mp4' : 'audio/quicktime' });
}
