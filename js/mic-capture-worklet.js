// Record my oud's capture (MIC_SHARED in js/mic.js): the microphone's first channel in blocks of `size` samples, posted
// to the page in order (in place of the ScriptProcessorNode(2048, 1, 1) it used before). Outputs silence.
class MicCapture extends AudioWorkletProcessor {
  constructor(options) {
    super();
    this.size = (options && options.processorOptions && options.processorOptions.size) || 2048;
    this.buf = new Float32Array(this.size); this.n = 0;
  }
  process(inputs) {
    const ch = inputs[0] && inputs[0][0];
    const len = ch ? ch.length : 128;
    for (let i = 0; i < len; i++) {
      this.buf[this.n++] = ch ? ch[i] : 0;
      if (this.n === this.size) { this.port.postMessage(this.buf, [this.buf.buffer]); this.buf = new Float32Array(this.size); this.n = 0; }
    }
    return true;
  }
}
registerProcessor('mic-capture', MicCapture);
