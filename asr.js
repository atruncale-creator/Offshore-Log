/* Turns a recording into words, off the main page so the Talk button never freezes. Started by app.js. */
const LIB = 'https://cdn.jsdelivr.net/npm/@huggingface/transformers@3.7.6';
let asr = null;
const load = async () => { const T = await import(LIB); return T.pipeline('automatic-speech-recognition', 'onnx-community/whisper-base.en', {dtype: 'q8', device: 'wasm', progress_callback: p => { if (p.status === 'progress' && p.total > 1e6) postMessage({mb: [Math.round(p.loaded / 1e6), Math.round(p.total / 1e6)]}); }}); };
/* {id, pcm}: pcm is sound at 16,000 samples a second. With no pcm it only gets the model ready. */
onmessage = async v => {
  const {id, pcm} = v.data; let a;
  try { a = await (asr = asr || load()); } catch (_) { asr = null; return postMessage({id, err: 'load'}); }
  try { postMessage({id, text: pcm ? (await a(pcm, {chunk_length_s: 30, stride_length_s: 5})).text || '' : ''}); } catch (_) { postMessage({id, err: 'read'}); }
};
