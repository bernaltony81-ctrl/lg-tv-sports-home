'use strict';
require('./compat-runtime');
'use strict';

function _typeof(o) { "@babel/helpers - typeof"; return _typeof = "function" == typeof Symbol && "symbol" == typeof Symbol.iterator ? function (o) { return typeof o; } : function (o) { return o && "function" == typeof Symbol && o.constructor === Symbol && o !== Symbol.prototype ? "symbol" : typeof o; }, _typeof(o); }
function _regenerator() { /*! regenerator-runtime -- Copyright (c) 2014-present, Facebook, Inc. -- license (MIT): https://github.com/babel/babel/blob/main/packages/babel-helpers/LICENSE */ var e, t, r = "function" == typeof Symbol ? Symbol : {}, n = r.iterator || "@@iterator", o = r.toStringTag || "@@toStringTag"; function i(r, n, o, i) { var c = n && n.prototype instanceof Generator ? n : Generator, u = Object.create(c.prototype); return _regeneratorDefine2(u, "_invoke", function (r, n, o) { var i, c, u, f = 0, p = o || [], y = !1, G = { p: 0, n: 0, v: e, a: d, f: d.bind(e, 4), d: function d(t, r) { return i = t, c = 0, u = e, G.n = r, a; } }; function d(r, n) { for (c = r, u = n, t = 0; !y && f && !o && t < p.length; t++) { var o, i = p[t], d = G.p, l = i[2]; r > 3 ? (o = l === n) && (u = i[(c = i[4]) ? 5 : (c = 3, 3)], i[4] = i[5] = e) : i[0] <= d && ((o = r < 2 && d < i[1]) ? (c = 0, G.v = n, G.n = i[1]) : d < l && (o = r < 3 || i[0] > n || n > l) && (i[4] = r, i[5] = n, G.n = l, c = 0)); } if (o || r > 1) return a; throw y = !0, n; } return function (o, p, l) { if (f > 1) throw TypeError("Generator is already running"); for (y && 1 === p && d(p, l), c = p, u = l; (t = c < 2 ? e : u) || !y;) { i || (c ? c < 3 ? (c > 1 && (G.n = -1), d(c, u)) : G.n = u : G.v = u); try { if (f = 2, i) { if (c || (o = "next"), t = i[o]) { if (!(t = t.call(i, u))) throw TypeError("iterator result is not an object"); if (!t.done) return t; u = t.value, c < 2 && (c = 0); } else 1 === c && (t = i["return"]) && t.call(i), c < 2 && (u = TypeError("The iterator does not provide a '" + o + "' method"), c = 1); i = e; } else if ((t = (y = G.n < 0) ? u : r.call(n, G)) !== a) break; } catch (t) { i = e, c = 1, u = t; } finally { f = 1; } } return { value: t, done: y }; }; }(r, o, i), !0), u; } var a = {}; function Generator() {} function GeneratorFunction() {} function GeneratorFunctionPrototype() {} t = Object.getPrototypeOf; var c = [][n] ? t(t([][n]())) : (_regeneratorDefine2(t = {}, n, function () { return this; }), t), u = GeneratorFunctionPrototype.prototype = Generator.prototype = Object.create(c); function f(e) { return Object.setPrototypeOf ? Object.setPrototypeOf(e, GeneratorFunctionPrototype) : (e.__proto__ = GeneratorFunctionPrototype, _regeneratorDefine2(e, o, "GeneratorFunction")), e.prototype = Object.create(u), e; } return GeneratorFunction.prototype = GeneratorFunctionPrototype, _regeneratorDefine2(u, "constructor", GeneratorFunctionPrototype), _regeneratorDefine2(GeneratorFunctionPrototype, "constructor", GeneratorFunction), GeneratorFunction.displayName = "GeneratorFunction", _regeneratorDefine2(GeneratorFunctionPrototype, o, "GeneratorFunction"), _regeneratorDefine2(u), _regeneratorDefine2(u, o, "Generator"), _regeneratorDefine2(u, n, function () { return this; }), _regeneratorDefine2(u, "toString", function () { return "[object Generator]"; }), (_regenerator = function _regenerator() { return { w: i, m: f }; })(); }
function _regeneratorDefine2(e, r, n, t) { var i = Object.defineProperty; try { i({}, "", {}); } catch (e) { i = 0; } _regeneratorDefine2 = function _regeneratorDefine(e, r, n, t) { function o(r, n) { _regeneratorDefine2(e, r, function (e) { return this._invoke(r, n, e); }); } r ? i ? i(e, r, { value: n, enumerable: !t, configurable: !t, writable: !t }) : e[r] = n : (o("next", 0), o("throw", 1), o("return", 2)); }, _regeneratorDefine2(e, r, n, t); }
function asyncGeneratorStep(n, t, e, r, o, a, c) { try { var i = n[a](c), u = i.value; } catch (n) { return void e(n); } i.done ? t(u) : Promise.resolve(u).then(r, o); }
function _asyncToGenerator(n) { return function () { var t = this, e = arguments; return new Promise(function (r, o) { var a = n.apply(t, e); function _next(n) { asyncGeneratorStep(a, r, o, _next, _throw, "next", n); } function _throw(n) { asyncGeneratorStep(a, r, o, _next, _throw, "throw", n); } _next(void 0); }); }; }
var diagnostics = require('./diagnostics');
// A single service process owns this queue. Home interception is never called here.
module.exports = function (io) {
  var state,
    diagnostic = null,
    stopped = false,
    queue = Promise.resolve(),
    generation = 0;
  try {
    state = io.load() || {};
  } catch (error) {
    state = {
      enabled: false,
      error: 'storage-error'
    };
    diagnostic = diagnostics.storage('settings', 'read', error).diagnostic;
  }
  state.enabled = state.enabled === true;
  stopped = !state.enabled || !!state.updatePause;
  function status() {
    var result = JSON.parse(JSON.stringify(state));
    delete result.diagnostic;
    if (diagnostic) result.diagnostic = Object.assign({}, diagnostic);
    return result;
  }
  function save() {
    try {
      io.save(state);
      if (!state.error) diagnostic = null;
    } catch (error) {
      diagnostic = diagnostics.storage('settings', 'write', error).diagnostic;
      throw diagnostics.storage('settings', 'write', error);
    }
  }
  function enqueue(fn) {
    var p = queue.then(fn)["catch"](function (error) {
      stopped = true;
      state.enabled = false;
      state.error = error && error.storageFailure === true ? 'storage-error' : 'internal-error';
      diagnostic = state.error === 'storage-error' ? diagnostics.sanitize(error.diagnostic) : diagnostics.describe('renewal', 'operation', error);
      return status();
    });
    queue = p;
    return p;
  }
  function _check2() {
    return _check.apply(this, arguments);
  }
  function _check() {
    _check = _asyncToGenerator(/*#__PURE__*/_regenerator().m(function _callee7() {
      var result, resultDiagnostic;
      return _regenerator().w(function (_context7) {
        while (1) switch (_context7.n) {
          case 0:
            if (!(stopped || !state.enabled)) {
              _context7.n = 1;
              break;
            }
            return _context7.a(2, status());
          case 1:
            _context7.n = 2;
            return io.run();
          case 2:
            result = _context7.v;
            if (!(stopped || !state.enabled)) {
              _context7.n = 3;
              break;
            }
            return _context7.a(2, status());
          case 3:
            resultDiagnostic = diagnostics.sanitize(result.diagnostic);
            if (result.status !== 'cooldown') {
              state.last = Object.assign({}, result);
              delete state.last.diagnostic;
            }
            if (result.status === 'renewed') state.lastRenewedAt = io.now();
            save();
            if (resultDiagnostic) diagnostic = resultDiagnostic;
            return _context7.a(2, status());
        }
      }, _callee7);
    }));
    return _check.apply(this, arguments);
  }
  function validId(id) {
    return typeof id === 'string' && /^[a-zA-Z0-9-]{1,80}$/.test(id);
  }
  return {
    importUpdatePause: function importUpdatePause(receipt) {
      return enqueue(/*#__PURE__*/_asyncToGenerator(/*#__PURE__*/_regenerator().m(function _callee() {
        var r, _t, _t2;
        return _regenerator().w(function (_context) {
          while (1) switch (_context.p = _context.n) {
            case 0:
              if (!(!receipt || !validId(receipt.id) || receipt.confirmed !== true || typeof receipt.wasEnabled !== 'boolean')) {
                _context.n = 1;
                break;
              }
              return _context.a(2, Object.assign(status(), {
                error: 'invalid-pause-receipt'
              }));
            case 1:
              if (!(state.completedUpdate === receipt.id && !state.updatePause)) {
                _context.n = 2;
                break;
              }
              return _context.a(2, status());
            case 2:
              if (!state.updatePause) {
                _context.n = 5;
                break;
              }
              if (!(state.updatePause.id !== receipt.id)) {
                _context.n = 3;
                break;
              }
              return _context.a(2, Object.assign(status(), {
                error: 'pause-import-conflict'
              }));
            case 3:
              if (!(state.updatePause.confirmed && !state.error)) {
                _context.n = 4;
                break;
              }
              return _context.a(2, status());
            case 4:
              _context.n = 7;
              break;
            case 5:
              if (!(state.completedUpdate || state.error || state.enabled && !state.preferenceTouched)) {
                _context.n = 6;
                break;
              }
              return _context.a(2, Object.assign(status(), {
                error: 'pause-import-conflict'
              }));
            case 6:
              state.updatePause = {
                id: receipt.id,
                wasEnabled: state.preferenceTouched ? state.enabled : receipt.wasEnabled,
                confirmed: false
              };
            case 7:
              generation++;
              stopped = true;
              state.error = null;
              state.enabled = false;
              save();
              _context.p = 8;
              _context.n = 9;
              return io.cancel();
            case 9:
              r = _context.v;
              _context.n = 11;
              break;
            case 10:
              _context.p = 10;
              _t = _context.v;
              r = null;
            case 11:
              if (!(!r || !(r.returnValue === true || r.errorCode === 2))) {
                _context.n = 12;
                break;
              }
              state.error = 'cancel-unconfirmed';
              save();
              return _context.a(2, status());
            case 12:
              state.updatePause.confirmed = true;
              _context.p = 13;
              save();
              _context.n = 15;
              break;
            case 14:
              _context.p = 14;
              _t2 = _context.v;
              state.updatePause.confirmed = false;
              throw _t2;
            case 15:
              return _context.a(2, status());
          }
        }, _callee, null, [[13, 14], [8, 10]]);
      })));
    },
    pauseForUpdate: function pauseForUpdate(id) {
      if (!validId(id)) return Promise.resolve(Object.assign(status(), {
        error: 'invalid-update-id'
      }));
      generation++;
      stopped = true;
      return enqueue(/*#__PURE__*/_asyncToGenerator(/*#__PURE__*/_regenerator().m(function _callee2() {
        var r, _t3, _t4;
        return _regenerator().w(function (_context2) {
          while (1) switch (_context2.p = _context2.n) {
            case 0:
              if (!(state.updatePause && state.updatePause.id !== id)) {
                _context2.n = 1;
                break;
              }
              return _context2.a(2, Object.assign(status(), {
                error: 'update-in-progress'
              }));
            case 1:
              if (!state.updatePause) state.updatePause = {
                id: id,
                wasEnabled: state.enabled,
                confirmed: false
              };
              state.updatePause.confirmed = false;
              state.enabled = false;
              state.error = null;
              save();
              _context2.p = 2;
              _context2.n = 3;
              return io.cancel();
            case 3:
              r = _context2.v;
              _context2.n = 5;
              break;
            case 4:
              _context2.p = 4;
              _t3 = _context2.v;
              r = null;
            case 5:
              if (!(!r || !(r.returnValue === true || r.errorCode === 2))) {
                _context2.n = 6;
                break;
              }
              state.error = 'cancel-unconfirmed';
              save();
              return _context2.a(2, status());
            case 6:
              state.updatePause.confirmed = true;
              _context2.p = 7;
              save();
              _context2.n = 9;
              break;
            case 8:
              _context2.p = 8;
              _t4 = _context2.v;
              state.updatePause.confirmed = false;
              throw _t4;
            case 9:
              return _context2.a(2, status());
          }
        }, _callee2, null, [[7, 8], [2, 4]]);
      })));
    },
    resumeAfterUpdate: function resumeAfterUpdate(id) {
      var ticket = generation;
      return enqueue(/*#__PURE__*/_asyncToGenerator(/*#__PURE__*/_regenerator().m(function _callee3() {
        var pause, r, previousCompleted, _t5;
        return _regenerator().w(function (_context3) {
          while (1) switch (_context3.p = _context3.n) {
            case 0:
              if (!(validId(id) && state.completedUpdate === id && !state.updatePause)) {
                _context3.n = 1;
                break;
              }
              return _context3.a(2, status());
            case 1:
              pause = state.updatePause;
              if (!(!validId(id) || !pause || pause.id !== id || pause.confirmed !== true)) {
                _context3.n = 2;
                break;
              }
              return _context3.a(2, Object.assign(status(), {
                error: 'invalid-update-pause'
              }));
            case 2:
              if (!pause.wasEnabled) {
                _context3.n = 6;
                break;
              }
              _context3.n = 3;
              return io.schedule();
            case 3:
              r = _context3.v;
              if (!(!r || r.returnValue !== true)) {
                _context3.n = 4;
                break;
              }
              state.error = 'schedule-unavailable';
              save();
              return _context3.a(2, status());
            case 4:
              if (!(ticket !== generation)) {
                _context3.n = 6;
                break;
              }
              _context3.n = 5;
              return io.cancel();
            case 5:
              return _context3.a(2, status());
            case 6:
              previousCompleted = state.completedUpdate;
              state.enabled = pause.wasEnabled === true;
              state.error = null;
              state.completedUpdate = id;
              delete state.updatePause;
              _context3.p = 7;
              save();
              _context3.n = 9;
              break;
            case 8:
              _context3.p = 8;
              _t5 = _context3.v;
              state.enabled = false;
              state.updatePause = pause;
              state.completedUpdate = previousCompleted;
              throw _t5;
            case 9:
              stopped = !state.enabled;
              return _context3.a(2, status());
          }
        }, _callee3, null, [[7, 8]]);
      })));
    },
    restoreHistory: function restoreHistory(snapshot) {
      return enqueue(/*#__PURE__*/_asyncToGenerator(/*#__PURE__*/_regenerator().m(function _callee4() {
        var allowed;
        return _regenerator().w(function (_context4) {
          while (1) switch (_context4.n) {
            case 0:
              if (!(state.enabled || state.last || !snapshot || snapshot.enabled !== false)) {
                _context4.n = 1;
                break;
              }
              return _context4.a(2, status());
            case 1:
              allowed = ['status', 'checkedAt', 'nextAt', 'failures', 'remainingSeconds'];
              if (snapshot.last && _typeof(snapshot.last) === 'object') {
                state.last = {};
                allowed.forEach(function (k) {
                  var v = snapshot.last[k];
                  if (k === 'status' && typeof v === 'string' && v.length < 80 || k !== 'status' && typeof v === 'number' && Number.isFinite(v)) state.last[k] = v;
                });
              }
              if (typeof snapshot.lastRenewedAt === 'number' && Number.isFinite(snapshot.lastRenewedAt)) state.lastRenewedAt = snapshot.lastRenewedAt;
              save();
              return _context4.a(2, status());
          }
        }, _callee4);
      })));
    },
    allowed: function allowed() {
      return !stopped && state.enabled;
    },
    status: status,
    check: function check() {
      return enqueue(_check2);
    },
    enable: function enable() {
      var ticket = ++generation;
      return enqueue(/*#__PURE__*/_asyncToGenerator(/*#__PURE__*/_regenerator().m(function _callee5() {
        var r;
        return _regenerator().w(function (_context5) {
          while (1) switch (_context5.n) {
            case 0:
              if (!state.updatePause) {
                _context5.n = 1;
                break;
              }
              return _context5.a(2, Object.assign(status(), {
                error: 'update-in-progress'
              }));
            case 1:
              state.preferenceTouched = true;
              state.enabled = false;
              state.error = null;
              save();
              _context5.n = 2;
              return io.schedule();
            case 2:
              r = _context5.v;
              if (!(!r || r.returnValue !== true)) {
                _context5.n = 3;
                break;
              }
              state.error = 'schedule-unavailable';
              save();
              return _context5.a(2, status());
            case 3:
              if (!(ticket !== generation)) {
                _context5.n = 5;
                break;
              }
              _context5.n = 4;
              return io.cancel();
            case 4:
              return _context5.a(2, status());
            case 5:
              state.enabled = true;
              stopped = false;
              save();
              return _context5.a(2, _check2());
          }
        }, _callee5);
      })));
    },
    disable: function disable() {
      generation++;
      stopped = true;
      return enqueue(/*#__PURE__*/_asyncToGenerator(/*#__PURE__*/_regenerator().m(function _callee6() {
        var persisted, r, _t6;
        return _regenerator().w(function (_context6) {
          while (1) switch (_context6.p = _context6.n) {
            case 0:
              state.preferenceTouched = true;
              state.enabled = false;
              state.error = null;
              if (state.updatePause) state.updatePause.wasEnabled = false;
              persisted = true;
              try {
                save();
              } catch (_) {
                persisted = false;
              }
              _context6.p = 1;
              _context6.n = 2;
              return io.cancel();
            case 2:
              r = _context6.v;
              _context6.n = 4;
              break;
            case 3:
              _context6.p = 3;
              _t6 = _context6.v;
              r = null;
            case 4:
              if (!r || !(r.returnValue === true || r.errorCode === 2)) state.error = 'cancel-unconfirmed';
              if (!persisted) state.error = 'disable-not-saved';
              try {
                save();
              } catch (_) {
                state.error = 'disable-not-saved';
              }
              return _context6.a(2, status());
          }
        }, _callee6, null, [[1, 3]]);
      })));
    }
  };
};
