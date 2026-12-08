'use strict';

require('reflect-metadata');
const handlerModule = require('../dist/vercel');
const handler = handlerModule.default || handlerModule;

module.exports = handler;
