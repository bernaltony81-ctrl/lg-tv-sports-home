'use strict';
require('./compat-runtime');
'use strict';

function _regenerator() { /*! regenerator-runtime -- Copyright (c) 2014-present, Facebook, Inc. -- license (MIT): https://github.com/babel/babel/blob/main/packages/babel-helpers/LICENSE */ var e, t, r = "function" == typeof Symbol ? Symbol : {}, n = r.iterator || "@@iterator", o = r.toStringTag || "@@toStringTag"; function i(r, n, o, i) { var c = n && n.prototype instanceof Generator ? n : Generator, u = Object.create(c.prototype); return _regeneratorDefine2(u, "_invoke", function (r, n, o) { var i, c, u, f = 0, p = o || [], y = !1, G = { p: 0, n: 0, v: e, a: d, f: d.bind(e, 4), d: function d(t, r) { return i = t, c = 0, u = e, G.n = r, a; } }; function d(r, n) { for (c = r, u = n, t = 0; !y && f && !o && t < p.length; t++) { var o, i = p[t], d = G.p, l = i[2]; r > 3 ? (o = l === n) && (u = i[(c = i[4]) ? 5 : (c = 3, 3)], i[4] = i[5] = e) : i[0] <= d && ((o = r < 2 && d < i[1]) ? (c = 0, G.v = n, G.n = i[1]) : d < l && (o = r < 3 || i[0] > n || n > l) && (i[4] = r, i[5] = n, G.n = l, c = 0)); } if (o || r > 1) return a; throw y = !0, n; } return function (o, p, l) { if (f > 1) throw TypeError("Generator is already running"); for (y && 1 === p && d(p, l), c = p, u = l; (t = c < 2 ? e : u) || !y;) { i || (c ? c < 3 ? (c > 1 && (G.n = -1), d(c, u)) : G.n = u : G.v = u); try { if (f = 2, i) { if (c || (o = "next"), t = i[o]) { if (!(t = t.call(i, u))) throw TypeError("iterator result is not an object"); if (!t.done) return t; u = t.value, c < 2 && (c = 0); } else 1 === c && (t = i["return"]) && t.call(i), c < 2 && (u = TypeError("The iterator does not provide a '" + o + "' method"), c = 1); i = e; } else if ((t = (y = G.n < 0) ? u : r.call(n, G)) !== a) break; } catch (t) { i = e, c = 1, u = t; } finally { f = 1; } } return { value: t, done: y }; }; }(r, o, i), !0), u; } var a = {}; function Generator() {} function GeneratorFunction() {} function GeneratorFunctionPrototype() {} t = Object.getPrototypeOf; var c = [][n] ? t(t([][n]())) : (_regeneratorDefine2(t = {}, n, function () { return this; }), t), u = GeneratorFunctionPrototype.prototype = Generator.prototype = Object.create(c); function f(e) { return Object.setPrototypeOf ? Object.setPrototypeOf(e, GeneratorFunctionPrototype) : (e.__proto__ = GeneratorFunctionPrototype, _regeneratorDefine2(e, o, "GeneratorFunction")), e.prototype = Object.create(u), e; } return GeneratorFunction.prototype = GeneratorFunctionPrototype, _regeneratorDefine2(u, "constructor", GeneratorFunctionPrototype), _regeneratorDefine2(GeneratorFunctionPrototype, "constructor", GeneratorFunction), GeneratorFunction.displayName = "GeneratorFunction", _regeneratorDefine2(GeneratorFunctionPrototype, o, "GeneratorFunction"), _regeneratorDefine2(u), _regeneratorDefine2(u, o, "Generator"), _regeneratorDefine2(u, n, function () { return this; }), _regeneratorDefine2(u, "toString", function () { return "[object Generator]"; }), (_regenerator = function _regenerator() { return { w: i, m: f }; })(); }
function _regeneratorDefine2(e, r, n, t) { var i = Object.defineProperty; try { i({}, "", {}); } catch (e) { i = 0; } _regeneratorDefine2 = function _regeneratorDefine(e, r, n, t) { function o(r, n) { _regeneratorDefine2(e, r, function (e) { return this._invoke(r, n, e); }); } r ? i ? i(e, r, { value: n, enumerable: !t, configurable: !t, writable: !t }) : e[r] = n : (o("next", 0), o("throw", 1), o("return", 2)); }, _regeneratorDefine2(e, r, n, t); }
function asyncGeneratorStep(n, t, e, r, o, a, c) { try { var i = n[a](c), u = i.value; } catch (n) { return void e(n); } i.done ? t(u) : Promise.resolve(u).then(r, o); }
function _asyncToGenerator(n) { return function () { var t = this, e = arguments; return new Promise(function (r, o) { var a = n.apply(t, e); function _next(n) { asyncGeneratorStep(a, r, o, _next, _throw, "next", n); } function _throw(n) { asyncGeneratorStep(a, r, o, _next, _throw, "throw", n); } _next(void 0); }); }; }
var diagnostics = require('./diagnostics');
var DAY = 86400000;
function parseRemaining(response) {
  if (!response || response.result !== 'success' || typeof response.errorMsg !== 'string') return null;
  var m = /^(\d{1,6}):([0-5]\d):([0-5]\d)$/.exec(response.errorMsg);
  return m ? Number(m[1]) * 3600 + Number(m[2]) * 60 + Number(m[3]) : null;
}
function validToken(value) {
  return typeof value === 'string' && /^[a-zA-Z0-9]{1,4096}$/.test(value);
}
// One owner per state file. No global timers or application/remote-control actions.
function createRenewal(io, options) {
  options = options || {};
  var running = null;
  function attempt() {
    return _attempt.apply(this, arguments);
  }
  function _attempt() {
    _attempt = _asyncToGenerator(/*#__PURE__*/_regenerator().m(function _callee() {
      var state, now, token, failures, retryDelay, result, before, reset, after, _t, _t2, _t3, _t4, _t5, _t6, _t7, _t8, _t9, _t0, _t1, _t10;
      return _regenerator().w(function (_context) {
        while (1) switch (_context.p = _context.n) {
          case 0:
            if (options.enabled) {
              _context.n = 1;
              break;
            }
            return _context.a(2, {
              status: 'disabled'
            });
          case 1:
            now = io.now();
            _context.p = 2;
            _context.n = 3;
            return io.load();
          case 3:
            _t = _context.v;
            if (_t) {
              _context.n = 4;
              break;
            }
            _t = {};
          case 4:
            state = _t;
            _context.n = 6;
            break;
          case 5:
            _context.p = 5;
            _t2 = _context.v;
            return _context.a(2, {
              status: 'storage-error',
              diagnostic: diagnostics.storage('renewal', 'read', _t2).diagnostic
            });
          case 6:
            if (!(typeof state.nextAt === 'number' && now < state.nextAt)) {
              _context.n = 7;
              break;
            }
            return _context.a(2, {
              status: 'cooldown',
              nextAt: state.nextAt
            });
          case 7:
            _context.p = 7;
            _context.n = 8;
            return io.readToken();
          case 8:
            token = _context.v;
            _context.n = 10;
            break;
          case 9:
            _context.p = 9;
            _t3 = _context.v;
            token = '';
          case 10:
            if (validToken(token)) {
              _context.n = 11;
              break;
            }
            return _context.a(2, {
              status: 'unavailable'
            });
          case 11:
            failures = Math.min(Math.max(Number(state.failures) || 0, 0), 3);
            retryDelay = [15 * 60000, 60 * 60000, 6 * 3600000, DAY][failures]; // Reserve before network: process death cannot cause an immediate retry loop.
            result = {
              status: 'retry',
              checkedAt: now,
              nextAt: now + retryDelay,
              failures: failures + 1
            };
            _context.p = 12;
            _context.n = 13;
            return io.save(result);
          case 13:
            _context.n = 15;
            break;
          case 14:
            _context.p = 14;
            _t4 = _context.v;
            return _context.a(2, {
              status: 'storage-error',
              diagnostic: diagnostics.storage('renewal', 'write', _t4).diagnostic
            });
          case 15:
            _context.p = 15;
            _t5 = parseRemaining;
            _context.n = 16;
            return io.request('check', token);
          case 16:
            before = _t5(_context.v);
            if (!(before === null)) {
              _context.n = 17;
              break;
            }
            result.status = 'unverified';
            _context.n = 27;
            break;
          case 17:
            if (!(before === 0)) {
              _context.n = 18;
              break;
            }
            result.status = 'expired';
            result.nextAt = now + DAY;
            _context.n = 27;
            break;
          case 18:
            if (!(before > 7 * 86400)) {
              _context.n = 19;
              break;
            }
            result = {
              status: 'healthy',
              remainingSeconds: before,
              checkedAt: now,
              nextAt: now + DAY,
              failures: 0
            };
            _context.n = 27;
            break;
          case 19:
            _context.n = 20;
            return io.readToken();
          case 20:
            _t6 = _context.v;
            _t7 = token;
            if (!(_t6 !== _t7)) {
              _context.n = 21;
              break;
            }
            result.status = 'session-changed';
            _context.n = 27;
            break;
          case 21:
            _context.n = 22;
            return io.request('reset', token);
          case 22:
            reset = _context.v;
            if (!(!reset || reset.result !== 'success')) {
              _context.n = 23;
              break;
            }
            result.status = 'unverified';
            _context.n = 27;
            break;
          case 23:
            _context.n = 24;
            return io.readToken();
          case 24:
            _t8 = _context.v;
            _t9 = token;
            if (!(_t8 !== _t9)) {
              _context.n = 25;
              break;
            }
            result.status = 'session-changed';
            _context.n = 27;
            break;
          case 25:
            _t0 = parseRemaining;
            _context.n = 26;
            return io.request('check', token);
          case 26:
            after = _t0(_context.v);
            if (after !== null && after > before + 60) {
              result = {
                status: 'renewed',
                remainingSeconds: after,
                checkedAt: now,
                nextAt: now + DAY,
                failures: 0
              };
            } else result.status = 'unverified';
          case 27:
            _context.n = 29;
            break;
          case 28:
            _context.p = 28;
            _t1 = _context.v;
            result.status = 'retry';
          case 29:
            _context.p = 29;
            _context.n = 30;
            return io.save(result);
          case 30:
            _context.n = 32;
            break;
          case 31:
            _context.p = 31;
            _t10 = _context.v;
            return _context.a(2, {
              status: 'storage-error',
              diagnostic: diagnostics.storage('renewal', 'write', _t10).diagnostic
            });
          case 32:
            return _context.a(2, result);
        }
      }, _callee, null, [[29, 31], [15, 28], [12, 14], [7, 9], [2, 5]]);
    }));
    return _attempt.apply(this, arguments);
  }
  return {
    run: function run() {
      if (!running) running = attempt().then(function (value) {
        running = null;
        return value;
      }, function () {
        running = null;
        return {
          status: 'internal-error'
        };
      });
      return running;
    }
  };
}
module.exports = {
  createRenewal: createRenewal,
  parseRemaining: parseRemaining,
  validToken: validToken
};
