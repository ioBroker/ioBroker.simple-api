"use strict";
/**
 * Reports the TCP port of the web server to js-controller (from 8.0 on), which lists the ports used by the
 * instances of a host (`system.host.<host>.usedResources.tcpPort`), so admin shows which ports are occupied.
 *
 * The adapter declares its resources itself (`common.declareUsedResources: true`). Otherwise js-controller would
 * take `native.port` as occupied, also if the adapter runs as an extension of a web instance, in which it opens
 * no port at all: the web instance reports its own port.
 *
 * Older js-controllers do not have these functions, then nothing is reported.
 */
Object.defineProperty(exports, "__esModule", { value: true });
exports.registerTcpPort = registerTcpPort;
/** Feature of js-controller, which keeps the registry of the used resources (since 8.0) */
const USED_RESOURCES_FEATURE = 'CONTROLLER_USED_RESOURCES';
/**
 * Registers the port the web server listens on as used by this instance.
 *
 * @param adapter the adapter instance
 * @param port the port the server listens on
 * @param bind the address the server is bound to
 * @returns true if the port was registered, false if js-controller does not support it or refused it
 */
async function registerTcpPort(adapter, port, bind) {
    const resourceAdapter = adapter;
    // A js-controller without the registry would not answer at all, so the call would only wait for its timeout
    if (typeof resourceAdapter.registerUsedResource !== 'function' ||
        typeof resourceAdapter.supportsFeature !== 'function' ||
        !resourceAdapter.supportsFeature.call(adapter, USED_RESOURCES_FEATURE)) {
        return false;
    }
    const data = { port };
    if (bind?.trim()) {
        data.bind = bind.trim();
    }
    try {
        await resourceAdapter.registerUsedResource.call(adapter, 'tcpPort', data);
        return true;
    }
    catch (err) {
        // only an overview for the user, the server works without it
        adapter.log.warn(`Cannot report the used port ${port} to js-controller: ${err.message}`);
        return false;
    }
}
//# sourceMappingURL=usedResources.js.map