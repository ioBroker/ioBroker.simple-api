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
/**
 * Registers the port the web server listens on as used by this instance.
 *
 * @param adapter the adapter instance
 * @param port the port the server listens on
 * @param bind the address the server is bound to
 * @returns true if the port was registered, false if js-controller does not support it or refused it
 */
export declare function registerTcpPort(adapter: ioBroker.Adapter, port: number, bind?: string): Promise<boolean>;
