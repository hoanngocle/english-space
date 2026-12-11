import assert from 'node:assert/strict';
import test from 'node:test';
import { newAttemptId } from '../../resources/js/lib/learning/attempt-id.ts';

void test('attempt IDs work on HTTP hosts without crypto.randomUUID', () => {
    const id = newAttemptId({
        getRandomValues: (bytes) => {
            bytes.fill(10);
            return bytes;
        },
    });
    assert.match(id, /^[\da-f]{8}-[\da-f]{4}-4[\da-f]{3}-[89ab][\da-f]{3}-[\da-f]{12}$/);
    assert.equal(
        newAttemptId({ randomUUID: () => 'native-attempt', getRandomValues: (bytes) => bytes }),
        'native-attempt',
    );
});
