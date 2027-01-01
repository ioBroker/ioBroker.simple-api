const assert = require('node:assert');
const { Readable } = require('node:stream');
const { SimpleAPI } = require('../build/lib/SimpleAPI');

const LOGGED_IDS = ['javascript.0.logged1', 'javascript.0.logged2'];
const ALL_IDS = [...LOGGED_IDS, 'javascript.0.notLogged'];

/** Adapter with only the methods that the command `search` needs */
function createAdapter(getEnabledDPs) {
    const noop = () => {};
    return {
        log: { debug: noop, info: noop, warn: noop, error: noop },
        subscribeForeignObjects: noop,
        calculatePermissionsAsync: () => Promise.resolve({}),
        sendToAsync: (instance, command) => {
            assert.strictEqual(instance, 'history.0');
            assert.strictEqual(command, 'getEnabledDPs');
            return getEnabledDPs();
        },
        getForeignStatesAsync: () => Promise.resolve(Object.fromEntries(ALL_IDS.map(id => [id, { val: 1 }]))),
    };
}

async function search(method, native, options = {}) {
    const api = new SimpleAPI(
        null,
        { secure: false, port: 8087 },
        createAdapter(
            options.getEnabledDPs || (() => Promise.resolve(Object.fromEntries(LOGGED_IDS.map(id => [id, {}])))),
        ),
        { _id: 'system.adapter.simple-api.0', native },
    );

    const req = Readable.from(method === 'POST' ? [Buffer.from(options.body ?? '{"target":""}')] : []);
    req.method = method;
    req.url = '/search';
    req.headers = {};

    const res = { statusCode: 200, setHeader: () => {}, set: () => {}, status: code => (res.statusCode = code) && res };
    res.end = res.send = res.json = body => {
        res.body = typeof body === 'string' ? JSON.parse(body) : body;
        return res;
    };

    await api.restApi(req, res);
    return { status: res.statusCode, body: res.body };
}

describe('Test command search', () => {
    for (const method of ['GET', 'POST']) {
        it(`${method}: must return only the states of the data source`, async () => {
            const { status, body } = await search(method, { dataSource: 'history.0', allDatapoints: false });
            assert.strictEqual(status, 200);
            assert.deepStrictEqual(body, LOGGED_IDS);
        });

        it(`${method}: must return all states if "List all states" is active`, async () => {
            const { status, body } = await search(method, { dataSource: 'history.0', allDatapoints: true });
            assert.strictEqual(status, 200);
            assert.deepStrictEqual(body, ALL_IDS);
        });

        it(`${method}: must return all states without data source`, async () => {
            const { status, body } = await search(method, { dataSource: '', allDatapoints: false });
            assert.strictEqual(status, 200);
            assert.deepStrictEqual(body, ALL_IDS);
        });

        it(`${method}: must return an empty list if the data source answers nothing`, async () => {
            const { status, body } = await search(
                method,
                { dataSource: 'history.0', allDatapoints: false },
                { getEnabledDPs: () => Promise.resolve(undefined) },
            );
            assert.strictEqual(status, 200);
            assert.deepStrictEqual(body, []);
        });

        it(`${method}: must return an error if the request to the data source fails`, async () => {
            const { status } = await search(
                method,
                { dataSource: 'history.0', allDatapoints: false },
                { getEnabledDPs: () => Promise.reject(new Error('no answer')) },
            );
            assert.strictEqual(status, 500);
        });
    }

    it('POST: must return an error if the body is no valid JSON', async () => {
        const { status } = await search('POST', { dataSource: '', allDatapoints: false }, { body: 'target' });
        assert.strictEqual(status, 500);
    });
});
