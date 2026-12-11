import assert from 'node:assert/strict';
import test from 'node:test';
import { createDraft, prepareSubmission, restoreViewerDraft } from '../../resources/js/components/ets/draft.ts';

void test('known disconnection does not freeze or change an ETS draft', () => {
    const draft = createDraft('attempt', 5, 100);
    draft.answers['101'] = 'B';
    assert.equal(prepareSubmission(draft, 1, 5, 200, false), null);
    assert.equal(draft.pending, undefined);
    assert.deepEqual(draft.answers, { '101': 'B' });
    const prepared = prepareSubmission(draft, 1, 5, 200, true)!;
    assert.equal(prepared.draft.pending, prepared.payload);
    assert.deepEqual(prepareSubmission(prepared.draft, 1, 5, 999, true)!.payload, prepared.payload);
});

void test('recovery only unfreezes disconnected guest previews, preserving actual account retries', () => {
    const draft = prepareSubmission(createDraft('attempt', 5, 100), 1, 5, 200, true)!.draft;
    const raw = JSON.stringify(draft);
    assert.equal(restoreViewerDraft(raw, 'ui-preview', false)!.pending, undefined);
    assert.deepEqual(restoreViewerDraft(raw, 'actual-user', false)!.pending, draft.pending);
    assert.deepEqual(restoreViewerDraft(raw, 'ui-preview', true)!.pending, draft.pending);
});
