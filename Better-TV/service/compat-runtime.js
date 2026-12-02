'use strict';
require('./compat-polyfills');
var buffer = require('buffer').Buffer, safe = require('./compat-buffer').Buffer;
['from','alloc','allocUnsafe','allocUnsafeSlow'].forEach(function(name){if(!buffer[name])buffer[name]=safe[name];});
// Node 0.12 nextTick does not forward callback arguments (added in Node 1.8).
if(Number(process.versions.node.split('.')[0])===0){
 var tick=process.nextTick;
 process.nextTick=function(callback){
  var args=Array.prototype.slice.call(arguments,1);
  tick(function(){callback.apply(null,args);});
 };
}
