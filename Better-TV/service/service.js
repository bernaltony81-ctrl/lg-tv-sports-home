'use strict';
require('./compat-runtime');
'use strict';

function _regenerator() { /*! regenerator-runtime -- Copyright (c) 2014-present, Facebook, Inc. -- license (MIT): https://github.com/babel/babel/blob/main/packages/babel-helpers/LICENSE */ var e, t, r = "function" == typeof Symbol ? Symbol : {}, n = r.iterator || "@@iterator", o = r.toStringTag || "@@toStringTag"; function i(r, n, o, i) { var c = n && n.prototype instanceof Generator ? n : Generator, u = Object.create(c.prototype); return _regeneratorDefine2(u, "_invoke", function (r, n, o) { var i, c, u, f = 0, p = o || [], y = !1, G = { p: 0, n: 0, v: e, a: d, f: d.bind(e, 4), d: function d(t, r) { return i = t, c = 0, u = e, G.n = r, a; } }; function d(r, n) { for (c = r, u = n, t = 0; !y && f && !o && t < p.length; t++) { var o, i = p[t], d = G.p, l = i[2]; r > 3 ? (o = l === n) && (u = i[(c = i[4]) ? 5 : (c = 3, 3)], i[4] = i[5] = e) : i[0] <= d && ((o = r < 2 && d < i[1]) ? (c = 0, G.v = n, G.n = i[1]) : d < l && (o = r < 3 || i[0] > n || n > l) && (i[4] = r, i[5] = n, G.n = l, c = 0)); } if (o || r > 1) return a; throw y = !0, n; } return function (o, p, l) { if (f > 1) throw TypeError("Generator is already running"); for (y && 1 === p && d(p, l), c = p, u = l; (t = c < 2 ? e : u) || !y;) { i || (c ? c < 3 ? (c > 1 && (G.n = -1), d(c, u)) : G.n = u : G.v = u); try { if (f = 2, i) { if (c || (o = "next"), t = i[o]) { if (!(t = t.call(i, u))) throw TypeError("iterator result is not an object"); if (!t.done) return t; u = t.value, c < 2 && (c = 0); } else 1 === c && (t = i["return"]) && t.call(i), c < 2 && (u = TypeError("The iterator does not provide a '" + o + "' method"), c = 1); i = e; } else if ((t = (y = G.n < 0) ? u : r.call(n, G)) !== a) break; } catch (t) { i = e, c = 1, u = t; } finally { f = 1; } } return { value: t, done: y }; }; }(r, o, i), !0), u; } var a = {}; function Generator() {} function GeneratorFunction() {} function GeneratorFunctionPrototype() {} t = Object.getPrototypeOf; var c = [][n] ? t(t([][n]())) : (_regeneratorDefine2(t = {}, n, function () { return this; }), t), u = GeneratorFunctionPrototype.prototype = Generator.prototype = Object.create(c); function f(e) { return Object.setPrototypeOf ? Object.setPrototypeOf(e, GeneratorFunctionPrototype) : (e.__proto__ = GeneratorFunctionPrototype, _regeneratorDefine2(e, o, "GeneratorFunction")), e.prototype = Object.create(u), e; } return GeneratorFunction.prototype = GeneratorFunctionPrototype, _regeneratorDefine2(u, "constructor", GeneratorFunctionPrototype), _regeneratorDefine2(GeneratorFunctionPrototype, "constructor", GeneratorFunction), GeneratorFunction.displayName = "GeneratorFunction", _regeneratorDefine2(GeneratorFunctionPrototype, o, "GeneratorFunction"), _regeneratorDefine2(u), _regeneratorDefine2(u, o, "Generator"), _regeneratorDefine2(u, n, function () { return this; }), _regeneratorDefine2(u, "toString", function () { return "[object Generator]"; }), (_regenerator = function _regenerator() { return { w: i, m: f }; })(); }
function _regeneratorDefine2(e, r, n, t) { var i = Object.defineProperty; try { i({}, "", {}); } catch (e) { i = 0; } _regeneratorDefine2 = function _regeneratorDefine(e, r, n, t) { function o(r, n) { _regeneratorDefine2(e, r, function (e) { return this._invoke(r, n, e); }); } r ? i ? i(e, r, { value: n, enumerable: !t, configurable: !t, writable: !t }) : e[r] = n : (o("next", 0), o("throw", 1), o("return", 2)); }, _regeneratorDefine2(e, r, n, t); }
function asyncGeneratorStep(n, t, e, r, o, a, c) { try { var i = n[a](c), u = i.value; } catch (n) { return void e(n); } i.done ? t(u) : Promise.resolve(u).then(r, o); }
function _asyncToGenerator(n) { return function () { var t = this, e = arguments; return new Promise(function (r, o) { var a = n.apply(t, e); function _next(n) { asyncGeneratorStep(a, r, o, _next, _throw, "next", n); } function _throw(n) { asyncGeneratorStep(a, r, o, _next, _throw, "throw", n); } _next(void 0); }); }; }
function _typeof(o) { "@babel/helpers - typeof"; return _typeof = "function" == typeof Symbol && "symbol" == typeof Symbol.iterator ? function (o) { return typeof o; } : function (o) { return o && "function" == typeof Symbol && o.constructor === Symbol && o !== Symbol.prototype ? "symbol" : typeof o; }, _typeof(o); }
var fs = require('fs'),
  Service = require('webos-service'),
  diagnostics = require('./diagnostics');
var service = new Service('com.gathin.tvhome.renewal');
var dir = __dirname + '/state',
  activityName = 'com.gathin.tvhome.renewal.hourly';
var manager, worker;
function call(uri, payload) {
  return new Promise(function (resolve) {
    var ended = false,
      request,
      timer = setTimeout(function () {
        finish({
          returnValue: false
        });
      }, 10000);
    function finish(r) {
      if (ended) return;
      ended = true;
      clearTimeout(timer);
      if (request && request.cancel) request.cancel();
      resolve(r);
    }
    try {
      request = service.call(uri, payload, function (m) {
        finish(m.payload);
      });
    } catch (_) {
      finish({
        returnValue: false
      });
    }
  });
}
function readConfig() {
  var text;
  try {
    text = fs.readFileSync(dir + '/settings.json', 'utf8');
  } catch (e) {
    if (e.code === 'ENOENT') return {
      enabled: false
    };
    throw diagnostics.storage('settings', 'read', e);
  }
  try {
    var value = JSON.parse(text);
    if (!value || _typeof(value) !== 'object' || Array.isArray(value)) throw {
      code: 'INVALID_STATE'
    };
    return value;
  } catch (e) {
    throw diagnostics.storage('settings', 'parse', e);
  }
}
function saveConfig(s) {
  try {
    if (!fs.existsSync(dir)) fs.mkdirSync(dir, {
      mode: 448
    });
  } catch (e) {
    throw diagnostics.storage('settings', 'mkdir', e);
  }
  try {
    fs.writeFileSync(dir + '/settings.tmp', JSON.stringify(s), {
      mode: 384
    });
  } catch (e) {
    throw diagnostics.storage('settings', 'write', e);
  }
  try {
    fs.renameSync(dir + '/settings.tmp', dir + '/settings.json');
  } catch (e) {
    throw diagnostics.storage('settings', 'rename', e);
  }
}
var io = require('./local-io').createLocalIO({
  stateFile: dir + '/renewal.json',
  request: function () {
    var _request = _asyncToGenerator(/*#__PURE__*/_regenerator().m(function _callee(op, token) {
      return _regenerator().w(function (_context) {
        while (1) switch (_context.n) {
          case 0:
            if (manager.allowed()) {
              _context.n = 1;
              break;
            }
            throw new Error('disabled');
          case 1:
            return _context.a(2, requestLG(op, token));
        }
      }, _callee);
    }));
    function request(_x, _x2) {
      return _request.apply(this, arguments);
    }
    return request;
  }()
});
var requestLG = require('./transport').createRequest();
var readToken = io.readToken;
io.readToken = /*#__PURE__*/_asyncToGenerator(/*#__PURE__*/_regenerator().m(function _callee2() {
  return _regenerator().w(function (_context2) {
    while (1) switch (_context2.n) {
      case 0:
        if (manager.allowed()) {
          _context2.n = 1;
          break;
        }
        return _context2.a(2, '');
      case 1:
        return _context2.a(2, readToken());
    }
  }, _callee2);
}));
worker = require('./renewal').createRenewal(io, {
  enabled: true
});
manager = require('./manager')({
  load: readConfig,
  save: saveConfig,
  now: Date.now,
  run: function run() {
    return worker.run();
  },
  schedule: function schedule() {
    return call('luna://com.palm.activitymanager/create', {
      activity: {
        name: activityName,
        description: 'Opt-in Developer Mode renewal',
        type: {
          foreground: true,
          persist: true
        },
        schedule: {
          interval: '1h'
        },
        callback: {
          method: 'luna://com.gathin.tvhome.renewal/tick',
          params: {}
        }
      },
      start: true,
      replace: true,
      subscribe: false
    });
  },
  cancel: function cancel() {
    return call('luna://com.palm.activitymanager/cancel', {
      activityName: activityName
    });
  }
});
function respond(m, state) {
  m.respond({
    returnValue: true,
    version: require('./package.json').version,
    state: state
  });
}
service.register('status', function (m) {
  respond(m, manager.status());
});
service.register('enable', function (m) {
  manager.enable().then(function (s) {
    respond(m, s);
  });
});
service.register('disable', function (m) {
  manager.disable().then(function (s) {
    respond(m, s);
  });
});
service.register('check', function (m) {
  manager.check().then(function (s) {
    respond(m, s);
  });
});
service.register('tick', function (m) {
  manager.check().then(function (s) {
    if (m.activity) service.activityManager.complete(m.activity, {
      restart: manager.allowed()
    }, function () {
      respond(m, s);
    });else respond(m, s);
  });
});
service.register('restoreHistory', function (m) {
  var raw = m.ls2Message,
    id = raw && raw.applicationID && raw.applicationID();
  if (typeof id !== 'string' || id.split(' ')[0] !== 'com.gathin.tvhome') {
    m.respond({
      returnValue: false
    });
    return;
  }
  manager.restoreHistory(m.payload.state).then(function (s) {
    respond(m, s);
  });
});

// Only the independent updater may manage a transactional pause. A web app
// cannot impersonate it with a JSON field or a supplied application identity.
function fromUpdater(m) {
  try {
    var raw = m.ls2Message;
    return raw.applicationID() === '' && raw.senderServiceName() === 'com.cleanyourtv.updater.service';
  } catch (_) {
    return false;
  }
}
['pauseForUpdate', 'resumeAfterUpdate', 'importUpdatePause'].forEach(function (method) {
  service.register(method, function (m) {
    if (!fromUpdater(m)) {
      m.respond({
        returnValue: false,
        errorText: 'caller-not-authorized'
      });
      return;
    }
    manager[method](method === 'importUpdatePause' ? (m.payload || {}).receipt : (m.payload || {}).id).then(function (s) {
      respond(m, s);
    });
  });
});
var homeControl = require('./home-control')(fs, dir + '/home-control');
var inputControl = require('./home-control')(fs, dir + '/home-control', {
  inputs: true
});
var catalogControl = require('./home-control')(fs, dir + '/home-control', {
  catalog: true
});
['homeStatus', 'setHomeControl', 'setKeepSource', 'openLGHome', 'inputStatus', 'listApps', 'presentationContext', 'presentationDismissed', 'screensaverStatus', 'screensaverConfigure', 'screensaverPreview', 'screensaverActivity', 'screensaverEligible', 'screensaverStop'].forEach(function (method) {
  service.register(method, function (m) {
    var raw = m.ls2Message,
      id = raw && raw.applicationID && raw.applicationID();
    if (typeof id !== 'string' || id.split(' ')[0] !== 'com.gathin.tvhome') {
      m.respond({
        returnValue: false,
        errorText: 'caller-not-authorized',
        diagnostic: diagnostics.describe('home', 'authorize', {
          code: 'CALLER_DENIED'
        })
      });
      return;
    }
    (method === 'listApps' ? catalogControl : method === 'inputStatus' ? inputControl : homeControl)(method, m.payload).then(function (r) {
      m.respond(r);
    });
  });
});

// Explicit, temporary theme reception; independent of renewal enablement.
var themeReceiver = require('./theme-receiver');
themeReceiver(service, {
  appId: 'com.gathin.tvhome'
});
require('./weather')(service, {
  appId: 'com.gathin.tvhome',
  hold: themeReceiver.activityHold(service, 'weatherForecast')
});
