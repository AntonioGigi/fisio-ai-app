// Passa a correzioni.js i campioni del microfono del fisioterapista, che restano sul suo computer.
registerProcessor("voce-fisio", class extends AudioWorkletProcessor {
  process([entrata]) { if (entrata[0]?.length) this.port.postMessage(entrata[0].slice()); return true; }
});
