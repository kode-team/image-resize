// src/image-resize/worker.js?worker&inline
var e = "(function(){let e={START:`START`,END:`END`,PROGRESS:`PROGRESS`,ERROR:`ERROR`};Object.freeze({width:320,height:void 0,format:`jpg`,outputType:`base64`,quality:.75,resample:2,fit:`legacy`,withoutEnlargement:!1,sharpen:0,bgColor:`transparent`});async function t(e,t){let n=await fetch(e,{signal:t});if(!n.ok)throw Error(`Image request failed: HTTP ${n.status}`);return n.blob()}function n(e){return new Promise((t,n)=>{let r=new FileReader;r.onload=e=>t(e.target?.result),r.onerror=()=>n(r.error||/* @__PURE__ */ Error(`File read failed.`)),r.onabort=()=>n(/* @__PURE__ */ Error(`File read aborted.`)),r.readAsDataURL(e)})}function r(e,t,n){return new Promise((r,i)=>{e.toBlob(e=>e?r(e):i(/* @__PURE__ */ Error(`Canvas encoding failed.`)),t,n)})}async function i(e){if(typeof createImageBitmap!=`function`)throw Error(`Worker lacks createImageBitmap.`);try{return await createImageBitmap(e,{imageOrientation:`from-image`})}catch(e){throw Error(`Cannot decode image: unsupported or damaged data.`,{cause:e})}}async function a(e){if(!(e instanceof Blob))return null;let t=new Uint8Array(await e.slice(0,32).arrayBuffer()),n=String.fromCharCode(...t);return n.startsWith(`ÿØÿ`)?`image/jpeg`:n.startsWith(`PNG\\r\n\n`)?`image/png`:n.startsWith(`RIFF`)&&n.slice(8,12)===`WEBP`?`image/webp`:n.slice(4,8)===`ftyp`&&/avif|avis/.test(n)?`image/avif`:null}function o(e,t){if(![e,t].every(e=>Number.isFinite(e)&&e>=1&&e<=32767)||e*t>268435456)throw RangeError(`Unsupported canvas size: ${e} × ${t}`)}function s(e){let t=e.getContext(`2d`);if(!t||t.isContextLost?.())throw Error(`Canvas context unavailable or lost.`);return t}function c(e,t,n,r){let i=e,a=t;return n&&r&&(n>r?r=void 0:n=void 0),n?(i=n,a=n/e*t):r&&(i=r/t*e,a=r),{width:Math.max(1,i),height:Math.max(1,a)}}function l(e,t,n){let r=n.crop?{...n.crop}:{x:0,y:0,width:e,height:t};if(r.x+r.width>e||r.y+r.height>t)throw RangeError(`Crop rectangle exceeds source bounds.`);let{width:i,height:a}=r,{width:o,height:s,fit:l,withoutEnlargement:u}=n,d=c(i,a,o,s);if(o&&s&&(l===`contain`&&(d=o/i<=s/a?c(i,a,o):c(i,a,0,s)),l===`fill`&&(d={width:o,height:s}),l===`cover`)){let e=Math.max(o/i,s/a);r.width=Math.min(i,o/e),r.height=Math.min(a,s/e),r.x+=(i-r.width)/2,r.y+=(a-r.height)/2,d={width:o,height:s},u&&e>1&&(d={width:r.width,height:r.height})}return u&&(d.width=Math.min(d.width,i),d.height=Math.min(d.height,a)),d.width=Math.max(1,d.width),d.height=Math.max(1,d.height),{region:r,size:d}}function u(e,t){if(o(e,t),typeof OffscreenCanvas==`function`)return new OffscreenCanvas(e,t);let n=document.createElement(`canvas`);return n.width=e,n.height=t,n}function d(e,t){let n=e;try{let{size:r,region:i}=l(e.width,e.height,t),a=2**t.resample;for(;a>1&&(r.width*a>=i.width||r.height*a>=i.height);)a/=2;for(;a>=1;){let o=u(Math.floor(r.width*a),Math.floor(r.height*a)),c=s(o);a===1&&t.bgColor!==`transparent`&&(c.fillStyle=t.bgColor,c.fillRect(0,0,o.width,o.height)),n===e?(c.drawImage(e,i.x,i.y,i.width,i.height,0,0,o.width,o.height),e.close()):(c.drawImage(n,0,0,o.width,o.height),n.width=0),n=o,a/=2}return n}catch(t){throw n===e?e.close():n.width=0,t}}function f(e,{rotate:t=0,flipX:n,flipY:r}){if(!t&&!n&&!r)return e;let{width:i,height:a}=e,o=t%180?u(a,i):u(i,a),c=s(o);return c.translate(o.width/2,o.height/2),c.scale(n?-1:1,r?-1:1),c.rotate(t*Math.PI/180),c.drawImage(e,-i/2,-a/2),e.width=0,o}function p(e,t){let{width:n,height:r}=e,i=s(e),a=i.getImageData(0,0,n,r).data,o=i.createImageData(n,r),c=o.data,l=n*4;for(let e=0;e<r;e++){let t=e*l,n=t+l;for(let i=t;i<n;i++)c[i]=5*a[i]-(i>=t+4?a[i-4]:0)-(i<n-4?a[i+4]:0)-(e>0?a[i-l]:0)-(e+1<r?a[i+l]:0)}let d=u(n,r);i.save();try{s(d).putImageData(o,0,0),i.globalAlpha=t,i.drawImage(d,0,0)}finally{i.restore(),d.width=0}}async function m(e,t,{maxBytes:n,quality:r}){let i=await e(r);if(!n||i.size<=n)return i;if(t!==`image/png`&&r>0){let t=0,i=r,a=await e(t);for(let r=0;r<8;r++){let r=(t+i)/2,o=await e(r);o.size<=n?(t=r,a=o):i=r}if(a.size<=n)return a}throw Object.assign(/* @__PURE__ */ RangeError(`Cannot reach maxBytes at this size.`),{code:`SIZE_LIMIT`})}async function h(e,t,i,a){let o=s(e),{outputType:c,format:l}=t;if(c===`canvas`)return e.transferToImageBitmap?e.transferToImageBitmap():createImageBitmap(e);let u=l===`jpg`?`image/jpeg`:`image/${l}`,d,f=await m(async function(t){if(i?.throwIfAborted(),u===`image/avif`&&a){d??=o.getImageData(0,0,e.width,e.height);let n=await a(d,t),r=String.fromCharCode(...new Uint8Array(n).subarray(0,32));if(r.slice(4,8)!==`ftyp`||!r.includes(`avif`))throw Error(`Invalid AVIF output.`);return new Blob([n],{type:u})}let n=e.convertToBlob?await e.convertToBlob({type:u,quality:t}):await r(e,u,t);if(n.type!==u)throw Object.assign(/* @__PURE__ */ Error(`Encoder unavailable: ${u}`),{code:`UNSUPPORTED`});return n},u,t);return c===`blob`?f:n(f)}async function g(e,n,r,o,s){let c,l,u=`FETCH_FAILED`;try{let m=typeof e==`string`?await t(e,o):e;if(u=`DECODE_FAILED`,l=m instanceof ImageBitmap?m:await i(m),r(.3),o?.throwIfAborted(),n.format===`original`&&n.outputType!==`canvas`||n.metadata){let e=n.rendered?null:await a(m);if(n.metadata)return{width:l.width,height:l.height,type:n.rendered?null:e||m.type||null,size:n.rendered?null:m.size};if(!e)throw Object.assign(/* @__PURE__ */ Error(`Original format unavailable.`),{code:`UNSUPPORTED`});n.format=e.slice(6)}u=`RESIZE_FAILED`;let g=l;return l=null,c=d(g,n),c=f(c,n),n.sharpen>0&&p(c,n.sharpen),r(.7),o?.throwIfAborted(),u=`ENCODE_FAILED`,await h(c,n,o,s)}catch(e){throw Object.assign(Error(e.message),{code:typeof e.code==`string`?e.code:u})}finally{l?.close(),c&&(c.width=0)}}self.addEventListener(`messageerror`,()=>{postMessage({key:e.ERROR,error:/* @__PURE__ */ Error(`Cannot deserialize main thread message.`)})}),self.onmessage=async({data:t})=>{let{src:n,options:r}=t,i=t=>{r.progress&&postMessage({key:e.PROGRESS,value:t})};try{let t=await g(n,r,i),a=t instanceof ImageBitmap?[t]:[];try{postMessage({key:e.END,output:t},a)}catch(e){throw a[0]?.close(),e}}catch(t){postMessage({key:e.ERROR,code:t.code,error:t})}}})();\n//# sourceMappingURL=worker-DrqdnIZd.js.map", t = typeof self < "u" && self.Blob && new Blob(["(self.URL || self.webkitURL).revokeObjectURL(self.location.href);", e], { type: "text/javascript;charset=utf-8" });
function n(n) {
	let r;
	try {
		if (!(r = t && (self.URL || self.webkitURL).createObjectURL(t))) throw "";
		let e = new Worker(r, { name: n?.name });
		return e.addEventListener("error", () => {
			(self.URL || self.webkitURL).revokeObjectURL(r);
		}), e;
	} catch {
		return new Worker("data:text/javascript;charset=utf-8," + encodeURIComponent(e), { name: n?.name });
	}
}
// src/image-resize/libs/consts.js
var r = {
	START: "START",
	END: "END",
	PROGRESS: "PROGRESS",
	ERROR: "ERROR"
}, i = Object.freeze({
	width: 320,
	height: void 0,
	format: "jpg",
	outputType: "base64",
	quality: .75,
	resample: 2,
	fit: "legacy",
	withoutEnlargement: !1,
	sharpen: 0,
	bgColor: "transparent"
});
// src/image-resize/libs/checks.js
function a(e = {}) {
	if (!e || typeof e != "object" || Array.isArray(e)) throw TypeError("Expected an options object.");
	let t = {};
	for (let n of Object.keys(i)) t[n] = e[n] === void 0 ? i[n] : e[n];
	if (e.height !== void 0 && e.width === void 0 && (t.width = void 0), e.resample === void 0 && e.reSample !== void 0 && (t.resample = e.reSample), ![
		"legacy",
		"contain",
		"cover",
		"fill"
	].includes(t.fit)) throw TypeError("Invalid fit.");
	if (typeof t.withoutEnlargement != "boolean") throw TypeError("Invalid withoutEnlargement.");
	if (e.signal !== void 0 && !(e.signal instanceof AbortSignal)) throw TypeError("Invalid signal.");
	for (let t of ["onProgress", "avifEncoder"]) if (e[t] !== void 0 && typeof e[t] != "function") throw TypeError(`Invalid ${t}.`);
	if (e.rotate !== void 0) {
		if (![
			0,
			90,
			180,
			270
		].includes(e.rotate)) throw RangeError("Invalid rotate.");
		t.rotate = e.rotate;
	}
	for (let n of ["flipX", "flipY"]) if (e[n] !== void 0) {
		if (typeof e[n] != "boolean") throw TypeError(`Invalid ${n}.`);
		t[n] = e[n];
	}
	if (e.maxBytes !== void 0) {
		if (!Number.isSafeInteger(e.maxBytes) || e.maxBytes < 1 || t.outputType === "canvas") throw RangeError("maxBytes requires a positive integer and encoded output.");
		t.maxBytes = e.maxBytes;
	}
	if (e.crop !== void 0) {
		let { x: n, y: r, width: i, height: a } = e.crop ?? {};
		if (![
			n,
			r,
			i,
			a
		].every(Number.isSafeInteger) || n < 0 || r < 0 || i < 1 || a < 1) throw RangeError("Invalid crop rectangle.");
		t.crop = {
			x: n,
			y: r,
			width: i,
			height: a
		};
	}
	for (let e of [
		"width",
		"height",
		"quality",
		"sharpen",
		"resample"
	]) {
		let n = t[e];
		if (n === void 0) continue;
		if (typeof n != "number" && !(typeof n == "string" && n.trim())) throw TypeError(`Invalid ${e}.`);
		let r = Number(n), i = e === "quality" || e === "sharpen", a = i ? 1 : e === "resample" ? 4 : 2 ** 53 - 1;
		if (!Number.isFinite(r) || r < 0 || r > a || !i && !Number.isInteger(r)) throw RangeError(`Invalid ${e === "resample" ? "resample (reSample)" : e}. Expected ${i ? "a number" : "an integer"} from 0 to ${a}.`);
		t[e] = r;
	}
	if (![
		"jpg",
		"jpeg",
		"png",
		"webp",
		"avif",
		"original"
	].includes(t.format)) throw TypeError("Invalid format.");
	if (![
		"base64",
		"blob",
		"canvas"
	].includes(t.outputType)) throw TypeError("Invalid outputType.");
	if (typeof t.bgColor != "string" || !t.bgColor.trim()) throw TypeError("Invalid bgColor.");
	return t;
}
function o(e) {
	if (!(typeof e == "string" && e.trim()) && !(e instanceof Blob && e.size > 0) && !(e instanceof HTMLImageElement && (e.currentSrc || e.src)) && !((e instanceof HTMLCanvasElement || e instanceof ImageBitmap || typeof OffscreenCanvas == "function" && e instanceof OffscreenCanvas) && e.width && e.height)) throw TypeError("Invalid image data.");
}
function s() {
	for (let e of [
		"createImageBitmap",
		"ImageBitmap",
		"HTMLCanvasElement",
		"Blob",
		"FileReader"
	]) if (typeof globalThis[e] != "function") throw Error(`Unsupported browser API: ${e}`);
}
function c(e) {
	let t = e.getContext("2d");
	if (!t || t.isContextLost?.()) throw Error("Canvas context unavailable or lost.");
	return t;
}
// src/image-resize/libs/files.js
async function l(e, t) {
	let n = await fetch(e, { signal: t });
	if (!n.ok) throw Error(`Image request failed: HTTP ${n.status}`);
	return n.blob();
}
function u(e, t, n) {
	return new Promise((r, i) => {
		e.toBlob((e) => e ? r(e) : i(/* @__PURE__ */ Error("Canvas encoding failed.")), t, n);
	});
}
async function d(e) {
	if (typeof createImageBitmap != "function") throw Error("Worker lacks createImageBitmap.");
	try {
		return await createImageBitmap(e, { imageOrientation: "from-image" });
	} catch (e) {
		throw Error("Cannot decode image: unsupported or damaged data.", { cause: e });
	}
}
async function f(e) {
	if (!(e instanceof Blob)) return null;
	let t = new Uint8Array(await e.slice(0, 32).arrayBuffer()), n = String.fromCharCode(...t);
	return n.startsWith("ÿØÿ") ? "image/jpeg" : n.startsWith("PNG\r\n\n") ? "image/png" : n.startsWith("RIFF") && n.slice(8, 12) === "WEBP" ? "image/webp" : n.slice(4, 8) === "ftyp" && /avif|avis/.test(n) ? "image/avif" : null;
}
// src/image-resize/libs/numbers.js
function p(e, t, n, r) {
	let i = e, a = t;
	return n && r && (n > r ? r = void 0 : n = void 0), n ? (i = n, a = n / e * t) : r && (i = r / t * e, a = r), {
		width: Math.max(1, i),
		height: Math.max(1, a)
	};
}
function m(e, t, n) {
	let r = n.crop ? { ...n.crop } : {
		x: 0,
		y: 0,
		width: e,
		height: t
	};
	if (r.x + r.width > e || r.y + r.height > t) throw RangeError("Crop rectangle exceeds source bounds.");
	let { width: i, height: a } = r, { width: o, height: s, fit: c, withoutEnlargement: l } = n, u = p(i, a, o, s);
	if (o && s && (c === "contain" && (u = o / i <= s / a ? p(i, a, o) : p(i, a, 0, s)), c === "fill" && (u = {
		width: o,
		height: s
	}), c === "cover")) {
		let e = Math.max(o / i, s / a);
		r.width = Math.min(i, o / e), r.height = Math.min(a, s / e), r.x += (i - r.width) / 2, r.y += (a - r.height) / 2, u = {
			width: o,
			height: s
		}, l && e > 1 && (u = {
			width: r.width,
			height: r.height
		});
	}
	return l && (u.width = Math.min(u.width, i), u.height = Math.min(u.height, a)), u.width = Math.max(1, u.width), u.height = Math.max(1, u.height), {
		region: r,
		size: u
	};
}
// src/image-resize/libs/canvas.js
function h(e, t) {
	if (function(e, t) {
		if (![e, t].every((e) => Number.isFinite(e) && e >= 1 && e <= 32767) || e * t > 268435456) throw RangeError(`Unsupported canvas size: ${e} × ${t}`);
	}(e, t), typeof OffscreenCanvas == "function") return new OffscreenCanvas(e, t);
	let n = document.createElement("canvas");
	return n.width = e, n.height = t, n;
}
function g(e, t) {
	let n = e;
	try {
		let { size: r, region: i } = m(e.width, e.height, t), a = 2 ** t.resample;
		for (; a > 1 && (r.width * a >= i.width || r.height * a >= i.height);) a /= 2;
		for (; a >= 1;) {
			let o = h(Math.floor(r.width * a), Math.floor(r.height * a)), s = c(o);
			a === 1 && t.bgColor !== "transparent" && (s.fillStyle = t.bgColor, s.fillRect(0, 0, o.width, o.height)), n === e ? (s.drawImage(e, i.x, i.y, i.width, i.height, 0, 0, o.width, o.height), e.close()) : (s.drawImage(n, 0, 0, o.width, o.height), n.width = 0), n = o, a /= 2;
		}
		return n;
	} catch (t) {
		throw n === e ? e.close() : n.width = 0, t;
	}
}
function _(e, { rotate: t = 0, flipX: n, flipY: r }) {
	if (!t && !n && !r) return e;
	let { width: i, height: a } = e, o = t % 180 ? h(a, i) : h(i, a), s = c(o);
	return s.translate(o.width / 2, o.height / 2), s.scale(n ? -1 : 1, r ? -1 : 1), s.rotate(t * Math.PI / 180), s.drawImage(e, -i / 2, -a / 2), e.width = 0, o;
}
// src/image-resize/libs/filter-sharpen.js
function v(e, t) {
	let { width: n, height: r } = e, i = c(e), a = i.getImageData(0, 0, n, r).data, o = i.createImageData(n, r), s = o.data, l = n * 4;
	for (let e = 0; e < r; e++) {
		let t = e * l, n = t + l;
		for (let i = t; i < n; i++) s[i] = 5 * a[i] - (i >= t + 4 ? a[i - 4] : 0) - (i < n - 4 ? a[i + 4] : 0) - (e > 0 ? a[i - l] : 0) - (e + 1 < r ? a[i + l] : 0);
	}
	let u = h(n, r);
	i.save();
	try {
		c(u).putImageData(o, 0, 0), i.globalAlpha = t, i.drawImage(u, 0, 0);
	} finally {
		i.restore(), u.width = 0;
	}
}
// src/image-resize/libs/output.js
var y = 8;
async function b(e, t, { maxBytes: n, quality: r }) {
	let i = await e(r);
	if (!n || i.size <= n) return i;
	if (t !== "image/png" && r > 0) {
		let t = 0, i = r, a = await e(t);
		for (let r = 0; r < y; r++) {
			let r = (t + i) / 2, o = await e(r);
			o.size <= n ? (t = r, a = o) : i = r;
		}
		if (a.size <= n) return a;
	}
	throw Object.assign(/* @__PURE__ */ RangeError("Cannot reach maxBytes at this size."), { code: "SIZE_LIMIT" });
}
async function x(e, t, n, r) {
	let i = c(e), { outputType: a, format: o } = t;
	if (a === "canvas") return e.transferToImageBitmap ? e.transferToImageBitmap() : createImageBitmap(e);
	let s = o === "jpg" ? "image/jpeg" : `image/${o}`, l, d = await b(async function(t) {
		if (n?.throwIfAborted(), s === "image/avif" && r) {
			l ??= i.getImageData(0, 0, e.width, e.height);
			let n = await r(l, t), a = String.fromCharCode(...new Uint8Array(n).subarray(0, 32));
			if (a.slice(4, 8) !== "ftyp" || !a.includes("avif")) throw Error("Invalid AVIF output.");
			return new Blob([n], { type: s });
		}
		let a = e.convertToBlob ? await e.convertToBlob({
			type: s,
			quality: t
		}) : await u(e, s, t);
		if (a.type !== s) throw Object.assign(/* @__PURE__ */ Error(`Encoder unavailable: ${s}`), { code: "UNSUPPORTED" });
		return a;
	}, s, t);
	return a === "blob" ? d : function(e) {
		return new Promise((t, n) => {
			let r = new FileReader();
			r.onload = (e) => t(e.target?.result), r.onerror = () => n(r.error || /* @__PURE__ */ Error("File read failed.")), r.onabort = () => n(/* @__PURE__ */ Error("File read aborted.")), r.readAsDataURL(e);
		});
	}(d);
}
// src/image-resize/libs/process.js
async function S(e, t, n, r, i) {
	let a, o, s = "FETCH_FAILED";
	try {
		let c = typeof e == "string" ? await l(e, r) : e;
		if (s = "DECODE_FAILED", o = c instanceof ImageBitmap ? c : await d(c), n(.3), r?.throwIfAborted(), t.format === "original" && t.outputType !== "canvas" || t.metadata) {
			let e = t.rendered ? null : await f(c);
			if (t.metadata) return {
				width: o.width,
				height: o.height,
				type: t.rendered ? null : e || c.type || null,
				size: t.rendered ? null : c.size
			};
			if (!e) throw Object.assign(/* @__PURE__ */ Error("Original format unavailable."), { code: "UNSUPPORTED" });
			t.format = e.slice(6);
		}
		s = "RESIZE_FAILED";
		let u = o;
		return o = null, a = g(u, t), a = _(a, t), t.sharpen > 0 && v(a, t.sharpen), n(.7), r?.throwIfAborted(), s = "ENCODE_FAILED", await x(a, t, r, i);
	} catch (e) {
		throw Object.assign(Error(e.message), { code: typeof e.code == "string" ? e.code : s });
	} finally {
		o?.close(), a && (a.width = 0);
	}
}
// src/image-resize/index.js
function C(e, t) {
	let n = Error(t.message, { cause: t });
	return n.name = e === "ABORTED" ? "AbortError" : "ImageResizeError", n.code = e, n;
}
async function w(e) {
	return typeof e == "string" || e instanceof Blob ? e : e instanceof HTMLCanvasElement ? u(e) : (e instanceof HTMLImageElement && await e.decode(), createImageBitmap(e));
}
async function T(e, t, { signal: i, onProgress: a, avifEncoder: o }) {
	let s, c;
	try {
		return await new Promise((l, u) => {
			if (c = () => u(C("ABORTED", /* @__PURE__ */ Error("Resize aborted."))), i?.aborted) return c();
			i?.addEventListener("abort", c, { once: !0 });
			let d = (e) => {
				i?.aborted || a?.(e);
			};
			d(0), i?.aborted || w(e).then((e) => {
				let c = e instanceof ImageBitmap ? e : null;
				if (i?.aborted) c?.close();
				else try {
					if (!(o && ["avif", "original"].includes(t.format)) && typeof Worker == "function" && typeof OffscreenCanvas == "function") try {
						s = new n();
					} catch {}
					if (!s) {
						S(e, t, d, i, o).then((e) => {
							i?.aborted ? e.close?.() : l(e);
						}, (e) => u(C(e.code, e)));
						return;
					}
					t.progress = !!a, s.onerror = (e) => u(C("WORKER_FAILED", e.error || Error(e.message || "Worker failed."))), s.addEventListener("messageerror", () => {
						u(C("WORKER_FAILED", /* @__PURE__ */ Error("Cannot deserialize worker message.")));
					}), s.onmessage = ({ data: e }) => {
						if (e.key === r.PROGRESS) try {
							d(e.value);
						} catch (e) {
							u(C("INVALID_OPTIONS", e));
						}
						else e.key === r.END ? l(e.output) : u(C(e.code || "WORKER_FAILED", e.error || /* @__PURE__ */ Error("Unexpected worker message.")));
					}, s.postMessage({
						key: r.START,
						src: e,
						options: t
					}, c ? [c] : []);
				} catch (e) {
					c?.close(), u(C("WORKER_FAILED", e));
				}
			}, (e) => u(C("INVALID_SOURCE", e)));
		});
	} finally {
		i?.removeEventListener("abort", c), s?.terminate();
	}
}
function E(e, t) {
	return D(e, t, !1);
}
async function D(e, t = {}, n) {
	let r = "INVALID_OPTIONS";
	try {
		let i = a(t);
		r = "UNSUPPORTED", s(), r = "INVALID_SOURCE", o(e), i.metadata = n, i.rendered = typeof e != "string" && !(e instanceof Blob);
		let l = await T(e, i, t);
		if (n || i.outputType !== "canvas") return t.onProgress?.(1), l;
		r = "RESIZE_FAILED";
		try {
			let e = document.createElement("canvas");
			return e.width = l.width, e.height = l.height, c(e).drawImage(l, 0, 0), t.onProgress?.(1), e;
		} finally {
			l.close();
		}
	} catch (e) {
		throw typeof e.code == "string" ? e : C(r, e);
	}
}
E.metadata = (e, t) => D(e, t, !0), E.batch = async (e, t = {}) => {
	if (!Array.isArray(e)) throw C("INVALID_SOURCE", /* @__PURE__ */ TypeError("Expected an array."));
	if (t?.onProgress !== void 0 && typeof t.onProgress != "function") throw C("INVALID_OPTIONS", /* @__PURE__ */ TypeError("Invalid onProgress."));
	let n = [];
	for (let [r, i] of e.entries()) {
		let a = t.onProgress ? (n) => t.onProgress((r + n) / e.length) : void 0;
		n.push(await E(i, {
			...t,
			onProgress: a
		}));
	}
	return n;
};
export { E as default };

//# sourceMappingURL=imageResize.es.js.map