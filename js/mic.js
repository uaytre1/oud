// MIC_SHARED (2026-12-11, code review F9: three separate microphone pipelines): ONE microphone stream and ONE source node
// for every screen that listens: the lesson's Listener (js/audio.js), the tuner (js/tuner.js) and Record my oud
// (js/record-oud.js). Each asks openMic(ac) and gets a handle: handle.connect(node) feeds its own analysis from the shared
// source; handle.close() takes only its own connections away. The stream stops when the last handle closes, so the
// phone's mic light goes off as before. The analyses themselves are unchanged (each keeps its own nodes and code), so
// what each screen detects is the same; only the second and third getUserMedia (on iPad a gap, a new route, maybe a
// prompt) are gone when two screens listen in turn or at once.
// Record my oud's capture is an AudioWorklet (js/mic-capture-worklet.js) instead of the deprecated ScriptProcessorNode.
export const MIC_CONSTRAINTS = { audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false, channelCount: 1 } };
let stream = null, source = null, users = 0, asking = null;
const live = (s) => !!s && s.getAudioTracks().some((t) => t.readyState === 'live');

export async function openMic(ac) {
  users++;
  try {
    if (!live(stream)) {
      asking ||= navigator.mediaDevices.getUserMedia(MIC_CONSTRAINTS).finally(() => { asking = null; });
      const s = await asking;
      if (stream !== s) {
        if (stream) stream.getTracks().forEach((t) => t.stop());
        if (source) { try { source.disconnect(); } catch (_) {} }
        stream = s; source = null;
      }
    }
    if (!source || source.context !== ac) source = ac.createMediaStreamSource(stream);
  } catch (e) { users = Math.max(0, users - 1); release(); throw e; }
  const mine = new Set(), s0 = stream, src = source;
  let closed = false;
  return {
    stream: s0, source: src,
    connect(node) { src.connect(node); mine.add(node); return node; },
    close() {
      if (closed) return; closed = true;
      for (const n of mine) { try { src.disconnect(n); } catch (_) {} }
      mine.clear();
      users = Math.max(0, users - 1);
      release();
    },
  };
}
function release() {
  if (users > 0) return;
  if (source) { try { source.disconnect(); } catch (_) {} source = null; }
  if (stream) { stream.getTracks().forEach((t) => t.stop()); stream = null; }
}
export const micUsers = () => users;   // tests

// Record my oud's raw capture: blocks of `size` samples from the worklet, as the ScriptProcessorNode(2048) gave them
export async function captureNode(ac, size, onBlock) {
  await ac.audioWorklet.addModule(new URL('./mic-capture-worklet.js', import.meta.url));
  const node = new AudioWorkletNode(ac, 'mic-capture', { numberOfInputs: 1, numberOfOutputs: 1, outputChannelCount: [1], processorOptions: { size } });
  node.port.onmessage = (e) => onBlock(e.data);
  return node;
}
