var x1=Object.defineProperty;var I1=(n,o,a)=>o in n?x1(n,o,{enumerable:!0,configurable:!0,writable:!0,value:a}):n[o]=a;var $=(n,o,a)=>I1(n,typeof o!="symbol"?o+"":o,a);var G0={},y0={},q0;function E1(){if(q0)return y0;q0=1,y0.byteLength=i,y0.toByteArray=g,y0.fromByteArray=E;for(var n=[],o=[],a=typeof Uint8Array<"u"?Uint8Array:Array,f="ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/",c=0,l=f.length;c<l;++c)n[c]=f[c],o[f.charCodeAt(c)]=c;o[45]=62,o[95]=63;function h(x){var B=x.length;if(B%4>0)throw new Error("Invalid string. Length must be a multiple of 4");var b=x.indexOf("=");b===-1&&(b=B);var S=b===B?0:4-b%4;return[b,S]}function i(x){var B=h(x),b=B[0],S=B[1];return(b+S)*3/4-S}function p(x,B,b){return(B+b)*3/4-b}function g(x){var B,b=h(x),S=b[0],U=b[1],F=new a(p(x,S,U)),A=0,w=U>0?S-4:S,_;for(_=0;_<w;_+=4)B=o[x.charCodeAt(_)]<<18|o[x.charCodeAt(_+1)]<<12|o[x.charCodeAt(_+2)]<<6|o[x.charCodeAt(_+3)],F[A++]=B>>16&255,F[A++]=B>>8&255,F[A++]=B&255;return U===2&&(B=o[x.charCodeAt(_)]<<2|o[x.charCodeAt(_+1)]>>4,F[A++]=B&255),U===1&&(B=o[x.charCodeAt(_)]<<10|o[x.charCodeAt(_+1)]<<4|o[x.charCodeAt(_+2)]>>2,F[A++]=B>>8&255,F[A++]=B&255),F}function I(x){return n[x>>18&63]+n[x>>12&63]+n[x>>6&63]+n[x&63]}function m(x,B,b){for(var S,U=[],F=B;F<b;F+=3)S=(x[F]<<16&16711680)+(x[F+1]<<8&65280)+(x[F+2]&255),U.push(I(S));return U.join("")}function E(x){for(var B,b=x.length,S=b%3,U=[],F=16383,A=0,w=b-S;A<w;A+=F)U.push(m(x,A,A+F>w?w:A+F));return S===1?(B=x[b-1],U.push(n[B>>2]+n[B<<4&63]+"==")):S===2&&(B=(x[b-2]<<8)+x[b-1],U.push(n[B>>10]+n[B>>4&63]+n[B<<2&63]+"=")),U.join("")}return y0}var U0={};/*! ieee754. BSD-3-Clause License. Feross Aboukhadijeh <https://feross.org/opensource> */var W0;function _1(){return W0||(W0=1,U0.read=function(n,o,a,f,c){var l,h,i=c*8-f-1,p=(1<<i)-1,g=p>>1,I=-7,m=a?c-1:0,E=a?-1:1,x=n[o+m];for(m+=E,l=x&(1<<-I)-1,x>>=-I,I+=i;I>0;l=l*256+n[o+m],m+=E,I-=8);for(h=l&(1<<-I)-1,l>>=-I,I+=f;I>0;h=h*256+n[o+m],m+=E,I-=8);if(l===0)l=1-g;else{if(l===p)return h?NaN:(x?-1:1)*(1/0);h=h+Math.pow(2,f),l=l-g}return(x?-1:1)*h*Math.pow(2,l-f)},U0.write=function(n,o,a,f,c,l){var h,i,p,g=l*8-c-1,I=(1<<g)-1,m=I>>1,E=c===23?Math.pow(2,-24)-Math.pow(2,-77):0,x=f?0:l-1,B=f?1:-1,b=o<0||o===0&&1/o<0?1:0;for(o=Math.abs(o),isNaN(o)||o===1/0?(i=isNaN(o)?1:0,h=I):(h=Math.floor(Math.log(o)/Math.LN2),o*(p=Math.pow(2,-h))<1&&(h--,p*=2),h+m>=1?o+=E/p:o+=E*Math.pow(2,1-m),o*p>=2&&(h++,p/=2),h+m>=I?(i=0,h=I):h+m>=1?(i=(o*p-1)*Math.pow(2,c),h=h+m):(i=o*Math.pow(2,m-1)*Math.pow(2,c),h=0));c>=8;n[a+x]=i&255,x+=B,i/=256,c-=8);for(h=h<<c|i,g+=c;g>0;n[a+x]=h&255,x+=B,h/=256,g-=8);n[a+x-B]|=b*128}),U0}/*!
 * The buffer module from node.js, for the browser.
 *
 * @author   Feross Aboukhadijeh <https://feross.org>
 * @license  MIT
 */var z0;function B1(){return z0||(z0=1,(function(n){const o=E1(),a=_1(),f=typeof Symbol=="function"&&typeof Symbol.for=="function"?Symbol.for("nodejs.util.inspect.custom"):null;n.Buffer=i,n.SlowBuffer=F,n.INSPECT_MAX_BYTES=50;const c=2147483647;n.kMaxLength=c,i.TYPED_ARRAY_SUPPORT=l(),!i.TYPED_ARRAY_SUPPORT&&typeof console<"u"&&typeof console.error=="function"&&console.error("This browser lacks typed array (Uint8Array) support which is required by `buffer` v5.x. Use `buffer` v4.x if you require old browser support.");function l(){try{const r=new Uint8Array(1),e={foo:function(){return 42}};return Object.setPrototypeOf(e,Uint8Array.prototype),Object.setPrototypeOf(r,e),r.foo()===42}catch{return!1}}Object.defineProperty(i.prototype,"parent",{enumerable:!0,get:function(){if(i.isBuffer(this))return this.buffer}}),Object.defineProperty(i.prototype,"offset",{enumerable:!0,get:function(){if(i.isBuffer(this))return this.byteOffset}});function h(r){if(r>c)throw new RangeError('The value "'+r+'" is invalid for option "size"');const e=new Uint8Array(r);return Object.setPrototypeOf(e,i.prototype),e}function i(r,e,t){if(typeof r=="number"){if(typeof e=="string")throw new TypeError('The "string" argument must be of type string. Received type number');return m(r)}return p(r,e,t)}i.poolSize=8192;function p(r,e,t){if(typeof r=="string")return E(r,e);if(ArrayBuffer.isView(r))return B(r);if(r==null)throw new TypeError("The first argument must be one of type string, Buffer, ArrayBuffer, Array, or Array-like Object. Received type "+typeof r);if(W(r,ArrayBuffer)||r&&W(r.buffer,ArrayBuffer)||typeof SharedArrayBuffer<"u"&&(W(r,SharedArrayBuffer)||r&&W(r.buffer,SharedArrayBuffer)))return b(r,e,t);if(typeof r=="number")throw new TypeError('The "value" argument must not be of type number. Received type number');const s=r.valueOf&&r.valueOf();if(s!=null&&s!==r)return i.from(s,e,t);const u=S(r);if(u)return u;if(typeof Symbol<"u"&&Symbol.toPrimitive!=null&&typeof r[Symbol.toPrimitive]=="function")return i.from(r[Symbol.toPrimitive]("string"),e,t);throw new TypeError("The first argument must be one of type string, Buffer, ArrayBuffer, Array, or Array-like Object. Received type "+typeof r)}i.from=function(r,e,t){return p(r,e,t)},Object.setPrototypeOf(i.prototype,Uint8Array.prototype),Object.setPrototypeOf(i,Uint8Array);function g(r){if(typeof r!="number")throw new TypeError('"size" argument must be of type number');if(r<0)throw new RangeError('The value "'+r+'" is invalid for option "size"')}function I(r,e,t){return g(r),r<=0?h(r):e!==void 0?typeof t=="string"?h(r).fill(e,t):h(r).fill(e):h(r)}i.alloc=function(r,e,t){return I(r,e,t)};function m(r){return g(r),h(r<0?0:U(r)|0)}i.allocUnsafe=function(r){return m(r)},i.allocUnsafeSlow=function(r){return m(r)};function E(r,e){if((typeof e!="string"||e==="")&&(e="utf8"),!i.isEncoding(e))throw new TypeError("Unknown encoding: "+e);const t=A(r,e)|0;let s=h(t);const u=s.write(r,e);return u!==t&&(s=s.slice(0,u)),s}function x(r){const e=r.length<0?0:U(r.length)|0,t=h(e);for(let s=0;s<e;s+=1)t[s]=r[s]&255;return t}function B(r){if(W(r,Uint8Array)){const e=new Uint8Array(r);return b(e.buffer,e.byteOffset,e.byteLength)}return x(r)}function b(r,e,t){if(e<0||r.byteLength<e)throw new RangeError('"offset" is outside of buffer bounds');if(r.byteLength<e+(t||0))throw new RangeError('"length" is outside of buffer bounds');let s;return e===void 0&&t===void 0?s=new Uint8Array(r):t===void 0?s=new Uint8Array(r,e):s=new Uint8Array(r,e,t),Object.setPrototypeOf(s,i.prototype),s}function S(r){if(i.isBuffer(r)){const e=U(r.length)|0,t=h(e);return t.length===0||r.copy(t,0,0,e),t}if(r.length!==void 0)return typeof r.length!="number"||m0(r.length)?h(0):x(r);if(r.type==="Buffer"&&Array.isArray(r.data))return x(r.data)}function U(r){if(r>=c)throw new RangeError("Attempt to allocate Buffer larger than maximum size: 0x"+c.toString(16)+" bytes");return r|0}function F(r){return+r!=r&&(r=0),i.alloc(+r)}i.isBuffer=function(e){return e!=null&&e._isBuffer===!0&&e!==i.prototype},i.compare=function(e,t){if(W(e,Uint8Array)&&(e=i.from(e,e.offset,e.byteLength)),W(t,Uint8Array)&&(t=i.from(t,t.offset,t.byteLength)),!i.isBuffer(e)||!i.isBuffer(t))throw new TypeError('The "buf1", "buf2" arguments must be one of type Buffer or Uint8Array');if(e===t)return 0;let s=e.length,u=t.length;for(let d=0,y=Math.min(s,u);d<y;++d)if(e[d]!==t[d]){s=e[d],u=t[d];break}return s<u?-1:u<s?1:0},i.isEncoding=function(e){switch(String(e).toLowerCase()){case"hex":case"utf8":case"utf-8":case"ascii":case"latin1":case"binary":case"base64":case"ucs2":case"ucs-2":case"utf16le":case"utf-16le":return!0;default:return!1}},i.concat=function(e,t){if(!Array.isArray(e))throw new TypeError('"list" argument must be an Array of Buffers');if(e.length===0)return i.alloc(0);let s;if(t===void 0)for(t=0,s=0;s<e.length;++s)t+=e[s].length;const u=i.allocUnsafe(t);let d=0;for(s=0;s<e.length;++s){let y=e[s];if(W(y,Uint8Array))d+y.length>u.length?(i.isBuffer(y)||(y=i.from(y)),y.copy(u,d)):Uint8Array.prototype.set.call(u,y,d);else if(i.isBuffer(y))y.copy(u,d);else throw new TypeError('"list" argument must be an Array of Buffers');d+=y.length}return u};function A(r,e){if(i.isBuffer(r))return r.length;if(ArrayBuffer.isView(r)||W(r,ArrayBuffer))return r.byteLength;if(typeof r!="string")throw new TypeError('The "string" argument must be one of type string, Buffer, or ArrayBuffer. Received type '+typeof r);const t=r.length,s=arguments.length>2&&arguments[2]===!0;if(!s&&t===0)return 0;let u=!1;for(;;)switch(e){case"ascii":case"latin1":case"binary":return t;case"utf8":case"utf-8":return p0(r).length;case"ucs2":case"ucs-2":case"utf16le":case"utf-16le":return t*2;case"hex":return t>>>1;case"base64":return g0(r).length;default:if(u)return s?-1:p0(r).length;e=(""+e).toLowerCase(),u=!0}}i.byteLength=A;function w(r,e,t){let s=!1;if((e===void 0||e<0)&&(e=0),e>this.length||((t===void 0||t>this.length)&&(t=this.length),t<=0)||(t>>>=0,e>>>=0,t<=e))return"";for(r||(r="utf8");;)switch(r){case"hex":return n0(this,e,t);case"utf8":case"utf-8":return E0(this,e,t);case"ascii":return u0(this,e,t);case"latin1":case"binary":return B0(this,e,t);case"base64":return r0(this,e,t);case"ucs2":case"ucs-2":case"utf16le":case"utf-16le":return o0(this,e,t);default:if(s)throw new TypeError("Unknown encoding: "+r);r=(r+"").toLowerCase(),s=!0}}i.prototype._isBuffer=!0;function _(r,e,t){const s=r[e];r[e]=r[t],r[t]=s}i.prototype.swap16=function(){const e=this.length;if(e%2!==0)throw new RangeError("Buffer size must be a multiple of 16-bits");for(let t=0;t<e;t+=2)_(this,t,t+1);return this},i.prototype.swap32=function(){const e=this.length;if(e%4!==0)throw new RangeError("Buffer size must be a multiple of 32-bits");for(let t=0;t<e;t+=4)_(this,t,t+3),_(this,t+1,t+2);return this},i.prototype.swap64=function(){const e=this.length;if(e%8!==0)throw new RangeError("Buffer size must be a multiple of 64-bits");for(let t=0;t<e;t+=8)_(this,t,t+7),_(this,t+1,t+6),_(this,t+2,t+5),_(this,t+3,t+4);return this},i.prototype.toString=function(){const e=this.length;return e===0?"":arguments.length===0?E0(this,0,e):w.apply(this,arguments)},i.prototype.toLocaleString=i.prototype.toString,i.prototype.equals=function(e){if(!i.isBuffer(e))throw new TypeError("Argument must be a Buffer");return this===e?!0:i.compare(this,e)===0},i.prototype.inspect=function(){let e="";const t=n.INSPECT_MAX_BYTES;return e=this.toString("hex",0,t).replace(/(.{2})/g,"$1 ").trim(),this.length>t&&(e+=" ... "),"<Buffer "+e+">"},f&&(i.prototype[f]=i.prototype.inspect),i.prototype.compare=function(e,t,s,u,d){if(W(e,Uint8Array)&&(e=i.from(e,e.offset,e.byteLength)),!i.isBuffer(e))throw new TypeError('The "target" argument must be one of type Buffer or Uint8Array. Received type '+typeof e);if(t===void 0&&(t=0),s===void 0&&(s=e?e.length:0),u===void 0&&(u=0),d===void 0&&(d=this.length),t<0||s>e.length||u<0||d>this.length)throw new RangeError("out of range index");if(u>=d&&t>=s)return 0;if(u>=d)return-1;if(t>=s)return 1;if(t>>>=0,s>>>=0,u>>>=0,d>>>=0,this===e)return 0;let y=d-u,R=s-t;const O=Math.min(y,R),L=this.slice(u,d),D=e.slice(t,s);for(let k=0;k<O;++k)if(L[k]!==D[k]){y=L[k],R=D[k];break}return y<R?-1:R<y?1:0};function C(r,e,t,s,u){if(r.length===0)return-1;if(typeof t=="string"?(s=t,t=0):t>2147483647?t=2147483647:t<-2147483648&&(t=-2147483648),t=+t,m0(t)&&(t=u?0:r.length-1),t<0&&(t=r.length+t),t>=r.length){if(u)return-1;t=r.length-1}else if(t<0)if(u)t=0;else return-1;if(typeof e=="string"&&(e=i.from(e,s)),i.isBuffer(e))return e.length===0?-1:j(r,e,t,s,u);if(typeof e=="number")return e=e&255,typeof Uint8Array.prototype.indexOf=="function"?u?Uint8Array.prototype.indexOf.call(r,e,t):Uint8Array.prototype.lastIndexOf.call(r,e,t):j(r,[e],t,s,u);throw new TypeError("val must be string, number or Buffer")}function j(r,e,t,s,u){let d=1,y=r.length,R=e.length;if(s!==void 0&&(s=String(s).toLowerCase(),s==="ucs2"||s==="ucs-2"||s==="utf16le"||s==="utf-16le")){if(r.length<2||e.length<2)return-1;d=2,y/=2,R/=2,t/=2}function O(D,k){return d===1?D[k]:D.readUInt16BE(k*d)}let L;if(u){let D=-1;for(L=t;L<y;L++)if(O(r,L)===O(e,D===-1?0:L-D)){if(D===-1&&(D=L),L-D+1===R)return D*d}else D!==-1&&(L-=L-D),D=-1}else for(t+R>y&&(t=y-R),L=t;L>=0;L--){let D=!0;for(let k=0;k<R;k++)if(O(r,L+k)!==O(e,k)){D=!1;break}if(D)return L}return-1}i.prototype.includes=function(e,t,s){return this.indexOf(e,t,s)!==-1},i.prototype.indexOf=function(e,t,s){return C(this,e,t,s,!0)},i.prototype.lastIndexOf=function(e,t,s){return C(this,e,t,s,!1)};function T(r,e,t,s){t=Number(t)||0;const u=r.length-t;s?(s=Number(s),s>u&&(s=u)):s=u;const d=e.length;s>d/2&&(s=d/2);let y;for(y=0;y<s;++y){const R=parseInt(e.substr(y*2,2),16);if(m0(R))return y;r[t+y]=R}return y}function z(r,e,t,s){return Z(p0(e,r.length-t),r,t,s)}function K(r,e,t,s){return Z(A0(e),r,t,s)}function v(r,e,t,s){return Z(g0(e),r,t,s)}function P(r,e,t,s){return Z($0(e,r.length-t),r,t,s)}i.prototype.write=function(e,t,s,u){if(t===void 0)u="utf8",s=this.length,t=0;else if(s===void 0&&typeof t=="string")u=t,s=this.length,t=0;else if(isFinite(t))t=t>>>0,isFinite(s)?(s=s>>>0,u===void 0&&(u="utf8")):(u=s,s=void 0);else throw new Error("Buffer.write(string, encoding, offset[, length]) is no longer supported");const d=this.length-t;if((s===void 0||s>d)&&(s=d),e.length>0&&(s<0||t<0)||t>this.length)throw new RangeError("Attempt to write outside buffer bounds");u||(u="utf8");let y=!1;for(;;)switch(u){case"hex":return T(this,e,t,s);case"utf8":case"utf-8":return z(this,e,t,s);case"ascii":case"latin1":case"binary":return K(this,e,t,s);case"base64":return v(this,e,t,s);case"ucs2":case"ucs-2":case"utf16le":case"utf-16le":return P(this,e,t,s);default:if(y)throw new TypeError("Unknown encoding: "+u);u=(""+u).toLowerCase(),y=!0}},i.prototype.toJSON=function(){return{type:"Buffer",data:Array.prototype.slice.call(this._arr||this,0)}};function r0(r,e,t){return e===0&&t===r.length?o.fromByteArray(r):o.fromByteArray(r.slice(e,t))}function E0(r,e,t){t=Math.min(r.length,t);const s=[];let u=e;for(;u<t;){const d=r[u];let y=null,R=d>239?4:d>223?3:d>191?2:1;if(u+R<=t){let O,L,D,k;switch(R){case 1:d<128&&(y=d);break;case 2:O=r[u+1],(O&192)===128&&(k=(d&31)<<6|O&63,k>127&&(y=k));break;case 3:O=r[u+1],L=r[u+2],(O&192)===128&&(L&192)===128&&(k=(d&15)<<12|(O&63)<<6|L&63,k>2047&&(k<55296||k>57343)&&(y=k));break;case 4:O=r[u+1],L=r[u+2],D=r[u+3],(O&192)===128&&(L&192)===128&&(D&192)===128&&(k=(d&15)<<18|(O&63)<<12|(L&63)<<6|D&63,k>65535&&k<1114112&&(y=k))}}y===null?(y=65533,R=1):y>65535&&(y-=65536,s.push(y>>>10&1023|55296),y=56320|y&1023),s.push(y),u+=R}return _0(s)}const q=4096;function _0(r){const e=r.length;if(e<=q)return String.fromCharCode.apply(String,r);let t="",s=0;for(;s<e;)t+=String.fromCharCode.apply(String,r.slice(s,s+=q));return t}function u0(r,e,t){let s="";t=Math.min(r.length,t);for(let u=e;u<t;++u)s+=String.fromCharCode(r[u]&127);return s}function B0(r,e,t){let s="";t=Math.min(r.length,t);for(let u=e;u<t;++u)s+=String.fromCharCode(r[u]);return s}function n0(r,e,t){const s=r.length;(!e||e<0)&&(e=0),(!t||t<0||t>s)&&(t=s);let u="";for(let d=e;d<t;++d)u+=b0[r[d]];return u}function o0(r,e,t){const s=r.slice(e,t);let u="";for(let d=0;d<s.length-1;d+=2)u+=String.fromCharCode(s[d]+s[d+1]*256);return u}i.prototype.slice=function(e,t){const s=this.length;e=~~e,t=t===void 0?s:~~t,e<0?(e+=s,e<0&&(e=0)):e>s&&(e=s),t<0?(t+=s,t<0&&(t=0)):t>s&&(t=s),t<e&&(t=e);const u=this.subarray(e,t);return Object.setPrototypeOf(u,i.prototype),u};function N(r,e,t){if(r%1!==0||r<0)throw new RangeError("offset is not uint");if(r+e>t)throw new RangeError("Trying to access beyond buffer length")}i.prototype.readUintLE=i.prototype.readUIntLE=function(e,t,s){e=e>>>0,t=t>>>0,s||N(e,t,this.length);let u=this[e],d=1,y=0;for(;++y<t&&(d*=256);)u+=this[e+y]*d;return u},i.prototype.readUintBE=i.prototype.readUIntBE=function(e,t,s){e=e>>>0,t=t>>>0,s||N(e,t,this.length);let u=this[e+--t],d=1;for(;t>0&&(d*=256);)u+=this[e+--t]*d;return u},i.prototype.readUint8=i.prototype.readUInt8=function(e,t){return e=e>>>0,t||N(e,1,this.length),this[e]},i.prototype.readUint16LE=i.prototype.readUInt16LE=function(e,t){return e=e>>>0,t||N(e,2,this.length),this[e]|this[e+1]<<8},i.prototype.readUint16BE=i.prototype.readUInt16BE=function(e,t){return e=e>>>0,t||N(e,2,this.length),this[e]<<8|this[e+1]},i.prototype.readUint32LE=i.prototype.readUInt32LE=function(e,t){return e=e>>>0,t||N(e,4,this.length),(this[e]|this[e+1]<<8|this[e+2]<<16)+this[e+3]*16777216},i.prototype.readUint32BE=i.prototype.readUInt32BE=function(e,t){return e=e>>>0,t||N(e,4,this.length),this[e]*16777216+(this[e+1]<<16|this[e+2]<<8|this[e+3])},i.prototype.readBigUInt64LE=Y(function(e){e=e>>>0,Q(e,"offset");const t=this[e],s=this[e+7];(t===void 0||s===void 0)&&J(e,this.length-8);const u=t+this[++e]*2**8+this[++e]*2**16+this[++e]*2**24,d=this[++e]+this[++e]*2**8+this[++e]*2**16+s*2**24;return BigInt(u)+(BigInt(d)<<BigInt(32))}),i.prototype.readBigUInt64BE=Y(function(e){e=e>>>0,Q(e,"offset");const t=this[e],s=this[e+7];(t===void 0||s===void 0)&&J(e,this.length-8);const u=t*2**24+this[++e]*2**16+this[++e]*2**8+this[++e],d=this[++e]*2**24+this[++e]*2**16+this[++e]*2**8+s;return(BigInt(u)<<BigInt(32))+BigInt(d)}),i.prototype.readIntLE=function(e,t,s){e=e>>>0,t=t>>>0,s||N(e,t,this.length);let u=this[e],d=1,y=0;for(;++y<t&&(d*=256);)u+=this[e+y]*d;return d*=128,u>=d&&(u-=Math.pow(2,8*t)),u},i.prototype.readIntBE=function(e,t,s){e=e>>>0,t=t>>>0,s||N(e,t,this.length);let u=t,d=1,y=this[e+--u];for(;u>0&&(d*=256);)y+=this[e+--u]*d;return d*=128,y>=d&&(y-=Math.pow(2,8*t)),y},i.prototype.readInt8=function(e,t){return e=e>>>0,t||N(e,1,this.length),this[e]&128?(255-this[e]+1)*-1:this[e]},i.prototype.readInt16LE=function(e,t){e=e>>>0,t||N(e,2,this.length);const s=this[e]|this[e+1]<<8;return s&32768?s|4294901760:s},i.prototype.readInt16BE=function(e,t){e=e>>>0,t||N(e,2,this.length);const s=this[e+1]|this[e]<<8;return s&32768?s|4294901760:s},i.prototype.readInt32LE=function(e,t){return e=e>>>0,t||N(e,4,this.length),this[e]|this[e+1]<<8|this[e+2]<<16|this[e+3]<<24},i.prototype.readInt32BE=function(e,t){return e=e>>>0,t||N(e,4,this.length),this[e]<<24|this[e+1]<<16|this[e+2]<<8|this[e+3]},i.prototype.readBigInt64LE=Y(function(e){e=e>>>0,Q(e,"offset");const t=this[e],s=this[e+7];(t===void 0||s===void 0)&&J(e,this.length-8);const u=this[e+4]+this[e+5]*2**8+this[e+6]*2**16+(s<<24);return(BigInt(u)<<BigInt(32))+BigInt(t+this[++e]*2**8+this[++e]*2**16+this[++e]*2**24)}),i.prototype.readBigInt64BE=Y(function(e){e=e>>>0,Q(e,"offset");const t=this[e],s=this[e+7];(t===void 0||s===void 0)&&J(e,this.length-8);const u=(t<<24)+this[++e]*2**16+this[++e]*2**8+this[++e];return(BigInt(u)<<BigInt(32))+BigInt(this[++e]*2**24+this[++e]*2**16+this[++e]*2**8+s)}),i.prototype.readFloatLE=function(e,t){return e=e>>>0,t||N(e,4,this.length),a.read(this,e,!0,23,4)},i.prototype.readFloatBE=function(e,t){return e=e>>>0,t||N(e,4,this.length),a.read(this,e,!1,23,4)},i.prototype.readDoubleLE=function(e,t){return e=e>>>0,t||N(e,8,this.length),a.read(this,e,!0,52,8)},i.prototype.readDoubleBE=function(e,t){return e=e>>>0,t||N(e,8,this.length),a.read(this,e,!1,52,8)};function H(r,e,t,s,u,d){if(!i.isBuffer(r))throw new TypeError('"buffer" argument must be a Buffer instance');if(e>u||e<d)throw new RangeError('"value" argument is out of bounds');if(t+s>r.length)throw new RangeError("Index out of range")}i.prototype.writeUintLE=i.prototype.writeUIntLE=function(e,t,s,u){if(e=+e,t=t>>>0,s=s>>>0,!u){const R=Math.pow(2,8*s)-1;H(this,e,t,s,R,0)}let d=1,y=0;for(this[t]=e&255;++y<s&&(d*=256);)this[t+y]=e/d&255;return t+s},i.prototype.writeUintBE=i.prototype.writeUIntBE=function(e,t,s,u){if(e=+e,t=t>>>0,s=s>>>0,!u){const R=Math.pow(2,8*s)-1;H(this,e,t,s,R,0)}let d=s-1,y=1;for(this[t+d]=e&255;--d>=0&&(y*=256);)this[t+d]=e/y&255;return t+s},i.prototype.writeUint8=i.prototype.writeUInt8=function(e,t,s){return e=+e,t=t>>>0,s||H(this,e,t,1,255,0),this[t]=e&255,t+1},i.prototype.writeUint16LE=i.prototype.writeUInt16LE=function(e,t,s){return e=+e,t=t>>>0,s||H(this,e,t,2,65535,0),this[t]=e&255,this[t+1]=e>>>8,t+2},i.prototype.writeUint16BE=i.prototype.writeUInt16BE=function(e,t,s){return e=+e,t=t>>>0,s||H(this,e,t,2,65535,0),this[t]=e>>>8,this[t+1]=e&255,t+2},i.prototype.writeUint32LE=i.prototype.writeUInt32LE=function(e,t,s){return e=+e,t=t>>>0,s||H(this,e,t,4,4294967295,0),this[t+3]=e>>>24,this[t+2]=e>>>16,this[t+1]=e>>>8,this[t]=e&255,t+4},i.prototype.writeUint32BE=i.prototype.writeUInt32BE=function(e,t,s){return e=+e,t=t>>>0,s||H(this,e,t,4,4294967295,0),this[t]=e>>>24,this[t+1]=e>>>16,this[t+2]=e>>>8,this[t+3]=e&255,t+4};function s0(r,e,t,s,u){d0(e,s,u,r,t,7);let d=Number(e&BigInt(4294967295));r[t++]=d,d=d>>8,r[t++]=d,d=d>>8,r[t++]=d,d=d>>8,r[t++]=d;let y=Number(e>>BigInt(32)&BigInt(4294967295));return r[t++]=y,y=y>>8,r[t++]=y,y=y>>8,r[t++]=y,y=y>>8,r[t++]=y,t}function i0(r,e,t,s,u){d0(e,s,u,r,t,7);let d=Number(e&BigInt(4294967295));r[t+7]=d,d=d>>8,r[t+6]=d,d=d>>8,r[t+5]=d,d=d>>8,r[t+4]=d;let y=Number(e>>BigInt(32)&BigInt(4294967295));return r[t+3]=y,y=y>>8,r[t+2]=y,y=y>>8,r[t+1]=y,y=y>>8,r[t]=y,t+8}i.prototype.writeBigUInt64LE=Y(function(e,t=0){return s0(this,e,t,BigInt(0),BigInt("0xffffffffffffffff"))}),i.prototype.writeBigUInt64BE=Y(function(e,t=0){return i0(this,e,t,BigInt(0),BigInt("0xffffffffffffffff"))}),i.prototype.writeIntLE=function(e,t,s,u){if(e=+e,t=t>>>0,!u){const O=Math.pow(2,8*s-1);H(this,e,t,s,O-1,-O)}let d=0,y=1,R=0;for(this[t]=e&255;++d<s&&(y*=256);)e<0&&R===0&&this[t+d-1]!==0&&(R=1),this[t+d]=(e/y>>0)-R&255;return t+s},i.prototype.writeIntBE=function(e,t,s,u){if(e=+e,t=t>>>0,!u){const O=Math.pow(2,8*s-1);H(this,e,t,s,O-1,-O)}let d=s-1,y=1,R=0;for(this[t+d]=e&255;--d>=0&&(y*=256);)e<0&&R===0&&this[t+d+1]!==0&&(R=1),this[t+d]=(e/y>>0)-R&255;return t+s},i.prototype.writeInt8=function(e,t,s){return e=+e,t=t>>>0,s||H(this,e,t,1,127,-128),e<0&&(e=255+e+1),this[t]=e&255,t+1},i.prototype.writeInt16LE=function(e,t,s){return e=+e,t=t>>>0,s||H(this,e,t,2,32767,-32768),this[t]=e&255,this[t+1]=e>>>8,t+2},i.prototype.writeInt16BE=function(e,t,s){return e=+e,t=t>>>0,s||H(this,e,t,2,32767,-32768),this[t]=e>>>8,this[t+1]=e&255,t+2},i.prototype.writeInt32LE=function(e,t,s){return e=+e,t=t>>>0,s||H(this,e,t,4,2147483647,-2147483648),this[t]=e&255,this[t+1]=e>>>8,this[t+2]=e>>>16,this[t+3]=e>>>24,t+4},i.prototype.writeInt32BE=function(e,t,s){return e=+e,t=t>>>0,s||H(this,e,t,4,2147483647,-2147483648),e<0&&(e=4294967295+e+1),this[t]=e>>>24,this[t+1]=e>>>16,this[t+2]=e>>>8,this[t+3]=e&255,t+4},i.prototype.writeBigInt64LE=Y(function(e,t=0){return s0(this,e,t,-BigInt("0x8000000000000000"),BigInt("0x7fffffffffffffff"))}),i.prototype.writeBigInt64BE=Y(function(e,t=0){return i0(this,e,t,-BigInt("0x8000000000000000"),BigInt("0x7fffffffffffffff"))});function f0(r,e,t,s,u,d){if(t+s>r.length)throw new RangeError("Index out of range");if(t<0)throw new RangeError("Index out of range")}function a0(r,e,t,s,u){return e=+e,t=t>>>0,u||f0(r,e,t,4),a.write(r,e,t,s,23,4),t+4}i.prototype.writeFloatLE=function(e,t,s){return a0(this,e,t,!0,s)},i.prototype.writeFloatBE=function(e,t,s){return a0(this,e,t,!1,s)};function l0(r,e,t,s,u){return e=+e,t=t>>>0,u||f0(r,e,t,8),a.write(r,e,t,s,52,8),t+8}i.prototype.writeDoubleLE=function(e,t,s){return l0(this,e,t,!0,s)},i.prototype.writeDoubleBE=function(e,t,s){return l0(this,e,t,!1,s)},i.prototype.copy=function(e,t,s,u){if(!i.isBuffer(e))throw new TypeError("argument should be a Buffer");if(s||(s=0),!u&&u!==0&&(u=this.length),t>=e.length&&(t=e.length),t||(t=0),u>0&&u<s&&(u=s),u===s||e.length===0||this.length===0)return 0;if(t<0)throw new RangeError("targetStart out of bounds");if(s<0||s>=this.length)throw new RangeError("Index out of range");if(u<0)throw new RangeError("sourceEnd out of bounds");u>this.length&&(u=this.length),e.length-t<u-s&&(u=e.length-t+s);const d=u-s;return this===e&&typeof Uint8Array.prototype.copyWithin=="function"?this.copyWithin(t,s,u):Uint8Array.prototype.set.call(e,this.subarray(s,u),t),d},i.prototype.fill=function(e,t,s,u){if(typeof e=="string"){if(typeof t=="string"?(u=t,t=0,s=this.length):typeof s=="string"&&(u=s,s=this.length),u!==void 0&&typeof u!="string")throw new TypeError("encoding must be a string");if(typeof u=="string"&&!i.isEncoding(u))throw new TypeError("Unknown encoding: "+u);if(e.length===1){const y=e.charCodeAt(0);(u==="utf8"&&y<128||u==="latin1")&&(e=y)}}else typeof e=="number"?e=e&255:typeof e=="boolean"&&(e=Number(e));if(t<0||this.length<t||this.length<s)throw new RangeError("Out of range index");if(s<=t)return this;t=t>>>0,s=s===void 0?this.length:s>>>0,e||(e=0);let d;if(typeof e=="number")for(d=t;d<s;++d)this[d]=e;else{const y=i.isBuffer(e)?e:i.from(e,u),R=y.length;if(R===0)throw new TypeError('The value "'+e+'" is invalid for argument "value"');for(d=0;d<s-t;++d)this[d+t]=y[d%R]}return this};const X={};function c0(r,e,t){X[r]=class extends t{constructor(){super(),Object.defineProperty(this,"message",{value:e.apply(this,arguments),writable:!0,configurable:!0}),this.name=`${this.name} [${r}]`,this.stack,delete this.name}get code(){return r}set code(u){Object.defineProperty(this,"code",{configurable:!0,enumerable:!0,value:u,writable:!0})}toString(){return`${this.name} [${r}]: ${this.message}`}}}c0("ERR_BUFFER_OUT_OF_BOUNDS",function(r){return r?`${r} is outside of buffer bounds`:"Attempt to access memory outside buffer bounds"},RangeError),c0("ERR_INVALID_ARG_TYPE",function(r,e){return`The "${r}" argument must be of type number. Received type ${typeof e}`},TypeError),c0("ERR_OUT_OF_RANGE",function(r,e,t){let s=`The value of "${r}" is out of range.`,u=t;return Number.isInteger(t)&&Math.abs(t)>2**32?u=h0(String(t)):typeof t=="bigint"&&(u=String(t),(t>BigInt(2)**BigInt(32)||t<-(BigInt(2)**BigInt(32)))&&(u=h0(u)),u+="n"),s+=` It must be ${e}. Received ${u}`,s},RangeError);function h0(r){let e="",t=r.length;const s=r[0]==="-"?1:0;for(;t>=s+4;t-=3)e=`_${r.slice(t-3,t)}${e}`;return`${r.slice(0,t)}${e}`}function M(r,e,t){Q(e,"offset"),(r[e]===void 0||r[e+t]===void 0)&&J(e,r.length-(t+1))}function d0(r,e,t,s,u,d){if(r>t||r<e){const y=typeof e=="bigint"?"n":"";let R;throw e===0||e===BigInt(0)?R=`>= 0${y} and < 2${y} ** ${(d+1)*8}${y}`:R=`>= -(2${y} ** ${(d+1)*8-1}${y}) and < 2 ** ${(d+1)*8-1}${y}`,new X.ERR_OUT_OF_RANGE("value",R,r)}M(s,u,d)}function Q(r,e){if(typeof r!="number")throw new X.ERR_INVALID_ARG_TYPE(e,"number",r)}function J(r,e,t){throw Math.floor(r)!==r?(Q(r,t),new X.ERR_OUT_OF_RANGE("offset","an integer",r)):e<0?new X.ERR_BUFFER_OUT_OF_BOUNDS:new X.ERR_OUT_OF_RANGE("offset",`>= 0 and <= ${e}`,r)}const D0=/[^+/0-9A-Za-z-_]/g;function P0(r){if(r=r.split("=")[0],r=r.trim().replace(D0,""),r.length<2)return"";for(;r.length%4!==0;)r=r+"=";return r}function p0(r,e){e=e||1/0;let t;const s=r.length;let u=null;const d=[];for(let y=0;y<s;++y){if(t=r.charCodeAt(y),t>55295&&t<57344){if(!u){if(t>56319){(e-=3)>-1&&d.push(239,191,189);continue}else if(y+1===s){(e-=3)>-1&&d.push(239,191,189);continue}u=t;continue}if(t<56320){(e-=3)>-1&&d.push(239,191,189),u=t;continue}t=(u-55296<<10|t-56320)+65536}else u&&(e-=3)>-1&&d.push(239,191,189);if(u=null,t<128){if((e-=1)<0)break;d.push(t)}else if(t<2048){if((e-=2)<0)break;d.push(t>>6|192,t&63|128)}else if(t<65536){if((e-=3)<0)break;d.push(t>>12|224,t>>6&63|128,t&63|128)}else if(t<1114112){if((e-=4)<0)break;d.push(t>>18|240,t>>12&63|128,t>>6&63|128,t&63|128)}else throw new Error("Invalid code point")}return d}function A0(r){const e=[];for(let t=0;t<r.length;++t)e.push(r.charCodeAt(t)&255);return e}function $0(r,e){let t,s,u;const d=[];for(let y=0;y<r.length&&!((e-=2)<0);++y)t=r.charCodeAt(y),s=t>>8,u=t%256,d.push(u),d.push(s);return d}function g0(r){return o.toByteArray(P0(r))}function Z(r,e,t,s){let u;for(u=0;u<s&&!(u+t>=e.length||u>=r.length);++u)e[u+t]=r[u];return u}function W(r,e){return r instanceof e||r!=null&&r.constructor!=null&&r.constructor.name!=null&&r.constructor.name===e.name}function m0(r){return r!==r}const b0=(function(){const r="0123456789abcdef",e=new Array(256);for(let t=0;t<16;++t){const s=t*16;for(let u=0;u<16;++u)e[s+u]=r[t]+r[u]}return e})();function Y(r){return typeof BigInt>"u"?F0:r}function F0(){throw new Error("BigInt not supported")}})(G0)),G0}var I0=B1();const A1=n=>n/2**32|0,b1=n=>n>>>0;function F1(n,o,a,f){const c=A1(a),l=b1(a);n.setUint32(o,f?l:c,f),n.setUint32(o+4,f?c:l,f)}function Y0(n){return n instanceof Uint8Array||ArrayBuffer.isView(n)&&n.constructor.name==="Uint8Array"&&"BYTES_PER_ELEMENT"in n&&n.BYTES_PER_ELEMENT===1}const N0=n=>n?`"${n}" `:"";function j0(n,o=""){if(typeof n!="number")throw new TypeError(N0(o)+"expected number, got "+typeof n);if(!Number.isSafeInteger(n)||n<0)throw new RangeError(N0(o)+"expected integer >= 0, got "+n);return n}function U1(n,o=""){if(typeof n!="boolean")throw new TypeError(N0(o)+"expected boolean, got type="+typeof n);return n}function a1(n,o,a=""){if(Y0(n)&&o===void 0)return n;const f=Y0(n),c="",l=f?`length=${n.length}`:`type=${typeof n}`,h=N0(a)+"expected Uint8Array"+c+", got "+l;throw f?new RangeError(h):new TypeError(h)}function K0(n,o=!0){if(o!==!0&&o!==!1)throw new TypeError('"checkFinished" expected boolean, got type='+typeof o);if(n.destroyed)throw new Error("hash was destroyed");if(o&&n.finished)throw new Error("digest() was already called")}function S1(n,o){a1(n,void 0,"output");const a=o.outputLen;if(!(n.length>=a))throw new RangeError('"output" expected length >= '+a)}function J0(n){return new DataView(n.buffer,n.byteOffset,n.byteLength)}function R1(n,o,a,f=!1){const c=Uint8Array.prototype,l=Object.getPrototypeOf,h=ArrayBuffer.isView,i=Object.prototype.hasOwnProperty,p=Object.getOwnPropertyDescriptor(l(c),Symbol.toStringTag).get;return Object.freeze(Object.assign((I,m)=>f&&m!==void 0||!h(I)||l(I)!==c||p.call(I)!=="Uint8Array"||i.call(I,"length")||i.call(I,"buffer")||i.call(I,"byteOffset")||i.call(I,"byteLength")||I.length>o?n(I,m):a(I,I.length),n))}function T1(n,o,a){const f=o(void 0);return n.outputLen=f.outputLen,n.blockLen=f.blockLen,n.canXOF=f.canXOF,n.create=c=>o(c),a&&Object.assign(n,a),Object.freeze(n)}function c1(n,o){return T1((f,c)=>{const l=n(c);try{return l.update(f).digest()}catch(h){throw l.destroy(),h}},n,o)}const k1=n=>({oid:Uint8Array.from([6,9,96,134,72,1,101,3,4,2,n])});class u1{constructor(o,a,f,c){$(this,"blockLen");$(this,"outputLen");$(this,"canXOF",!1);$(this,"padOffset");$(this,"isLE");$(this,"buffer");$(this,"view");$(this,"finished",!1);$(this,"length",0);$(this,"pos",0);$(this,"destroyed",!1);j0(o,"blockLen"),j0(a,"outputLen"),j0(f,"padOffset"),U1(c,"isLE"),this.blockLen=o,this.outputLen=a,this.padOffset=f,this.isLE=c,this.buffer=new Uint8Array(o),this.view=J0(this.buffer)}update(o){K0(this),a1(o);const{view:a,buffer:f,blockLen:c}=this,l=o.length;let h=!1;for(let i=0;i<l;){const p=Math.min(c-this.pos,l-i);if(p===c){if(l-i<2*c&&o.byteLength-i>=c){f.set(l===c?o:o.subarray(i,i+c)),this.process(a,0),f.fill(0),i+=c,h=!0;continue}const g=J0(o);for(;c<=l-i;i+=c)this.process(g,i);h=!0;continue}f.set(i===0&&p===l?o:o.subarray(i,i+p),this.pos),this.pos+=p,i+=p,this.pos===c&&(this.process(a,0),this.pos=0,h=!0)}return this.length+=o.length,h&&this.roundClean(),this}digestInto(o){K0(this),S1(o,this),this.finished=!0;const{buffer:a,view:f,blockLen:c,isLE:l}=this;let{pos:h}=this;a[h++]=128,a.fill(0,h),this.padOffset>c-h&&(this.process(f,0),a.fill(0)),F1(f,c-8,this.length*8,l),this.process(f,0),this.roundClean();const i=this.outputLen,p=i/4,g=this.get();if(i%4||p>g.length)throw new Error("invalid outputLen");for(let I=0,m=0;I<p;I++,m+=4){const E=g[I];l?(o[m]=E,o[m+1]=E>>>8,o[m+2]=E>>>16,o[m+3]=E>>>24):(o[m]=E>>>24,o[m+1]=E>>>16,o[m+2]=E>>>8,o[m+3]=E)}}digest(){const{buffer:o,outputLen:a}=this;this.digestInto(o);const f=o.slice(0,a);return this.destroy(),f}_cloneIntoMeta(o){const{buffer:a,length:f,finished:c,destroyed:l,pos:h}=this;return o.destroyed=l,o.finished=c,o.length=f,o.pos=h,h&&o.buffer.set(a),o}clone(){return this._cloneInto()}}function f1(n,o,a){let f=0;for(let c=2,l=0;l<n.length;c++){let h=2;for(;c%h;)h++;if(h===c){const i=o(c)%1*4294967296|0;n[l++]=i,f=(f<<5)-f+i|0}}if(f!==a)throw new Error("invalid SHA2 constants");return n}const l1=f1(new Uint32Array(8),Math.sqrt,-1516613119),L1=Uint32Array.from([1732584193,4023233417,2562383102,271733878,3285377520]),C1=Math.pow(2,32),V=Int32Array.from({length:64},(n,o)=>Math.floor(C1*Math.abs(Math.sin(o+1)))),S0=(n,o,a,f,c,l)=>{const h=(n+c|0)+(f^o&(a^f))|0;return o+(h<<l|h>>>32-l)|0},R0=(n,o,a,f,c,l)=>{const h=(n+c|0)+(o&f^a&~f)|0;return o+(h<<l|h>>>32-l)|0},T0=(n,o,a,f,c,l)=>{const h=(n+c|0)+(o^(a^f))|0;return o+(h<<l|h>>>32-l)|0},k0=(n,o,a,f,c,l)=>{const h=(n+c|0)+(a^(o|~f))|0;return o+(h<<l|h>>>32-l)|0},L0=L1.slice(0,4),G=new Int32Array(new ArrayBuffer(64));class M1 extends u1{constructor(){super(64,16,8,!0);$(this,"A",L0[0]|0);$(this,"B",L0[1]|0);$(this,"C",L0[2]|0);$(this,"D",L0[3]|0)}get(){const{A:a,B:f,C:c,D:l}=this;return[a,f,c,l]}set(a,f,c,l){this.A=a|0,this.B=f|0,this.C=c|0,this.D=l|0}_cloneInto(a){return(a||(a=new this.constructor)).set(...this.get()),this._cloneIntoMeta(a)}process(a,f){for(let p=0;p<16;p++,f+=4)G[p]=a.getInt32(f,!0);let{A:c,B:l,C:h,D:i}=this;for(let p=0;p<16;p+=4)c=S0(c,l,h,i,V[p]+G[p]|0,7),i=S0(i,c,l,h,V[p+1]+G[p+1]|0,12),h=S0(h,i,c,l,V[p+2]+G[p+2]|0,17),l=S0(l,h,i,c,V[p+3]+G[p+3]|0,22);for(let p=16;p<32;p+=4)c=R0(c,l,h,i,V[p]+G[5*p+1&15]|0,5),i=R0(i,c,l,h,V[p+1]+G[5*(p+1)+1&15]|0,9),h=R0(h,i,c,l,V[p+2]+G[5*(p+2)+1&15]|0,14),l=R0(l,h,i,c,V[p+3]+G[5*(p+3)+1&15]|0,20);for(let p=32;p<48;p+=4)c=T0(c,l,h,i,V[p]+G[3*p+5&15]|0,4),i=T0(i,c,l,h,V[p+1]+G[3*(p+1)+5&15]|0,11),h=T0(h,i,c,l,V[p+2]+G[3*(p+2)+5&15]|0,16),l=T0(l,h,i,c,V[p+3]+G[3*(p+3)+5&15]|0,23);for(let p=48;p<64;p+=4)c=k0(c,l,h,i,V[p]+G[7*p&15]|0,6),i=k0(i,c,l,h,V[p+1]+G[7*(p+1)&15]|0,10),h=k0(h,i,c,l,V[p+2]+G[7*(p+2)&15]|0,15),l=k0(l,h,i,c,V[p+3]+G[7*(p+3)&15]|0,21);this.set(c+this.A|0,l+this.B|0,h+this.C|0,i+this.D|0)}roundClean(){for(let a=0;a<16;a++)G[a]=0}destroy(){this.destroyed=!0,this.set(0,0,0,0),this.buffer.fill(0)}}const N1=c1(()=>new M1),X0=f1(new Int32Array(64),Math.cbrt,-366505483),M0=new Int32Array(new ArrayBuffer(64));let v0=!1;function O1(n,o,a){n[o]=a>>>24,n[o+1]=a>>>16,n[o+2]=a>>>8,n[o+3]=a}const D1=new Int32Array(8);function h1(n,o){let a=n[0],f=n[1],c=n[2],l=n[3],h=n[4],i=n[5],p=n[6],g=n[7],I=0,m=0;for(let E=0;E<64;E+=2){const x=E&15;let B=o[x];if(E>=16){const U=o[x+1&15],F=o[x+14&15];B=(B+((U>>>7|U<<25)^(U>>>18|U<<14)^U>>>3)|0)+(o[x+9&15]+((F>>>17|F<<15)^(F>>>19|F<<13)^F>>>10)|0)|0,o[x]=B}I=((g+X0[E]|0)+B|0)+(p^h&(i^p))|0,I=I+((h>>>6|h<<26)^(h>>>11|h<<21)^(h>>>25|h<<7))|0,m=((a>>>2|a<<30)^(a>>>13|a<<19)^(a>>>22|a<<10))+(a&f^c&(a^f))|0,g=p,p=i,i=h,h=l+I|0,l=c,c=f,f=a,a=I+m|0;const b=E+1&15;let S=o[b];if(E>=16){const U=o[b+1&15],F=o[b+14&15];S=(S+((U>>>7|U<<25)^(U>>>18|U<<14)^U>>>3)|0)+(o[b+9&15]+((F>>>17|F<<15)^(F>>>19|F<<13)^F>>>10)|0)|0,o[b]=S}I=((g+X0[E+1]|0)+S|0)+(p^h&(i^p))|0,I=I+((h>>>6|h<<26)^(h>>>11|h<<21)^(h>>>25|h<<7))|0,m=((a>>>2|a<<30)^(a>>>13|a<<19)^(a>>>22|a<<10))+(a&f^c&(a^f))|0,g=p,p=i,i=h,h=l+I|0,l=c,c=f,f=a,a=I+m|0}n[0]=a+n[0]|0,n[1]=f+n[1]|0,n[2]=c+n[2]|0,n[3]=l+n[3]|0,n[4]=h+n[4]|0,n[5]=i+n[5]|0,n[6]=p+n[6]|0,n[7]=g+n[7]|0}function P1(n,o,a,f,c,l){l.set(a);for(let i=0;;i+=64){const p=Math.min(64,Math.max(0,o-i));let g=0;for(;g+4<=p;g+=4){const x=i+g;c[g>>>2]=n[x]<<24|n[x+1]<<16|n[x+2]<<8|n[x+3]}for(let x=g>>>2;x<16;x++)c[x]=0;let I=0,m=24;for(;g<p;g++,m-=8)I|=n[i+g]<<m;o>=i&&p<64&&(c[g>>>2]=I|128<<m);const E=o-i<56;if(E&&(c[15]=o*8),h1(l,c),E)break}const h=new Uint8Array(f);for(let i=0;i<f;i+=4)O1(h,i,l[i>>>2]);return h}function $1(n,o,a,f){const c=!v0,l=c?M0:new Int32Array(16),h=c?D1:new Int32Array(8);c&&(v0=!0);try{return P1(n,o,a,f,l,h)}finally{for(let i=0;i<16;i++)l[i]=0;for(let i=0;i<8;i++)h[i]=0;c&&(v0=!1)}}function G1(n,o){const a=n.outputLen;return R1(n,119,(f,c)=>$1(f,c,o,a))}class j1 extends u1{constructor(a,f){super(64,a,8,!1);$(this,"S");const c=new Int32Array(8);c.set(f),this.S=c}get(){return this.S}_cloneInto(a){return(a||(a=new this.constructor)).S.set(this.S),this._cloneIntoMeta(a)}process(a,f){for(let c=0;c<16;c++,f+=4)M0[c]=a.getInt32(f,!1);h1(this.S,M0)}roundClean(){for(let a=0;a<16;a++)M0[a]=0}destroy(){this.destroyed=!0,this.buffer.fill(0);for(let a=0;a<8;a++)this.S[a]=0}}class v1 extends j1{constructor(){super(32,l1)}}const H1=G1(c1(()=>new v1,k1(1)),l1),V1=[[256,"elden_ring"],[257,"elden_lord"],[258,"age_of_the_stars"],[259,"lord_of_frenzied_flame"],[260,"shardbearer_godrick"],[261,"shardbearer_radahn"],[262,"shardbearer_morgott"],[263,"shardbearer_rykard"],[264,"shardbearer_malenia"],[265,"shardbearer_mohg"],[266,"maliketh_the_black_blade"],[267,"hoarah_loux_the_warrior"],[268,"dragonlord_placidusax"],[269,"god_slaying_armament"],[270,"legendary_armaments"],[271,"legendary_ashen_remains"],[272,"legendary_sorceries_and_incantations"],[273,"legendary_talismans"],[274,"rennala_queen_of_the_full_moon"],[276,"lichdragon_fortissax"],[277,"godskin_duo"],[518,"fire_giant"],[519,"dragonkin_soldier_of_nokstella"],[520,"regal_ancestor_spirit"],[521,"valiant_gargoyle"],[522,"margit_the_fell_omen"],[523,"red_wolf_of_radagon"],[524,"godskin_noble"],[525,"magma_wyrm_makar"],[526,"godfrey_the_first_lord"],[527,"mohg_the_omen"],[528,"mimic_tear"],[529,"loretta_knight_of_the_haligtree"],[530,"astel_naturalborn_of_the_void"],[531,"leonine_misbegotten"],[532,"royal_knight_loretta"],[533,"elemer_of_the_briar"],[534,"ancestor_spirit"],[535,"commander_niall"],[536,"roundtable_hold"],[537,"great_rune"],[538,"erdtree_aflame"]],q1=16*1024;function W1(n){return"UserGameStats_"+n+"_1245620.bin"}function z1(n){const o=new DataView(n.buffer,n.byteOffset,n.byteLength);let a=0;function f(l){if(l>3)throw new Error("Steam 数据层级异常。");const h=Object.create(null);for(;a<n.length;){const i=n[a++];if(i===8)return h;const p=n.indexOf(0,a);if(p<=a||p-a>32)break;const g=String.fromCharCode(...n.subarray(a,p));if(a=p+1,Object.hasOwn(h,g))break;if(i===0)h[g]=f(l+1);else if(i===2&&a+4<=n.length)h[g]=o.getUint32(a,!0),a+=4;else break}throw new Error("Steam 记录不完整或格式不支持。")}const c=f(0);if(a!==n.length||typeof c.cache!="object"||typeof c.cache.crc!="number")throw new Error("未找到 Steam 成就记录。");return c.cache}function Y1(n,o){var l;if(!n.length||n.length>q1)throw new Error("Steam 记录大小异常。");const a=z1(n),f={};let c=!1;for(const h of[1,2]){const i=a[h];if(i===void 0)continue;if(typeof i!="object"||typeof i.data!="number"||i.AchievementTimes!==void 0&&typeof i.AchievementTimes!="object")throw new Error("Steam 成就数据无效。");c=!0;let p=i.data;for(const[g,I]of V1){if(g>>>8!==h)continue;const m=g&255;if(!(p&1<<m))continue;p&=~(1<<m);const E=(l=i.AchievementTimes)==null?void 0:l[m];f[I]=typeof E=="number"?E:0}if(p!==0)throw new Error("Steam 成就编号与艾尔登法环不匹配。")}if(!c)throw new Error("该文件尚无可读取的成就记录。");return{unlocked:f,modifiedAt:new Date(o).toISOString()}}class x0 extends Error{constructor(a,f){super(f);$(this,"code");this.code=a}}const K1=`
0-9:0 60-100:10 110:51 120:52 130:53 140:54 150:55 160:56 170:57 180:58 190:59 200:60 210:61 220:62 230:63
240:64 250:65 260:66 270:67 280:68 290:69 300:70 310:71 320:72 330:73 340:74 350:75 360:76 370:77 380:78
390:79 400:80 410:81 420:82 430:83 440:84 450:85 460:86 470:87 480:88 490:89 500:90 510:91 520:92 530:93
540:94 550:95 560:96 570:97 580:98 590:99 600:100 610:101 620:102 630:103 640:104 650:105 660:106 670:107
680:108 690:109 700:110 710:111 720:112 730:113 740:114 750:115 760:116 770:117 780:118 790:119 800:120
810:121 820:122 830:123 840:124 850:125 860:126 870:127 880:128 890:129 900:130 910:131 920:132 930:133
940:134 950:135 960:136 970:137 980:138 990:139 10000-10005:11067 10007-10015:11073 10017-10019:11082
11000-11005:11103 11007-11009:11109 11050-11055:11112 11057-11059:11118 11100-11105:11121
11107-11109:11127 12000-12005:11157 12007-12015:11163 12017-12025:11172 12027-12035:11181
12037-12045:11190 12047-12055:11199 12057-12065:11208 12067-12075:11217 12077-12085:11226
12087-12095:11235 12097-12099:11244 13000-13005:11247 13007-13009:11253 14000-14005:11274
14007-14009:11280 15000-15005:11301 15007-15009:11307 16000-16005:11328 16007-16009:11334
17000-17005:11355 17007-17009:11361 18000-18005:11382 18007-18009:11388 19000-19005:11409
19007-19009:11415 20000-20005:12417 20007-20015:12423 20017-20019:12432 21000-21005:12453
21007-21015:12459 21017-21025:12468 21027-21029:12477 22000-22005:12489 22007-22009:12495
25000-25005:12507 25007-25009:12513 28000-28005:12561 28007-28009:12567 30000-30005:11787
30007-30015:11793 30017-30025:11802 30027-30035:11811 30037-30045:11820 30047-30055:11829
30057-30065:11838 30067-30075:11847 30077-30085:11856 30087-30095:11865 30097-30105:11874
30107-30115:11883 30117-30125:11892 30127-30135:11901 30137-30145:11910 30147-30155:11919
30157-30165:11928 30167-30175:11937 30177-30185:11946 30187-30195:11955 30197-30205:11964
30207-30209:11973 31000-31005:12057 31007-31015:12063 31017-31025:12072 31027-31035:12081
31037-31045:12090 31047-31055:12099 31057-31065:12108 31067-31075:12117 31077-31085:12126
31087-31095:12135 31097-31105:12144 31107-31115:12153 31117-31125:12162 31127-31135:12171
31137-31145:12180 31147-31155:12189 31157-31159:12198 31170-31175:12201 31177-31185:12207
31187-31195:12216 31197-31205:12225 31207-31215:12234 31217-31225:12243 31227-31229:12252
32000-32005:12327 32007-32015:12333 32017-32025:12342 32027-32029:12351 32040-32045:12354
32047-32049:12360 32050-32055:12372 32057-32059:12378 32070-32075:12381 32077-32085:12387
32087-32089:12396 32110-32115:12399 32117-32119:12405 34100-34105:11607 34107-34115:11613
34117-34125:11622 34127-34135:11631 34137-34145:11640 34147-34155:11649 34157-34159:11658
35000-35005:11436 35007-35009:11442 39200-39205:11463 39207-39209:11469 40000-40005:11697
40007-40009:11703 40010-40015:12606 40017-40025:12612 40027-40029:12621 41000-41005:12642
41007-41015:12648 41017-41025:12657 41027-41029:12666 42000-42005:12687 42007-42015:12693
42017-42025:12702 42027-42035:12711 42037-42039:12720 43000-43005:12732 43007-43015:12738
43017-43019:12747 45000-45005:11706 45007-45015:11712 45017-45025:11721 45027-45029:11730 1030290:1848
1030292:1849 1030294-1030295:1850 1030297-1030300:1852 1030302:1856 1030304-1030305:1857
1030307-1030310:1859 1030312:1863 1030314-1030315:1864 1030317-1030320:1866 1030322:1870
1030324-1030325:1871 1030327-1030330:1873 1030332:1877 1030334-1030335:1878 1030337-1030340:1880
1030342:1884 1030344-1030345:1885 1030347-1030350:1887 1030352:1891 1030354-1030355:1892
1030357-1030360:1894 1030362:1898 1030364-1030365:1899 1030367-1030370:1901 1030372:1905
1030374-1030375:1906 1030377-1030380:1908 1030382:1912 1030384-1030385:1913 1030387-1030390:1915
1030392:1919 1030394-1030395:1920 1030397-1030400:1922 1030402:1926 1030404-1030405:1927
1030407-1030410:1929 1030412:1933 1030414-1030415:1934 1030417-1030420:1936 1030422:1940
1030424-1030425:1941 1030427-1030430:1943 1030432:1947 1030434-1030435:1948 1030437-1030440:1950
1030442:1954 1030444-1030445:1955 1030447-1030450:1957 1030452:1961 1030454-1030455:1962
1030457-1030460:1964 1030462:1968 1030464-1030465:1969 1030467-1030470:1971 1030472:1975
1030474-1030475:1976 1030477-1030480:1978 1030482:1982 1030484-1030485:1983 1030487-1030490:1985
1030492:1989 1030494-1030495:1990 1030497-1030500:1992 1030502:1996 1030504-1030505:1997
1030507-1030510:1999 1030512:2003 1030514-1030515:2004 1030517-1030520:2006 1030522:2010
1030524-1030525:2011 1030527-1030530:2013 1030532:2017 1030534-1030535:2018 1030537-1030540:2020
1030542:2024 1030544-1030545:2025 1030547-1030550:2027 1030552:2031 1030554-1030555:2032
1030557-1030560:2034 1030562:2038 1030564-1030565:2039 1030567-1030570:2041 1030572:2045
1030574-1030575:2046 1030577-1030580:2048 1030582:2052 1030584-1030585:2053 1030587-1030590:2055
1030592:2059 1030594-1030595:2060 1030597-1030600:2062 1030602:2066 1030604-1030605:2067
1030607-1030610:2069 1030612:2073 1030614-1030615:2074 1030617-1030620:2076 1030622:2080
1030624-1030625:2081 1030627-1030630:2083 1030632:2087 1030634-1030635:2088 1030637-1030640:2090
1030642:2094 1030644-1030645:2095 1030647-1030649:2097 1031290:2128 1031292:2129 1031294-1031295:2130
1031297-1031300:2132 1031302:2136 1031304-1031305:2137 1031307-1031310:2139 1031312:2143
1031314-1031315:2144 1031317-1031320:2146 1031322:2150 1031324-1031325:2151 1031327-1031330:2153
1031332:2157 1031334-1031335:2158 1031337-1031340:2160 1031342:2164 1031344-1031345:2165
1031347-1031350:2167 1031352:2171 1031354-1031355:2172 1031357-1031360:2174 1031362:2178
1031364-1031365:2179 1031367-1031370:2181 1031372:2185 1031374-1031375:2186 1031377-1031380:2188
1031382:2192 1031384-1031385:2193 1031387-1031390:2195 1031392:2199 1031394-1031395:2200
1031397-1031400:2202 1031402:2206 1031404-1031405:2207 1031407-1031410:2209 1031412:2213
1031414-1031415:2214 1031417-1031420:2216 1031422:2220 1031424-1031425:2221 1031427-1031430:2223
1031432:2227 1031434-1031435:2228 1031437-1031440:2230 1031442:2234 1031444-1031445:2235
1031447-1031450:2237 1031452:2241 1031454-1031455:2242 1031457-1031460:2244 1031462:2248
1031464-1031465:2249 1031467-1031470:2251 1031472:2255 1031474-1031475:2256 1031477-1031480:2258
1031482:2262 1031484-1031485:2263 1031487-1031490:2265 1031492:2269 1031494-1031495:2270
1031497-1031500:2272 1031502:2276 1031504-1031505:2277 1031507-1031510:2279 1031512:2283
1031514-1031515:2284 1031517-1031520:2286 1031522:2290 1031524-1031525:2291 1031527-1031530:2293
1031532:2297 1031534-1031535:2298 1031537-1031540:2300 1031542:2304 1031544-1031545:2305
1031547-1031550:2307 1031552:2311 1031554-1031555:2312 1031557-1031560:2314 1031562:2318
1031564-1031565:2319 1031567-1031570:2321 1031572:2325 1031574-1031575:2326 1031577-1031580:2328
1031582:2332 1031584-1031585:2333 1031587-1031590:2335 1031592:2339 1031594-1031595:2340
1031597-1031600:2342 1031602:2346 1031604-1031605:2347 1031607-1031610:2349 1031612:2353
1031614-1031615:2354 1031617-1031620:2356 1031622:2360 1031624-1031625:2361 1031627-1031630:2363
1031632:2367 1031634-1031635:2368 1031637-1031640:2370 1031642:2374 1031644-1031645:2375
1031647-1031649:2377 1032290:2408 1032292:2409 1032294-1032295:2410 1032297-1032300:2412 1032302:2416
1032304-1032305:2417 1032307-1032310:2419 1032312:2423 1032314-1032315:2424 1032317-1032320:2426
1032322:2430 1032324-1032325:2431 1032327-1032330:2433 1032332:2437 1032334-1032335:2438
1032337-1032340:2440 1032342:2444 1032344-1032345:2445 1032347-1032350:2447 1032352:2451
1032354-1032355:2452 1032357-1032360:2454 1032362:2458 1032364-1032365:2459 1032367-1032370:2461
1032372:2465 1032374-1032375:2466 1032377-1032380:2468 1032382:2472 1032384-1032385:2473
1032387-1032390:2475 1032392:2479 1032394-1032395:2480 1032397-1032400:2482 1032402:2486
1032404-1032405:2487 1032407-1032410:2489 1032412:2493 1032414-1032415:2494 1032417-1032420:2496
1032422:2500 1032424-1032425:2501 1032427-1032430:2503 1032432:2507 1032434-1032435:2508
1032437-1032440:2510 1032442:2514 1032444-1032445:2515 1032447-1032450:2517 1032452:2521
1032454-1032455:2522 1032457-1032460:2524 1032462:2528 1032464-1032465:2529 1032467-1032470:2531
1032472:2535 1032474-1032475:2536 1032477-1032480:2538 1032482:2542 1032484-1032485:2543
1032487-1032490:2545 1032492:2549 1032494-1032495:2550 1032497-1032500:2552 1032502:2556
1032504-1032505:2557 1032507-1032510:2559 1032512:2563 1032514-1032515:2564 1032517-1032520:2566
1032522:2570 1032524-1032525:2571 1032527-1032530:2573 1032532:2577 1032534-1032535:2578
1032537-1032540:2580 1032542:2584 1032544-1032545:2585 1032547-1032550:2587 1032552:2591
1032554-1032555:2592 1032557-1032560:2594 1032562:2598 1032564-1032565:2599 1032567-1032570:2601
1032572:2605 1032574-1032575:2606 1032577-1032580:2608 1032582:2612 1032584-1032585:2613
1032587-1032590:2615 1032592:2619 1032594-1032595:2620 1032597-1032600:2622 1032602:2626
1032604-1032605:2627 1032607-1032610:2629 1032612:2633 1032614-1032615:2634 1032617-1032620:2636
1032622:2640 1032624-1032625:2641 1032627-1032630:2643 1032632:2647 1032634-1032635:2648
1032637-1032640:2650 1032642:2654 1032644-1032645:2655 1032647-1032649:2657 1033290:2688 1033292:2689
1033294-1033295:2690 1033297-1033300:2692 1033302:2696 1033304-1033305:2697 1033307-1033310:2699
1033312:2703 1033314-1033315:2704 1033317-1033320:2706 1033322:2710 1033324-1033325:2711
1033327-1033330:2713 1033332:2717 1033334-1033335:2718 1033337-1033340:2720 1033342:2724
1033344-1033345:2725 1033347-1033350:2727 1033352:2731 1033354-1033355:2732 1033357-1033360:2734
1033362:2738 1033364-1033365:2739 1033367-1033370:2741 1033372:2745 1033374-1033375:2746
1033377-1033380:2748 1033382:2752 1033384-1033385:2753 1033387-1033390:2755 1033392:2759
1033394-1033395:2760 1033397-1033400:2762 1033402:2766 1033404-1033405:2767 1033407-1033410:2769
1033412:2773 1033414-1033415:2774 1033417-1033420:2776 1033422:2780 1033424-1033425:2781
1033427-1033430:2783 1033432:2787 1033434-1033435:2788 1033437-1033440:2790 1033442:2794
1033444-1033445:2795 1033447-1033450:2797 1033452:2801 1033454-1033455:2802 1033457-1033460:2804
1033462:2808 1033464-1033465:2809 1033467-1033470:2811 1033472:2815 1033474-1033475:2816
1033477-1033480:2818 1033482:2822 1033484-1033485:2823 1033487-1033490:2825 1033492:2829
1033494-1033495:2830 1033497-1033500:2832 1033502:2836 1033504-1033505:2837 1033507-1033510:2839
1033512:2843 1033514-1033515:2844 1033517-1033520:2846 1033522:2850 1033524-1033525:2851
1033527-1033530:2853 1033532:2857 1033534-1033535:2858 1033537-1033540:2860 1033542:2864
1033544-1033545:2865 1033547-1033550:2867 1033552:2871 1033554-1033555:2872 1033557-1033560:2874
1033562:2878 1033564-1033565:2879 1033567-1033570:2881 1033572:2885 1033574-1033575:2886
1033577-1033580:2888 1033582:2892 1033584-1033585:2893 1033587-1033590:2895 1033592:2899
1033594-1033595:2900 1033597-1033600:2902 1033602:2906 1033604-1033605:2907 1033607-1033610:2909
1033612:2913 1033614-1033615:2914 1033617-1033620:2916 1033622:2920 1033624-1033625:2921
1033627-1033630:2923 1033632:2927 1033634-1033635:2928 1033637-1033640:2930 1033642:2934
1033644-1033645:2935 1033647-1033649:2937 1034290:2968 1034292:2969 1034294-1034295:2970
1034297-1034300:2972 1034302:2976 1034304-1034305:2977 1034307-1034310:2979 1034312:2983
1034314-1034315:2984 1034317-1034320:2986 1034322:2990 1034324-1034325:2991 1034327-1034330:2993
1034332:2997 1034334-1034335:2998 1034337-1034340:3000 1034342:3004 1034344-1034345:3005
1034347-1034350:3007 1034352:3011 1034354-1034355:3012 1034357-1034360:3014 1034362:3018
1034364-1034365:3019 1034367-1034370:3021 1034372:3025 1034374-1034375:3026 1034377-1034380:3028
1034382:3032 1034384-1034385:3033 1034387-1034390:3035 1034392:3039 1034394-1034395:3040
1034397-1034400:3042 1034402:3046 1034404-1034405:3047 1034407-1034410:3049 1034412:3053
1034414-1034415:3054 1034417-1034420:3056 1034422:3060 1034424-1034425:3061 1034427-1034430:3063
1034432:3067 1034434-1034435:3068 1034437-1034440:3070 1034442:3074 1034444-1034445:3075
1034447-1034450:3077 1034452:3081 1034454-1034455:3082 1034457-1034460:3084 1034462:3088
1034464-1034465:3089 1034467-1034470:3091 1034472:3095 1034474-1034475:3096 1034477-1034480:3098
1034482:3102 1034484-1034485:3103 1034487-1034490:3105 1034492:3109 1034494-1034495:3110
1034497-1034500:3112 1034502:3116 1034504-1034505:3117 1034507-1034510:3119 1034512:3123
1034514-1034515:3124 1034517-1034520:3126 1034522:3130 1034524-1034525:3131 1034527-1034530:3133
1034532:3137 1034534-1034535:3138 1034537-1034540:3140 1034542:3144 1034544-1034545:3145
1034547-1034550:3147 1034552:3151 1034554-1034555:3152 1034557-1034560:3154 1034562:3158
1034564-1034565:3159 1034567-1034570:3161 1034572:3165 1034574-1034575:3166 1034577-1034580:3168
1034582:3172 1034584-1034585:3173 1034587-1034590:3175 1034592:3179 1034594-1034595:3180
1034597-1034600:3182 1034602:3186 1034604-1034605:3187 1034607-1034610:3189 1034612:3193
1034614-1034615:3194 1034617-1034620:3196 1034622:3200 1034624-1034625:3201 1034627-1034630:3203
1034632:3207 1034634-1034635:3208 1034637-1034640:3210 1034642:3214 1034644-1034645:3215
1034647-1034649:3217 1035290:3248 1035292:3249 1035294-1035295:3250 1035297-1035300:3252 1035302:3256
1035304-1035305:3257 1035307-1035310:3259 1035312:3263 1035314-1035315:3264 1035317-1035320:3266
1035322:3270 1035324-1035325:3271 1035327-1035330:3273 1035332:3277 1035334-1035335:3278
1035337-1035340:3280 1035342:3284 1035344-1035345:3285 1035347-1035350:3287 1035352:3291
1035354-1035355:3292 1035357-1035360:3294 1035362:3298 1035364-1035365:3299 1035367-1035370:3301
1035372:3305 1035374-1035375:3306 1035377-1035380:3308 1035382:3312 1035384-1035385:3313
1035387-1035390:3315 1035392:3319 1035394-1035395:3320 1035397-1035400:3322 1035402:3326
1035404-1035405:3327 1035407-1035410:3329 1035412:3333 1035414-1035415:3334 1035417-1035420:3336
1035422:3340 1035424-1035425:3341 1035427-1035430:3343 1035432:3347 1035434-1035435:3348
1035437-1035440:3350 1035442:3354 1035444-1035445:3355 1035447-1035450:3357 1035452:3361
1035454-1035455:3362 1035457-1035460:3364 1035462:3368 1035464-1035465:3369 1035467-1035470:3371
1035472:3375 1035474-1035475:3376 1035477-1035480:3378 1035482:3382 1035484-1035485:3383
1035487-1035490:3385 1035492:3389 1035494-1035495:3390 1035497-1035500:3392 1035502:3396
1035504-1035505:3397 1035507-1035510:3399 1035512:3403 1035514-1035515:3404 1035517-1035520:3406
1035522:3410 1035524-1035525:3411 1035527-1035530:3413 1035532:3417 1035534-1035535:3418
1035537-1035540:3420 1035542:3424 1035544-1035545:3425 1035547-1035550:3427 1035552:3431
1035554-1035555:3432 1035557-1035560:3434 1035562:3438 1035564-1035565:3439 1035567-1035570:3441
1035572:3445 1035574-1035575:3446 1035577-1035580:3448 1035582:3452 1035584-1035585:3453
1035587-1035590:3455 1035592:3459 1035594-1035595:3460 1035597-1035600:3462 1035602:3466
1035604-1035605:3467 1035607-1035610:3469 1035612:3473 1035614-1035615:3474 1035617-1035620:3476
1035622:3480 1035624-1035625:3481 1035627-1035630:3483 1035632:3487 1035634-1035635:3488
1035637-1035640:3490 1035642:3494 1035644-1035645:3495 1035647-1035649:3497 1036290:3528 1036292:3529
1036294-1036295:3530 1036297-1036300:3532 1036302:3536 1036304-1036305:3537 1036307-1036310:3539
1036312:3543 1036314-1036315:3544 1036317-1036320:3546 1036322:3550 1036324-1036325:3551
1036327-1036330:3553 1036332:3557 1036334-1036335:3558 1036337-1036340:3560 1036342:3564
1036344-1036345:3565 1036347-1036350:3567 1036352:3571 1036354-1036355:3572 1036357-1036360:3574
1036362:3578 1036364-1036365:3579 1036367-1036370:3581 1036372:3585 1036374-1036375:3586
1036377-1036380:3588 1036382:3592 1036384-1036385:3593 1036387-1036390:3595 1036392:3599
1036394-1036395:3600 1036397-1036400:3602 1036402:3606 1036404-1036405:3607 1036407-1036410:3609
1036412:3613 1036414-1036415:3614 1036417-1036420:3616 1036422:3620 1036424-1036425:3621
1036427-1036430:3623 1036432:3627 1036434-1036435:3628 1036437-1036440:3630 1036442:3634
1036444-1036445:3635 1036447-1036450:3637 1036452:3641 1036454-1036455:3642 1036457-1036460:3644
1036462:3648 1036464-1036465:3649 1036467-1036470:3651 1036472:3655 1036474-1036475:3656
1036477-1036480:3658 1036482:3662 1036484-1036485:3663 1036487-1036490:3665 1036492:3669
1036494-1036495:3670 1036497-1036500:3672 1036502:3676 1036504-1036505:3677 1036507-1036510:3679
1036512:3683 1036514-1036515:3684 1036517-1036520:3686 1036522:3690 1036524-1036525:3691
1036527-1036530:3693 1036532:3697 1036534-1036535:3698 1036537-1036540:3700 1036542:3704
1036544-1036545:3705 1036547-1036550:3707 1036552:3711 1036554-1036555:3712 1036557-1036560:3714
1036562:3718 1036564-1036565:3719 1036567-1036570:3721 1036572:3725 1036574-1036575:3726
1036577-1036580:3728 1036582:3732 1036584-1036585:3733 1036587-1036590:3735 1036592:3739
1036594-1036595:3740 1036597-1036600:3742 1036602:3746 1036604-1036605:3747 1036607-1036610:3749
1036612:3753 1036614-1036615:3754 1036617-1036620:3756 1036622:3760 1036624-1036625:3761
1036627-1036630:3763 1036632:3767 1036634-1036635:3768 1036637-1036640:3770 1036642:3774
1036644-1036645:3775 1036647-1036649:3777 1037290:3808 1037292:3809 1037294-1037295:3810
1037297-1037300:3812 1037302:3816 1037304-1037305:3817 1037307-1037310:3819 1037312:3823
1037314-1037315:3824 1037317-1037320:3826 1037322:3830 1037324-1037325:3831 1037327-1037330:3833
1037332:3837 1037334-1037335:3838 1037337-1037340:3840 1037342:3844 1037344-1037345:3845
1037347-1037350:3847 1037352:3851 1037354-1037355:3852 1037357-1037360:3854 1037362:3858
1037364-1037365:3859 1037367-1037370:3861 1037372:3865 1037374-1037375:3866 1037377-1037380:3868
1037382:3872 1037384-1037385:3873 1037387-1037390:3875 1037392:3879 1037394-1037395:3880
1037397-1037400:3882 1037402:3886 1037404-1037405:3887 1037407-1037410:3889 1037412:3893
1037414-1037415:3894 1037417-1037420:3896 1037422:3900 1037424-1037425:3901 1037427-1037430:3903
1037432:3907 1037434-1037435:3908 1037437-1037440:3910 1037442:3914 1037444-1037445:3915
1037447-1037450:3917 1037452:3921 1037454-1037455:3922 1037457-1037460:3924 1037462:3928
1037464-1037465:3929 1037467-1037470:3931 1037472:3935 1037474-1037475:3936 1037477-1037480:3938
1037482:3942 1037484-1037485:3943 1037487-1037490:3945 1037492:3949 1037494-1037495:3950
1037497-1037500:3952 1037502:3956 1037504-1037505:3957 1037507-1037510:3959 1037512:3963
1037514-1037515:3964 1037517-1037520:3966 1037522:3970 1037524-1037525:3971 1037527-1037530:3973
1037532:3977 1037534-1037535:3978 1037537-1037540:3980 1037542:3984 1037544-1037545:3985
1037547-1037550:3987 1037552:3991 1037554-1037555:3992 1037557-1037560:3994 1037562:3998
1037564-1037565:3999 1037567-1037570:4001 1037572:4005 1037574-1037575:4006 1037577-1037580:4008
1037582:4012 1037584-1037585:4013 1037587-1037590:4015 1037592:4019 1037594-1037595:4020
1037597-1037600:4022 1037602:4026 1037604-1037605:4027 1037607-1037610:4029 1037612:4033
1037614-1037615:4034 1037617-1037620:4036 1037622:4040 1037624-1037625:4041 1037627-1037630:4043
1037632:4047 1037634-1037635:4048 1037637-1037640:4050 1037642:4054 1037644-1037645:4055
1037647-1037649:4057 1038290:4088 1038292:4089 1038294-1038295:4090 1038297-1038300:4092 1038302:4096
1038304-1038305:4097 1038307-1038310:4099 1038312:4103 1038314-1038315:4104 1038317-1038320:4106
1038322:4110 1038324-1038325:4111 1038327-1038330:4113 1038332:4117 1038334-1038335:4118
1038337-1038340:4120 1038342:4124 1038344-1038345:4125 1038347-1038350:4127 1038352:4131
1038354-1038355:4132 1038357-1038360:4134 1038362:4138 1038364-1038365:4139 1038367-1038370:4141
1038372:4145 1038374-1038375:4146 1038377-1038380:4148 1038382:4152 1038384-1038385:4153
1038387-1038390:4155 1038392:4159 1038394-1038395:4160 1038397-1038400:4162 1038402:4166
1038404-1038405:4167 1038407-1038410:4169 1038412:4173 1038414-1038415:4174 1038417-1038420:4176
1038422:4180 1038424-1038425:4181 1038427-1038430:4183 1038432:4187 1038434-1038435:4188
1038437-1038440:4190 1038442:4194 1038444-1038445:4195 1038447-1038450:4197 1038452:4201
1038454-1038455:4202 1038457-1038460:4204 1038462:4208 1038464-1038465:4209 1038467-1038470:4211
1038472:4215 1038474-1038475:4216 1038477-1038480:4218 1038482:4222 1038484-1038485:4223
1038487-1038490:4225 1038492:4229 1038494-1038495:4230 1038497-1038500:4232 1038502:4236
1038504-1038505:4237 1038507-1038510:4239 1038512:4243 1038514-1038515:4244 1038517-1038520:4246
1038522:4250 1038524-1038525:4251 1038527-1038530:4253 1038532:4257 1038534-1038535:4258
1038537-1038540:4260 1038542:4264 1038544-1038545:4265 1038547-1038550:4267 1038552:4271
1038554-1038555:4272 1038557-1038560:4274 1038562:4278 1038564-1038565:4279 1038567-1038570:4281
1038572:4285 1038574-1038575:4286 1038577-1038580:4288 1038582:4292 1038584-1038585:4293
1038587-1038590:4295 1038592:4299 1038594-1038595:4300 1038597-1038600:4302 1038602:4306
1038604-1038605:4307 1038607-1038610:4309 1038612:4313 1038614-1038615:4314 1038617-1038620:4316
1038622:4320 1038624-1038625:4321 1038627-1038630:4323 1038632:4327 1038634-1038635:4328
1038637-1038640:4330 1038642:4334 1038644-1038645:4335 1038647-1038649:4337 1039290:4368 1039292:4369
1039294-1039295:4370 1039297-1039300:4372 1039302:4376 1039304-1039305:4377 1039307-1039310:4379
1039312:4383 1039314-1039315:4384 1039317-1039320:4386 1039322:4390 1039324-1039325:4391
1039327-1039330:4393 1039332:4397 1039334-1039335:4398 1039337-1039340:4400 1039342:4404
1039344-1039345:4405 1039347-1039350:4407 1039352:4411 1039354-1039355:4412 1039357-1039360:4414
1039362:4418 1039364-1039365:4419 1039367-1039370:4421 1039372:4425 1039374-1039375:4426
1039377-1039380:4428 1039382:4432 1039384-1039385:4433 1039387-1039390:4435 1039392:4439
1039394-1039395:4440 1039397-1039400:4442 1039402:4446 1039404-1039405:4447 1039407-1039410:4449
1039412:4453 1039414-1039415:4454 1039417-1039420:4456 1039422:4460 1039424-1039425:4461
1039427-1039430:4463 1039432:4467 1039434-1039435:4468 1039437-1039440:4470 1039442:4474
1039444-1039445:4475 1039447-1039450:4477 1039452:4481 1039454-1039455:4482 1039457-1039460:4484
1039462:4488 1039464-1039465:4489 1039467-1039470:4491 1039472:4495 1039474-1039475:4496
1039477-1039480:4498 1039482:4502 1039484-1039485:4503 1039487-1039490:4505 1039492:4509
1039494-1039495:4510 1039497-1039500:4512 1039502:4516 1039504-1039505:4517 1039507-1039510:4519
1039512:4523 1039514-1039515:4524 1039517-1039520:4526 1039522:4530 1039524-1039525:4531
1039527-1039530:4533 1039532:4537 1039534-1039535:4538 1039537-1039540:4540 1039542:4544
1039544-1039545:4545 1039547-1039550:4547 1039552:4551 1039554-1039555:4552 1039557-1039560:4554
1039562:4558 1039564-1039565:4559 1039567-1039570:4561 1039572:4565 1039574-1039575:4566
1039577-1039580:4568 1039582:4572 1039584-1039585:4573 1039587-1039590:4575 1039592:4579
1039594-1039595:4580 1039597-1039600:4582 1039602:4586 1039604-1039605:4587 1039607-1039610:4589
1039612:4593 1039614-1039615:4594 1039617-1039620:4596 1039622:4600 1039624-1039625:4601
1039627-1039630:4603 1039632:4607 1039634-1039635:4608 1039637-1039640:4610 1039642:4614
1039644-1039645:4615 1039647-1039649:4617 1040290:4648 1040292:4649 1040294-1040295:4650
1040297-1040300:4652 1040302:4656 1040304-1040305:4657 1040307-1040310:4659 1040312:4663
1040314-1040315:4664 1040317-1040320:4666 1040322:4670 1040324-1040325:4671 1040327-1040330:4673
1040332:4677 1040334-1040335:4678 1040337-1040340:4680 1040342:4684 1040344-1040345:4685
1040347-1040350:4687 1040352:4691 1040354-1040355:4692 1040357-1040360:4694 1040362:4698
1040364-1040365:4699 1040367-1040370:4701 1040372:4705 1040374-1040375:4706 1040377-1040380:4708
1040382:4712 1040384-1040385:4713 1040387-1040390:4715 1040392:4719 1040394-1040395:4720
1040397-1040400:4722 1040402:4726 1040404-1040405:4727 1040407-1040410:4729 1040412:4733
1040414-1040415:4734 1040417-1040420:4736 1040422:4740 1040424-1040425:4741 1040427-1040430:4743
1040432:4747 1040434-1040435:4748 1040437-1040440:4750 1040442:4754 1040444-1040445:4755
1040447-1040450:4757 1040452:4761 1040454-1040455:4762 1040457-1040460:4764 1040462:4768
1040464-1040465:4769 1040467-1040470:4771 1040472:4775 1040474-1040475:4776 1040477-1040480:4778
1040482:4782 1040484-1040485:4783 1040487-1040490:4785 1040492:4789 1040494-1040495:4790
1040497-1040500:4792 1040502:4796 1040504-1040505:4797 1040507-1040510:4799 1040512:4803
1040514-1040515:4804 1040517-1040520:4806 1040522:4810 1040524-1040525:4811 1040527-1040530:4813
1040532:4817 1040534-1040535:4818 1040537-1040540:4820 1040542:4824 1040544-1040545:4825
1040547-1040550:4827 1040552:4831 1040554-1040555:4832 1040557-1040560:4834 1040562:4838
1040564-1040565:4839 1040567-1040570:4841 1040572:4845 1040574-1040575:4846 1040577-1040580:4848
1040582:4852 1040584-1040585:4853 1040587-1040590:4855 1040592:4859 1040594-1040595:4860
1040597-1040600:4862 1040602:4866 1040604-1040605:4867 1040607-1040610:4869 1040612:4873
1040614-1040615:4874 1040617-1040620:4876 1040622:4880 1040624-1040625:4881 1040627-1040630:4883
1040632:4887 1040634-1040635:4888 1040637-1040640:4890 1040642:4894 1040644-1040645:4895
1040647-1040649:4897 1041290:4928 1041292:4929 1041294-1041295:4930 1041297-1041300:4932 1041302:4936
1041304-1041305:4937 1041307-1041310:4939 1041312:4943 1041314-1041315:4944 1041317-1041320:4946
1041322:4950 1041324-1041325:4951 1041327-1041330:4953 1041332:4957 1041334-1041335:4958
1041337-1041340:4960 1041342:4964 1041344-1041345:4965 1041347-1041350:4967 1041352:4971
1041354-1041355:4972 1041357-1041360:4974 1041362:4978 1041364-1041365:4979 1041367-1041370:4981
1041372:4985 1041374-1041375:4986 1041377-1041380:4988 1041382:4992 1041384-1041385:4993
1041387-1041390:4995 1041392:4999 1041394-1041395:5000 1041397-1041400:5002 1041402:5006
1041404-1041405:5007 1041407-1041410:5009 1041412:5013 1041414-1041415:5014 1041417-1041420:5016
1041422:5020 1041424-1041425:5021 1041427-1041430:5023 1041432:5027 1041434-1041435:5028
1041437-1041440:5030 1041442:5034 1041444-1041445:5035 1041447-1041450:5037 1041452:5041
1041454-1041455:5042 1041457-1041460:5044 1041462:5048 1041464-1041465:5049 1041467-1041470:5051
1041472:5055 1041474-1041475:5056 1041477-1041480:5058 1041482:5062 1041484-1041485:5063
1041487-1041490:5065 1041492:5069 1041494-1041495:5070 1041497-1041500:5072 1041502:5076
1041504-1041505:5077 1041507-1041510:5079 1041512:5083 1041514-1041515:5084 1041517-1041520:5086
1041522:5090 1041524-1041525:5091 1041527-1041530:5093 1041532:5097 1041534-1041535:5098
1041537-1041540:5100 1041542:5104 1041544-1041545:5105 1041547-1041550:5107 1041552:5111
1041554-1041555:5112 1041557-1041560:5114 1041562:5118 1041564-1041565:5119 1041567-1041570:5121
1041572:5125 1041574-1041575:5126 1041577-1041580:5128 1041582:5132 1041584-1041585:5133
1041587-1041590:5135 1041592:5139 1041594-1041595:5140 1041597-1041600:5142 1041602:5146
1041604-1041605:5147 1041607-1041610:5149 1041612:5153 1041614-1041615:5154 1041617-1041620:5156
1041622:5160 1041624-1041625:5161 1041627-1041630:5163 1041632:5167 1041634-1041635:5168
1041637-1041640:5170 1041642:5174 1041644-1041645:5175 1041647-1041649:5177 1042290:5208 1042292:5209
1042294-1042295:5210 1042297-1042300:5212 1042302:5216 1042304-1042305:5217 1042307-1042310:5219
1042312:5223 1042314-1042315:5224 1042317-1042320:5226 1042322:5230 1042324-1042325:5231
1042327-1042330:5233 1042332:5237 1042334-1042335:5238 1042337-1042340:5240 1042342:5244
1042344-1042345:5245 1042347-1042350:5247 1042352:5251 1042354-1042355:5252 1042357-1042360:5254
1042362:5258 1042364-1042365:5259 1042367-1042370:5261 1042372:5265 1042374-1042375:5266
1042377-1042380:5268 1042382:5272 1042384-1042385:5273 1042387-1042390:5275 1042392:5279
1042394-1042395:5280 1042397-1042400:5282 1042402:5286 1042404-1042405:5287 1042407-1042410:5289
1042412:5293 1042414-1042415:5294 1042417-1042420:5296 1042422:5300 1042424-1042425:5301
1042427-1042430:5303 1042432:5307 1042434-1042435:5308 1042437-1042440:5310 1042442:5314
1042444-1042445:5315 1042447-1042450:5317 1042452:5321 1042454-1042455:5322 1042457-1042460:5324
1042462:5328 1042464-1042465:5329 1042467-1042470:5331 1042472:5335 1042474-1042475:5336
1042477-1042480:5338 1042482:5342 1042484-1042485:5343 1042487-1042490:5345 1042492:5349
1042494-1042495:5350 1042497-1042500:5352 1042502:5356 1042504-1042505:5357 1042507-1042510:5359
1042512:5363 1042514-1042515:5364 1042517-1042520:5366 1042522:5370 1042524-1042525:5371
1042527-1042530:5373 1042532:5377 1042534-1042535:5378 1042537-1042540:5380 1042542:5384
1042544-1042545:5385 1042547-1042550:5387 1042552:5391 1042554-1042555:5392 1042557-1042560:5394
1042562:5398 1042564-1042565:5399 1042567-1042570:5401 1042572:5405 1042574-1042575:5406
1042577-1042580:5408 1042582:5412 1042584-1042585:5413 1042587-1042590:5415 1042592:5419
1042594-1042595:5420 1042597-1042600:5422 1042602:5426 1042604-1042605:5427 1042607-1042610:5429
1042612:5433 1042614-1042615:5434 1042617-1042620:5436 1042622:5440 1042624-1042625:5441
1042627-1042630:5443 1042632:5447 1042634-1042635:5448 1042637-1042640:5450 1042642:5454
1042644-1042645:5455 1042647-1042649:5457 1043290:5488 1043292:5489 1043294-1043295:5490
1043297-1043300:5492 1043302:5496 1043304-1043305:5497 1043307-1043310:5499 1043312:5503
1043314-1043315:5504 1043317-1043320:5506 1043322:5510 1043324-1043325:5511 1043327-1043330:5513
1043332:5517 1043334-1043335:5518 1043337-1043340:5520 1043342:5524 1043344-1043345:5525
1043347-1043350:5527 1043352:5531 1043354-1043355:5532 1043357-1043360:5534 1043362:5538
1043364-1043365:5539 1043367-1043370:5541 1043372:5545 1043374-1043375:5546 1043377-1043380:5548
1043382:5552 1043384-1043385:5553 1043387-1043390:5555 1043392:5559 1043394-1043395:5560
1043397-1043400:5562 1043402:5566 1043404-1043405:5567 1043407-1043410:5569 1043412:5573
1043414-1043415:5574 1043417-1043420:5576 1043422:5580 1043424-1043425:5581 1043427-1043430:5583
1043432:5587 1043434-1043435:5588 1043437-1043440:5590 1043442:5594 1043444-1043445:5595
1043447-1043450:5597 1043452:5601 1043454-1043455:5602 1043457-1043460:5604 1043462:5608
1043464-1043465:5609 1043467-1043470:5611 1043472:5615 1043474-1043475:5616 1043477-1043480:5618
1043482:5622 1043484-1043485:5623 1043487-1043490:5625 1043492:5629 1043494-1043495:5630
1043497-1043500:5632 1043502:5636 1043504-1043505:5637 1043507-1043510:5639 1043512:5643
1043514-1043515:5644 1043517-1043520:5646 1043522:5650 1043524-1043525:5651 1043527-1043530:5653
1043532:5657 1043534-1043535:5658 1043537-1043540:5660 1043542:5664 1043544-1043545:5665
1043547-1043550:5667 1043552:5671 1043554-1043555:5672 1043557-1043560:5674 1043562:5678
1043564-1043565:5679 1043567-1043570:5681 1043572:5685 1043574-1043575:5686 1043577-1043580:5688
1043582:5692 1043584-1043585:5693 1043587-1043590:5695 1043592:5699 1043594-1043595:5700
1043597-1043600:5702 1043602:5706 1043604-1043605:5707 1043607-1043610:5709 1043612:5713
1043614-1043615:5714 1043617-1043620:5716 1043622:5720 1043624-1043625:5721 1043627-1043630:5723
1043632:5727 1043634-1043635:5728 1043637-1043640:5730 1043642:5734 1043644-1043645:5735
1043647-1043649:5737 1044290:5768 1044292:5769 1044294-1044295:5770 1044297-1044300:5772 1044302:5776
1044304-1044305:5777 1044307-1044310:5779 1044312:5783 1044314-1044315:5784 1044317-1044320:5786
1044322:5790 1044324-1044325:5791 1044327-1044330:5793 1044332:5797 1044334-1044335:5798
1044337-1044340:5800 1044342:5804 1044344-1044345:5805 1044347-1044350:5807 1044352:5811
1044354-1044355:5812 1044357-1044360:5814 1044362:5818 1044364-1044365:5819 1044367-1044370:5821
1044372:5825 1044374-1044375:5826 1044377-1044380:5828 1044382:5832 1044384-1044385:5833
1044387-1044390:5835 1044392:5839 1044394-1044395:5840 1044397-1044400:5842 1044402:5846
1044404-1044405:5847 1044407-1044410:5849 1044412:5853 1044414-1044415:5854 1044417-1044420:5856
1044422:5860 1044424-1044425:5861 1044427-1044430:5863 1044432:5867 1044434-1044435:5868
1044437-1044440:5870 1044442:5874 1044444-1044445:5875 1044447-1044450:5877 1044452:5881
1044454-1044455:5882 1044457-1044460:5884 1044462:5888 1044464-1044465:5889 1044467-1044470:5891
1044472:5895 1044474-1044475:5896 1044477-1044480:5898 1044482:5902 1044484-1044485:5903
1044487-1044490:5905 1044492:5909 1044494-1044495:5910 1044497-1044500:5912 1044502:5916
1044504-1044505:5917 1044507-1044510:5919 1044512:5923 1044514-1044515:5924 1044517-1044520:5926
1044522:5930 1044524-1044525:5931 1044527-1044530:5933 1044532:5937 1044534-1044535:5938
1044537-1044540:5940 1044542:5944 1044544-1044545:5945 1044547-1044550:5947 1044552:5951
1044554-1044555:5952 1044557-1044560:5954 1044562:5958 1044564-1044565:5959 1044567-1044570:5961
1044572:5965 1044574-1044575:5966 1044577-1044580:5968 1044582:5972 1044584-1044585:5973
1044587-1044590:5975 1044592:5979 1044594-1044595:5980 1044597-1044600:5982 1044602:5986
1044604-1044605:5987 1044607-1044610:5989 1044612:5993 1044614-1044615:5994 1044617-1044620:5996
1044622:6000 1044624-1044625:6001 1044627-1044630:6003 1044632:6007 1044634-1044635:6008
1044637-1044640:6010 1044642:6014 1044644-1044645:6015 1044647-1044649:6017 1045290:6048 1045292:6049
1045294-1045295:6050 1045297-1045300:6052 1045302:6056 1045304-1045305:6057 1045307-1045310:6059
1045312:6063 1045314-1045315:6064 1045317-1045320:6066 1045322:6070 1045324-1045325:6071
1045327-1045330:6073 1045332:6077 1045334-1045335:6078 1045337-1045340:6080 1045342:6084
1045344-1045345:6085 1045347-1045350:6087 1045352:6091 1045354-1045355:6092 1045357-1045360:6094
1045362:6098 1045364-1045365:6099 1045367-1045370:6101 1045372:6105 1045374-1045375:6106
1045377-1045380:6108 1045382:6112 1045384-1045385:6113 1045387-1045390:6115 1045392:6119
1045394-1045395:6120 1045397-1045400:6122 1045402:6126 1045404-1045405:6127 1045407-1045410:6129
1045412:6133 1045414-1045415:6134 1045417-1045420:6136 1045422:6140 1045424-1045425:6141
1045427-1045430:6143 1045432:6147 1045434-1045435:6148 1045437-1045440:6150 1045442:6154
1045444-1045445:6155 1045447-1045450:6157 1045452:6161 1045454-1045455:6162 1045457-1045460:6164
1045462:6168 1045464-1045465:6169 1045467-1045470:6171 1045472:6175 1045474-1045475:6176
1045477-1045480:6178 1045482:6182 1045484-1045485:6183 1045487-1045490:6185 1045492:6189
1045494-1045495:6190 1045497-1045500:6192 1045502:6196 1045504-1045505:6197 1045507-1045510:6199
1045512:6203 1045514-1045515:6204 1045517-1045520:6206 1045522:6210 1045524-1045525:6211
1045527-1045530:6213 1045532:6217 1045534-1045535:6218 1045537-1045540:6220 1045542:6224
1045544-1045545:6225 1045547-1045550:6227 1045552:6231 1045554-1045555:6232 1045557-1045560:6234
1045562:6238 1045564-1045565:6239 1045567-1045570:6241 1045572:6245 1045574-1045575:6246
1045577-1045580:6248 1045582:6252 1045584-1045585:6253 1045587-1045590:6255 1045592:6259
1045594-1045595:6260 1045597-1045600:6262 1045602:6266 1045604-1045605:6267 1045607-1045610:6269
1045612:6273 1045614-1045615:6274 1045617-1045620:6276 1045622:6280 1045624-1045625:6281
1045627-1045630:6283 1045632:6287 1045634-1045635:6288 1045637-1045640:6290 1045642:6294
1045644-1045645:6295 1045647-1045649:6297 1046290:6328 1046292:6329 1046294-1046295:6330
1046297-1046300:6332 1046302:6336 1046304-1046305:6337 1046307-1046310:6339 1046312:6343
1046314-1046315:6344 1046317-1046320:6346 1046322:6350 1046324-1046325:6351 1046327-1046330:6353
1046332:6357 1046334-1046335:6358 1046337-1046340:6360 1046342:6364 1046344-1046345:6365
1046347-1046350:6367 1046352:6371 1046354-1046355:6372 1046357-1046360:6374 1046362:6378
1046364-1046365:6379 1046367-1046370:6381 1046372:6385 1046374-1046375:6386 1046377-1046380:6388
1046382:6392 1046384-1046385:6393 1046387-1046390:6395 1046392:6399 1046394-1046395:6400
1046397-1046400:6402 1046402:6406 1046404-1046405:6407 1046407-1046410:6409 1046412:6413
1046414-1046415:6414 1046417-1046420:6416 1046422:6420 1046424-1046425:6421 1046427-1046430:6423
1046432:6427 1046434-1046435:6428 1046437-1046440:6430 1046442:6434 1046444-1046445:6435
1046447-1046450:6437 1046452:6441 1046454-1046455:6442 1046457-1046460:6444 1046462:6448
1046464-1046465:6449 1046467-1046470:6451 1046472:6455 1046474-1046475:6456 1046477-1046480:6458
1046482:6462 1046484-1046485:6463 1046487-1046490:6465 1046492:6469 1046494-1046495:6470
1046497-1046500:6472 1046502:6476 1046504-1046505:6477 1046507-1046510:6479 1046512:6483
1046514-1046515:6484 1046517-1046520:6486 1046522:6490 1046524-1046525:6491 1046527-1046530:6493
1046532:6497 1046534-1046535:6498 1046537-1046540:6500 1046542:6504 1046544-1046545:6505
1046547-1046550:6507 1046552:6511 1046554-1046555:6512 1046557-1046560:6514 1046562:6518
1046564-1046565:6519 1046567-1046570:6521 1046572:6525 1046574-1046575:6526 1046577-1046580:6528
1046582:6532 1046584-1046585:6533 1046587-1046590:6535 1046592:6539 1046594-1046595:6540
1046597-1046600:6542 1046602:6546 1046604-1046605:6547 1046607-1046610:6549 1046612:6553
1046614-1046615:6554 1046617-1046620:6556 1046622:6560 1046624-1046625:6561 1046627-1046630:6563
1046632:6567 1046634-1046635:6568 1046637-1046640:6570 1046642:6574 1046644-1046645:6575
1046647-1046649:6577 1047290:6608 1047292:6609 1047294-1047295:6610 1047297-1047300:6612 1047302:6616
1047304-1047305:6617 1047307-1047310:6619 1047312:6623 1047314-1047315:6624 1047317-1047320:6626
1047322:6630 1047324-1047325:6631 1047327-1047330:6633 1047332:6637 1047334-1047335:6638
1047337-1047340:6640 1047342:6644 1047344-1047345:6645 1047347-1047350:6647 1047352:6651
1047354-1047355:6652 1047357-1047360:6654 1047362:6658 1047364-1047365:6659 1047367-1047370:6661
1047372:6665 1047374-1047375:6666 1047377-1047380:6668 1047382:6672 1047384-1047385:6673
1047387-1047390:6675 1047392:6679 1047394-1047395:6680 1047397-1047400:6682 1047402:6686
1047404-1047405:6687 1047407-1047410:6689 1047412:6693 1047414-1047415:6694 1047417-1047420:6696
1047422:6700 1047424-1047425:6701 1047427-1047430:6703 1047432:6707 1047434-1047435:6708
1047437-1047440:6710 1047442:6714 1047444-1047445:6715 1047447-1047450:6717 1047452:6721
1047454-1047455:6722 1047457-1047460:6724 1047462:6728 1047464-1047465:6729 1047467-1047470:6731
1047472:6735 1047474-1047475:6736 1047477-1047480:6738 1047482:6742 1047484-1047485:6743
1047487-1047490:6745 1047492:6749 1047494-1047495:6750 1047497-1047500:6752 1047502:6756
1047504-1047505:6757 1047507-1047510:6759 1047512:6763 1047514-1047515:6764 1047517-1047520:6766
1047522:6770 1047524-1047525:6771 1047527-1047530:6773 1047532:6777 1047534-1047535:6778
1047537-1047540:6780 1047542:6784 1047544-1047545:6785 1047547-1047550:6787 1047552:6791
1047554-1047555:6792 1047557-1047560:6794 1047562:6798 1047564-1047565:6799 1047567-1047570:6801
1047572:6805 1047574-1047575:6806 1047577-1047580:6808 1047582:6812 1047584-1047585:6813
1047587-1047590:6815 1047592:6819 1047594-1047595:6820 1047597-1047600:6822 1047602:6826
1047604-1047605:6827 1047607-1047610:6829 1047612:6833 1047614-1047615:6834 1047617-1047620:6836
1047622:6840 1047624-1047625:6841 1047627-1047630:6843 1047632:6847 1047634-1047635:6848
1047637-1047640:6850 1047642:6854 1047644-1047645:6855 1047647-1047649:6857 1048290:6888 1048292:6889
1048294-1048295:6890 1048297-1048300:6892 1048302:6896 1048304-1048305:6897 1048307-1048310:6899
1048312:6903 1048314-1048315:6904 1048317-1048320:6906 1048322:6910 1048324-1048325:6911
1048327-1048330:6913 1048332:6917 1048334-1048335:6918 1048337-1048340:6920 1048342:6924
1048344-1048345:6925 1048347-1048350:6927 1048352:6931 1048354-1048355:6932 1048357-1048360:6934
1048362:6938 1048364-1048365:6939 1048367-1048370:6941 1048372:6945 1048374-1048375:6946
1048377-1048380:6948 1048382:6952 1048384-1048385:6953 1048387-1048390:6955 1048392:6959
1048394-1048395:6960 1048397-1048400:6962 1048402:6966 1048404-1048405:6967 1048407-1048410:6969
1048412:6973 1048414-1048415:6974 1048417-1048420:6976 1048422:6980 1048424-1048425:6981
1048427-1048430:6983 1048432:6987 1048434-1048435:6988 1048437-1048440:6990 1048442:6994
1048444-1048445:6995 1048447-1048450:6997 1048452:7001 1048454-1048455:7002 1048457-1048460:7004
1048462:7008 1048464-1048465:7009 1048467-1048470:7011 1048472:7015 1048474-1048475:7016
1048477-1048480:7018 1048482:7022 1048484-1048485:7023 1048487-1048490:7025 1048492:7029
1048494-1048495:7030 1048497-1048500:7032 1048502:7036 1048504-1048505:7037 1048507-1048510:7039
1048512:7043 1048514-1048515:7044 1048517-1048520:7046 1048522:7050 1048524-1048525:7051
1048527-1048530:7053 1048532:7057 1048534-1048535:7058 1048537-1048540:7060 1048542:7064
1048544-1048545:7065 1048547-1048550:7067 1048552:7071 1048554-1048555:7072 1048557-1048560:7074
1048562:7078 1048564-1048565:7079 1048567-1048570:7081 1048572:7085 1048574-1048575:7086
1048577-1048580:7088 1048582:7092 1048584-1048585:7093 1048587-1048590:7095 1048592:7099
1048594-1048595:7100 1048597-1048600:7102 1048602:7106 1048604-1048605:7107 1048607-1048610:7109
1048612:7113 1048614-1048615:7114 1048617-1048620:7116 1048622:7120 1048624-1048625:7121
1048627-1048630:7123 1048632:7127 1048634-1048635:7128 1048637-1048640:7130 1048642:7134
1048644-1048645:7135 1048647-1048649:7137 1049290:7168 1049292:7169 1049294-1049295:7170
1049297-1049300:7172 1049302:7176 1049304-1049305:7177 1049307-1049310:7179 1049312:7183
1049314-1049315:7184 1049317-1049320:7186 1049322:7190 1049324-1049325:7191 1049327-1049330:7193
1049332:7197 1049334-1049335:7198 1049337-1049340:7200 1049342:7204 1049344-1049345:7205
1049347-1049350:7207 1049352:7211 1049354-1049355:7212 1049357-1049360:7214 1049362:7218
1049364-1049365:7219 1049367-1049370:7221 1049372:7225 1049374-1049375:7226 1049377-1049380:7228
1049382:7232 1049384-1049385:7233 1049387-1049390:7235 1049392:7239 1049394-1049395:7240
1049397-1049400:7242 1049402:7246 1049404-1049405:7247 1049407-1049410:7249 1049412:7253
1049414-1049415:7254 1049417-1049420:7256 1049422:7260 1049424-1049425:7261 1049427-1049430:7263
1049432:7267 1049434-1049435:7268 1049437-1049440:7270 1049442:7274 1049444-1049445:7275
1049447-1049450:7277 1049452:7281 1049454-1049455:7282 1049457-1049460:7284 1049462:7288
1049464-1049465:7289 1049467-1049470:7291 1049472:7295 1049474-1049475:7296 1049477-1049480:7298
1049482:7302 1049484-1049485:7303 1049487-1049490:7305 1049492:7309 1049494-1049495:7310
1049497-1049500:7312 1049502:7316 1049504-1049505:7317 1049507-1049510:7319 1049512:7323
1049514-1049515:7324 1049517-1049520:7326 1049522:7330 1049524-1049525:7331 1049527-1049530:7333
1049532:7337 1049534-1049535:7338 1049537-1049540:7340 1049542:7344 1049544-1049545:7345
1049547-1049550:7347 1049552:7351 1049554-1049555:7352 1049557-1049560:7354 1049562:7358
1049564-1049565:7359 1049567-1049570:7361 1049572:7365 1049574-1049575:7366 1049577-1049580:7368
1049582:7372 1049584-1049585:7373 1049587-1049590:7375 1049592:7379 1049594-1049595:7380
1049597-1049600:7382 1049602:7386 1049604-1049605:7387 1049607-1049610:7389 1049612:7393
1049614-1049615:7394 1049617-1049620:7396 1049622:7400 1049624-1049625:7401 1049627-1049630:7403
1049632:7407 1049634-1049635:7408 1049637-1049640:7410 1049642:7414 1049644-1049645:7415
1049647-1049649:7417 1050290:7448 1050292:7449 1050294-1050295:7450 1050297-1050300:7452 1050302:7456
1050304-1050305:7457 1050307-1050310:7459 1050312:7463 1050314-1050315:7464 1050317-1050320:7466
1050322:7470 1050324-1050325:7471 1050327-1050330:7473 1050332:7477 1050334-1050335:7478
1050337-1050340:7480 1050342:7484 1050344-1050345:7485 1050347-1050350:7487 1050352:7491
1050354-1050355:7492 1050357-1050360:7494 1050362:7498 1050364-1050365:7499 1050367-1050370:7501
1050372:7505 1050374-1050375:7506 1050377-1050380:7508 1050382:7512 1050384-1050385:7513
1050387-1050390:7515 1050392:7519 1050394-1050395:7520 1050397-1050400:7522 1050402:7526
1050404-1050405:7527 1050407-1050410:7529 1050412:7533 1050414-1050415:7534 1050417-1050420:7536
1050422:7540 1050424-1050425:7541 1050427-1050430:7543 1050432:7547 1050434-1050435:7548
1050437-1050440:7550 1050442:7554 1050444-1050445:7555 1050447-1050450:7557 1050452:7561
1050454-1050455:7562 1050457-1050460:7564 1050462:7568 1050464-1050465:7569 1050467-1050470:7571
1050472:7575 1050474-1050475:7576 1050477-1050480:7578 1050482:7582 1050484-1050485:7583
1050487-1050490:7585 1050492:7589 1050494-1050495:7590 1050497-1050500:7592 1050502:7596
1050504-1050505:7597 1050507-1050510:7599 1050512:7603 1050514-1050515:7604 1050517-1050520:7606
1050522:7610 1050524-1050525:7611 1050527-1050530:7613 1050532:7617 1050534-1050535:7618
1050537-1050540:7620 1050542:7624 1050544-1050545:7625 1050547-1050550:7627 1050552:7631
1050554-1050555:7632 1050557-1050560:7634 1050562:7638 1050564-1050565:7639 1050567-1050570:7641
1050572:7645 1050574-1050575:7646 1050577-1050580:7648 1050582:7652 1050584-1050585:7653
1050587-1050590:7655 1050592:7659 1050594-1050595:7660 1050597-1050600:7662 1050602:7666
1050604-1050605:7667 1050607-1050610:7669 1050612:7673 1050614-1050615:7674 1050617-1050620:7676
1050622:7680 1050624-1050625:7681 1050627-1050630:7683 1050632:7687 1050634-1050635:7688
1050637-1050640:7690 1050642:7694 1050644-1050645:7695 1050647-1050649:7697 1051290:7728 1051292:7729
1051294-1051295:7730 1051297-1051300:7732 1051302:7736 1051304-1051305:7737 1051307-1051310:7739
1051312:7743 1051314-1051315:7744 1051317-1051320:7746 1051322:7750 1051324-1051325:7751
1051327-1051330:7753 1051332:7757 1051334-1051335:7758 1051337-1051340:7760 1051342:7764
1051344-1051345:7765 1051347-1051350:7767 1051352:7771 1051354-1051355:7772 1051357-1051360:7774
1051362:7778 1051364-1051365:7779 1051367-1051370:7781 1051372:7785 1051374-1051375:7786
1051377-1051380:7788 1051382:7792 1051384-1051385:7793 1051387-1051390:7795 1051392:7799
1051394-1051395:7800 1051397-1051400:7802 1051402:7806 1051404-1051405:7807 1051407-1051410:7809
1051412:7813 1051414-1051415:7814 1051417-1051420:7816 1051422:7820 1051424-1051425:7821
1051427-1051430:7823 1051432:7827 1051434-1051435:7828 1051437-1051440:7830 1051442:7834
1051444-1051445:7835 1051447-1051450:7837 1051452:7841 1051454-1051455:7842 1051457-1051460:7844
1051462:7848 1051464-1051465:7849 1051467-1051470:7851 1051472:7855 1051474-1051475:7856
1051477-1051480:7858 1051482:7862 1051484-1051485:7863 1051487-1051490:7865 1051492:7869
1051494-1051495:7870 1051497-1051500:7872 1051502:7876 1051504-1051505:7877 1051507-1051510:7879
1051512:7883 1051514-1051515:7884 1051517-1051520:7886 1051522:7890 1051524-1051525:7891
1051527-1051530:7893 1051532:7897 1051534-1051535:7898 1051537-1051540:7900 1051542:7904
1051544-1051545:7905 1051547-1051550:7907 1051552:7911 1051554-1051555:7912 1051557-1051560:7914
1051562:7918 1051564-1051565:7919 1051567-1051570:7921 1051572:7925 1051574-1051575:7926
1051577-1051580:7928 1051582:7932 1051584-1051585:7933 1051587-1051590:7935 1051592:7939
1051594-1051595:7940 1051597-1051600:7942 1051602:7946 1051604-1051605:7947 1051607-1051610:7949
1051612:7953 1051614-1051615:7954 1051617-1051620:7956 1051622:7960 1051624-1051625:7961
1051627-1051630:7963 1051632:7967 1051634-1051635:7968 1051637-1051640:7970 1051642:7974
1051644-1051645:7975 1051647-1051649:7977 1052290:8008 1052292:8009 1052294-1052295:8010
1052297-1052300:8012 1052302:8016 1052304-1052305:8017 1052307-1052310:8019 1052312:8023
1052314-1052315:8024 1052317-1052320:8026 1052322:8030 1052324-1052325:8031 1052327-1052330:8033
1052332:8037 1052334-1052335:8038 1052337-1052340:8040 1052342:8044 1052344-1052345:8045
1052347-1052350:8047 1052352:8051 1052354-1052355:8052 1052357-1052360:8054 1052362:8058
1052364-1052365:8059 1052367-1052370:8061 1052372:8065 1052374-1052375:8066 1052377-1052380:8068
1052382:8072 1052384-1052385:8073 1052387-1052390:8075 1052392:8079 1052394-1052395:8080
1052397-1052400:8082 1052402:8086 1052404-1052405:8087 1052407-1052410:8089 1052412:8093
1052414-1052415:8094 1052417-1052420:8096 1052422:8100 1052424-1052425:8101 1052427-1052430:8103
1052432:8107 1052434-1052435:8108 1052437-1052440:8110 1052442:8114 1052444-1052445:8115
1052447-1052450:8117 1052452:8121 1052454-1052455:8122 1052457-1052460:8124 1052462:8128
1052464-1052465:8129 1052467-1052470:8131 1052472:8135 1052474-1052475:8136 1052477-1052480:8138
1052482:8142 1052484-1052485:8143 1052487-1052490:8145 1052492:8149 1052494-1052495:8150
1052497-1052500:8152 1052502:8156 1052504-1052505:8157 1052507-1052510:8159 1052512:8163
1052514-1052515:8164 1052517-1052520:8166 1052522:8170 1052524-1052525:8171 1052527-1052530:8173
1052532:8177 1052534-1052535:8178 1052537-1052540:8180 1052542:8184 1052544-1052545:8185
1052547-1052550:8187 1052552:8191 1052554-1052555:8192 1052557-1052560:8194 1052562:8198
1052564-1052565:8199 1052567-1052570:8201 1052572:8205 1052574-1052575:8206 1052577-1052580:8208
1052582:8212 1052584-1052585:8213 1052587-1052590:8215 1052592:8219 1052594-1052595:8220
1052597-1052600:8222 1052602:8226 1052604-1052605:8227 1052607-1052610:8229 1052612:8233
1052614-1052615:8234 1052617-1052620:8236 1052622:8240 1052624-1052625:8241 1052627-1052630:8243
1052632:8247 1052634-1052635:8248 1052637-1052640:8250 1052642:8254 1052644-1052645:8255
1052647-1052649:8257 1053290:8288 1053292:8289 1053294-1053295:8290 1053297-1053300:8292 1053302:8296
1053304-1053305:8297 1053307-1053310:8299 1053312:8303 1053314-1053315:8304 1053317-1053320:8306
1053322:8310 1053324-1053325:8311 1053327-1053330:8313 1053332:8317 1053334-1053335:8318
1053337-1053340:8320 1053342:8324 1053344-1053345:8325 1053347-1053350:8327 1053352:8331
1053354-1053355:8332 1053357-1053360:8334 1053362:8338 1053364-1053365:8339 1053367-1053370:8341
1053372:8345 1053374-1053375:8346 1053377-1053380:8348 1053382:8352 1053384-1053385:8353
1053387-1053390:8355 1053392:8359 1053394-1053395:8360 1053397-1053400:8362 1053402:8366
1053404-1053405:8367 1053407-1053410:8369 1053412:8373 1053414-1053415:8374 1053417-1053420:8376
1053422:8380 1053424-1053425:8381 1053427-1053430:8383 1053432:8387 1053434-1053435:8388
1053437-1053440:8390 1053442:8394 1053444-1053445:8395 1053447-1053450:8397 1053452:8401
1053454-1053455:8402 1053457-1053460:8404 1053462:8408 1053464-1053465:8409 1053467-1053470:8411
1053472:8415 1053474-1053475:8416 1053477-1053480:8418 1053482:8422 1053484-1053485:8423
1053487-1053490:8425 1053492:8429 1053494-1053495:8430 1053497-1053500:8432 1053502:8436
1053504-1053505:8437 1053507-1053510:8439 1053512:8443 1053514-1053515:8444 1053517-1053520:8446
1053522:8450 1053524-1053525:8451 1053527-1053530:8453 1053532:8457 1053534-1053535:8458
1053537-1053540:8460 1053542:8464 1053544-1053545:8465 1053547-1053550:8467 1053552:8471
1053554-1053555:8472 1053557-1053560:8474 1053562:8478 1053564-1053565:8479 1053567-1053570:8481
1053572:8485 1053574-1053575:8486 1053577-1053580:8488 1053582:8492 1053584-1053585:8493
1053587-1053590:8495 1053592:8499 1053594-1053595:8500 1053597-1053600:8502 1053602:8506
1053604-1053605:8507 1053607-1053610:8509 1053612:8513 1053614-1053615:8514 1053617-1053620:8516
1053622:8520 1053624-1053625:8521 1053627-1053630:8523 1053632:8527 1053634-1053635:8528
1053637-1053640:8530 1053642:8534 1053644-1053645:8535 1053647-1053649:8537 1054290:8568 1054292:8569
1054294-1054295:8570 1054297-1054300:8572 1054302:8576 1054304-1054305:8577 1054307-1054310:8579
1054312:8583 1054314-1054315:8584 1054317-1054320:8586 1054322:8590 1054324-1054325:8591
1054327-1054330:8593 1054332:8597 1054334-1054335:8598 1054337-1054340:8600 1054342:8604
1054344-1054345:8605 1054347-1054350:8607 1054352:8611 1054354-1054355:8612 1054357-1054360:8614
1054362:8618 1054364-1054365:8619 1054367-1054370:8621 1054372:8625 1054374-1054375:8626
1054377-1054380:8628 1054382:8632 1054384-1054385:8633 1054387-1054390:8635 1054392:8639
1054394-1054395:8640 1054397-1054400:8642 1054402:8646 1054404-1054405:8647 1054407-1054410:8649
1054412:8653 1054414-1054415:8654 1054417-1054420:8656 1054422:8660 1054424-1054425:8661
1054427-1054430:8663 1054432:8667 1054434-1054435:8668 1054437-1054440:8670 1054442:8674
1054444-1054445:8675 1054447-1054450:8677 1054452:8681 1054454-1054455:8682 1054457-1054460:8684
1054462:8688 1054464-1054465:8689 1054467-1054470:8691 1054472:8695 1054474-1054475:8696
1054477-1054480:8698 1054482:8702 1054484-1054485:8703 1054487-1054490:8705 1054492:8709
1054494-1054495:8710 1054497-1054500:8712 1054502:8716 1054504-1054505:8717 1054507-1054510:8719
1054512:8723 1054514-1054515:8724 1054517-1054520:8726 1054522:8730 1054524-1054525:8731
1054527-1054530:8733 1054532:8737 1054534-1054535:8738 1054537-1054540:8740 1054542:8744
1054544-1054545:8745 1054547-1054550:8747 1054552:8751 1054554-1054555:8752 1054557-1054560:8754
1054562:8758 1054564-1054565:8759 1054567-1054570:8761 1054572:8765 1054574-1054575:8766
1054577-1054580:8768 1054582:8772 1054584-1054585:8773 1054587-1054590:8775 1054592:8779
1054594-1054595:8780 1054597-1054600:8782 1054602:8786 1054604-1054605:8787 1054607-1054610:8789
1054612:8793 1054614-1054615:8794 1054617-1054620:8796 1054622:8800 1054624-1054625:8801
1054627-1054630:8803 1054632:8807 1054634-1054635:8808 1054637-1054640:8810 1054642:8814
1054644-1054645:8815 1054647-1054649:8817 1055290:8848 1055292:8849 1055294-1055295:8850
1055297-1055300:8852 1055302:8856 1055304-1055305:8857 1055307-1055310:8859 1055312:8863
1055314-1055315:8864 1055317-1055320:8866 1055322:8870 1055324-1055325:8871 1055327-1055330:8873
1055332:8877 1055334-1055335:8878 1055337-1055340:8880 1055342:8884 1055344-1055345:8885
1055347-1055350:8887 1055352:8891 1055354-1055355:8892 1055357-1055360:8894 1055362:8898
1055364-1055365:8899 1055367-1055370:8901 1055372:8905 1055374-1055375:8906 1055377-1055380:8908
1055382:8912 1055384-1055385:8913 1055387-1055390:8915 1055392:8919 1055394-1055395:8920
1055397-1055400:8922 1055402:8926 1055404-1055405:8927 1055407-1055410:8929 1055412:8933
1055414-1055415:8934 1055417-1055420:8936 1055422:8940 1055424-1055425:8941 1055427-1055430:8943
1055432:8947 1055434-1055435:8948 1055437-1055440:8950 1055442:8954 1055444-1055445:8955
1055447-1055450:8957 1055452:8961 1055454-1055455:8962 1055457-1055460:8964 1055462:8968
1055464-1055465:8969 1055467-1055470:8971 1055472:8975 1055474-1055475:8976 1055477-1055480:8978
1055482:8982 1055484-1055485:8983 1055487-1055490:8985 1055492:8989 1055494-1055495:8990
1055497-1055500:8992 1055502:8996 1055504-1055505:8997 1055507-1055510:8999 1055512:9003
1055514-1055515:9004 1055517-1055520:9006 1055522:9010 1055524-1055525:9011 1055527-1055530:9013
1055532:9017 1055534-1055535:9018 1055537-1055540:9020 1055542:9024 1055544-1055545:9025
1055547-1055550:9027 1055552:9031 1055554-1055555:9032 1055557-1055560:9034 1055562:9038
1055564-1055565:9039 1055567-1055570:9041 1055572:9045 1055574-1055575:9046 1055577-1055580:9048
1055582:9052 1055584-1055585:9053 1055587-1055590:9055 1055592:9059 1055594-1055595:9060
1055597-1055600:9062 1055602:9066 1055604-1055605:9067 1055607-1055610:9069 1055612:9073
1055614-1055615:9074 1055617-1055620:9076 1055622:9080 1055624-1055625:9081 1055627-1055630:9083
1055632:9087 1055634-1055635:9088 1055637-1055640:9090 1055642:9094 1055644-1055645:9095
1055647-1055649:9097 1056290:9128 1056292:9129 1056294-1056295:9130 1056297-1056300:9132 1056302:9136
1056304-1056305:9137 1056307-1056310:9139 1056312:9143 1056314-1056315:9144 1056317-1056320:9146
1056322:9150 1056324-1056325:9151 1056327-1056330:9153 1056332:9157 1056334-1056335:9158
1056337-1056340:9160 1056342:9164 1056344-1056345:9165 1056347-1056350:9167 1056352:9171
1056354-1056355:9172 1056357-1056360:9174 1056362:9178 1056364-1056365:9179 1056367-1056370:9181
1056372:9185 1056374-1056375:9186 1056377-1056380:9188 1056382:9192 1056384-1056385:9193
1056387-1056390:9195 1056392:9199 1056394-1056395:9200 1056397-1056400:9202 1056402:9206
1056404-1056405:9207 1056407-1056410:9209 1056412:9213 1056414-1056415:9214 1056417-1056420:9216
1056422:9220 1056424-1056425:9221 1056427-1056430:9223 1056432:9227 1056434-1056435:9228
1056437-1056440:9230 1056442:9234 1056444-1056445:9235 1056447-1056450:9237 1056452:9241
1056454-1056455:9242 1056457-1056460:9244 1056462:9248 1056464-1056465:9249 1056467-1056470:9251
1056472:9255 1056474-1056475:9256 1056477-1056480:9258 1056482:9262 1056484-1056485:9263
1056487-1056490:9265 1056492:9269 1056494-1056495:9270 1056497-1056500:9272 1056502:9276
1056504-1056505:9277 1056507-1056510:9279 1056512:9283 1056514-1056515:9284 1056517-1056520:9286
1056522:9290 1056524-1056525:9291 1056527-1056530:9293 1056532:9297 1056534-1056535:9298
1056537-1056540:9300 1056542:9304 1056544-1056545:9305 1056547-1056550:9307 1056552:9311
1056554-1056555:9312 1056557-1056560:9314 1056562:9318 1056564-1056565:9319 1056567-1056570:9321
1056572:9325 1056574-1056575:9326 1056577-1056580:9328 1056582:9332 1056584-1056585:9333
1056587-1056590:9335 1056592:9339 1056594-1056595:9340 1056597-1056600:9342 1056602:9346
1056604-1056605:9347 1056607-1056610:9349 1056612:9353 1056614-1056615:9354 1056617-1056620:9356
1056622:9360 1056624-1056625:9361 1056627-1056630:9363 1056632:9367 1056634-1056635:9368
1056637-1056640:9370 1056642:9374 1056644-1056645:9375 1056647-1056649:9377 1057290:9408 1057292:9409
1057294-1057295:9410 1057297-1057300:9412 1057302:9416 1057304-1057305:9417 1057307-1057310:9419
1057312:9423 1057314-1057315:9424 1057317-1057320:9426 1057322:9430 1057324-1057325:9431
1057327-1057330:9433 1057332:9437 1057334-1057335:9438 1057337-1057340:9440 1057342:9444
1057344-1057345:9445 1057347-1057350:9447 1057352:9451 1057354-1057355:9452 1057357-1057360:9454
1057362:9458 1057364-1057365:9459 1057367-1057370:9461 1057372:9465 1057374-1057375:9466
1057377-1057380:9468 1057382:9472 1057384-1057385:9473 1057387-1057390:9475 1057392:9479
1057394-1057395:9480 1057397-1057400:9482 1057402:9486 1057404-1057405:9487 1057407-1057410:9489
1057412:9493 1057414-1057415:9494 1057417-1057420:9496 1057422:9500 1057424-1057425:9501
1057427-1057430:9503 1057432:9507 1057434-1057435:9508 1057437-1057440:9510 1057442:9514
1057444-1057445:9515 1057447-1057450:9517 1057452:9521 1057454-1057455:9522 1057457-1057460:9524
1057462:9528 1057464-1057465:9529 1057467-1057470:9531 1057472:9535 1057474-1057475:9536
1057477-1057480:9538 1057482:9542 1057484-1057485:9543 1057487-1057490:9545 1057492:9549
1057494-1057495:9550 1057497-1057500:9552 1057502:9556 1057504-1057505:9557 1057507-1057510:9559
1057512:9563 1057514-1057515:9564 1057517-1057520:9566 1057522:9570 1057524-1057525:9571
1057527-1057530:9573 1057532:9577 1057534-1057535:9578 1057537-1057540:9580 1057542:9584
1057544-1057545:9585 1057547-1057550:9587 1057552:9591 1057554-1057555:9592 1057557-1057560:9594
1057562:9598 1057564-1057565:9599 1057567-1057570:9601 1057572:9605 1057574-1057575:9606
1057577-1057580:9608 1057582:9612 1057584-1057585:9613 1057587-1057590:9615 1057592:9619
1057594-1057595:9620 1057597-1057600:9622 1057602:9626 1057604-1057605:9627 1057607-1057610:9629
1057612:9633 1057614-1057615:9634 1057617-1057620:9636 1057622:9640 1057624-1057625:9641
1057627-1057630:9643 1057632:9647 1057634-1057635:9648 1057637-1057640:9650 1057642:9654
1057644-1057645:9655 1057647-1057649:9657 1058290:9688 1058292:9689 1058294-1058295:9690
1058297-1058300:9692 1058302:9696 1058304-1058305:9697 1058307-1058310:9699 1058312:9703
1058314-1058315:9704 1058317-1058320:9706 1058322:9710 1058324-1058325:9711 1058327-1058330:9713
1058332:9717 1058334-1058335:9718 1058337-1058340:9720 1058342:9724 1058344-1058345:9725
1058347-1058350:9727 1058352:9731 1058354-1058355:9732 1058357-1058360:9734 1058362:9738
1058364-1058365:9739 1058367-1058370:9741 1058372:9745 1058374-1058375:9746 1058377-1058380:9748
1058382:9752 1058384-1058385:9753 1058387-1058390:9755 1058392:9759 1058394-1058395:9760
1058397-1058400:9762 1058402:9766 1058404-1058405:9767 1058407-1058410:9769 1058412:9773
1058414-1058415:9774 1058417-1058420:9776 1058422:9780 1058424-1058425:9781 1058427-1058430:9783
1058432:9787 1058434-1058435:9788 1058437-1058440:9790 1058442:9794 1058444-1058445:9795
1058447-1058450:9797 1058452:9801 1058454-1058455:9802 1058457-1058460:9804 1058462:9808
1058464-1058465:9809 1058467-1058470:9811 1058472:9815 1058474-1058475:9816 1058477-1058480:9818
1058482:9822 1058484-1058485:9823 1058487-1058490:9825 1058492:9829 1058494-1058495:9830
1058497-1058500:9832 1058502:9836 1058504-1058505:9837 1058507-1058510:9839 1058512:9843
1058514-1058515:9844 1058517-1058520:9846 1058522:9850 1058524-1058525:9851 1058527-1058530:9853
1058532:9857 1058534-1058535:9858 1058537-1058540:9860 1058542:9864 1058544-1058545:9865
1058547-1058550:9867 1058552:9871 1058554-1058555:9872 1058557-1058560:9874 1058562:9878
1058564-1058565:9879 1058567-1058570:9881 1058572:9885 1058574-1058575:9886 1058577-1058580:9888
1058582:9892 1058584-1058585:9893 1058587-1058590:9895 1058592:9899 1058594-1058595:9900
1058597-1058600:9902 1058602:9906 1058604-1058605:9907 1058607-1058610:9909 1058612:9913
1058614-1058615:9914 1058617-1058620:9916 1058622:9920 1058624-1058625:9921 1058627-1058630:9923
1058632:9927 1058634-1058635:9928 1058637-1058640:9930 1058642:9934 1058644-1058645:9935
1058647-1058649:9937 1059290:9968 1059292:9969 1059294-1059295:9970 1059297-1059300:9972 1059302:9976
1059304-1059305:9977 1059307-1059310:9979 1059312:9983 1059314-1059315:9984 1059317-1059320:9986
1059322:9990 1059324-1059325:9991 1059327-1059330:9993 1059332:9997 1059334-1059335:9998
1059337-1059340:10000 1059342:10004 1059344-1059345:10005 1059347-1059350:10007 1059352:10011
1059354-1059355:10012 1059357-1059360:10014 1059362:10018 1059364-1059365:10019 1059367-1059370:10021
1059372:10025 1059374-1059375:10026 1059377-1059380:10028 1059382:10032 1059384-1059385:10033
1059387-1059390:10035 1059392:10039 1059394-1059395:10040 1059397-1059400:10042 1059402:10046
1059404-1059405:10047 1059407-1059410:10049 1059412:10053 1059414-1059415:10054 1059417-1059420:10056
1059422:10060 1059424-1059425:10061 1059427-1059430:10063 1059432:10067 1059434-1059435:10068
1059437-1059440:10070 1059442:10074 1059444-1059445:10075 1059447-1059450:10077 1059452:10081
1059454-1059455:10082 1059457-1059460:10084 1059462:10088 1059464-1059465:10089 1059467-1059470:10091
1059472:10095 1059474-1059475:10096 1059477-1059480:10098 1059482:10102 1059484-1059485:10103
1059487-1059490:10105 1059492:10109 1059494-1059495:10110 1059497-1059500:10112 1059502:10116
1059504-1059505:10117 1059507-1059510:10119 1059512:10123 1059514-1059515:10124 1059517-1059520:10126
1059522:10130 1059524-1059525:10131 1059527-1059530:10133 1059532:10137 1059534-1059535:10138
1059537-1059540:10140 1059542:10144 1059544-1059545:10145 1059547-1059550:10147 1059552:10151
1059554-1059555:10152 1059557-1059560:10154 1059562:10158 1059564-1059565:10159 1059567-1059570:10161
1059572:10165 1059574-1059575:10166 1059577-1059580:10168 1059582:10172 1059584-1059585:10173
1059587-1059590:10175 1059592:10179 1059594-1059595:10180 1059597-1059600:10182 1059602:10186
1059604-1059605:10187 1059607-1059610:10189 1059612:10193 1059614-1059615:10194 1059617-1059620:10196
1059622:10200 1059624-1059625:10201 1059627-1059630:10203 1059632:10207 1059634-1059635:10208
1059637-1059640:10210 1059642:10214 1059644-1059645:10215 1059647-1059649:10217 1060290:10248
1060292:10249 1060294-1060295:10250 1060297-1060300:10252 1060302:10256 1060304-1060305:10257
1060307-1060310:10259 1060312:10263 1060314-1060315:10264 1060317-1060320:10266 1060322:10270
1060324-1060325:10271 1060327-1060330:10273 1060332:10277 1060334-1060335:10278 1060337-1060340:10280
1060342:10284 1060344-1060345:10285 1060347-1060350:10287 1060352:10291 1060354-1060355:10292
1060357-1060360:10294 1060362:10298 1060364-1060365:10299 1060367-1060370:10301 1060372:10305
1060374-1060375:10306 1060377-1060380:10308 1060382:10312 1060384-1060385:10313 1060387-1060390:10315
1060392:10319 1060394-1060395:10320 1060397-1060400:10322 1060402:10326 1060404-1060405:10327
1060407-1060410:10329 1060412:10333 1060414-1060415:10334 1060417-1060420:10336 1060422:10340
1060424-1060425:10341 1060427-1060430:10343 1060432:10347 1060434-1060435:10348 1060437-1060440:10350
1060442:10354 1060444-1060445:10355 1060447-1060450:10357 1060452:10361 1060454-1060455:10362
1060457-1060460:10364 1060462:10368 1060464-1060465:10369 1060467-1060470:10371 1060472:10375
1060474-1060475:10376 1060477-1060480:10378 1060482:10382 1060484-1060485:10383 1060487-1060490:10385
1060492:10389 1060494-1060495:10390 1060497-1060500:10392 1060502:10396 1060504-1060505:10397
1060507-1060510:10399 1060512:10403 1060514-1060515:10404 1060517-1060520:10406 1060522:10410
1060524-1060525:10411 1060527-1060530:10413 1060532:10417 1060534-1060535:10418 1060537-1060540:10420
1060542:10424 1060544-1060545:10425 1060547-1060550:10427 1060552:10431 1060554-1060555:10432
1060557-1060560:10434 1060562:10438 1060564-1060565:10439 1060567-1060570:10441 1060572:10445
1060574-1060575:10446 1060577-1060580:10448 1060582:10452 1060584-1060585:10453 1060587-1060590:10455
1060592:10459 1060594-1060595:10460 1060597-1060600:10462 1060602:10466 1060604-1060605:10467
1060607-1060610:10469 1060612:10473 1060614-1060615:10474 1060617-1060620:10476 1060622:10480
1060624-1060625:10481 1060627-1060630:10483 1060632:10487 1060634-1060635:10488 1060637-1060640:10490
1060642:10494 1060644-1060645:10495 1060647-1060649:10497 1061290:10528 1061292:10529
1061294-1061295:10530 1061297-1061300:10532 1061302:10536 1061304-1061305:10537 1061307-1061310:10539
1061312:10543 1061314-1061315:10544 1061317-1061320:10546 1061322:10550 1061324-1061325:10551
1061327-1061330:10553 1061332:10557 1061334-1061335:10558 1061337-1061340:10560 1061342:10564
1061344-1061345:10565 1061347-1061350:10567 1061352:10571 1061354-1061355:10572 1061357-1061360:10574
1061362:10578 1061364-1061365:10579 1061367-1061370:10581 1061372:10585 1061374-1061375:10586
1061377-1061380:10588 1061382:10592 1061384-1061385:10593 1061387-1061390:10595 1061392:10599
1061394-1061395:10600 1061397-1061400:10602 1061402:10606 1061404-1061405:10607 1061407-1061410:10609
1061412:10613 1061414-1061415:10614 1061417-1061420:10616 1061422:10620 1061424-1061425:10621
1061427-1061430:10623 1061432:10627 1061434-1061435:10628 1061437-1061440:10630 1061442:10634
1061444-1061445:10635 1061447-1061450:10637 1061452:10641 1061454-1061455:10642 1061457-1061460:10644
1061462:10648 1061464-1061465:10649 1061467-1061470:10651 1061472:10655 1061474-1061475:10656
1061477-1061480:10658 1061482:10662 1061484-1061485:10663 1061487-1061490:10665 1061492:10669
1061494-1061495:10670 1061497-1061500:10672 1061502:10676 1061504-1061505:10677 1061507-1061510:10679
1061512:10683 1061514-1061515:10684 1061517-1061520:10686 1061522:10690 1061524-1061525:10691
1061527-1061530:10693 1061532:10697 1061534-1061535:10698 1061537-1061540:10700 1061542:10704
1061544-1061545:10705 1061547-1061550:10707 1061552:10711 1061554-1061555:10712 1061557-1061560:10714
1061562:10718 1061564-1061565:10719 1061567-1061570:10721 1061572:10725 1061574-1061575:10726
1061577-1061580:10728 1061582:10732 1061584-1061585:10733 1061587-1061590:10735 1061592:10739
1061594-1061595:10740 1061597-1061600:10742 1061602:10746 1061604-1061605:10747 1061607-1061610:10749
1061612:10753 1061614-1061615:10754 1061617-1061620:10756 1061622:10760 1061624-1061625:10761
1061627-1061630:10763 1061632:10767 1061634-1061635:10768 1061637-1061640:10770 1061642:10774
1061644-1061645:10775 1061647-1061649:10777 1062290:10808 1062292:10809 1062294-1062295:10810
1062297-1062300:10812 1062302:10816 1062304-1062305:10817 1062307-1062310:10819 1062312:10823
1062314-1062315:10824 1062317-1062320:10826 1062322:10830 1062324-1062325:10831 1062327-1062330:10833
1062332:10837 1062334-1062335:10838 1062337-1062340:10840 1062342:10844 1062344-1062345:10845
1062347-1062350:10847 1062352:10851 1062354-1062355:10852 1062357-1062360:10854 1062362:10858
1062364-1062365:10859 1062367-1062370:10861 1062372:10865 1062374-1062375:10866 1062377-1062380:10868
1062382:10872 1062384-1062385:10873 1062387-1062390:10875 1062392:10879 1062394-1062395:10880
1062397-1062400:10882 1062402:10886 1062404-1062405:10887 1062407-1062410:10889 1062412:10893
1062414-1062415:10894 1062417-1062420:10896 1062422:10900 1062424-1062425:10901 1062427-1062430:10903
1062432:10907 1062434-1062435:10908 1062437-1062440:10910 1062442:10914 1062444-1062445:10915
1062447-1062450:10917 1062452:10921 1062454-1062455:10922 1062457-1062460:10924 1062462:10928
1062464-1062465:10929 1062467-1062470:10931 1062472:10935 1062474-1062475:10936 1062477-1062480:10938
1062482:10942 1062484-1062485:10943 1062487-1062490:10945 1062492:10949 1062494-1062495:10950
1062497-1062500:10952 1062502:10956 1062504-1062505:10957 1062507-1062510:10959 1062512:10963
1062514-1062515:10964 1062517-1062520:10966 1062522:10970 1062524-1062525:10971 1062527-1062530:10973
1062532:10977 1062534-1062535:10978 1062537-1062540:10980 1062542:10984 1062544-1062545:10985
1062547-1062550:10987 1062552:10991 1062554-1062555:10992 1062557-1062560:10994 1062562:10998
1062564-1062565:10999 1062567-1062570:11001 1062572:11005 1062574-1062575:11006 1062577-1062580:11008
1062582:11012 1062584-1062585:11013 1062587-1062590:11015 1062592:11019 1062594-1062595:11020
1062597-1062600:11022 1062602:11026 1062604-1062605:11027 1062607-1062610:11029 1062612:11033
1062614-1062615:11034 1062617-1062620:11036 1062622:11040 1062624-1062625:11041 1062627-1062630:11043
1062632:11047 1062634-1062635:11048 1062637-1062640:11050 1062642:11054 1062644-1062645:11055
1062647-1062649:11057 1099000:11060 1099002:11061 1099004-1099005:11062 1099007-1099009:11064
1148560-1148565:14028 1148567-1148569:14034 1151550-1151555:13947 1151557-1151559:13953
1154560-1154565:13965 1154567-1154569:13971 1234490-1234495:13173 1234497-1234499:13179
1236470-1236475:13137 1236477-1236479:13143 1237470-1237475:13155 1237477-1237485:13161
1237487-1237489:13170 1238470-1238475:13146 1238477-1238479:13152 1238490-1238495:13182
1238497-1238499:13188 1240540-1240545:13407 1240547-1240549:13413 1241380-1241385:12867
1241387-1241389:12873 1242330-1242335:12903 1242337-1242339:12909 1242380-1242385:12876
1242387-1242389:12882 1242530-1242535:13416 1242537-1242539:13422 1243360-1243365:12885
1243367-1243369:12891 1244310-1244315:12912 1244317-1244319:12918 1244350-1244355:12894
1244357-1244359:12900 1245520-1245525:13425 1245527-1245529:13431 1247580-1247585:14010
1247587-1247589:14016 1248550-1248555:14019 1248557-1248559:14025 1248560-1248565:14037
1248567-1248569:14043 1249540-1249545:14046 1249547-1249549:14052 1251390-1251395:13677
1251397-1251399:13683 1251550-1251555:13956 1251557-1251559:13962 1251570-1251575:14055
1251577-1251579:14061 1252380-1252385:13686 1252387-1252389:13692 1252520-1252525:13983
1252527-1252535:13989 1252537-1252539:13998 1253520-1253525:14001 1253527-1253529:14007
1254560-1254565:13974 1254567-1254569:13980 2041450:140 2041452:141 2041454-2041455:142
2041457-2041460:144 2041462:148 2041464-2041465:149 2041467-2041470:151 2041472:155 2041474-2041475:156
2041477-2041480:158 2041482:162 2041484-2041485:163 2041487-2041490:165 2041492:169 2041494-2041495:170
2041497-2041499:172 2042390:175 2042392:176 2042394-2042395:177 2042397-2042400:179 2042402:183
2042404-2042405:184 2042407-2042410:186 2042412:190 2042414-2042415:191 2042417-2042420:193 2042422:197
2042424-2042425:198 2042427-2042430:200 2042432:204 2042434-2042435:205 2042437-2042440:207 2042442:211
2042444-2042445:212 2042447-2042450:214 2042452:218 2042454-2042455:219 2042457-2042460:221 2042462:225
2042464-2042465:226 2042467-2042470:228 2042472:232 2042474-2042475:233 2042477-2042480:235 2042482:239
2042484-2042485:240 2042487-2042490:242 2042492:246 2042494-2042495:247 2042497-2042499:249 2043390:252
2043392:253 2043394-2043395:254 2043397-2043400:256 2043402:260 2043404-2043405:261 2043407-2043410:263
2043412:267 2043414-2043415:268 2043417-2043420:270 2043422:274 2043424-2043425:275 2043427-2043430:277
2043432:281 2043434-2043435:282 2043437-2043440:284 2043442:288 2043444-2043445:289 2043447-2043450:291
2043452:295 2043454-2043455:296 2043457-2043460:298 2043462:302 2043464-2043465:303 2043467-2043470:305
2043472:309 2043474-2043475:310 2043477-2043480:312 2043482:316 2043484-2043485:317 2043487-2043490:319
2043492:323 2043494-2043495:324 2043497-2043500:326 2043502:330 2043504-2043505:331 2043507-2043510:333
2043512:337 2043514-2043515:338 2043517-2043520:340 2043522:344 2043524-2043525:345 2043527-2043530:347
2043532:351 2043534-2043535:352 2043537-2043540:354 2043542:358 2043544-2043545:359 2043547-2043550:361
2043552:365 2043554-2043555:366 2043557-2043560:368 2043562:372 2043564-2043565:373 2043567-2043569:375
2044370:378 2044372:379 2044374-2044375:380 2044377-2044380:382 2044382:386 2044384-2044385:387
2044387-2044390:389 2044392:393 2044394-2044395:394 2044397-2044400:396 2044402:400 2044404-2044405:401
2044407-2044410:403 2044412:407 2044414-2044415:408 2044417-2044420:410 2044422:414 2044424-2044425:415
2044427-2044430:417 2044432:421 2044434-2044435:422 2044437-2044440:424 2044442:428 2044444-2044445:429
2044447-2044450:431 2044452:435 2044454-2044455:436 2044457-2044460:438 2044462:442 2044464-2044465:443
2044467-2044470:445 2044472:449 2044474-2044475:450 2044477-2044480:452 2044482:456 2044484-2044485:457
2044487-2044490:459 2044492:463 2044494-2044495:464 2044497-2044500:466 2044502:470 2044504-2044505:471
2044507-2044510:473 2044512:477 2044514-2044515:478 2044517-2044520:480 2044522:484 2044524-2044525:485
2044527-2044530:487 2044532:491 2044534-2044535:492 2044537-2044540:494 2044542:498 2044544-2044545:499
2044547-2044550:501 2044552:505 2044554-2044555:506 2044557-2044560:508 2044562:512 2044564-2044565:513
2044567-2044569:515 2045340:518 2045342:519 2045344-2045345:520 2045347-2045350:522 2045352:526
2045354-2045355:527 2045357-2045360:529 2045362:533 2045364-2045365:534 2045367-2045370:536 2045372:540
2045374-2045375:541 2045377-2045380:543 2045382:547 2045384-2045385:548 2045387-2045390:550 2045392:554
2045394-2045395:555 2045397-2045400:557 2045402:561 2045404-2045405:562 2045407-2045410:564 2045412:568
2045414-2045415:569 2045417-2045420:571 2045422:575 2045424-2045425:576 2045427-2045430:578 2045432:582
2045434-2045435:583 2045437-2045440:585 2045442:589 2045444-2045445:590 2045447-2045450:592 2045452:596
2045454-2045455:597 2045457-2045460:599 2045462:603 2045464-2045465:604 2045467-2045470:606 2045472:610
2045474-2045475:611 2045477-2045480:613 2045482:617 2045484-2045485:618 2045487-2045490:620 2045492:624
2045494-2045495:625 2045497-2045500:627 2045502:631 2045504-2045505:632 2045507-2045510:634 2045512:638
2045514-2045515:639 2045517-2045520:641 2045522:645 2045524-2045525:646 2045527-2045530:648 2045532:652
2045534-2045535:653 2045537-2045540:655 2045542:659 2045544-2045545:660 2045547-2045550:662 2045552:666
2045554-2045555:667 2045557-2045560:669 2045562:673 2045564-2045565:674 2045567-2045569:676 2046340:679
2046342:680 2046344-2046345:681 2046347-2046350:683 2046352:687 2046354-2046355:688 2046357-2046360:690
2046362:694 2046364-2046365:695 2046367-2046370:697 2046372:701 2046374-2046375:702 2046377-2046380:704
2046382:708 2046384-2046385:709 2046387-2046390:711 2046392:715 2046394-2046395:716 2046397-2046400:718
2046402:722 2046404-2046405:723 2046407-2046410:725 2046412:729 2046414-2046415:730 2046417-2046420:732
2046422:736 2046424-2046425:737 2046427-2046430:739 2046432:743 2046434-2046435:744 2046437-2046440:746
2046442:750 2046444-2046445:751 2046447-2046450:753 2046452:757 2046454-2046455:758 2046457-2046460:760
2046462:764 2046464-2046465:765 2046467-2046470:767 2046472:771 2046474-2046475:772 2046477-2046480:774
2046482:778 2046484-2046485:779 2046487-2046490:781 2046492:785 2046494-2046495:786 2046497-2046500:788
2046502:792 2046504-2046505:793 2046507-2046510:795 2046512:799 2046514-2046515:800 2046517-2046520:802
2046522:806 2046524-2046525:807 2046527-2046530:809 2046532:813 2046534-2046535:814 2046537-2046540:816
2046542:820 2046544-2046545:821 2046547-2046550:823 2046552:827 2046554-2046555:828 2046557-2046560:830
2046562:834 2046564-2046565:835 2046567-2046569:837 2047340:840 2047342:841 2047344-2047345:842
2047347-2047350:844 2047352:848 2047354-2047355:849 2047357-2047360:851 2047362:855 2047364-2047365:856
2047367-2047370:858 2047372:862 2047374-2047375:863 2047377-2047380:865 2047382:869 2047384-2047385:870
2047387-2047390:872 2047392:876 2047394-2047395:877 2047397-2047400:879 2047402:883 2047404-2047405:884
2047407-2047410:886 2047412:890 2047414-2047415:891 2047417-2047420:893 2047422:897 2047424-2047425:898
2047427-2047430:900 2047432:904 2047434-2047435:905 2047437-2047440:907 2047442:911 2047444-2047445:912
2047447-2047450:914 2047452:918 2047454-2047455:919 2047457-2047460:921 2047462:925 2047464-2047465:926
2047467-2047470:928 2047472:932 2047474-2047475:933 2047477-2047480:935 2047482:939 2047484-2047485:940
2047487-2047490:942 2047492:946 2047494-2047495:947 2047497-2047500:949 2047502:953 2047504-2047505:954
2047507-2047510:956 2047512:960 2047514-2047515:961 2047517-2047520:963 2047522:967 2047524-2047525:968
2047527-2047530:970 2047532:974 2047534-2047535:975 2047537-2047540:977 2047542:981 2047544-2047545:982
2047547-2047550:984 2047552:988 2047554-2047555:989 2047557-2047560:991 2047562:995 2047564-2047565:996
2047567-2047569:998 2048340:1001 2048342:1002 2048344-2048345:1003 2048347-2048350:1005 2048352:1009
2048354-2048355:1010 2048357-2048360:1012 2048362:1016 2048364-2048365:1017 2048367-2048370:1019
2048372:1023 2048374-2048375:1024 2048377-2048380:1026 2048382:1030 2048384-2048385:1031
2048387-2048390:1033 2048392:1037 2048394-2048395:1038 2048397-2048400:1040 2048402:1044
2048404-2048405:1045 2048407-2048410:1047 2048412:1051 2048414-2048415:1052 2048417-2048420:1054
2048422:1058 2048424-2048425:1059 2048427-2048430:1061 2048432:1065 2048434-2048435:1066
2048437-2048440:1068 2048442:1072 2048444-2048445:1073 2048447-2048450:1075 2048452:1079
2048454-2048455:1080 2048457-2048460:1082 2048462:1086 2048464-2048465:1087 2048467-2048470:1089
2048472:1093 2048474-2048475:1094 2048477-2048480:1096 2048482:1100 2048484-2048485:1101
2048487-2048490:1103 2048492:1107 2048494-2048495:1108 2048497-2048500:1110 2048502:1114
2048504-2048505:1115 2048507-2048510:1117 2048512:1121 2048514-2048515:1122 2048517-2048520:1124
2048522:1128 2048524-2048525:1129 2048527-2048530:1131 2048532:1135 2048534-2048535:1136
2048537-2048540:1138 2048542:1142 2048544-2048545:1143 2048547-2048550:1145 2048552:1149
2048554-2048555:1150 2048557-2048560:1152 2048562:1156 2048564-2048565:1157 2048567-2048569:1159
2049350:1162 2049352:1163 2049354-2049355:1164 2049357-2049360:1166 2049362:1170 2049364-2049365:1171
2049367-2049370:1173 2049372:1177 2049374-2049375:1178 2049377-2049380:1180 2049382:1184
2049384-2049385:1185 2049387-2049390:1187 2049392:1191 2049394-2049395:1192 2049397-2049400:1194
2049402:1198 2049404-2049405:1199 2049407-2049410:1201 2049412:1205 2049414-2049415:1206
2049417-2049420:1208 2049422:1212 2049424-2049425:1213 2049427-2049430:1215 2049432:1219
2049434-2049435:1220 2049437-2049440:1222 2049442:1226 2049444-2049445:1227 2049447-2049450:1229
2049452:1233 2049454-2049455:1234 2049457-2049460:1236 2049462:1240 2049464-2049465:1241
2049467-2049470:1243 2049472:1247 2049474-2049475:1248 2049477-2049480:1250 2049482:1254
2049484-2049485:1255 2049487-2049490:1257 2049492:1261 2049494-2049495:1262 2049497-2049500:1264
2049502:1268 2049504-2049505:1269 2049507-2049510:1271 2049512:1275 2049514-2049515:1276
2049517-2049520:1278 2049522:1282 2049524-2049525:1283 2049527-2049530:1285 2049532:1289
2049534-2049535:1290 2049537-2049540:1292 2049542:1296 2049544-2049545:1297 2049547-2049550:1299
2049552:1303 2049554-2049555:1304 2049557-2049560:1306 2049562:1310 2049564-2049565:1311
2049567-2049569:1313 2050350:1316 2050352:1317 2050354-2050355:1318 2050357-2050360:1320 2050362:1324
2050364-2050365:1325 2050367-2050370:1327 2050372:1331 2050374-2050375:1332 2050377-2050380:1334
2050382:1338 2050384-2050385:1339 2050387-2050390:1341 2050392:1345 2050394-2050395:1346
2050397-2050400:1348 2050402:1352 2050404-2050405:1353 2050407-2050410:1355 2050412:1359
2050414-2050415:1360 2050417-2050420:1362 2050422:1366 2050424-2050425:1367 2050427-2050430:1369
2050432:1373 2050434-2050435:1374 2050437-2050440:1376 2050442:1380 2050444-2050445:1381
2050447-2050450:1383 2050452:1387 2050454-2050455:1388 2050457-2050460:1390 2050462:1394
2050464-2050465:1395 2050467-2050470:1397 2050472:1401 2050474-2050475:1402 2050477-2050480:1404
2050482:1408 2050484-2050485:1409 2050487-2050490:1411 2050492:1415 2050494-2050495:1416
2050497-2050500:1418 2050502:1422 2050504-2050505:1423 2050507-2050510:1425 2050512:1429
2050514-2050515:1430 2050517-2050520:1432 2050522:1436 2050524-2050525:1437 2050527-2050530:1439
2050532:1443 2050534-2050535:1444 2050537-2050540:1446 2050542:1450 2050544-2050545:1451
2050547-2050550:1453 2050552:1457 2050554-2050555:1458 2050557-2050560:1460 2050562:1464
2050564-2050565:1465 2050567-2050569:1467 2051350:1470 2051352:1471 2051354-2051355:1472
2051357-2051360:1474 2051362:1478 2051364-2051365:1479 2051367-2051370:1481 2051372:1485
2051374-2051375:1486 2051377-2051380:1488 2051382:1492 2051384-2051385:1493 2051387-2051390:1495
2051392:1499 2051394-2051395:1500 2051397-2051400:1502 2051402:1506 2051404-2051405:1507
2051407-2051410:1509 2051412:1513 2051414-2051415:1514 2051417-2051420:1516 2051422:1520
2051424-2051425:1521 2051427-2051430:1523 2051432:1527 2051434-2051435:1528 2051437-2051440:1530
2051442:1534 2051444-2051445:1535 2051447-2051450:1537 2051452:1541 2051454-2051455:1542
2051457-2051460:1544 2051462:1548 2051464-2051465:1549 2051467-2051470:1551 2051472:1555
2051474-2051475:1556 2051477-2051480:1558 2051482:1562 2051484-2051485:1563 2051487-2051490:1565
2051492:1569 2051494-2051495:1570 2051497-2051500:1572 2051502:1576 2051504-2051505:1577
2051507-2051510:1579 2051512:1583 2051514-2051515:1584 2051517-2051520:1586 2051522:1590
2051524-2051525:1591 2051527-2051530:1593 2051532:1597 2051534-2051535:1598 2051537-2051540:1600
2051542:1604 2051544-2051545:1605 2051547-2051550:1607 2051552:1611 2051554-2051555:1612
2051557-2051560:1614 2051562:1618 2051564-2051565:1619 2051567-2051569:1621 2052350:1624 2052352:1625
2052354-2052355:1626 2052357-2052360:1628 2052362:1632 2052364-2052365:1633 2052367-2052370:1635
2052372:1639 2052374-2052375:1640 2052377-2052380:1642 2052382:1646 2052384-2052385:1647
2052387-2052390:1649 2052392:1653 2052394-2052395:1654 2052397-2052400:1656 2052402:1660
2052404-2052405:1661 2052407-2052410:1663 2052412:1667 2052414-2052415:1668 2052417-2052420:1670
2052422:1674 2052424-2052425:1675 2052427-2052430:1677 2052432:1681 2052434-2052435:1682
2052437-2052440:1684 2052442:1688 2052444-2052445:1689 2052447-2052450:1691 2052452:1695
2052454-2052455:1696 2052457-2052460:1698 2052462:1702 2052464-2052465:1703 2052467-2052470:1705
2052472:1709 2052474-2052475:1710 2052477-2052480:1712 2052482:1716 2052484-2052485:1717
2052487-2052490:1719 2052492:1723 2052494-2052495:1724 2052497-2052500:1726 2052502:1730
2052504-2052505:1731 2052507-2052510:1733 2052512:1737 2052514-2052515:1738 2052517-2052520:1740
2052522:1744 2052524-2052525:1745 2052527-2052530:1747 2052532:1751 2052534-2052535:1752
2052537-2052540:1754 2052542:1758 2052544-2052545:1759 2052547-2052550:1761 2052552:1765
2052554-2052555:1766 2052557-2052560:1768 2052562:1772 2052564-2052565:1773 2052567-2052569:1775
2053370:1778 2053372:1779 2053374-2053375:1780 2053377-2053380:1782 2053382:1786 2053384-2053385:1787
2053387-2053390:1789 2053392:1793 2053394-2053395:1794 2053397-2053400:1796 2053402:1800
2053404-2053405:1801 2053407-2053410:1803 2053412:1807 2053414-2053415:1808 2053417-2053420:1810
2053422:1814 2053424-2053425:1815 2053427-2053430:1817 2053432:1821 2053434-2053435:1822
2053437-2053439:1824 2053440:2100 2053442:2101 2053444-2053445:2102 2053447-2053449:2104 2053450:2380
2053452:2381 2053454-2053455:2382 2053457-2053459:2384 2053460:2660 2053462:2661 2053464-2053465:2662
2053467-2053469:2664 2053470:2940 2053472:2941 2053474-2053475:2942 2053477-2053479:2944 2053480:3220
2053482:3221 2053484-2053485:3222 2053487-2053489:3224 2053490:3500 2053492:3501 2053494-2053495:3502
2053497-2053499:3504 2053500:3780 2053502:3781 2053504-2053505:3782 2053507-2053509:3784 2053510:4060
2053512:4061 2053514-2053515:4062 2053517-2053519:4064 2053520:4340 2053522:4341 2053524-2053525:4342
2053527-2053529:4344 2053530:4620 2053532:4621 2053534-2053535:4622 2053537-2053539:4624 2053540:4900
2053542:4901 2053544-2053545:4902 2053547-2053549:4904 2053550:5180 2053552:5181 2053554-2053555:5182
2053557-2053559:5184 2053560:5460 2053562:5461 2053564-2053565:5462 2053567-2053569:5464 2054370:5740
2054372:5741 2054374-2054375:5742 2054377-2054379:5744 2054380:6020 2054382:6021 2054384-2054385:6022
2054387-2054389:6024 2054390:6300 2054392:6301 2054394-2054395:6302 2054397-2054399:6304 2054400:6580
2054402:6581 2054404-2054405:6582 2054407-2054409:6584 2054410:6860 2054412:6861 2054414-2054415:6862
2054417-2054419:6864 2054420:7140 2054422:7141 2054424-2054425:7142 2054427-2054429:7144 2054430:7420
2054432:7421 2054434-2054435:7422 2054437-2054439:7424 2054440:7700 2054442:7701 2054444-2054445:7702
2054447-2054449:7704 2054450:7980 2054452:7981 2054454-2054455:7982 2054457-2054459:7984 2054460:8260
2054462:8261 2054464-2054465:8262 2054467-2054469:8264 2054470:8540 2054472:8541 2054474-2054475:8542
2054477-2054479:8544 2054480:8820 2054482:8821 2054484-2054485:8822 2054487-2054489:8824 2054490:9100
2054492:9101 2054494-2054495:9102 2054497-2054499:9104 2054500:9380 2054502:9381 2054504-2054505:9382
2054507-2054509:9384 2054510:9660 2054512:9661 2054514-2054515:9662 2054517-2054519:9664 2054520:9940
2054522:9941 2054524-2054525:9942 2054527-2054529:9944 2054530:10220 2054532:10221 2054534-2054535:10222
2054537-2054539:10224 2054540:10500 2054542:10501 2054544-2054545:10502 2054547-2054549:10504
2054550:10780 2054552:10781 2054554-2054555:10782 2054557-2054559:10784 2054560:1827 2054562:1828
2054564-2054565:1829 2054567-2054569:1831 2055390:2107 2055392:2108 2055394-2055395:2109
2055397-2055399:2111 2055400:2387 2055402:2388 2055404-2055405:2389 2055407-2055409:2391 2055410:2667
2055412:2668 2055414-2055415:2669 2055417-2055419:2671 2055420:2947 2055422:2948 2055424-2055425:2949
2055427-2055429:2951 2055430:3227 2055432:3228 2055434-2055435:3229 2055437-2055439:3231 2055440:3507
2055442:3508 2055444-2055445:3509 2055447-2055449:3511 2055450:3787 2055452:3788 2055454-2055455:3789
2055457-2055459:3791 2055460:4067 2055462:4068 2055464-2055465:4069 2055467-2055469:4071 2055470:4347
2055472:4348 2055474-2055475:4349 2055477-2055479:4351 2055480:4627 2055482:4628 2055484-2055485:4629
2055487-2055489:4631 2055490:4907 2055492:4908 2055494-2055495:4909 2055497-2055499:4911 2055500:5187
2055502:5188 2055504-2055505:5189 2055507-2055509:5191 2055510:5467 2055512:5468 2055514-2055515:5469
2055517-2055519:5471 2055520:5747 2055522:5748 2055524-2055525:5749 2055527-2055529:5751 2055530:6027
2055532:6028 2055534-2055535:6029 2055537-2055539:6031 2055540:6307 2055542:6308 2055544-2055545:6309
2055547-2055549:6311 2055550:6587 2055552:6588 2055554-2055555:6589 2055557-2055559:6591 2055560:6867
2055562:6868 2055564-2055565:6869 2055567-2055569:6871 2056390:7147 2056392:7148 2056394-2056395:7149
2056397-2056399:7151 2056400:7427 2056402:7428 2056404-2056405:7429 2056407-2056409:7431 2056410:7707
2056412:7708 2056414-2056415:7709 2056417-2056419:7711 2056420:7987 2056422:7988 2056424-2056425:7989
2056427-2056429:7991 2056430:8267 2056432:8268 2056434-2056435:8269 2056437-2056439:8271 2056440:8547
2056442:8548 2056444-2056445:8549 2056447-2056449:8551 2056450:8827 2056452:8828 2056454-2056455:8829
2056457-2056459:8831 2056460:9107 2056462:9108 2056464-2056465:9109 2056467-2056469:9111 2056470:9387
2056472:9388 2056474-2056475:9389 2056477-2056479:9391 2056480:9667 2056482:9668 2056484-2056485:9669
2056487-2056489:9671 2056490:9947 2056492:9948 2056494-2056495:9949 2056497-2056499:9951 2056500:10227
2056502:10228 2056504-2056505:10229 2056507-2056509:10231 2056510:10507 2056512:10508
2056514-2056515:10509 2056517-2056519:10511 2056520:10787 2056522:10788 2056524-2056525:10789
2056527-2056529:10791 2056530:1834 2056532:1835 2056534-2056535:1836 2056537-2056539:1838 2056540:2114
2056542:2115 2056544-2056545:2116 2056547-2056549:2118 2056550:2394 2056552:2395 2056554-2056555:2396
2056557-2056559:2398 2056560:2674 2056562:2675 2056564-2056565:2676 2056567-2056569:2678
2245460-2245465:14235 2245467-2245469:14241 2246390-2246395:14244 2246397-2246399:14250
2246420-2246425:14253 2246427-2246429:14259 2248400-2248405:14289 2248407-2248409:14295
2248460-2248465:14262 2248467-2248469:14268 2250400-2250405:14226 2250407-2250409:14232
2250460-2250465:14271 2250467-2250469:14277 2251450-2251455:14280 2251457-2251459:14286
2253460-2253465:14217 2253467-2253469:14223
`,d1=new Map;for(const n of K1.trim().split(/\s+/)){const[o,a]=n.split(":"),[f,c=f]=o.split("-").map(Number);for(let l=f;l<=c;l++)d1.set(l,Number(a)+l-f)}function V0(n){if(!Number.isSafeInteger(n)||n<=0)return null;const o=d1.get(Math.floor(n/1e3));if(o===void 0)return null;const a=n%1e3;return{byte:o*125+(a>>>3),mask:128>>>(a&7)}}function p1(n,o){for(let a=0;a<=10;a++)if(n.has(o+a))return!0;return!1}function J1(n,o,a,f){const c=n.steps??[],l=g=>o.hasFlag(g);function h(g){var I,m,E,x,B;return(I=g.unlessFlags)!=null&&I.some(l)?!1:((m=g.flags)==null?void 0:m.some(l))||o.summary.ngPlus===0&&((E=g.firstJourneyFlags)==null?void 0:E.some(l))||o.summary.ngPlus===0&&g.firstJourneySpirit!==void 0&&p1(o.items,1073741824+g.firstJourneySpirit)||((x=g.flagGroups)==null?void 0:x.some(b=>b.length>0&&b.every(l)))||((B=g.goods)==null?void 0:B.some(b=>o.items.has(1073741824+b)))||n.id==="q-ranni-the-witch"&&g.terminal&&a.age_of_the_stars&&l(120)}for(const g of c)h(g)&&(f[g.id]="flag");const i=c.filter(g=>g.terminal&&g.branch),p=new Set(i.filter(g=>f[g.id]==="flag").map(g=>g.branch));for(const g of i)p.size>1&&f[g.id]==="flag"&&(f[g.id]="conflict"),p.size===1&&!p.has(g.branch)&&(f[g.id]="excluded");for(let g=c.length-1;g>=0;g--){const I=c[g];if(f[I.id]==="flag"||f[I.id]==="inferred")for(const m of I.confirms??[])f[m]??(f[m]="inferred")}}function X1(n,o,a={}){var p,g,I;const f={},c=!!o&&o.sectionsVerified!==!1,l={profileKey:(o==null?void 0:o.profileKey)??null,readable:c,states:f};if(!n||!o||!c)return l;[110,118,300,302].some(m=>o.hasFlag(m))&&(l.erdtreeBurned=!0);const h=new Set(o.items);for(const m of o.items)m>>>28||h.add(m-m%1e4);function i(m){var E;return m.item==null?!1:h.has(m.item)||(E=m.aliases)!=null&&E.some(x=>h.has(x))?!0:m.kind==="spirit"&&p1(h,m.item)}for(const m of n.entries){if(m.material&&m.item!==void 0){if(o.bagGoods&&o.chestGoods){l.materialStock??(l.materialStock={});const E=o.bagGoods.get(m.item)??0,x=o.chestGoods.get(m.item)??0;(E||x)&&(l.materialStock[m.id]={bag:E,chest:x})}for(const E of m.material.routes){if(!((p=E.flags)!=null&&p.length))continue;const x=E.flags.filter(B=>o.hasFlag(B)).length;x===E.flags.length?f[E.id]="flag":x&&((l.materialRouteCounts??(l.materialRouteCounts={}))[E.id]=x)}}i(m)?f[m.id]="held":(g=m.flags)!=null&&g.some(E=>o.hasFlag(E))?f[m.id]="flag":(m.kind==="grace"||m.kind==="boss")&&((I=m.flags)!=null&&I.length)&&m.flags.every(E=>V0(E))&&(f[m.id]="open"),m.kind==="quest"&&J1(m,o,a,f)}return l}const O0={elden_lord:{flag:20,variants:[9400,9401,9402,9403],finalStep:"elden_lord_final_boss"},age_of_the_stars:{flag:21,variants:[9404,9405],finalStep:"age_of_the_stars_summon"},lord_of_frenzied_flame:{flag:22,variants:[9406,9407],finalStep:"frenzied_flame_ending"}},Q0=Object.keys(O0);function Z0(n){return Object.hasOwn(O0,n)}const Q1=[1035420150,3750,3751,1034509406];function Z1(n){const o={};for(const a of Q0)n(O0[a].flag)&&(o[a]="finalFlag");if(!Object.keys(o).length&&n(120)){const a=Q0.filter(f=>O0[f].variants.some(n));a.length===1&&(o[a[0]]="cutscene")}return o}const e4={limgrave_north:[102,130,62010,62012],weeping_peninsula:[131,62011],liurnia:[132,133,62020,62021,62022],caelid:[62040,62041],mt_gelmir:[134,135,62032],altus_plateau:[62030],leyndell:[136,137,62031],mountaintops:[138,139,62050,62051,62052],underground:[62060,62061,62062,62063,62064]},e1={shardbearer_godrick:9100,margit_the_fell_omen:9101,shardbearer_morgott:9104,godfrey_the_first_lord:9105,hoarah_loux_the_warrior:9107,astel_naturalborn_of_the_void:9108,dragonkin_soldier_of_nokstella:9109,lichdragon_fortissax:9111,shardbearer_mohg:9112,dragonlord_placidusax:9115,maliketh_the_black_blade:9116,rennala_queen_of_the_full_moon:9118,royal_knight_loretta:9119,shardbearer_malenia:9120,shardbearer_rykard:9122,shardbearer_radahn:9130,starscourge_radahn:9130,fire_giant:9131,regal_ancestor_spirit:9133,elemer_of_the_briar:9182,commander_niall:9184},t4=[1073742015,1073742016,1073742017,1073742018,1073742019,1073742020];function t1(n,o,a){return((n.x-o.x)*a.mapWidth/100)**2+((n.y-o.y)*a.mapHeight/100)**2}function r1(n,o,a,f=""){return n==="underground"?/深根|deeproot/i.test(f)||a<48&&o>32?"deeproot":/安瑟尔|诺克史黛拉|腐败湖|艾丝缇|ainsel|nokstella|rot/i.test(f)||o<38?"ainsel":/蒙格温|王朝|mohg/i.test(f)||o>53&&a>72?"mohgwyn":"siofra":n==="mountaintops"?/圣树|艾布雷菲尔|haligtree|elphael/i.test(f)||a<16&&o<42?"haligtree":"snow_main":n}function r4(n,o,a,f){const c=f.get(n.defaultGraceId),l=r1(o.id,n.x,n.y,`${n.subRegion} ${n.name}`),h=a.filter(E=>r1(o.id,E.x,E.y,`${E.name} ${E.enName}`)===l);let i,p=1/0;for(const E of h){const x=t1(n,E,o);(x<p||x===p&&E.id===n.defaultGraceId)&&(i=E,p=x)}const g=i??c,I=!i||(g==null?void 0:g.id)===n.defaultGraceId,m=(g==null?void 0:g.regionId)===o.id;return{originGraceId:(g==null?void 0:g.id)??n.defaultGraceId,originGraceName:(g==null?void 0:g.name)??"推荐起点",originGraceX:(g==null?void 0:g.x)??n.x,originGraceY:(g==null?void 0:g.y)??n.y,originUnlocked:i!==void 0,estimatedMinutes:m&&g?Math.max(1,Math.round(Math.sqrt(t1(n,g,o))/30)/2):0,steps:I?n.routeSteps:[`从已点亮的「${i==null?void 0:i.name}」出发，先前往「${(c==null?void 0:c.name)??n.subRegion}」方向。`,...n.routeSteps]}}function H0(n,o,a,f){var A;const c=f===void 0?a==null?void 0:a.characters[0]:a==null?void 0:a.characters.find(w=>w.summary.slotIndex===f);if(f!==void 0&&!c)throw new x0("SLOT_NOT_FOUND","指定的角色槽位不存在或为空。");const l=w=>(c==null?void 0:c.hasFlag(w))??!1,h=Z1(w=>(c==null?void 0:c.sectionsVerified)!==!1&&l(w)),i=X1(n.journal,c,h),p=new Map(n.graces.map(w=>[w.id,{...w,unlocked:i.readable&&l(w.eventFlagId)}])),g=new Map(n.bosses.map(w=>{const _=w.achievementId?e1[w.achievementId]:void 0;return[w.id,{...w,defeated:l(w.eventFlagId)||_!==void 0&&l(_)}]})),I=new Set,m=new Set;for(const w of n.regions)(A=e4[w.id])!=null&&A.some(l)&&I.add(w.id);for(const w of p.values())w.unlocked&&I.add(w.regionId);for(const w of g.values())w.defeated&&(I.add(w.regionId),w.achievementId&&m.add(w.achievementId));const E=(w,_)=>{if(!c)return!1;const C=w&268435455;if(_==="legendary_weapons")return c.weapons.has(Math.floor(C/100)*100);if(c.weapons.has(Math.floor(C/100)*100)&&w===C&&(_==="ending"||_==="progression"))return!0;if(_==="legendary_ashes")return c.items.has(1073741824+C)||Array.from({length:11},(T,z)=>c.items.has(1073741824+C+z)).some(Boolean);if(w!==C)return c.items.has(w);const j=_==="legendary_talismans"?536870912:1073741824;return c.items.has(j+C)};function x(w,_,C){var j,T,z,K,v;return w.itemId!==void 0?E(w.itemId,_):(j=w.itemIds)!=null&&j.length?w.itemIds.some(P=>E(P,_)):w.maxWeapon?(c==null?void 0:c.hasMaxWeapon)??!1:w.eventFlagId!=null||(T=w.eventFlagIds)!=null&&T.length?w.eventFlagId!=null&&l(w.eventFlagId)||(((z=w.eventFlagIds)==null?void 0:z.some(l))??!1):w.bossId?((K=g.get(w.bossId))==null?void 0:K.defeated)??!1:!!(C&&w.graceId&&((v=p.get(w.graceId))!=null&&v.unlocked))}const B=l(9116)||l(13000800)||[...g.values()].some(w=>w.defeated&&/maliketh/i.test(w.enName));let b=0;const S=n.achievements.map(w=>{var c0,h0;const{id:_,name:C,enName:j,category:T,description:z,regionIds:K,primaryRegionId:v,primaryBossId:P,routeSummary:r0}=w,E0=K.some(M=>I.has(M))||!!v&&I.has(v),q=w.checkRule,_0=e1[_],u0=Z0(_)?h[_]:void 0,B0=Z0(_)?!!u0:_==="great_rune"&&q?t4.some(M=>c==null?void 0:c.items.has(M)):x(w,T,!1)||(q==null?void 0:q.type)==="max_upgrade"&&(c==null?void 0:c.hasMaxWeapon)===!0||((q==null?void 0:q.type)==="event_flag_any"||(q==null?void 0:q.type)==="event_flag")&&q.eventFlagIds.some(l)||T==="boss"&&(_0!==void 0&&l(_0)||m.has(_)||!!P&&((c0=g.get(P))==null?void 0:c0.defeated)===!0),n0=T.startsWith("legendary_"),o0=(w.allSteps??[]).map(M=>{var F0,r,e;const{id:d0,name:Q,regionId:J,regionName:D0,bossId:P0,graceId:p0,missable:A0,route:$0}=M,g0=(F0=M.itemIds)==null?void 0:F0[0],Z=n0&&g0!=null?"i-"+((T==="legendary_weapons"?0:T==="legendary_talismans"?536870912:1073741824)+(g0&268435455)):T==="boss"&&M.eventFlagId&&((r=n.journal)!=null&&r.entries.some(t=>t.id==="b-"+M.eventFlagId))?"b-"+M.eventFlagId:void 0,W=Z&&i.states[Z],m0=d0==="age_of_the_stars_ranni_quest"?Q1.some(l):w.id!=="great_rune"&&x(M,T,!n0),b0=B0||W==="held"||W==="flag"||m0,Y=n0&&A0&&J==="leyndell"&&B&&!b0?"王城已化为灰城，此步骤在当前周目可能无法完成。":M.missableWarning;return{id:d0,name:Q,collectionId:Z,regionId:J,regionName:D0||((e=n.regions.find(t=>t.id===J))==null?void 0:e.name)||"",bossId:P0,graceId:p0,obtained:b0,missable:A0,missableWarning:Y,route:$0}}),N=Math.max(o0.length,w.progressTotal||1),H=o0.filter(M=>M.obtained).length,s0=B0||H===N&&(n0||T==="progression"),i0=o0.filter(M=>!M.obtained),f0=M=>T!=="ending"&&M.missable&&(M.regionId==="leyndell"||/灰城|黑剑|玛利喀斯|烧树/.test(M.missableWarning??"")),a0=i0.some(f0),l0=w.missable&&!n0||i0.some(M=>M.missable);!s0&&a0&&b++;const X=a0&&B?"王城已化为灰城，请在下一周目于击败玛利喀斯前补齐。":a0?((h0=i0.find(f0))==null?void 0:h0.missableWarning)??w.missableWarning:l0?w.missableWarning:null;return{id:_,name:C,enName:j,category:T,description:z,unlocked:s0,...u0?{endingEvidence:u0}:{},inExploredRegion:E0,missable:l0,missableWarning:X,regionIds:K,primaryRegionId:v,primaryBossId:P,progressCurrent:s0?N:H,progressTotal:N,routeSummary:r0,missingSteps:i0,allSteps:o0}}),U=n.achievements.findIndex(w=>{var _;return w.requiresAllAchievements||((_=w.checkRule)==null?void 0:_.type)==="all_achievements"});if(U>=0&&S.length===42){const w=S.every((_,C)=>C===U||_.unlocked);S[U].unlocked=w,S[U].progressCurrent=w?S[U].progressTotal:0}const F=[...n.regions].sort((w,_)=>w.order-_.order).map(w=>{const _=[...p.values()].filter(T=>T.regionId===w.id),C=_.filter(T=>T.unlocked),j=[...g.values()].filter(T=>T.regionId===w.id).sort((T,z)=>T.displayNumber-z.displayNumber).map(T=>({...T,activeRoute:r4(T,w,C,p)}));return{...w,explored:I.has(w.id),bosses:j,graces:_,bossTotal:j.length,bossDefeated:j.filter(T=>T.defeated).length,graceTotal:_.length,graceUnlocked:C.length,missedAchievementCount:I.has(w.id)?S.filter(T=>!T.unlocked&&(T.primaryRegionId===w.id||T.regionIds.includes(w.id))).length:0}});return{source:o,slots:(a==null?void 0:a.characters.map(w=>w.summary))??[],selectedSlotIndex:(c==null?void 0:c.summary.slotIndex)??0,currentCharacter:(c==null?void 0:c.summary)??null,achievements:S,regions:F,journal:i,metrics:{achievementsUnlocked:S.filter(w=>w.unlocked).length,achievementsTotal:S.length,exploredMissedAchievements:S.filter(w=>!w.unlocked&&w.inExploredRegion).length,missableUrgentCount:b,bossesDefeated:F.reduce((w,_)=>w+_.bossDefeated,0),bossesTotal:F.reduce((w,_)=>w+_.bossTotal,0),gracesUnlocked:F.reduce((w,_)=>w+_.graceUnlocked,0),gracesTotal:F.reduce((w,_)=>w+_.graceTotal,0),exploredRegionCount:F.filter(w=>w.explored).length,totalRegionCount:F.length}}}const n4=new Set([101e4,104e4,107e4,108e4,111e4,116e4,206e4,207e4,208e4,209e4,211e4,214e4,215e4,218e4,219e4,22e5,222e4,225e4,226e4,251e4,252e4,254e4,255e4,256e4,306e4,307e4,309e4,31e5,313e4,314e4,315e4,316e4,317e4,32e5,321e4,351e4,355e4,402e4,405e4,406e4,407e4,408e4,41e5,411e4,45e5,453e4,454e4,455e4,505e4,6e6,604e4,705e4,707e4,71e5,75e5,751e4,752e4,753e4,801e4,803e4,804e4,805e4,81e5,85e5,852e4,902e4,903e4,904e4,906e4,907e4,95e5,1005e4,1009e4,105e5,1106e4,111e5,1111e4,1112e4,1113e4,1115e4,115e5,1215e4,1216e4,1217e4,122e5,1251e4,1302e4,1303e4,135e5,1408e4,1412e4,1414e4,1451e4,1504e4,1511e4,1514e4,155e5,1551e4,1602e4,1604e4,1609e4,1612e4,1613e4,1616e4,1655e4,1701e4,1702e4,1703e4,1705e4,175e5,1752e4,1804e4,1808e4,181e5,1814e4,1816e4,185e5,1851e4,1902e4,1906e4,195e5,2003e4,2006e4,205e5,2106e4,2111e4,2112e4,2113e4,215e5,2152e4,2153e4,2155e4,225e5,2301e4,2303e4,2305e4,2306e4,2307e4,2308e4,231e5,2314e4,235e5,2351e4,2352e4,2404e4,2407e4,245e5,2451e4,302e5,3106e4,3153e4,3203e4,3204e4,3208e4,3212e4,3214e4,3215e4,3216e4,3222e4,3252e4,3304e4,3309e4,3323e4,3324e4,3327e4,3351e4,3406e4,3407e4,3408e4,3409e4,4003e4,4103e4,4104e4,4106e4,4107e4,4151e4,42e6,4201e4,4203e4,4305e4,4306e4,4311e4,435e5,4401e4,445e5,6154e4,6452e4,6651e4,6652e4,6751e4,6752e4,6851e4]),g1=2621440,m1=393216,i4=1833375,o4=40*1024*1024;function t0(n){throw new x0("INVALID_SAVE_FORMAT",n)}function s4(n){(n.length<64||n.length>o4||n.toString("ascii",0,4)!=="BND4")&&t0("需要有效的 PC BND4 存档。");const o=n.readUInt32LE(12),a=64+o*32;(o!==12||n.readBigUInt64LE(32)!==0x20n||a>n.length)&&t0("BND4 条目表不完整。");const f=[];for(let l=64;l<a;l+=32){const h=Number(n.readBigUInt64LE(l+8)),i=n.readUInt32LE(l+16),p=n.readUInt32LE(l+20),g=n.toString("utf16le",p,Math.min(p+26,n.length)),I=/^USER_DATA0(0[0-9]|10|11)\0$/i.exec(g),m=Number(I==null?void 0:I[1]),E=m<10?g1:m===10?m1:2359296;(!I||p<a||p+26>i||![E,E+16,...m===11?[E+32]:[]].includes(h)||i<a||i+h>n.length||f.some(x=>x.index===m))&&t0("BND4 存档条目损坏或超出文件范围。"),f.push({index:m,start:i,end:i+h})}f.sort((l,h)=>l.start-h.start);const c=[];for(const[l,h]of f.entries())l>0&&h.start<f[l-1].end&&t0("BND4 存档条目重叠。"),c[h.index]=n.subarray(h.start,h.end);return c}function n1(n,o,a,f){if(n.length===o)return n;const c=n.subarray(16),l=f.md5(c);return(l.length!==16||!l.every((h,i)=>h===n[i]))&&t0(`USER_DATA${String(a).padStart(3,"0")} 校验和不匹配。`),c}function y1(n,o){return n.toString("utf16le",o,o+32).split("\0",1)[0]}function w1(n,o){if(o<32||o+432>n.length)return null;const a=y1(n,o+148),f={vigor:n.readUInt32LE(o+52),mind:n.readUInt32LE(o+56),endurance:n.readUInt32LE(o+60),strength:n.readUInt32LE(o+64),dexterity:n.readUInt32LE(o+68),intelligence:n.readUInt32LE(o+72),faith:n.readUInt32LE(o+76),arcane:n.readUInt32LE(o+80)},c=Object.values(f),l=n.readUInt32LE(o+96);return!a.trim()||/[\p{Cc}\uFFFD]/u.test(a)||c.some(h=>h<1||h>99)||c.reduce((h,i)=>h+i,0)-79!==l?null:{name:a,stats:f,level:l}}function i1(n,o,a){let f=32;const c=new Map,l=new Map;for(let i=0;i<o;i++){if(f+8>n.length)return null;const p=n.readUInt32LE(f),g=n.readUInt32LE(f+4);f+=8;const I=g>>>28;if(g!==0&&I===0){if(a>=12&&f+a<=n.length){const m=n.readUInt32LE(f+8);m>>>28===12&&l.set(p,m)}f+=a}I===1&&(f+=8),p&&g!==4294967295&&c.set(p,g)}const h=w1(n,f);return h?{player:h,offset:f,registry:c,mounted:l}:null}function C0(n,o,a,f,c,l,h){const i=o+4+a*12;if(i>n.length||n.readUInt32LE(o)>a)throw new RangeError("inventory");for(let p=o+4;p<i;p+=12){const g=n.readUInt32LE(p),I=n.readUInt32LE(p+4);if(I===0||I===4294967295)continue;const m=g>>>28,E=g&268435455,x=f.get(g)??(m===11?1073741824+E:m===10?536870912+E:void 0);if(x!==void 0&&x!==0&&[0,1,2,4,6,8].includes(x>>>28)){c.add(x),x>>>28===4&&h.set(x,(h.get(x)??0)+I);const B=l.get(g),b=B===void 0?void 0:f.get(B);b!==void 0&&b>>>28===8&&c.add(b)}}return i}function w0(n,o,a,f){const c=n.readUInt32LE(o);if(c>f||o+4+c*a>n.length)throw new RangeError("section");return 4+c*a}function a4(n,o,a,f){const c=new Set,l=new Map,h=new Map;let i=o+432+208+88+28+88+88;i=C0(n,i,2688,a,c,f,l),i=C0(n,i,384,a,c,f,l)+8,i+=280,i+=w0(n,i,8,7e3),i+=471,i=C0(n,i,1920,a,c,f,h),i=C0(n,i,128,a,c,f,h)+8,i+=256;const p=w0(n,i,4,1024),g=new Set;for(let A=i+4;A<i+p;A+=4)g.add(n.readUInt32LE(A));const I=i+p;if(n[I+40]>1)throw new RangeError("ride data");const m=I+40+1+68,E=n.readUInt32LE(m);i=m+8,i+=4+w0(n,i+4,1,65536),i+=60+7e3*16,i+=4+w0(n,i+4,1,65536),i+=29;const x=i+i4;if(x+1>=n.length||n[x]>1)throw new RangeError("flags");let B=x+1;for(let A=0;A<5;A++)B+=w0(n,B,1,262144);if(B+131136>n.length)throw new RangeError("flags tail");const b=I0.Buffer.from(n.subarray(i,x)),S=Array.from({length:8},(A,w)=>w).filter(A=>{const w=V0(50+A);return!!(b[w.byte]&w.mask)}),U=E<=9999;let F=U?E:null;return S.length===1&&(U&&Math.min(E,7)!==S[0]&&(F=null),!U&&S[0]<7&&(F=S[0])),{items:c,bagGoods:l,chestGoods:h,ngPlus:F,worldRegionIds:g,flags:b}}function c4(n,o){if(!o)return null;const a=I0.Buffer.from(o,"utf16le");let f=null;for(let c=n.indexOf(a,148);c>=0&&c<131072;c=n.indexOf(a,c+1)){const l=w1(n,c-148);if((l==null?void 0:l.name)===o){if(f)return null;f=l}}return f}function u4(n,o){const a=s4(n),f=n1(a[10],m1,10,o),c=f.readBigUInt64LE(4),l=f.subarray(6484,6494),h=Array.from(l,(m,E)=>{const x=6494+E*588;return{active:m,name:y1(f,x),level:f.readUInt32LE(x+34),playtime:f.readUInt32LE(x+38)}}),i=h.every(m=>m.active<=1&&(m.active===0||m.name.trim()&&m.level>=1&&m.level<=713)),p=[],g=[];for(const[m,E]of h.entries()){if(i&&E.active===0)continue;const x=n1(a[m],g1,m,o),B=x.readUInt32LE(0);if(B===0&&!i)continue;(B===0||B>65535)&&t0(`角色槽位 ${m} 的版本无效。`);const b=B>81?5120:5118,S=B>=206?13:8,U=i1(x,b,S)??i1(x,b,S===13?8:13),F=(U==null?void 0:U.player)??c4(x,E.name);F||t0(`无法读取角色槽位 ${m} 的属性。`);let A;if(U)try{A=a4(x,U.offset,U.registry,U.mounted)}catch(v){if(!(v instanceof RangeError))throw v}A?A.ngPlus===null&&p.push(`槽位 ${m+1} 的周目计数无法核实，仍可读取其物品与事件。`):p.push(`槽位 ${m+1} 的物品、周目与事件区块未通过结构校验。`),(!i||E.name!==F.name||E.level!==F.level)&&p.push(`槽位 ${m+1} 的概要与角色数据未能相互印证。`);const w=(A==null?void 0:A.items)??new Set,_=A==null?void 0:A.flags,C=new Map;let j=0,T=!1;for(const v of w){if(v>>>28)continue;const P=v%100;if(P>25)continue;const r0=v-P;C.set(r0,Math.max(P,C.get(r0)??0)),j=Math.max(j,P),(P===25||P===10&&n4.has(r0))&&(T=!0)}const z=new TextEncoder().encode("er-journal-v1"+m+F.name+(c?c.toString():"")),K=o.sha256(z,c?void 0:x).subarray(0,16);g.push({profileKey:I0.Buffer.from(K).toString("hex"),sectionsVerified:!!A,summary:{slotIndex:m,...F,playtimeSeconds:E.name===F.name?E.playtime:0,ngPlus:(A==null?void 0:A.ngPlus)??null,...(A==null?void 0:A.ngPlus)==null?{journeySnapshot:"save-"+I0.Buffer.from(o.sha256(x)).subarray(0,16).toString("hex")}:{},active:!0},items:w,bagGoods:A==null?void 0:A.bagGoods,chestGoods:A==null?void 0:A.chestGoods,weapons:C,highestWeaponLevel:j,hasMaxWeapon:T,worldRegionIds:(A==null?void 0:A.worldRegionIds)??new Set,hasFlag(v){const P=V0(v);return!!(_&&P&&_[P.byte]&P.mask)}})}!i&&g.length===0&&t0("无法识别角色槽位概要。");const I=c-76561197960265728n;return{characters:g,steamAccount:I>0n&&I<=0xffffffffn?Number(I):void 0,confidence:p.length?"partial":"verified",notes:p.length?p:["已只读校验 BND4 容器与角色槽位。"]}}const f4={md5:N1,sha256(n,o){const a=H1.create().update(n);return o&&a.update(o),a.digest()}},l4={sourceKind:"static_fallback",fileName:"",filePath:null,fileType:"none",isSeamlessCoop:!1,modifiedAt:null,sessionId:null,parserConfidence:"none",parserNotes:[]};let o1,e0;async function s1(n){const o=await fetch(n);if(!o.ok)throw new Error("无法载入游戏数据。");return o.json()}function h4(n){return o1??(o1=Promise.all([s1(new URL("data/atlas.json",n)),s1(new URL("data/collection.json",n))]).then(([o,a])=>({...o,journal:a})).catch(o=>{throw o1=void 0,o}))}async function d4(n,o){try{const a=await h4(n);if(o.type==="static")return{ok:!0,data:H0(a,l4)};if(o.type==="import"){const c=u4(I0.Buffer.from(o.bytes),f4),l={sourceKind:"uploaded",fileName:o.fileName,filePath:null,fileType:o.format,isSeamlessCoop:o.format==="co2",modifiedAt:o.modifiedAt?new Date(o.modifiedAt).toISOString():null,sessionId:crypto.randomUUID(),parserConfidence:c.confidence,parserNotes:c.notes},h=H0(a,l,c);return e0={parsed:c,source:l},{ok:!0,data:h}}if(!e0||e0.source.sessionId!==o.sessionId)throw new x0("SAVE_NOT_FOUND","需要重新选择存档。");const f=H0(a,e0.source,e0.parsed,o.slotIndex);if(o.type==="steam"){const c=e0.parsed.steamAccount;if(!c||W1(c).toLowerCase()!==o.fileName.toLowerCase())throw new x0("INVALID_SAVE_FORMAT","Steam 账号与这份存档不匹配，请选择同一账号的成就文件。");e0.steam=Y1(new Uint8Array(o.bytes),o.modifiedAt)}return{ok:!0,data:{...f,steam:e0.steam}}}catch(a){return{ok:!1,error:{code:a instanceof x0?a.code:"INTERNAL_ERROR",message:a instanceof Error?a.message:"无法读取游戏数据。"}}}}self.onmessage=async n=>{const{id:o,site:a,op:f}=n.data,c={id:o,result:await d4(a,f)};self.postMessage(c)};
