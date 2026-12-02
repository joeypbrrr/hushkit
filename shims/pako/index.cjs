'use strict';
const { unzlibSync, zlibSync } = require('fflate');
const toBytes = (input) =>
  input instanceof Uint8Array ? input : typeof input === 'string' ? new TextEncoder().encode(input) : new Uint8Array(input);
function deflate(input, options) {
  const level = options && typeof options.level === 'number' && options.level >= 0 ? Math.min(9, options.level) : 6;
  return zlibSync(toBytes(input), { level });
}
function inflate(input) {
  return unzlibSync(toBytes(input));
}
module.exports = { deflate, inflate, default: { deflate, inflate } };
